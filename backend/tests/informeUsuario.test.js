// Tests del informe del usuario: cercano, sin cifras que asusten ni promesas de salud
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { generarHTMLInformeUsuario } = require('../services/informeService');
const { sequelize } = require('../models');

after(() => sequelize.close());

const DIA = 24 * 60 * 60 * 1000;
const partidas = (n, puntuacion, dias) => [1, 2, 3, 4, 5].flatMap(juego_id =>
    Array(n).fill({ juego_id, nivel: 'facil', puntuacion, fecha: new Date(Date.now() - dias * DIA) }));

function informe(puntuacion, mesPrevio = null, dias = 9) {
    const anteriores = partidas(8, 100, 90);
    if (mesPrevio !== null) anteriores.push(...partidas(3, mesPrevio, 45));
    const html = generarHTMLInformeUsuario({ nombre: 'Carmen' }, partidas(3, puntuacion, 1), anteriores, dias);
    return html.replace(/<style[\s\S]*?<\/style>/g, '');
}

test('ningún nivel muestra porcentajes, preguntas alarmantes ni promesas', () => {
    for (const html of [informe(120), informe(100), informe(80), informe(20), informe(20, 20)]) {
        assert.doesNotMatch(html, /%|olvidos|dificultad para recordar|mejor te irás sintiendo|\{\{|undefined/);
        assert.equal(html.split('<li>').length - 1, 5); // un consejo por juego
    }
});

test('solo sugiere hablar con el médico tras dos meses seguidos muy bajos', () => {
    assert.ok(!informe(20).includes('médico'));
    assert.ok(informe(20, 20).includes('alguien de confianza o con tu médico'));
});

test('el saludo cuenta la actividad y el cierre cambia según los días jugados', () => {
    assert.ok(informe(100).includes('15 partidas en 9 días'));
    assert.ok(informe(100).includes('Has jugado 9 días este mes'));
    assert.ok(informe(100, null, 1).includes('15 partidas en 1 día.'));
    assert.ok(informe(100, null, 1).includes('Te esperamos, Carmen'));
});
