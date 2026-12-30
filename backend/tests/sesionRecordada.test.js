// Tests de «Mantener la sesión iniciada». La BD se simula
const { test, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');

process.env.JWT_SECRET = 'secreto-de-prueba';
process.env.FRONTEND_URL = 'http://localhost:5173';
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const { Op } = require('sequelize');

const app = require('../app');
const { sequelize, Usuario, SesionRecordada } = require('../models');
const { borrarSesionesCaducadas } = require('../services/sesionRecordadaService');

after(() => sequelize.close());

const DIA = 24 * 60 * 60 * 1000;
const PASSWORD = 'contraseña-1';
const password_hash = bcrypt.hashSync(PASSWORD, 4);
const huella = valor => crypto.createHash('sha256').update(valor).digest('hex');
let usuario, sesiones;

const cumple = (fila, where) =>
    (!where.usuario_id || fila.usuario_id === where.usuario_id) &&
    (!where.huella || (where.huella[Op.ne] ? fila.huella !== where.huella[Op.ne] : fila.huella === where.huella)) &&
    (!where.expira_en?.[Op.gt] || fila.expira_en > where.expira_en[Op.gt]) &&
    (!where.expira_en?.[Op.lte] || fila.expira_en <= where.expira_en[Op.lte]);

beforeEach(() => {
    mock.restoreAll();
    sesiones = [];
    usuario = { id_usuario: 7, nombre: 'Carmen', email: 'carmen@ejemplo.com', password_hash, activo: true, fecha_baja: null };
    mock.method(Usuario, 'findByPk', async id => (id === 7 ? usuario : null));
    mock.method(Usuario, 'findOne', async () => usuario);
    mock.method(Usuario, 'update', async datos => { Object.assign(usuario, datos); return [1]; });
    mock.method(SesionRecordada, 'create', async datos => {
        const fila = { ...datos, update: async cambios => Object.assign(fila, cambios) };
        sesiones.push(fila);
    });
    mock.method(SesionRecordada, 'findOne', async ({ where }) => sesiones.find(s => cumple(s, where)) ?? null);
    mock.method(SesionRecordada, 'destroy', async ({ where }) => { sesiones = sesiones.filter(s => !cumple(s, where)); });
});

const entrar = (extra = {}, cookie = '') => request(app).post('/auth/login').set('Cookie', cookie)
    .send({ email: 'carmen@ejemplo.com', password: PASSWORD, ...extra });
const renovar = cookie => request(app).post('/auth/renovar').set('Cookie', cookie);
// La última cookie de la respuesta es la que se queda el navegador
const cookieDe = res => res.headers['set-cookie']?.at(-1).split(';')[0];
const recordado = async () => cookieDe(await entrar({ recordar: true }));

test('sin marcar la casilla no se guarda nada en el dispositivo', async () => {
    for (const recordar of [undefined, false, 'true']) {
        const res = await entrar({ recordar });
        assert.equal(res.status, 200);
        assert.equal(res.headers['set-cookie'], undefined);
    }
    assert.equal(sesiones.length, 0);
});

test('al marcarla se guarda una cookie que la página no puede leer y, en la BD, solo su huella', async () => {
    const res = await entrar({ recordar: true });
    const [cookie] = res.headers['set-cookie'];
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Strict/);
    const valor = cookieDe(res).split('=')[1];
    assert.equal(sesiones[0].huella, huella(valor));
    assert.ok(!JSON.stringify(res.body).includes(valor));
});

test('renovar da un token nuevo y vuelve a contar los 60 días', async () => {
    const cookie = await recordado();
    sesiones[0].expira_en = new Date(Date.now() + DIA);
    const res = await renovar(cookie);
    assert.equal(res.status, 200);
    assert.equal(jwt.verify(res.body.token, process.env.JWT_SECRET).id, 7);
    assert.equal(res.body.nombre, 'Carmen');
    assert.ok(sesiones[0].expira_en - Date.now() > 59 * DIA);
});

test('no renueva sin cookie, con una inventada, caducada o de una cuenta cerrada', async () => {
    const cookie = await recordado();
    for (const mala of ['', 'stimulapp_sesion=corta', `stimulapp_sesion=${'a'.repeat(64)}`])
        assert.equal((await renovar(mala)).status, 401);

    usuario.activo = false;
    assert.equal((await renovar(cookie)).status, 401);
    assert.equal(sesiones.length, 0);

    usuario.activo = true;
    const otra = await recordado();
    sesiones[0].expira_en = new Date(Date.now() - 1000);
    assert.equal((await renovar(otra)).status, 401);
});

test('cerrar sesión olvida solo ese dispositivo', async () => {
    const [movil, tablet] = [await recordado(), await recordado()];
    const res = await request(app).post('/auth/logout').set('Cookie', movil);
    assert.equal(res.status, 204);
    assert.match(res.headers['set-cookie'][0], /1970/);
    assert.equal((await renovar(movil)).status, 401);
    assert.equal((await renovar(tablet)).status, 200);
});

test('si entra otra persona en el mismo dispositivo, se olvida a la anterior', async () => {
    const cookie = await recordado();
    const res = await entrar({}, cookie);
    assert.match(res.headers['set-cookie'][0], /1970/);
    assert.equal((await renovar(cookie)).status, 401);
});

test('cambiar la contraseña cierra los demás dispositivos y conserva este', async () => {
    const [este, otro] = [await recordado(), await recordado()];
    const res = await request(app).put('/usuarios/me').set('Cookie', este)
        .set('Authorization', `Bearer ${jwt.sign({ id: 7 }, process.env.JWT_SECRET)}`)
        .send({ password: 'contraseña-2', password_actual: PASSWORD });
    assert.equal(res.status, 200);
    assert.equal((await renovar(otro)).status, 401);
    assert.equal((await renovar(este)).status, 200);
});

test('eliminar la cuenta olvida todos los dispositivos', async () => {
    await recordado();
    await recordado();
    await request(app).delete('/usuarios/me').set('Authorization', `Bearer ${jwt.sign({ id: 7 }, process.env.JWT_SECRET)}`);
    assert.equal(sesiones.length, 0);
});

test('la limpieza diaria borra solo las caducadas', async () => {
    await recordado();
    await recordado();
    sesiones[0].expira_en = new Date(Date.now() - 1000);
    await borrarSesionesCaducadas();
    assert.equal(sesiones.length, 1);
});

test('solo nuestra web puede usar la cookie desde el navegador', async () => {
    const res = await renovar('').set('Origin', 'http://localhost:5173');
    assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.equal(res.headers['access-control-allow-credentials'], 'true');
    const ajena = await renovar('').set('Origin', 'https://otra-web.com');
    assert.equal(ajena.headers['access-control-allow-origin'], undefined);
});
