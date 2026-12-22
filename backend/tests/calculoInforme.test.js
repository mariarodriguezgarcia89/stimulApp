// Tests de los cálculos del informe mensual (sin BD)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calcularDatosBase, porcentajeAciertos } = require('../services/calculoInforme');

const MEMORY = 3;
const partidas = (nivel, puntuaciones) => puntuaciones.map(puntuacion => ({ juego_id: MEMORY, nivel, puntuacion }));
const historico = (nivel, media, total = 10) => ({ juego_id: MEMORY, nivel, media, total });
const comparar = (delMes, anteriores) => calcularDatosBase(delMes, anteriores).comparacionPorJuego[MEMORY];

test('compara con las partidas anteriores del mismo nivel', () => {
    assert.deepEqual(comparar(partidas('dificil', [40, 40, 40]), [historico('dificil', 80)]),
        { actual: 40, historico: 80, porcentaje: 50 });
});

test('bajar de difícil a fácil jugando perfecto no cuenta como un descenso', () => {
    // 40 es el máximo en fácil y 80 en difícil: sin histórico en fácil no hay comparación
    assert.deepEqual(comparar(partidas('facil', [40, 40, 40]), [historico('dificil', 80)]),
        { actual: 40, historico: null, porcentaje: null });
});

test('con los dos niveles, cambiar el reparto no altera el resultado si se rinde igual', () => {
    const delMes = [...partidas('facil', [40, 40, 40, 40, 40, 40]), ...partidas('dificil', [80, 80, 80])];
    const { porcentaje } = comparar(delMes, [historico('facil', 40, 5), historico('dificil', 80, 50)]);
    assert.equal(porcentaje, 100);
});

test('un nivel sin partidas suficientes no entra en la comparación', () => {
    const delMes = [...partidas('facil', [40, 40, 40]), ...partidas('dificil', [0, 0])];
    assert.deepEqual(comparar(delMes, [historico('facil', 40), historico('dificil', 80)]),
        { actual: 40, historico: 40, porcentaje: 100 });
});

test('pide 3 partidas este mes y 5 anteriores', () => {
    assert.equal(comparar(partidas('facil', [10, 10]), [historico('facil', 40)]).porcentaje, null);
    assert.equal(comparar(partidas('facil', [10, 10, 10]), [historico('facil', 40, 4)]).porcentaje, null);
    assert.equal(comparar(partidas('facil', [10, 10, 10]), [historico('facil', 40, 5)]).porcentaje, 25);
});

test('una media histórica de 0 no provoca una división entre cero', () => {
    assert.equal(comparar(partidas('facil', [10, 10, 10]), [historico('facil', 0)]).porcentaje, null);
});

test('una partida perfecta es el 100 % de aciertos en los dos niveles', () => {
    assert.equal(porcentajeAciertos({ juego_id: MEMORY, nivel: 'facil', puntuacion: 40 }), 100);
    assert.equal(porcentajeAciertos({ juego_id: MEMORY, nivel: 'dificil', puntuacion: 80 }), 100);
});
