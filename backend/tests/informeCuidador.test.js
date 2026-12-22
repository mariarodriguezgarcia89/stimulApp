// Tests del texto del informe del cuidador: no debe afirmar nada que las puntuaciones no digan
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { generarHTMLCuidador } = require('../services/informeService');
const { sequelize } = require('../models');

after(() => sequelize.close());

const usuario = { nombre: 'Sergio', apellidos: 'González' };

const DIA = 24 * 60 * 60 * 1000;
const partidas = (n, puntuacion, dias) => [1, 2, 3].flatMap(juego_id =>
    Array(n).fill({ juego_id, nivel: 'facil', puntuacion, fecha: new Date(Date.now() - dias * DIA) }));

// Informe de un mes con tres partidas por juego y ocho anteriores, todas con la misma puntuación.
// media = null: sin partidas anteriores. mesPrevio: puntuación de las tres del mes de antes
function informe(puntuacion, media, mesPrevio = null) {
    const anteriores = media === null ? [] : partidas(8, media, 90);
    if (mesPrevio !== null) anteriores.push(...partidas(3, mesPrevio, 45));
    return generarHTMLCuidador(usuario, partidas(3, puntuacion, 1), anteriores, 1);
}

const veces = (html, texto) => html.split(texto).length - 1;

test('por encima de la media: dice que la supera', () => {
    assert.equal(veces(informe(120, 100), 'supera su media histórica en un 20%'), 3);
});

test('por debajo de la media: no dice que la supera ni que va genial', () => {
    const html = informe(80, 100);
    assert.equal(veces(html, 'se sitúa un 20% por debajo de su media histórica'), 3);
    assert.equal(veces(html, 'Algo por debajo'), 3);
    assert.ok(!html.includes('supera'));
});

test('solo recomienda consultar con un profesional tras dos meses muy bajos', () => {
    assert.ok(!informe(20, 100).includes('equipo médico'));
    assert.equal(veces(informe(20, 100), 'Bastante por debajo'), 3);
    assert.equal(veces(informe(20, 100, 20), 'equipo médico'), 3);
});

test('igual que la media: ni la supera ni queda por debajo', () => {
    const html = informe(100, 100);
    assert.equal(veces(html, 'está al nivel de su media histórica'), 3);
    assert.ok(!html.includes('supera'));
});

test('sin partidas anteriores no valora ni inventa una comparación', () => {
    const html = informe(100, null);
    assert.equal(veces(html, 'Todavía no hay partidas suficientes del mismo nivel'), 3);
    // En los datos del gráfico, null es correcto: Chart.js no dibuja esa barra
    const visible = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
    assert.doesNotMatch(visible, /null|NaN|undefined|línea habitual/);
});

test('ningún nivel usa lenguaje clínico y siempre avisa de que es orientativo', () => {
    for (const html of [informe(120, 100), informe(95, 100), informe(80, 100), informe(20, 100), informe(20, 100, 20)]) {
        assert.doesNotMatch(html, /clínic|deterioro|acompañándola/i);
        assert.ok(html.includes('no es un diagnóstico'));
    }
});
