// Tests de los informes sin terceros: la letra y los gráficos van dentro del HTML
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../app');
const { generarHTMLCuidador, generarHTMLInformeUsuario } = require('../services/informeService');
const { incrustarRecursos } = require('../services/recursosInforme');
const { sequelize } = require('../models');

after(() => sequelize.close());

const usuario = { nombre: 'Sergio', apellidos: 'González', nombre_cuidador: 'Ana' };
const partidas = [1, 2, 3].map(juego_id => ({ juego_id, nivel: 'facil', puntuacion: 50, fecha: new Date() }));

for (const [nombre, generar] of [['cuidador', generarHTMLCuidador], ['usuario', generarHTMLInformeUsuario]]) {
    test(`el informe del ${nombre} no carga nada de otros servidores`, () => {
        const html = incrustarRecursos(generar(usuario, partidas, [], 1));
        assert.doesNotMatch(html, /(src|href)="(https?:)?\/\//);
        assert.doesNotMatch(html, /url\((?!data:)/);
        assert.doesNotMatch(html, /\/\*@[A-Z_]+\*\//, 'queda alguna marca sin sustituir');
        assert.equal(html.split('@font-face').length - 1, 14);
    });
}

test('solo el informe del cuidador lleva la librería de gráficos', () => {
    assert.ok(incrustarRecursos(generarHTMLCuidador(usuario, partidas, [], 1)).includes('Chart.js v'));
    assert.ok(!incrustarRecursos(generarHTMLInformeUsuario(usuario, partidas, [], 1)).includes('Chart.js v'));
});

test('la página del informe no permite cargar nada de fuera', async () => {
    const res = await request(app).get('/informes/no-existe');
    assert.doesNotMatch(res.headers['content-security-policy'], /https?:/);
});
