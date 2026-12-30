// Tests del cuidador que lleva la aplicación de otra persona. La BD y los correos se simulan
const { test, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const { Op } = require('sequelize');

process.env.JWT_SECRET = 'secreto-de-prueba';
const jwt = require('jsonwebtoken');
const request = require('supertest');

const app = require('../app');
const { sequelize, Usuario, Partida, Estadistica, Juego, AccesoCuidador, Cuidador, SesionRecordada } = require('../models');
const { transporter } = require('../services/emailService');
const { VERSION_PRIVACIDAD } = require('../config/privacidad');

app.set('trust proxy', 1);
let ip = 0;
const pedir = (metodo, ruta, cuerpo, cookie = '') =>
    request(app)[metodo](ruta).set('X-Forwarded-For', `10.0.1.${ip}`).set('Cookie', cookie).send(cuerpo);

after(() => sequelize.close());

const ANA = 'ana@ejemplo.com';
const CARMEN = { nombre: ' Carmen ', anio: 1944, permiso_de: 'persona', recibe_correos: true };
let usuarios, cuidadores, accesos, correos;

const cumple = (fila, where) => {
    const alternativas = where[Op.or];
    if (alternativas) return alternativas.some(w => cumple(fila, w));
    return Object.entries(where).every(([campo, valor]) => {
        const actual = fila[campo] ?? null;
        if (valor === null || typeof valor !== 'object') return actual === valor;
        if (Op.gt in valor) return actual > valor[Op.gt];
        if (Op.in in valor) return valor[Op.in].includes(actual);
        return actual !== null; // Op.ne: null
    });
};

beforeEach(() => {
    mock.restoreAll();
    ip++;
    [usuarios, cuidadores, accesos, correos] = [[], [], [], []];
    let id = 0;
    const nueva = (tabla, clave, datos) => {
        const fila = { [clave]: ++id, createdAt: new Date(), ...datos, update: async cambios => Object.assign(fila, cambios) };
        tabla.push(fila);
        return fila;
    };
    const simular = (Modelo, tabla, clave) => {
        mock.method(Modelo, 'create', async datos => nueva(tabla(), clave, datos));
        mock.method(Modelo, 'count', async ({ where }) => tabla().filter(f => cumple(f, where)).length);
        mock.method(Modelo, 'findOne', async ({ where }) => tabla().find(f => cumple(f, where)) ?? null);
        mock.method(Modelo, 'findAll', async ({ where }) => tabla().filter(f => cumple(f, where)));
    };
    simular(Usuario, () => usuarios, 'id_usuario');
    simular(Cuidador, () => cuidadores, 'id_cuidador');
    simular(AccesoCuidador, () => accesos, 'id_acceso');
    const crear = Usuario.create;
    mock.method(Usuario, 'create', datos => crear({ activo: true, ...datos }));
    mock.method(Usuario, 'findByPk', async clave => usuarios.find(u => u.id_usuario === clave) ?? null);
    mock.method(Usuario, 'update', async (cambios, { where }) => {
        const filas = usuarios.filter(f => cumple(f, where));
        filas.forEach(f => Object.assign(f, cambios));
        return [filas.length];
    });
    mock.method(Cuidador, 'upsert', async datos => {
        const fila = cuidadores.find(c => c.email === datos.email);
        if (fila) Object.assign(fila, datos);
        else nueva(cuidadores, 'id_cuidador', datos);
    });
    mock.method(AccesoCuidador, 'destroy', async ({ where }) => {
        const antes = accesos.length;
        accesos = accesos.filter(a => !cumple(a, where));
        return antes - accesos.length;
    });
    for (const Modelo of [Partida, Estadistica, SesionRecordada, Juego]) mock.method(Modelo, 'findAll', async () => []);
    mock.method(SesionRecordada, 'destroy', async () => 0);
    mock.method(transporter, 'sendMail', async correo => { correos.push(correo); });
});

const registrar = (email = ANA, privacidad_version = VERSION_PRIVACIDAD) => pedir('post', '/cuidador/registro', { email, privacidad_version });
const tokenDelCorreo = () => /\/cuidador\/entrar#([0-9a-f]{64})"/.exec(correos.at(-1).html)[1];
const galleta = res => res.headers['set-cookie'][0].split(';')[0];
async function entrarComo(email = ANA) {
    await registrar(email);
    return galleta(await pedir('post', '/cuidador/entrar', { token: tokenDelCorreo() }));
}
const lista = async cookie => (await pedir('get', '/cuidador/personas', undefined, cookie)).body;

test('el cuidador queda registrado al confirmar el correo, no al pedirlo', async () => {
    assert.equal((await registrar('no-es-un-correo')).status, 400);
    assert.equal((await registrar(ANA, '2020-01-01')).status, 400);
    assert.equal((await registrar(ANA, null)).status, 400);
    assert.equal(correos.length, 0);

    assert.equal((await registrar(' ANA@ejemplo.com ')).status, 200);
    assert.equal(cuidadores.length, 0);
    const cookie = galleta(await pedir('post', '/cuidador/entrar', { token: tokenDelCorreo() }));
    assert.equal(cuidadores[0].email, ANA);
    assert.equal(cuidadores[0].privacidad_version, VERSION_PRIVACIDAD);
    assert.deepEqual(await lista(cookie), { registrado: true, con_lista: true, personas: [] });
});

test('una vez registrado puede pedir el enlace para entrar, y como mucho tres correos por hora en total', async () => {
    const acceso = () => pedir('post', '/cuidador/acceso', { email: ANA });
    await acceso();
    assert.equal(correos.length, 0);
    await entrarComo();
    await acceso();
    assert.match(correos.at(-1).subject, /enlace para entrar/);
    await registrar(); await acceso();
    assert.equal(correos.length, 4);
    assert.equal((await registrar()).status, 200);
    assert.equal(correos.length, 4);
    // Sin contraseña creada, no se entra con ninguna
    assert.equal((await pedir('post', '/cuidador/login', { email: ANA, password: 'clave-larga-1' })).status, 401);
});

test('añade a una persona sin correo ni contraseña, con el permiso apuntado', async () => {
    const cookie = await entrarComo();
    const anadir = datos => pedir('post', '/cuidador/personas', { ...CARMEN, ...datos }, cookie);
    for (const malo of [{ nombre: ' ' }, { nombre: 'a'.repeat(101) }, { anio: 1850 }, { anio: '1944' }, { anio: 2999 }, { permiso_de: undefined }, { permiso_de: 'yo' }, { recibe_correos: undefined }, { recibe_correos: 'no' }])
        assert.equal((await anadir(malo)).status, 400, JSON.stringify(malo));
    assert.equal(usuarios.length, 0);

    // Lo que no se pide no se guarda
    assert.equal((await anadir({ email: 'x@ejemplo.com', activo: false })).status, 201);
    const [{ update, createdAt, privacidad_aceptada_en, ...carmen }] = usuarios;
    assert.deepEqual(carmen, {
        id_usuario: carmen.id_usuario, activo: true, nombre: 'Carmen', apellidos: '', anio_nacimiento: 1944, gestor_email: ANA, permiso_de: 'persona',
        privacidad_version: VERSION_PRIVACIDAD, recibe_informe: true, recibe_recordatorio: false
    });
    assert.deepEqual((await lista(cookie)).personas, [{ id: carmen.id_usuario, nombre: 'Carmen', ultima_partida: null, gestionada: true, anio: 1944, recibe_correos: true, borrado_el: null }]);
    assert.equal((await pedir('get', `/cuidador/personas/${carmen.id_usuario}`, undefined, cookie)).body.nombre, 'Carmen');

    for (let i = 0; i < 9; i++) assert.equal((await anadir({ anio: null })).status, 201);
    assert.match((await anadir()).body.error, /10 personas/);
});

test('quien solo miraba resultados acepta la política al añadir a alguien', async () => {
    const cookie = await entrarComo();
    cuidadores = [];
    assert.equal((await pedir('post', '/cuidador/personas', CARMEN, cookie)).status, 400);
    assert.equal(usuarios.length, 0);
    assert.equal((await pedir('post', '/cuidador/personas', { ...CARMEN, privacidad_version: VERSION_PRIVACIDAD }, cookie)).status, 201);
    assert.equal(cuidadores[0].email, ANA);
});

test('cambia, descarga, borra y recupera a la persona', async () => {
    const cookie = await entrarComo();
    const { id } = (await pedir('post', '/cuidador/personas', CARMEN, cookie)).body;
    const ruta = `/cuidador/personas/${id}`;

    assert.equal((await pedir('put', ruta, { nombre: '' }, cookie)).status, 400);
    assert.equal((await pedir('put', ruta, { nombre: 'Carmela', anio: null, recibe_correos: false, gestor_email: 'x@ejemplo.com', permiso_de: 'representante' }, cookie)).status, 204);
    assert.deepEqual([usuarios[0].nombre, usuarios[0].anio_nacimiento, usuarios[0].gestor_email, usuarios[0].permiso_de, usuarios[0].recibe_informe], ['Carmela', null, ANA, 'persona', false]);

    const datos = await pedir('get', `${ruta}/datos`, undefined, cookie);
    assert.match(datos.headers['content-disposition'], /datos-stimulapp\.html/);
    assert.match(datos.text, /Carmela[\s\S]*Quién lleva tu aplicación[\s\S]*ana@ejemplo\.com[\s\S]*La persona está de acuerdo/);

    const { fecha_borrado } = (await pedir('delete', ruta, undefined, cookie)).body;
    assert.equal((await lista(cookie)).personas[0].borrado_el, fecha_borrado);
    assert.equal((await pedir('get', ruta, undefined, cookie)).status, 404);
    assert.equal((await pedir('post', `${ruta}/recuperar`, undefined, cookie)).status, 204);
    assert.equal((await lista(cookie)).personas[0].borrado_el, null);
});

test('abre los juegos a nombre de la persona, sin acceso al perfil', async () => {
    const cookie = await entrarComo();
    const { id } = (await pedir('post', '/cuidador/personas', CARMEN, cookie)).body;
    const jugar = (cuerpo, galletaDe = cookie) => pedir('post', `/cuidador/personas/${id}/jugar`, cuerpo, galletaDe);
    const { body } = await jugar();
    assert.equal(body.nombre, 'Carmen');
    assert.equal(body.falta_consentimiento, false);
    assert.equal(jwt.verify(body.token, process.env.JWT_SECRET).id, id);

    const comoCarmen = (metodo, ruta, cuerpo) => request(app)[metodo](ruta).set('Authorization', `Bearer ${body.token}`).send(cuerpo);
    assert.equal((await comoCarmen('get', '/partidas/sesion-hoy')).status, 200);
    for (const [metodo, ruta] of [['get', '/usuarios/me'], ['put', '/usuarios/me'], ['delete', '/usuarios/me'], ['get', '/usuarios/me/datos'], ['put', '/usuarios/me/cuidador'], ['post', '/usuarios/me/consentimiento']])
        assert.equal((await comoCarmen(metodo, ruta, { recibe_informe: true })).status, 403, `${metodo} ${ruta}`);
    assert.equal(usuarios[0].activo, true);

    assert.equal((await jugar({}, '')).status, 401);
    // Al borrarla no se puede seguir jugando
    await pedir('delete', `/cuidador/personas/${id}`, undefined, cookie);
    assert.equal((await jugar()).status, 404);
    assert.equal((await comoCarmen('get', '/partidas/sesion-hoy')).status, 401);
});

test('si sus resultados bajan mucho, avisa al cuidador que le lleva la aplicación, si quiere', async () => {
    const cookie = await entrarComo();
    const { id } = (await pedir('post', '/cuidador/personas', CARMEN, cookie)).body;
    const { token } = (await pedir('post', `/cuidador/personas/${id}/jugar`, undefined, cookie)).body;
    const estadistica = { puntuacion_media: 30, total_partidas: 20, mejor_puntuacion: 40, update: async cambios => Object.assign(estadistica, cambios) };
    mock.method(sequelize, 'transaction', accion => accion({ LOCK: {} }));
    mock.method(Partida, 'create', async datos => ({ toJSON: () => datos }));
    mock.method(Partida, 'findAll', async () => [0, 0, 0, ...Array(10).fill([40, 30]).flat()].map(puntuacion => ({ nivel: 'facil', puntuacion })));
    mock.method(Estadistica, 'findOrCreate', async () => [estadistica, false]);
    mock.method(Juego, 'findByPk', async () => ({ nombre: 'Memory' }));
    const jugarMal = async () => {
        correos = [];
        estadistica.ultima_alerta = null;
        const { status } = await request(app).post('/partidas/nueva-partida').set('Authorization', `Bearer ${token}`)
            .send({ juego_id: 3, puntuacion: 0, duracion_segundos: 60, nivel: 'facil', completada: true });
        assert.equal(status, 200);
        await new Promise(setImmediate);
        return correos;
    };

    const [aviso] = await jugarMal();
    assert.equal(aviso.to, ANA);
    assert.match(aviso.subject, /Carmen ha bajado en Memory/);
    assert.match(aviso.html, /nivel Normal/);
    assert.ok(aviso.html.includes(`/cuidador/personas/${id}/datos`));

    await pedir('put', `/cuidador/personas/${id}`, { ...CARMEN, recibe_correos: false }, cookie);
    assert.deepEqual(await jugarMal(), []);
});

test('si cambia la política de privacidad, la acepta el cuidador antes de seguir jugando', async () => {
    const cookie = await entrarComo();
    const { id } = (await pedir('post', '/cuidador/personas', CARMEN, cookie)).body;
    usuarios[0].privacidad_version = cuidadores[0].privacidad_version = '2020-01-01';
    const jugar = cuerpo => pedir('post', `/cuidador/personas/${id}/jugar`, cuerpo, cookie);
    assert.equal((await jugar()).body.codigo, 'POLITICA_NUEVA');
    assert.equal((await jugar({ privacidad_version: '2020-01-01' })).status, 403);
    assert.equal((await jugar({ privacidad_version: VERSION_PRIVACIDAD })).body.falta_consentimiento, false);
    assert.deepEqual([usuarios[0].privacidad_version, cuidadores[0].privacidad_version], [VERSION_PRIVACIDAD, VERSION_PRIVACIDAD]);
    assert.equal((await jugar()).status, 200);
});

test('no toca a las personas de otro cuidador ni a quien tiene su propia cuenta', async () => {
    const deAna = await entrarComo();
    const { id } = (await pedir('post', '/cuidador/personas', CARMEN, deAna)).body;
    const deLuis = await entrarComo('luis@ejemplo.com');
    // Antonio lleva su cuenta y deja a Luis ver sus resultados
    const antonio = await Usuario.create({
        nombre: 'Antonio', apellidos: 'Prueba', email: 'antonio@ejemplo.com', email_cuidador: 'luis@ejemplo.com',
        cuidador_autorizado_en: new Date(), cuidador_aceptado_en: new Date(), cuidador_rechazado_en: null, cuidador_panel_desde: new Date()
    });
    assert.deepEqual((await lista(deLuis)).personas.map(p => [p.nombre, p.gestionada]), [['Antonio Prueba', false]]);

    for (const ajeno of [id, antonio.id_usuario, 'abc']) {
        for (const [metodo, resto] of [['put', ''], ['delete', ''], ['get', '/datos'], ['post', '/recuperar'], ['post', '/jugar']])
            assert.equal((await pedir(metodo, `/cuidador/personas/${ajeno}${resto}`, CARMEN, deLuis)).status, 404, `${metodo} ${ajeno}${resto}`);
    }
    assert.equal((await pedir('get', `/cuidador/personas/${id}`, undefined, deLuis)).status, 404);
    assert.equal((await pedir('delete', `/cuidador/personas/${id}`)).status, 401);
    assert.deepEqual([usuarios[0].nombre, usuarios[0].activo, antonio.activo], ['Carmen', true, true]);
});
