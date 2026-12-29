// Tests del Intruso: calidad de las rondas, carga y reparto sin repeticiones por nivel
const { test, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

process.env.JWT_SECRET = 'secreto-de-prueba';
const jwt = require('jsonwebtoken');
const request = require('supertest');

const app = require('../app');
const { sequelize, Usuario, Partida, Intruso } = require('../models');
const { DIBUJOS, RONDAS, nombreDibujo } = require('../data/intrusos');
const { cargarIntrusos } = require('../services/contenidoService');
const { VERSION_PRIVACIDAD } = require('../config/privacidad');

after(() => sequelize.close());
beforeEach(() => mock.restoreAll());

const PUBLICO = path.join(__dirname, '../../frontend/public');
const imagenes = r => [r.imagen_uno, r.imagen_dos, r.imagen_tres, r.imagen_cuatro];
const delNivel = nivel => RONDAS.filter(r => r.nivel === nivel).map((r, i) => ({ id_intruso: i + 1, ...r }));

test('hay al menos 40 rondas por nivel, distintas y con cuatro dibujos diferentes', () => {
    for (const nivel of ['facil', 'dificil']) assert.ok(delNivel(nivel).length >= 40, nivel);
    assert.equal(new Set(RONDAS.map(r => r.nivel + imagenes(r).sort())).size, RONDAS.length);
    for (const r of RONDAS) {
        assert.equal(new Set(imagenes(r)).size, 4, r.explicacion);
        assert.ok(imagenes(r).includes(r.imagen_intrusa));
        assert.ok(r.explicacion.length <= 255 && !r.explicacion.includes('undefined'), r.explicacion);
    }
});

test('cada dibujo existe, tiene nombre y se usa en alguna ronda', () => {
    const usadas = new Set(RONDAS.flatMap(imagenes));
    for (const imagen of usadas) {
        assert.ok(fs.existsSync(path.join(PUBLICO, imagen)), `falta ${imagen}`);
        assert.ok(nombreDibujo(imagen), `sin nombre ${imagen}`);
    }
    assert.equal(usadas.size, Object.keys(DIBUJOS).length);
    assert.equal(nombreDibujo('/intrusos/dibujos/perro.svg'), 'Perro');
    assert.equal(nombreDibujo('/otra/cosa.png'), null);
});

test('cargar añade las que faltan y solo retira las seis de ejemplo', async () => {
    const retirar = mock.method(Intruso, 'destroy', async () => 6);
    mock.method(Intruso, 'findAll', async () => RONDAS.slice(0, 5));
    const crear = mock.method(Intruso, 'bulkCreate', async () => {});
    assert.deepEqual(await cargarIntrusos(), { nuevas: RONDAS.length - 5, retiradas: 6, total: RONDAS.length });
    assert.equal(crear.mock.calls[0].arguments[0].length, RONDAS.length - 5);
    const borradas = retirar.mock.calls[0].arguments[0].where.imagen_intrusa;
    assert.equal(borradas.length, 6);
    assert.ok(borradas.every(i => i.endsWith('.png')));
});

test('la ruta no repite rondas de una partida a otra y envía los nombres', async () => {
    let jugadas = 0;
    mock.method(Usuario, 'findByPk', async () => ({ id_usuario: 7, activo: true, privacidad_version: VERSION_PRIVACIDAD }));
    mock.method(Intruso, 'findAll', async ({ where }) => delNivel(where.nivel));
    const contar = mock.method(Partida, 'count', async () => jugadas);
    const pedir = () => request(app).get('/intrusos/partida?nivel=dificil')
        .set('Authorization', `Bearer ${jwt.sign({ id: 7 }, process.env.JWT_SECRET)}`);

    const vistas = [];
    for (; jugadas < 14; jugadas++) vistas.push(...(await pedir()).body);
    assert.equal(vistas.length, 42);
    assert.equal(new Set(vistas.map(r => r.id_intruso)).size, 42);
    assert.ok(vistas.every(r => imagenes(r).every(i => r.nombres[i])));
    assert.deepEqual(contar.mock.calls[0].arguments[0].where, { usuario_id: 7, juego_id: 2, nivel: 'dificil' });
});
