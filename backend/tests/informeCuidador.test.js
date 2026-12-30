// Tests del texto del informe del cuidador: no debe afirmar nada que las puntuaciones no digan
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { generarHTMLCuidador } = require('../services/informeService');
const { sequelize } = require('../models');

after(() => sequelize.close());

const usuario = { nombre: 'Sergio', apellidos: 'González', nombre_cuidador: 'Ana' };

const DIA = 24 * 60 * 60 * 1000;
const partidas = (n, puntuacion, dias) => [1, 2, 3, 4, 5].flatMap(juego_id =>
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
    assert.equal(veces(informe(120, 100), 'supera su media histórica en un 20%'), 5);
});

test('por debajo de la media: no dice que la supera ni que va genial', () => {
    const html = informe(80, 100);
    assert.equal(veces(html, 'se sitúa un 20% por debajo de su media histórica'), 5);
    assert.equal(veces(html, 'Algo por debajo'), 5);
    assert.ok(!html.includes('supera'));
});

test('solo recomienda consultar con un profesional tras dos meses muy bajos', () => {
    assert.ok(!informe(20, 100).includes('equipo médico'));
    assert.equal(veces(informe(20, 100), 'Bastante por debajo'), 5);
    assert.equal(veces(informe(20, 100, 20), 'equipo médico'), 5);
});

test('igual que la media: ni la supera ni queda por debajo', () => {
    const html = informe(100, 100);
    assert.equal(veces(html, 'está al nivel de su media histórica'), 5);
    assert.ok(!html.includes('supera'));
});

test('sin partidas anteriores no valora ni inventa una comparación', () => {
    const html = informe(100, null);
    assert.equal(veces(html, 'Todavía no hay partidas suficientes del mismo nivel'), 5);
    // En los datos del gráfico, null es correcto: Chart.js no dibuja esa barra
    const visible = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
    assert.doesNotMatch(visible, /null|NaN|undefined|línea habitual/);
});

test('el resumen inicial dice cómo ha ido el mes y si hay que hacer algo', () => {
    const resumen = html => html.match(/intro-block__resumen">([^<]*)</)[1];
    assert.match(resumen(informe(100, 100)), /dentro de lo habitual\. No tiene que hacer nada especial/);
    assert.match(resumen(informe(120, 100)), /mejor de lo habitual/);
    assert.match(resumen(informe(80, 100)), /Sergio ha bajado en Acaba el Refrán, Encuentra el Intruso, Memory, La compra y Paso a paso\./);
    assert.match(resumen(informe(20, 100)), /variación normal/);
    assert.match(resumen(informe(20, 100, 20)), /dos meses.*comentarlo con su médico/);
    assert.match(resumen(informe(100, null)), /Todavía no hay partidas suficientes/);
});

test('saluda al cuidador por su nombre, escapado, y no deja marcadores sin sustituir', () => {
    assert.ok(informe(100, 100).includes('Hola, Ana: este es el resumen'));
    const html = generarHTMLCuidador({ nombre: 'Sergio', nombre_cuidador: '<b>x</b>' }, partidas(3, 100, 1), [], 1);
    assert.ok(html.includes('Hola, &lt;b&gt;x'));
    assert.doesNotMatch(html, /\{\{[A-Z_]+\}\}/);
    assert.ok(generarHTMLCuidador({ nombre: 'Sergio' }, partidas(3, 100, 1), [], 1).includes('Hola: este es'));
});

test('ningún nivel usa lenguaje clínico y siempre avisa de que es orientativo', () => {
    for (const html of [informe(120, 100), informe(95, 100), informe(80, 100), informe(20, 100), informe(20, 100, 20)]) {
        assert.doesNotMatch(html, /clínic|deterioro|acompañándola/i);
        assert.ok(html.includes('no es un diagnóstico'));
    }
});
