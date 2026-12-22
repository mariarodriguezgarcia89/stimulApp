// Tests del criterio común de rendimiento (sin BD)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { compararRendimiento } = require('../services/criterioRendimiento');

const partidas = (nivel, puntuaciones) => puntuaciones.map(puntuacion => ({ nivel, puntuacion }));
const repetir = (puntuacion, veces) => Array(veces).fill(puntuacion);

// Media 80 y DT 10,69 (cuatro partidas de 70 y cuatro de 90)
const HABITUAL = partidas('facil', [70, 90, 70, 90, 70, 90, 70, 90]);
const nivelCon = puntuacion => compararRendimiento(partidas('facil', repetir(puntuacion, 3)), HABITUAL).nivel;

test('clasifica según cuánto varía la propia persona', () => {
    assert.equal(nivelCon(95), 'por-encima');            // +1,4 DT
    assert.equal(nivelCon(80), 'habitual');
    assert.equal(nivelCon(70), 'habitual');              // -0,9 DT
    assert.equal(nivelCon(60), 'algo-por-debajo');       // -1,9 DT
    assert.equal(nivelCon(50), 'bastante-por-debajo');   // -2,8 DT
});

test('la misma bajada pesa menos en quien varía mucho', () => {
    const irregular = partidas('facil', [50, 100, 60, 100, 50, 100, 80, 100]);   // media 80, DT 23,3
    assert.equal(compararRendimiento(partidas('facil', [60, 60, 60]), irregular).nivel, 'habitual');
});

test('a quien siempre saca lo mismo, un solo fallo no le cuenta como bajada', () => {
    const constante = partidas('facil', repetir(100, 8));
    assert.equal(compararRendimiento(partidas('facil', [90, 90, 90]), constante).nivel, 'habitual');
    assert.equal(compararRendimiento(partidas('facil', [80, 80, 80]), constante).nivel, 'algo-por-debajo');
    assert.equal(compararRendimiento(partidas('facil', [70, 70, 70]), constante).nivel, 'bastante-por-debajo');
});

test('cambiar de nivel sin partidas anteriores en él no se valora', () => {
    // Memory: 40 es el máximo en fácil y 80 en difícil
    const resultado = compararRendimiento(partidas('facil', [40, 40, 40]), partidas('dificil', repetir(80, 10)));
    assert.deepEqual(resultado, { actual: 40, historico: null, porcentaje: null, diferenciaDT: null, nivel: 'sin-datos' });
});

test('con los dos niveles, cambiar el reparto no altera el resultado si se rinde igual', () => {
    const recientes = [...partidas('facil', repetir(40, 6)), ...partidas('dificil', repetir(80, 3))];
    const anteriores = [...partidas('facil', repetir(40, 8)), ...partidas('dificil', repetir(80, 50))];
    const { porcentaje, nivel } = compararRendimiento(recientes, anteriores);
    assert.equal(porcentaje, 100);
    assert.equal(nivel, 'habitual');
});

test('un nivel sin partidas suficientes no entra en la comparación', () => {
    const recientes = [...partidas('facil', repetir(40, 3)), ...partidas('dificil', [0, 0])];
    const anteriores = [...partidas('facil', repetir(40, 8)), ...partidas('dificil', repetir(80, 8))];
    assert.equal(compararRendimiento(recientes, anteriores).porcentaje, 100);
});

test('pide 3 partidas recientes y 8 anteriores', () => {
    const nivel = (n, m) => compararRendimiento(partidas('facil', repetir(10, n)), partidas('facil', repetir(40, m))).nivel;
    assert.equal(nivel(2, 8), 'sin-datos');
    assert.equal(nivel(3, 7), 'sin-datos');
    assert.equal(nivel(3, 8), 'bastante-por-debajo');
});

test('una media anterior de 0 o no tener partidas no rompe el cálculo', () => {
    assert.equal(compararRendimiento(partidas('facil', [10, 10, 10]), partidas('facil', repetir(0, 8))).nivel, 'sin-datos');
    assert.equal(compararRendimiento([], HABITUAL).nivel, 'sin-datos');
});
