// Tests de la sesión de hoy y de la racha de días seguidos
const { test, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'secreto-de-prueba';
const jwt = require('jsonwebtoken');
const request = require('supertest');

const app = require('../app');
const { sequelize, Usuario, Partida, Juego, Estadistica } = require('../models');
const { calcularRacha, elegirJuegos, resumirSesion } = require('../services/sesionService');
const { VERSION_PRIVACIDAD } = require('../config/privacidad');

after(() => sequelize.close());
beforeEach(() => mock.restoreAll());

const JUEGOS = [{ id_juego: 1 }, { id_juego: 2 }, { id_juego: 3 }];

test('la racha cuenta días seguidos y sigue viva si se jugó ayer', () => {
    const fechas = ['2026-05-01T10:00Z', '2026-05-02T10:00Z', '2026-05-02T18:00Z', '2026-05-03T10:00Z', '2026-05-06T10:00Z', '2026-05-07T10:00Z'];
    assert.deepEqual(calcularRacha(fechas, new Date('2026-05-08T10:00Z')), { actual: 2, record: 3, ultima_partida: '2026-05-07' });
    assert.equal(calcularRacha(fechas, new Date('2026-05-09T10:00Z')).actual, 0);
    assert.deepEqual(calcularRacha([]), { actual: 0, record: 0, ultima_partida: null });
});

test('el día cambia a medianoche en España, no en UTC', () => {
    // 00:30 del 11 de mayo en España = 22:30 UTC del día 10
    const deMadrugada = '2026-05-10T22:30Z';
    assert.equal(calcularRacha([deMadrugada], new Date('2026-05-11T09:00Z')).ultima_partida, '2026-05-11');
    const { juegos } = resumirSesion(JUEGOS, [{ juego_id: 1, nivel: 'facil', fecha: deMadrugada }], { ahora: new Date('2026-05-11T09:00Z') });
    assert.equal(juegos[0].hecho, true);
});

test('el cambio de hora no corta la racha', () => {
    for (const [mes, dias] of [['10', [24, 25, 26, 27]], ['03', [28, 29, 30, 31]]]) {
        const fechas = dias.map(d => `2026-${mes}-${d}T11:00Z`);
        assert.equal(calcularRacha(fechas, new Date(fechas.at(-1))).actual, 4, mes);
    }
});

test('la sesión usa el último nivel de cada juego y solo marca lo jugado hoy', () => {
    const partidas = [
        { juego_id: 1, nivel: 'dificil', fecha: '2026-05-11T08:00Z' },
        { juego_id: 3, nivel: 'dificil', fecha: '2026-05-10T09:00Z' },
        { juego_id: 1, nivel: 'facil', fecha: '2026-05-10T08:00Z' }
    ];
    assert.deepEqual(resumirSesion(JUEGOS, partidas, { ahora: new Date('2026-05-11T09:00Z') }), {
        juegos: [
            { juego_id: 1, nivel: 'dificil', hecho: true },
            { juego_id: 3, nivel: 'dificil', hecho: false },
            { juego_id: 2, nivel: 'facil', hecho: false }
        ],
        primeraVez: false,
        racha: 2
    });
    assert.equal(resumirSesion(JUEGOS, []).primeraVez, true);
});

test('los juegos rotan: en cinco sesiones sale tres veces cada uno', () => {
    const TODOS = [1, 2, 3, 4, 5];
    const dias = [0, 1, 2, 3, 4].map(n => elegirJuegos(TODOS, n));
    assert.deepEqual(dias, [[1, 3, 4], [2, 5, 1], [3, 4, 2], [5, 1, 3], [4, 2, 5]]);
    assert.deepEqual(elegirJuegos(TODOS, 5), dias[0]);
    // Si se desactiva algún juego, siguen saliendo tres distintos
    for (let n = 0; n < 8; n++) assert.equal(new Set(elegirJuegos([1, 2, 4, 5], n)).size, 3);
    assert.deepEqual(elegirJuegos([2, 5], 3), [2, 5]);
});

test('la sesión no cambia al ir jugando y avanza al día siguiente, aunque se salten días', () => {
    const activos = [1, 2, 3, 4, 5].map(id_juego => ({ id_juego }));
    const ids = (partidas, ahora) => resumirSesion(activos, partidas, { ahora: new Date(ahora) }).juegos.map(j => j.juego_id);
    const partidas = [];
    assert.deepEqual(ids(partidas, '2026-05-11T08:00Z'), [1, 3, 4]);
    for (const juego_id of [1, 3, 4, 5]) {
        partidas.unshift({ juego_id, nivel: 'facil', fecha: '2026-05-11T09:00Z' });
        assert.deepEqual(ids(partidas, '2026-05-11T10:00Z'), [1, 3, 4]);
    }
    assert.deepEqual(ids(partidas, '2026-05-16T10:00Z'), [2, 5, 1]);
});

test('GET /partidas/sesion-hoy pide solo los juegos activos y las partidas de quien pregunta', async () => {
    mock.method(Usuario, 'findByPk', async () => ({ id_usuario: 7, activo: true, privacidad_version: VERSION_PRIVACIDAD }));
    const juegos = mock.method(Juego, 'findAll', async () => JUEGOS);
    const partidas = mock.method(Partida, 'findAll', async () => [{ juego_id: 2, nivel: 'dificil', fecha: new Date() }]);
    const estadisticas = mock.method(Estadistica, 'findAll', async () => [{ juego_id: 1, nivel_elegido: 'dificil' }, { juego_id: 2, nivel_elegido: null }]);

    const res = await request(app).get('/partidas/sesion-hoy')
        .set('Authorization', `Bearer ${jwt.sign({ id: 7 }, process.env.JWT_SECRET)}`);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body.juegos.map(j => j.hecho), [false, false, true]);
    // El refrán, en el nivel que ha elegido; el intruso, en el último que usó
    assert.deepEqual(res.body.juegos.map(j => j.nivel), ['dificil', 'facil', 'dificil']);
    assert.deepEqual(estadisticas.mock.calls[0].arguments[0].where, { usuario_id: 7 });
    assert.equal(res.body.racha, 1);
    assert.deepEqual(juegos.mock.calls[0].arguments[0].where, { activo: true });
    assert.deepEqual(partidas.mock.calls[0].arguments[0].where, { usuario_id: 7 });
    assert.equal((await request(app).get('/partidas/sesion-hoy')).status, 401);
});
