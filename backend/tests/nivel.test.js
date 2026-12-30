// Tests de la sugerencia de cambiar de nivel. La BD se simula
const { test, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'secreto-de-prueba';
const jwt = require('jsonwebtoken');
const request = require('supertest');

const app = require('../app');
const { sequelize, Usuario, Partida, Estadistica } = require('../models');
const { sugerirNivel } = require('../services/nivelService');
const { VERSION_PRIVACIDAD } = require('../config/privacidad');

after(() => sequelize.close());

const sugerir = (juegoId, nivel, puntos, extra = {}) =>
    sugerirNivel({ juegoId, ultimas: puntos.map(puntuacion => ({ nivel, puntuacion })), totalPartidas: puntos.length, partidasAlSugerir: null, ...extra });

test('propone Avanzado a partir del 80 % y Normal por debajo del 40 %', () => {
    assert.equal(sugerir(4, 'facil', [40, 50, 40]), 'dificil');
    assert.equal(sugerir(4, 'facil', [40, 40, 40]), 'dificil');
    assert.equal(sugerir(4, 'facil', [30, 40, 30]), null);
    assert.equal(sugerir(1, 'dificil', [40, 40, 40]), null);
    assert.equal(sugerir(1, 'dificil', [40, 30, 40]), 'facil');
});

test('en Normal nunca propone bajar ni en Avanzado subir', () => {
    assert.equal(sugerir(4, 'facil', [0, 0, 0]), null);
    assert.equal(sugerir(4, 'dificil', [50, 50, 50]), null);
});

test('Memory tiene sus propios cortes', () => {
    assert.equal(sugerir(3, 'facil', [24, 24, 24]), 'dificil');
    assert.equal(sugerir(3, 'facil', [23, 24, 23]), null);
    assert.equal(sugerir(3, 'dificil', [20, 20, 20]), null);
    assert.equal(sugerir(3, 'dificil', [19, 20, 19]), 'facil');
});

test('necesita tres partidas seguidas en el mismo nivel', () => {
    assert.equal(sugerir(4, 'facil', [50, 50]), null);
    const mezcladas = [['facil', 50], ['dificil', 10], ['facil', 50], ['facil', 50]].map(([nivel, puntuacion]) => ({ nivel, puntuacion }));
    assert.equal(sugerirNivel({ juegoId: 4, ultimas: mezcladas, totalPartidas: 4, partidasAlSugerir: null }), null);
});

test('no insiste hasta cinco partidas después', () => {
    const conPregunta = totalPartidas => sugerir(4, 'facil', [50, 50, 50], { totalPartidas, partidasAlSugerir: 10 });
    assert.equal(conPregunta(14), null);
    assert.equal(conPregunta(15), 'dificil');
});

// ── Rutas ──

let estadistica;

beforeEach(() => {
    mock.restoreAll();
    estadistica = { mejor_puntuacion: 50, puntuacion_media: '50.00', total_partidas: 2, nivel_elegido: 'dificil', partidas_al_sugerir: null };
    estadistica.update = async cambios => Object.assign(estadistica, cambios);
    mock.method(Usuario, 'findByPk', async () => ({ id_usuario: 7, activo: true, privacidad_version: VERSION_PRIVACIDAD }));
    mock.method(sequelize, 'transaction', async accion => accion({ LOCK: { UPDATE: 'UPDATE' } }));
    mock.method(Estadistica, 'findOrCreate', async () => [estadistica, false]);
    mock.method(Partida, 'create', async datos => ({ ...datos, toJSON: () => datos }));
    mock.method(Partida, 'findAll', async () => Array(3).fill({ nivel: 'facil', puntuacion: 50 }));
});

const api = (metodo, ruta, datos) => request(app)[metodo](ruta)
    .set('Authorization', `Bearer ${jwt.sign({ id: 7 }, process.env.JWT_SECRET)}`).send(datos);
const PARTIDA = { juego_id: 4, puntuacion: 50, duracion_segundos: 90, nivel: 'facil', completada: true };

test('al guardar la partida llega la sugerencia, una sola vez', async () => {
    const res = await api('post', '/partidas/nueva-partida', PARTIDA);
    assert.equal(res.status, 200);
    assert.equal(res.body.sugerencia, 'dificil');
    assert.equal(res.body.puntuacion, 50);
    assert.equal(estadistica.partidas_al_sugerir, 3);
    // Lo último que se juega manda sobre lo elegido antes
    assert.equal(estadistica.nivel_elegido, null);

    assert.equal((await api('post', '/partidas/nueva-partida', PARTIDA)).body.sugerencia, null);
});

test('aceptar guarda el nivel de ese juego y de esa persona', async () => {
    estadistica.nivel_elegido = null;
    const buscar = mock.method(Estadistica, 'findOne', async ({ where }) => (where.juego_id === 4 ? estadistica : null));
    assert.equal((await api('put', '/partidas/nivel', { juego_id: 4, nivel: 'dificil' })).status, 200);
    assert.deepEqual(buscar.mock.calls[0].arguments[0].where, { usuario_id: 7, juego_id: 4 });
    assert.equal(estadistica.nivel_elegido, 'dificil');

    // Un juego al que no ha jugado, y datos que no valen
    assert.equal((await api('put', '/partidas/nivel', { juego_id: 5, nivel: 'dificil' })).status, 404);
    for (const datos of [{ juego_id: 4, nivel: 'experto' }, { juego_id: 99, nivel: 'facil' }, { juego_id: '4', nivel: 'facil' }, {}])
        assert.equal((await api('put', '/partidas/nivel', datos)).status, 400);
    assert.equal((await request(app).put('/partidas/nivel').send({ juego_id: 4, nivel: 'facil' })).status, 401);
});
