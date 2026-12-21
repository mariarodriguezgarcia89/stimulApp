// Tests de la API que no necesitan base de datos: rutas inexistentes, autenticación
// y validación. Se ejecutan con `npm test` (usa el runner que trae Node, node:test)
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const app = require('../app');
const sequelize = require('../config/database');

// Sequelize deja abierta la conexión: se cierra al final para que el proceso termine
after(() => sequelize.close());

test('una ruta que no existe devuelve 404 en JSON', async () => {
    const res = await request(app).get('/no-existe');
    assert.equal(res.status, 404);
    assert.equal(res.body.error, 'Ruta no encontrada.');
});

test('una ruta protegida sin token devuelve 401', async () => {
    const res = await request(app).get('/usuarios/me');
    assert.equal(res.status, 401);
});

test('una ruta protegida con un token falso devuelve 401', async () => {
    const res = await request(app)
        .get('/usuarios/me')
        .set('Authorization', 'Bearer token-inventado');
    assert.equal(res.status, 401);
});

test('el login sin datos devuelve 400 con el motivo', async () => {
    const res = await request(app).post('/auth/login').send({});
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
});

test('las respuestas llevan las cabeceras de seguridad de helmet', async () => {
    const res = await request(app).get('/no-existe');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
});
