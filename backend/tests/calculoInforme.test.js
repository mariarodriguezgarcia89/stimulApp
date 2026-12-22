// Tests de los cálculos del informe mensual (sin BD)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calcularDatosBase, porcentajeAciertos } = require('../services/calculoInforme');

const REFRAN = 1;
const MEMORY = 3;
const AHORA = new Date('2026-06-01T00:00:00Z');

// n partidas de Refranes jugadas hace los días indicados
const partidas = (n, puntuacion, hace) => Array(n).fill({
    juego_id: REFRAN, nivel: 'facil', puntuacion, fecha: new Date(AHORA.getTime() - hace * 24 * 60 * 60 * 1000)
});
const nivel = (delMes, anteriores) =>
    calcularDatosBase(delMes, anteriores, AHORA).comparacionPorJuego[REFRAN].nivel;

test('un solo mes muy bajo no requiere atención', () => {
    assert.equal(nivel(partidas(3, 40, 10), [...partidas(8, 80, 90), ...partidas(3, 80, 45)]), 'bastante-por-debajo');
});

test('dos meses seguidos muy bajos sí requieren atención', () => {
    const anteriores = [...partidas(8, 80, 90), ...partidas(3, 40, 45)];
    const { comparacionPorJuego } = calcularDatosBase(partidas(3, 40, 10), anteriores, AHORA);
    // La referencia es 80: el mes malo anterior no la rebaja
    assert.equal(comparacionPorJuego[REFRAN].nivel, 'requiere-atencion');
    assert.equal(comparacionPorJuego[REFRAN].historico, 80);
});

test('si se recupera tras un mes malo, no requiere atención', () => {
    assert.equal(nivel(partidas(3, 80, 10), [...partidas(8, 80, 90), ...partidas(3, 40, 45)]), 'habitual');
});

test('una partida perfecta es el 100 % de aciertos en los dos niveles', () => {
    assert.equal(porcentajeAciertos({ juego_id: MEMORY, nivel: 'facil', puntuacion: 40 }), 100);
    assert.equal(porcentajeAciertos({ juego_id: MEMORY, nivel: 'dificil', puntuacion: 80 }), 100);
});
