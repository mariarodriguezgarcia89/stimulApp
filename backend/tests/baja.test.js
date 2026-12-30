// Tests de eliminar y recuperar la cuenta y de "Descargar mis datos".
// La BD y los archivos se simulan: no se conecta ni toca storage/
const { test, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

process.env.JWT_SECRET = 'secreto-de-prueba';
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const { Op } = require('sequelize');

const app = require('../app');
const { sequelize, Usuario, Partida, Estadistica, Tokens, SesionRecordada } = require('../models');
const { borrarCuentasCaducadas } = require('../services/bajaService');
const { rutaInforme } = require('../services/almacenInformes');

after(() => sequelize.close());

const DIA = 24 * 60 * 60 * 1000;
const PASSWORD = 'contraseña-1';
const password_hash = bcrypt.hashSync(PASSWORD, 4);
let usuario, borrados, archivos;

const caducada = where => !usuario.activo && usuario.fecha_baja && usuario.fecha_baja <= where.fecha_baja[Op.lte];

beforeEach(() => {
    mock.restoreAll();
    borrados = [];
    archivos = [];
    usuario = {
        id_usuario: 7, nombre: '<b>Carmen</b>', apellidos: 'Prueba', email: 'carmen@ejemplo.com', password_hash,
        fecha_nacimiento: new Date('1950-03-02'), nombre_cuidador: 'Luis', email_cuidador: 'luis@ejemplo.com',
        activo: true, fecha_baja: null, createdAt: new Date('2026-01-10'),
        destroy: async () => borrados.push('usuario')
    };
    mock.method(Usuario, 'findByPk', async () => usuario);
    mock.method(Usuario, 'findOne', async ({ where }) => (where.email || caducada(where) ? usuario : null));
    mock.method(Usuario, 'findAll', async ({ where }) => (caducada(where) ? [usuario] : []));
    mock.method(Usuario, 'update', async (datos, { where }) => {
        if (where.activo !== usuario.activo) return [0];
        Object.assign(usuario, datos);
        return [1];
    });
    for (const [nombre, modelo] of Object.entries({ partidas: Partida, estadisticas: Estadistica, tokens: Tokens })) {
        mock.method(modelo, 'destroy', async ({ where }) => { if (where.usuario_id === 7) borrados.push(nombre); });
    }
    mock.method(SesionRecordada, 'destroy', async () => {});
    mock.method(SesionRecordada, 'findAll', async () => []);
    mock.method(sequelize, 'transaction', async accion => accion({ LOCK: { UPDATE: 'UPDATE' } }));
    mock.method(fs, 'existsSync', () => true);
    mock.method(fs, 'readdirSync', () => archivos);
    mock.method(fs, 'unlinkSync', ruta => { archivos = archivos.filter(a => a !== path.basename(ruta)); });
});

const sesion = () => `Bearer ${jwt.sign({ id: 7 }, process.env.JWT_SECRET)}`;
const entrar = (extra = {}) => request(app).post('/auth/login').send({ email: 'carmen@ejemplo.com', password: PASSWORD, ...extra });

test('eliminar la cuenta la cierra al momento y se puede recuperar al entrar', async () => {
    const baja = await request(app).delete('/usuarios/me').set('Authorization', sesion());
    assert.equal(baja.status, 200);
    assert.equal(new Date(baja.body.fecha_borrado) - usuario.fecha_baja, 30 * DIA);

    const conSesionAbierta = await request(app).get('/usuarios/me').set('Authorization', sesion());
    assert.equal(conSesionAbierta.status, 401);
    assert.equal(conSesionAbierta.body.codigo, 'CUENTA_EN_BAJA');

    // Con la contraseña mal no se da ninguna pista
    assert.equal((await entrar({ password: 'otra-cosa', reactivar: true })).status, 401);

    const aviso = await entrar();
    assert.equal(aviso.status, 403);
    assert.equal(aviso.body.codigo, 'CUENTA_EN_BAJA');
    assert.equal(usuario.activo, false);

    const recuperada = await entrar({ reactivar: true });
    assert.equal(recuperada.status, 200);
    assert.ok(recuperada.body.token);
    assert.equal(usuario.activo, true);
    assert.equal(usuario.fecha_baja, null);
});

test('una cuenta desactivada sin haberlo pedido no se puede reactivar sola ni se borra', async () => {
    usuario.activo = false;
    const res = await entrar({ reactivar: true });
    assert.equal(res.status, 403);
    assert.equal(res.body.codigo, undefined);
    assert.equal(await borrarCuentasCaducadas(), 0);
});

test('a los 30 días se borra todo, y antes nada', async () => {
    const ajenos = [`71_${'a'.repeat(43)}.html`, `${'b'.repeat(43)}.html`];
    archivos = [`7_${'c'.repeat(43)}.html`, ...ajenos];
    usuario.activo = false;
    usuario.fecha_baja = new Date();

    assert.equal(await borrarCuentasCaducadas(new Date(Date.now() + 29 * DIA)), 0);
    assert.deepEqual(borrados, []);
    assert.equal(archivos.length, 3);

    assert.equal(await borrarCuentasCaducadas(new Date(Date.now() + 31 * DIA)), 1);
    assert.deepEqual(borrados, ['partidas', 'estadisticas', 'tokens', 'usuario']);
    assert.deepEqual(archivos, ajenos);
});

test('los enlaces de los informes abren los archivos nuevos y los antiguos', () => {
    mock.method(fs, 'statSync', () => ({ mtimeMs: Date.now() }));
    // El token puede llevar guiones bajos y números al principio
    const token = `12_${'x'.repeat(40)}`;
    archivos = [`7_${token}.html`, `${'y'.repeat(43)}.html`];
    assert.equal(path.basename(rutaInforme(token)), `7_${token}.html`);
    assert.equal(path.basename(rutaInforme('y'.repeat(43))), `${'y'.repeat(43)}.html`);
    assert.equal(rutaInforme('z'.repeat(43)), null);
});

test('descarga los datos en página legible y en JSON, sin la contraseña', async () => {
    const juego = { nombre: 'Memory' };
    mock.method(Estadistica, 'findAll', async () => [{ juego, total_partidas: 1, mejor_puntuacion: 40, puntuacion_media: '40.00', ultima_partida: new Date(), ultima_alerta: null }]);
    mock.method(Partida, 'findAll', async () => [{ juego, nivel: 'dificil', puntuacion: 40, duracion_segundos: 55, completada: true, fecha: new Date() }]);

    const pagina = await request(app).get('/usuarios/me/datos').set('Authorization', sesion());
    assert.equal(pagina.status, 200);
    assert.match(pagina.headers['content-type'], /text\/html/);
    assert.match(pagina.headers['content-disposition'], /attachment.*\.html/);
    assert.ok(pagina.text.includes('&lt;b&gt;Carmen&lt;/b&gt;'));
    assert.ok(pagina.text.includes('2 de marzo de 1950'));

    const json = await request(app).get('/usuarios/me/datos?formato=json').set('Authorization', sesion());
    assert.match(json.headers['content-type'], /application\/json/);
    assert.equal(json.body.perfil.email, 'carmen@ejemplo.com');
    assert.equal(json.body.partidas[0].nivel, 'Avanzado');
    assert.equal(json.body.estadisticas[0].puntuacion_media, 40);

    for (const { text } of [pagina, json]) assert.ok(!text.includes(password_hash));
    assert.equal((await request(app).get('/usuarios/me/datos')).status, 401);
});
