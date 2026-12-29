// Tests de los refranes: calidad del banco, carga sin duplicar y reparto sin repeticiones
const { test, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'secreto-de-prueba';
const jwt = require('jsonwebtoken');
const request = require('supertest');

const app = require('../app');
const { sequelize, Usuario, Partida, Refran } = require('../models');
const { REFRANES } = require('../data/refranes');
const { cargarRefranes, elegirSinRepetir } = require('../services/contenidoService');
const { VERSION_PRIVACIDAD } = require('../config/privacidad');

after(() => sequelize.close());
beforeEach(() => mock.restoreAll());

// Como compara el juego en Avanzado: sin mayúsculas, tildes ni signos
const limpiar = texto => texto.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').trim();
const banco = REFRANES.map((r, i) => ({ id_refran: i + 1, ...r }));
const partida = (jugadas, clave = 7, elementos = banco) =>
    elegirSinRepetir(elementos, { id: r => r.id_refran, clave, jugadas, cantidad: 10 }).map(r => r.id_refran);

test('el banco tiene al menos 200 refranes completos, sin repetir y con tres finales distintos', () => {
    assert.ok(REFRANES.length >= 200);
    assert.equal(new Set(REFRANES.map(r => limpiar(r.primera_parte))).size, REFRANES.length);
    for (const r of REFRANES) {
        const finales = [r.opcion_uno, r.opcion_dos, r.opcion_correcta];
        assert.ok(r.primera_parte && finales.every(Boolean), `incompleto: ${r.primera_parte}`);
        assert.equal(new Set(finales.map(limpiar)).size, 3, `finales iguales: ${r.primera_parte}`);
    }
});

test('ningún refrán se repite hasta completar la vuelta al banco', () => {
    const partidas = Math.floor(banco.length / 10);
    const vistos = Array.from({ length: partidas }, (_, i) => partida(i)).flat();
    assert.equal(vistos.length, partidas * 10);
    assert.equal(new Set(vistos).size, vistos.length);
});

test('el orden cambia en cada vuelta y es distinto para cada persona', () => {
    assert.deepEqual(partida(0), partida(0));
    assert.notDeepEqual(partida(0), partida(Math.floor(banco.length / 10)));
    assert.notDeepEqual(partida(0, 7), partida(0, 8));
});

test('con pocos refranes devuelve los que haya', () => {
    assert.equal(partida(5, 7, banco.slice(0, 4)).length, 4);
    assert.equal(partida(0, 7, []).length, 0);
});

test('cargar solo añade los que faltan', async () => {
    mock.method(Refran, 'findAll', async () => REFRANES.slice(0, 10).concat({ primera_parte: 'Uno añadido a mano,' }));
    const crear = mock.method(Refran, 'bulkCreate', async () => {});
    assert.deepEqual(await cargarRefranes(), { nuevos: REFRANES.length - 10, total: REFRANES.length + 1 });
    assert.equal(crear.mock.calls[0].arguments[0].length, REFRANES.length - 10);
});

test('la ruta avanza según las partidas de refranes de la persona', async () => {
    mock.method(Usuario, 'findByPk', async () => ({ id_usuario: 7, activo: true, privacidad_version: VERSION_PRIVACIDAD }));
    mock.method(Refran, 'findAll', async () => banco);
    const contar = mock.method(Partida, 'count', async () => 3);
    const res = await request(app).get('/refranes/partida')
        .set('Authorization', `Bearer ${jwt.sign({ id: 7 }, process.env.JWT_SECRET)}`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.map(r => r.id_refran), partida(3));
    assert.deepEqual(contar.mock.calls[0].arguments[0].where, { usuario_id: 7, juego_id: 1 });
});
