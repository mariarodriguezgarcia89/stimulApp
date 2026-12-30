// Tests de "Olvidé mi contraseña". La BD y el correo se simulan: no se conecta ni envía nada
const { test, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const request = require('supertest');
const { Op } = require('sequelize');

const app = require('../app');
const { sequelize, Usuario, Tokens, SesionRecordada } = require('../models');
const { transporter } = require('../services/emailService');

after(() => sequelize.close());

const HORA = 60 * 60 * 1000;
const huella = token => crypto.createHash('sha256').update(token).digest('hex');

// Tablas simuladas, con lo justo para estas rutas
let usuario, tokens, correos, olvidados;
const encaja = (fila, where) =>
    fila.token === where.token && fila.usado === where.usado && fila.expira_en > where.expira_en[Op.gt];

beforeEach(() => {
    mock.restoreAll();
    usuario = { id_usuario: 7, nombre: '<b>Carmen</b>', email: 'carmen@ejemplo.com', activo: true, password_hash: 'antigua' };
    tokens = [];
    correos = [];
    olvidados = [];

    mock.method(Usuario, 'findOne', async ({ where }) => (where.email === usuario.email ? usuario : null));
    mock.method(Usuario, 'update', async (datos, { where }) => {
        if (where.id_usuario !== usuario.id_usuario || !usuario.activo) return [0];
        Object.assign(usuario, datos);
        return [1];
    });
    mock.method(Tokens, 'count', async ({ where }) => tokens.filter(t => t.createdAt > where.createdAt[Op.gt]).length);
    mock.method(Tokens, 'destroy', async ({ where }) => { tokens = tokens.filter(t => t.createdAt > where.createdAt[Op.lte]); });
    mock.method(Tokens, 'create', async datos => tokens.push({ usado: false, createdAt: new Date(), ...datos }));
    mock.method(Tokens, 'findOne', async ({ where }) => tokens.find(t => encaja(t, where)) ?? null);
    mock.method(Tokens, 'update', async datos => tokens.forEach(t => Object.assign(t, datos)));
    mock.method(SesionRecordada, 'destroy', async ({ where }) => { olvidados.push(where.usuario_id); });
    mock.method(sequelize, 'transaction', async accion => accion({ LOCK: { UPDATE: 'UPDATE' } }));
    mock.method(transporter, 'sendMail', async correo => { correos.push(correo); });
});

const pedir = email => request(app).post('/auth/recuperar').send({ email });
const cambiar = (token, password = 'contraseña-nueva') => request(app).post('/auth/restablecer').send({ token, password });
const tokenDelCorreo = correo => correo.html.match(/\/restablecer#([0-9a-f]{64})"/)[1];

test('envía un enlace que cambia la contraseña y solo sirve una vez', async () => {
    assert.equal((await pedir(' Carmen@Ejemplo.com ')).status, 200);
    assert.equal(correos.length, 1);
    assert.equal(correos[0].to, 'carmen@ejemplo.com');
    assert.ok(correos[0].html.includes('&lt;b&gt;Carmen&lt;/b&gt;'));

    const token = tokenDelCorreo(correos[0]);
    // En la BD, solo la huella
    assert.equal(tokens[0].token, huella(token));

    assert.equal((await cambiar(token)).status, 200);
    assert.ok(await bcrypt.compare('contraseña-nueva', usuario.password_hash));

    // Los dispositivos con la sesión iniciada tienen que volver a entrar
    assert.deepEqual(olvidados, [7]);

    const otraVez = await cambiar(token, 'otra-contraseña');
    assert.equal(otraVez.status, 400);
    assert.equal(otraVez.body.codigo, 'ENLACE_NO_VALIDO');
    assert.ok(await bcrypt.compare('contraseña-nueva', usuario.password_hash));
});

test('responde lo mismo si no hay cuenta o está desactivada, y no envía nada', async () => {
    const conCuenta = await pedir('carmen@ejemplo.com');
    usuario.activo = false;
    for (const email of ['nadie@ejemplo.com', 'carmen@ejemplo.com']) {
        const res = await pedir(email);
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, conCuenta.body);
    }
    assert.equal(correos.length, 1);
});

test('como mucho tres correos por cuenta y hora', async () => {
    for (let i = 0; i < 4; i++) assert.equal((await pedir('carmen@ejemplo.com')).status, 200);
    assert.equal(correos.length, 3);
});

test('usar un enlace anula los demás', async () => {
    tokens = ['a', 'b'].map(c => ({ usuario_id: 7, token: huella(c.repeat(64)), usado: false, expira_en: new Date(Date.now() + HORA), createdAt: new Date() }));
    assert.equal((await cambiar('b'.repeat(64))).status, 200);
    assert.equal((await cambiar('a'.repeat(64))).status, 400);
});

test('rechaza enlaces caducados, inventados o de cuentas desactivadas, y contraseñas cortas', async () => {
    const token = 'c'.repeat(64);
    tokens = [{ usuario_id: 7, token: huella(token), usado: false, expira_en: new Date(Date.now() - 1000), createdAt: new Date() }];
    for (const valor of [token, 'd'.repeat(64), 'corto', undefined, { $ne: null }])
        assert.equal((await cambiar(valor)).body.codigo, 'ENLACE_NO_VALIDO');

    tokens[0].expira_en = new Date(Date.now() + HORA);
    assert.match((await cambiar(token, 'corta')).body.error, /al menos 8/);
    usuario.activo = false;
    assert.equal((await cambiar(token)).status, 400);
    assert.equal(usuario.password_hash, 'antigua');
});

test('un correo mal escrito devuelve 400', async () => {
    for (const email of ['', 'carmen', undefined, ['a@b.com']]) assert.equal((await pedir(email)).status, 400);
});
