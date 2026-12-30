// Tests de los consentimientos: política de privacidad, permiso y respuesta del cuidador, y preferencias
// de correo. La BD y los correos se simulan
const { test, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

process.env.JWT_SECRET = 'secreto-de-prueba';
const jwt = require('jsonwebtoken');
const request = require('supertest');

const app = require('../app');
const { sequelize, Usuario, Partida } = require('../models');
const { transporter } = require('../services/emailService');
const { cuidadorRecibe, tokenCuidador } = require('../services/cuidadorService');
const { VERSION_PRIVACIDAD } = require('../config/privacidad');

after(() => sequelize.close());

let usuario, correos;

const crearUsuario = datos => {
    const nuevo = {
        id_usuario: 7, nombre: 'Carmen', apellidos: 'Prueba', email: 'carmen@ejemplo.com', activo: true,
        nombre_cuidador: null, email_cuidador: null, privacidad_version: VERSION_PRIVACIDAD, ...datos
    };
    nuevo.update = async cambios => Object.assign(nuevo, cambios);
    nuevo.toJSON = () => ({ ...nuevo, toJSON: undefined });
    return nuevo;
};

beforeEach(() => {
    mock.restoreAll();
    correos = [];
    usuario = crearUsuario();
    mock.method(Usuario, 'findByPk', async id => (id === 7 ? usuario : null));
    mock.method(Usuario, 'findOne', async () => null);
    mock.method(Usuario, 'create', async datos => (usuario = crearUsuario({ privacidad_version: null, ...datos })));
    mock.method(transporter, 'sendMail', async correo => { correos.push(correo); });
});

const sesion = () => `Bearer ${jwt.sign({ id: 7 }, process.env.JWT_SECRET)}`;
const api = (metodo, ruta, datos) => request(app)[metodo](ruta).set('Authorization', sesion()).send(datos);
const registrar = extra => request(app).post('/auth/register').send({
    nombre: 'Carmen', apellidos: 'Prueba', email: 'carmen@ejemplo.com', password: 'clave-1234',
    fecha_nacimiento: '1950-03-02', privacidad_version: VERSION_PRIVACIDAD, ...extra
});
const LUIS = { nombre: 'Luis', email: 'luis@ejemplo.com', autoriza: true };

test('la versión de la política es la misma en el backend y en el frontend', () => {
    const frontend = fs.readFileSync(path.join(__dirname, '../../frontend/src/utils/privacidad.js'), 'utf8');
    assert.equal(/VERSION_PRIVACIDAD = '([^']+)'/.exec(frontend)[1], VERSION_PRIVACIDAD);
});

test('el registro exige aceptar la política vigente y el permiso para el cuidador', async () => {
    assert.equal((await registrar({ privacidad_version: undefined })).status, 400);
    assert.match((await registrar({ privacidad_version: '2020-01-01' })).body.error, /ha cambiado/);
    assert.match((await registrar({ email_cuidador: LUIS.email })).body.error, /cuidador/);
    assert.equal(correos.length, 0);

    assert.equal((await registrar({ nombre_cuidador: 'Luis', email_cuidador: LUIS.email, autoriza_cuidador: true })).status, 201);
    assert.equal(usuario.privacidad_version, VERSION_PRIVACIDAD);
    assert.ok(usuario.privacidad_aceptada_en);
    assert.equal(correos.length, 1);
    assert.equal(correos[0].to, LUIS.email);
    assert.equal(cuidadorRecibe(usuario), false);
});

test('sin aceptar la política no se juega, pero el perfil sigue disponible', async () => {
    usuario.privacidad_version = null;
    for (const [metodo, ruta] of [['get', '/partidas/mis-partidas'], ['post', '/partidas/nueva-partida'], ['get', '/estadisticas/dashboard'], ['get', '/refranes/partida'], ['get', '/intrusos/partida']]) {
        const res = await api(metodo, ruta);
        assert.equal(res.status, 403, ruta);
        assert.equal(res.body.codigo, 'FALTA_CONSENTIMIENTO');
    }
    assert.equal((await api('get', '/usuarios/me')).status, 200);

    assert.equal((await api('post', '/usuarios/me/consentimiento', { privacidad_version: VERSION_PRIVACIDAD })).status, 200);
    mock.method(Partida, 'findAll', async () => []);
    assert.equal((await api('get', '/partidas/mis-partidas')).status, 200);
});

