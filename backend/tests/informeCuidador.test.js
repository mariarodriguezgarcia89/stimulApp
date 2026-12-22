// Tests del texto del informe del cuidador: no debe afirmar nada que las puntuaciones no digan
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { generarHTMLCuidador } = require('../services/informeService');
const { sequelize } = require('../models');

after(() => sequelize.close());

const usuario = { nombre: 'Sergio', apellidos: 'González' };

// Informe con una partida por juego, todas con la misma puntuación y la misma media histórica
function informe(puntuacion, media) {
    const partidas = [1, 2, 3].map(juego_id => ({ juego_id, puntuacion, fecha: new Date() }));
    return generarHTMLCuidador(usuario, partidas, { 1: media, 2: media, 3: media }, 1);
}

const veces = (html, texto) => html.split(texto).length - 1;

test('por encima de la media: dice que la supera', () => {
    assert.equal(veces(informe(120, 100), 'supera su media histórica en un 20%'), 3);
});

test('buen rendimiento pero por debajo de la media: no dice que la supera', () => {
    const html = informe(87, 100);
    assert.equal(veces(html, 'se sitúa un 13% por debajo de su media histórica'), 3);
    assert.ok(!html.includes('supera'));
});

test('igual que la media: ni la supera ni queda por debajo', () => {
    const html = informe(100, 100);
    assert.equal(veces(html, 'está al nivel de su media histórica'), 3);
    assert.ok(!html.includes('supera'));
});

test('sin media histórica no se inventa una comparación', () => {
    assert.equal(veces(informe(100, 0), 'todavía no tiene una media histórica'), 3);
});

test('ningún nivel usa lenguaje clínico y siempre avisa de que es orientativo', () => {
    for (const puntuacion of [120, 87, 60, 20]) {
        const html = informe(puntuacion, 100);
        assert.doesNotMatch(html, /clínic|deterioro|acompañándola/i);
        assert.ok(html.includes('no es un diagnóstico'));
    }
});
