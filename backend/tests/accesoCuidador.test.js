// Tests del permiso para ver los resultados y de la entrada del cuidador. La BD y los correos se simulan
const { test, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const { Op } = require('sequelize');

process.env.JWT_SECRET = 'secreto-de-prueba';
const jwt = require('jsonwebtoken');
const request = require('supertest');

const app = require('../app');
const { sequelize, Usuario, Partida, Juego, AccesoCuidador, Cuidador } = require('../models');
const { transporter } = require('../services/emailService');
const { cuidadorPuedeVer, tokenCuidador } = require('../services/cuidadorService');
const { calcularHuella } = require('../utils/cookieSecreta');
const { VERSION_PRIVACIDAD } = require('../config/privacidad');

// Cada test llega desde una dirección distinta: juntos superarían el límite de peticiones
app.set('trust proxy', 1);
let ip = 0;
const cliente = (metodo, ruta) => request(app)[metodo](ruta).set('X-Forwarded-For', `10.0.0.${ip}`);

after(() => sequelize.close());

const LUIS = 'luis@ejemplo.com';
let usuario, correos, accesos, cuentas;

const permite = () => usuario.activo && cuidadorPuedeVer(usuario);
const coincide = (fila, where) => Object.entries(where).every(([campo, valor]) =>
    valor?.[Op.gt] ? fila[campo] > valor[Op.gt]
        : valor?.[Op.in] ? valor[Op.in].includes(fila[campo])
            : fila[campo] === valor);

beforeEach(() => {
    mock.restoreAll();
    ip++;
    correos = [];
    accesos = [];
    cuentas = {};
    usuario = {
        id_usuario: 7, nombre: 'Carmen', apellidos: 'Prueba', activo: true, privacidad_version: VERSION_PRIVACIDAD,
        nombre_cuidador: 'Luis', email_cuidador: LUIS, cuidador_autorizado_en: new Date(), cuidador_invitado_en: new Date(),
        cuidador_aceptado_en: new Date(), cuidador_rechazado_en: null, cuidador_panel_desde: null
    };
    usuario.update = async cambios => Object.assign(usuario, cambios);
    usuario.toJSON = () => ({ ...usuario });
    mock.method(Usuario, 'findByPk', async () => usuario);
    mock.method(Usuario, 'count', async ({ where }) => (where.email_cuidador === usuario.email_cuidador && permite() ? 1 : 0));
    mock.method(Usuario, 'findAll', async ({ where }) => (where[Op.or][0].email_cuidador === usuario.email_cuidador && permite() ? [usuario] : []));
    mock.method(Partida, 'findAll', async () => [{ usuario_id: 7, ultima: '2026-12-30T10:00:00.000Z' }]);
    mock.method(AccesoCuidador, 'create', async datos => { accesos.push({ id_acceso: accesos.length + 1, createdAt: new Date(), update(cambios) { Object.assign(this, cambios); }, ...datos }); });
    mock.method(Cuidador, 'upsert', async datos => { cuentas[datos.email] = datos; });
    mock.method(Cuidador, 'count', async () => 0);
    mock.method(Cuidador, 'findOne', async ({ where }) => cuentas[where.email] ?? null);
    mock.method(AccesoCuidador, 'count', async ({ where }) => accesos.filter(a => coincide(a, where)).length);
    mock.method(AccesoCuidador, 'findOne', async ({ where }) => accesos.find(a => coincide(a, where)) ?? null);
    mock.method(AccesoCuidador, 'destroy', async ({ where }) => {
        const antes = accesos.length;
        accesos = accesos.filter(a => !coincide(a, where));
        return antes - accesos.length;
    });
    mock.method(transporter, 'sendMail', async correo => { correos.push(correo); });
});

const perfil = datos => request(app).put('/usuarios/me/cuidador')
    .set('Authorization', `Bearer ${jwt.sign({ id: 7 }, process.env.JWT_SECRET)}`).send({ nombre: 'Luis', email: LUIS, ...datos });
const pedir = (email = LUIS) => cliente('post', '/cuidador/acceso').send({ email });
const entrar = (token, password) => cliente('post', '/cuidador/entrar').send({ token, password });
const login = (password, email = LUIS) => cliente('post', '/cuidador/login').send({ email, password });
const personas = cookie => request(app).get('/cuidador/personas').set('Cookie', cookie ?? '');
const tokenDelCorreo = () => /\/cuidador\/entrar#([0-9a-f]{64})"/.exec(correos.at(-1).html)[1];

// Con permiso, pide el enlace y entra. Devuelve la cookie
async function iniciarSesion() {
    usuario.cuidador_panel_desde = new Date();
    await pedir();
    return (await entrar(tokenDelCorreo())).headers['set-cookie'][0].split(';')[0];
}

test('ver los resultados es un permiso aparte, que se da y se quita', async () => {
    assert.equal((await perfil({})).body.cuidador_permite_panel, false);
    assert.equal((await perfil({ permite_panel: 'sí' })).status, 400);
    assert.equal(cuidadorPuedeVer(usuario), false);

    assert.equal((await perfil({ permite_panel: true })).body.cuidador_permite_panel, true);
    assert.equal(cuidadorPuedeVer(usuario), true);
    assert.equal(correos.length, 1);
    assert.equal(correos[0].to, LUIS);

    // Guardar otra vez no repite el correo ni cambia la fecha del permiso
    const desde = usuario.cuidador_panel_desde;
    await perfil({ permite_panel: true });
    await perfil({});
    assert.equal(usuario.cuidador_panel_desde, desde);
    assert.equal(correos.length, 1);

    await perfil({ permite_panel: false });
    assert.equal(cuidadorPuedeVer(usuario), false);
    assert.equal(correos.length, 1);
});

test('el permiso no pasa al cuidador siguiente ni vale sin que él acepte', async () => {
    await perfil({ permite_panel: true });
    await perfil({ email: 'ana@ejemplo.com', autoriza: true });
    assert.equal(usuario.cuidador_panel_desde, null);

    await perfil({ autoriza: true, permite_panel: true });
    assert.ok(usuario.cuidador_panel_desde);
    assert.equal(cuidadorPuedeVer(usuario), false);
    await perfil({ nombre: '', email: '' });
    assert.equal(usuario.cuidador_panel_desde, null);
});

test('pedir el enlace responde lo mismo con y sin permiso, y como mucho tres por hora', async () => {
    const sin = await pedir();
    assert.equal(correos.length, 0);
    usuario.cuidador_panel_desde = new Date();
    const con = await pedir(' LUIS@ejemplo.com ');
    assert.deepEqual([sin.status, sin.body], [con.status, con.body]);
    assert.equal(correos.length, 1);
    // El enlace no se guarda tal cual ni se nombra a la persona
    assert.equal(accesos[0].huella, calcularHuella(tokenDelCorreo()));
    assert.doesNotMatch(correos[0].html, /Carmen/);

    for (let i = 0; i < 3; i++) await pedir();
    assert.equal(correos.length, 3);
    assert.equal((await pedir('no-es-un-correo')).status, 400);
});

test('el enlace sirve una vez y abre una sesión de 30 días', async () => {
    usuario.cuidador_panel_desde = new Date();
    await pedir();
    const token = tokenDelCorreo();
    const res = await entrar(token);
    assert.equal(res.status, 204);
    assert.match(res.headers['set-cookie'][0], /^stimulapp_cuidador=[0-9a-f]{64}; Max-Age=2592000;.*HttpOnly; SameSite=Strict/);
    assert.equal((await entrar(token)).body.codigo, 'ENLACE_NO_VALIDO');

    const lista = await personas(res.headers['set-cookie'][0].split(';')[0]);
    assert.deepEqual(lista.body, { registrado: false, con_lista: false, personas: [{ id: 7, nombre: 'Carmen Prueba', ultima_partida: '2026-12-30T10:00:00.000Z', gestionada: false }] });
    assert.equal(lista.headers['cache-control'], 'no-store');
});

test('no se entra con un enlace caducado, inventado ni con el de los correos', async () => {
    usuario.cuidador_panel_desde = new Date();
    await pedir();
    accesos[0].expira_en = new Date(Date.now() - 1000);
    for (const malo of [tokenDelCorreo(), 'a'.repeat(64), `7.${'a'.repeat(43)}`, undefined, { $ne: 1 }])
        assert.equal((await entrar(malo)).status, 400);
    assert.equal((await personas()).status, 401);
    // Un enlace sin usar no vale como sesión
    await pedir();
    assert.equal((await personas(`stimulapp_cuidador=${tokenDelCorreo()}`)).status, 401);
});

test('deja de ver a la persona en cuanto pierde el permiso o la cuenta se cierra', async () => {
    const cookie = await iniciarSesion();
    assert.equal((await personas(cookie)).body.personas.length, 1);
    for (const cambio of [{ cuidador_panel_desde: null }, { cuidador_rechazado_en: new Date() }, { activo: false }, { email_cuidador: 'ana@ejemplo.com' }]) {
        const antes = { ...usuario };
        Object.assign(usuario, cambio);
        assert.deepEqual((await personas(cookie)).body.personas, [], Object.keys(cambio)[0]);
        Object.assign(usuario, antes);
    }
});

test('salir cierra la sesión en ese dispositivo', async () => {
    const cookie = await iniciarSesion();
    const res = await request(app).post('/cuidador/salir').set('Cookie', cookie);
    assert.equal(res.status, 204);
    assert.match(res.headers['set-cookie'][0], /^stimulapp_cuidador=;/);
    assert.equal((await personas(cookie)).status, 401);
});

test('la sesión se alarga cada vez que entra', async () => {
    const cookie = await iniciarSesion();
    const sesion = accesos.find(a => a.tipo === 'sesion');
    sesion.expira_en = new Date(Date.now() + 60 * 1000);
    const res = await personas(cookie);
    assert.match(res.headers['set-cookie'][0], new RegExp(`^${cookie}; Max-Age=2592000`));
    assert.ok(sesion.expira_en - Date.now() > 29 * 24 * 60 * 60 * 1000);
});

test('puede crear una contraseña desde el enlace y entrar con ella', async () => {
    const otroDispositivo = await iniciarSesion();
    await pedir();
    const token = tokenDelCorreo();
    // Una contraseña que no vale no gasta el enlace
    for (const mala of ['corta', '', null, { $ne: 1 }]) assert.equal((await entrar(token, mala)).status, 400);
    assert.equal((await login('clave-larga-1')).status, 401);

    assert.equal((await entrar(token, 'clave-larga-1')).status, 204);
    assert.doesNotMatch(JSON.stringify(cuentas), /clave-larga-1/);
    // Los demás dispositivos tienen que volver a entrar
    assert.equal((await personas(otroDispositivo)).status, 401);

    const res = await login('clave-larga-1', ' LUIS@ejemplo.com ');
    assert.equal(res.status, 204);
    assert.equal((await personas(res.headers['set-cookie'][0].split(';')[0])).body.personas.length, 1);
    assert.equal((await login('otra-clave-1')).status, 401);
    assert.equal((await login('clave-larga-1', 'ana@ejemplo.com')).status, 401);
    assert.equal((await login({ $ne: 1 })).status, 400);
});

test('con contraseña tampoco ve a quien le ha quitado el permiso', async () => {
    await iniciarSesion();
    await pedir();
    await entrar(tokenDelCorreo(), 'clave-larga-1');
    usuario.cuidador_panel_desde = null;
    const res = await login('clave-larga-1');
    assert.deepEqual((await personas(res.headers['set-cookie'][0].split(';')[0])).body.personas, []);
});

test('al aceptar por primera vez entra sin pedir otro enlace; después, el enlace del correo ya no abre nada', async () => {
    const token = tokenCuidador(usuario);
    const responder = acepta => cliente('post', '/cuidador/responder').send({ token, acepta });
    const enlace = () => cliente('post', '/cuidador/enlace').send({ token });
    Object.assign(usuario, { cuidador_aceptado_en: null, cuidador_panel_desde: new Date() });
    assert.equal((await enlace()).status, 403);

    const cookie = (await responder(true)).headers['set-cookie'][0].split(';')[0];
    assert.equal((await personas(cookie)).body.personas[0].nombre, 'Carmen Prueba');

    for (const acepta of [true, false, true]) assert.equal((await responder(acepta)).headers['set-cookie'], undefined);

    // Pide el enlace de un solo uso sin escribir el correo, que no se le enseña
    const respuesta = await enlace();
    assert.deepEqual([respuesta.status, respuesta.text, correos.at(-1).to], [204, '', LUIS]);
    assert.equal((await entrar(tokenDelCorreo())).status, 204);
    // Como mucho, tres sin usar por hora
    for (let i = 0; i < 3; i++) assert.equal((await enlace()).status, 204);
    assert.equal((await enlace()).status, 429);
});

test('sin permiso para ver los resultados, aceptar no abre ninguna sesión', async () => {
    usuario.cuidador_aceptado_en = null;
    const respuesta = await cliente('post', '/cuidador/responder').send({ token: tokenCuidador(usuario), acepta: true });
    assert.equal(respuesta.body.estado, 'aceptado');
    assert.equal(respuesta.headers['set-cookie'], undefined);
    assert.equal(accesos.length, 0);
});

test('ve los resultados solo de quien le da permiso', async () => {
    const cookie = await iniciarSesion();
    const ver = (id, galleta = cookie) => cliente('get', `/cuidador/personas/${id}`).set('Cookie', galleta);
    mock.method(Juego, 'findAll', async () => [{ id_juego: 4, nombre: 'La compra' }]);
    const partidas = mock.method(Partida, 'findAll', async () => [{ juego_id: 4, nivel: 'facil', puntuacion: 40, fecha: new Date() }]);

    const { body, headers } = await ver(7);
    assert.equal(body.nombre, 'Carmen Prueba');
    assert.equal(body.con_lista, false);
    assert.equal(body.juegos[0].partidas[0].puntuacion, 40);
    assert.equal(headers['cache-control'], 'no-store');
    assert.deepEqual(partidas.mock.calls[0].arguments[0].where, { usuario_id: 7 });
    // Nada del perfil
    assert.doesNotMatch(JSON.stringify(body), /email|nacimiento|password/);

    for (const otro of ['8', 'abc', '7 or 1=1']) assert.equal((await ver(encodeURIComponent(otro))).status, 404);
    assert.equal((await ver(7, '')).status, 401);
    usuario.cuidador_panel_desde = null;
    assert.equal((await ver(7)).status, 404);
    assert.equal(partidas.mock.callCount(), 1);
});

test('dice cuándo jugó por última vez con palabras sencillas', async () => {
    const { haceCuanto } = await import('../../frontend/src/utils/fechas.js');
    const ahora = new Date(2027, 0, 2, 0, 30);
    assert.equal(haceCuanto(new Date(2027, 0, 2, 0, 10), ahora), 'hoy');
    assert.equal(haceCuanto(new Date(2027, 0, 1, 23, 50), ahora), 'ayer');
    assert.equal(haceCuanto(new Date(2026, 11, 28), ahora), 'hace 5 días');
    assert.equal(haceCuanto(new Date(2026, 11, 3), ahora), 'el 3 de diciembre de 2026');
});