test('una cuenta anterior solo escribe a su cuidador si lo permite', async () => {
    usuario = crearUsuario({ privacidad_version: null, email_cuidador: LUIS.email });
    const aceptar = extra => api('post', '/usuarios/me/consentimiento', { privacidad_version: VERSION_PRIVACIDAD, ...extra });
    await aceptar();
    assert.equal(correos.length, 0);
    assert.equal((await api('get', '/usuarios/me')).body.cuidador_estado, 'sin_autorizar');
    await aceptar({ autoriza_cuidador: true });
    assert.equal(correos.length, 1);
});

test('el cuidador recibe resultados solo mientras acepte', async () => {
    assert.equal((await api('put', '/usuarios/me/cuidador', { ...LUIS, autoriza: false })).status, 400);
    assert.equal((await api('put', '/usuarios/me/cuidador', LUIS)).body.cuidador_estado, 'pendiente');
    const token = /\/cuidador#([\w.-]+)"/.exec(correos[0].html)[1];
    const responder = acepta => request(app).post('/cuidador/responder').send({ token, acepta });

    // Abrir el enlace no acepta nada
    const consulta = await request(app).post('/cuidador/consultar').send({ token });
    assert.deepEqual(consulta.body, { persona: 'Carmen Prueba', cuidador: 'Luis', estado: 'pendiente', panel: false });
    assert.equal(cuidadorRecibe(usuario), false);

    assert.equal((await responder('sí')).status, 400);
    assert.equal((await responder(true)).body.estado, 'aceptado');
    assert.equal(cuidadorRecibe(usuario), true);
    assert.equal((await responder(false)).body.estado, 'rechazado');
    assert.equal(cuidadorRecibe(usuario), false);
});

test('el enlace deja de valer al cambiar o quitar al cuidador, y no se puede falsificar', async () => {
    await api('put', '/usuarios/me/cuidador', LUIS);
    const token = tokenCuidador(usuario);
    const consultar = t => request(app).post('/cuidador/consultar').send({ token: t });
    assert.equal((await consultar(token)).status, 200);
    for (const malo of [`8${token.slice(1)}`, `7.${'a'.repeat(43)}`, '', undefined, { $ne: 1 }]) {
        assert.equal((await consultar(malo)).status, 404);
    }

    usuario.cuidador_aceptado_en = new Date();
    await api('put', '/usuarios/me/cuidador', { ...LUIS, email: 'ana@ejemplo.com' });
    assert.equal(cuidadorRecibe(usuario), false);
    assert.equal((await consultar(token)).status, 404);

    assert.equal((await api('put', '/usuarios/me/cuidador', {})).body.cuidador_estado, 'sin_cuidador');
    assert.equal(usuario.email_cuidador, null);
});

test('cambiar solo el nombre del cuidador no le vuelve a escribir, y se reenvía una vez al día', async () => {
    await api('put', '/usuarios/me/cuidador', LUIS);
    await api('put', '/usuarios/me/cuidador', { nombre: 'Luis Pérez', email: 'LUIS@ejemplo.com' });
    assert.equal(usuario.nombre_cuidador, 'Luis Pérez');
    assert.equal((await api('post', '/usuarios/me/cuidador/reenviar')).status, 400);
    assert.equal(correos.length, 1);

    usuario.cuidador_invitado_en = new Date(Date.now() - 25 * 60 * 60 * 1000);
    assert.equal((await api('post', '/usuarios/me/cuidador/reenviar')).status, 200);
    assert.equal(correos.length, 2);
});
