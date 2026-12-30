// Tests de La compra: precios, cambio y monedas (el frontend no tiene tests propios) y su puntuación
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { validarPartida } = require('../validaciones/partida');

const DIBUJOS = path.join(__dirname, '../../frontend/public/intrusos/dibujos');
const compra = import('../../frontend/src/utils/compra.js');

const partidas = async nivel => {
    const { generarCompras } = await compra;
    return Array.from({ length: 300 }, () => generarCompras(nivel));
};

test('todos los productos tienen dibujo y un precio que se puede pagar', async () => {
    const { PRODUCTOS } = await compra;
    assert.equal(new Set(PRODUCTOS.map(p => p.dibujo)).size, PRODUCTOS.length);
    for (const p of PRODUCTOS) {
        assert.ok(fs.existsSync(path.join(DIBUJOS, `${p.dibujo}.svg`)), `falta ${p.dibujo}`);
        assert.ok(p.minimo > 0 && p.minimo < p.maximo && p.maximo < 1000, p.nombre);
    }
});

test('en Normal hay 5 compras distintas, sin cambio y con precios de 50 en 50 céntimos', async () => {
    for (const compras of await partidas('facil')) {
        assert.equal(new Set(compras.map(c => c.dibujo)).size, 5);
        for (const c of compras) {
            assert.equal(c.precio % 50, 0);
            assert.equal(c.pagan, null);
            assert.equal(c.importe, c.precio);
        }
    }
});

test('en Avanzado hay céntimos y dos compras en las que se da el cambio', async () => {
    for (const compras of await partidas('dificil')) {
        assert.equal(compras.filter(c => c.pagan).length, 2);
        for (const c of compras) {
            assert.ok(c.precio % 5 === 0 && c.precio % 50 !== 0);
            assert.equal(c.importe, c.pagan ? c.pagan - c.precio : c.precio);
            assert.ok(c.importe > 0);
        }
    }
});

test('la solución suma justo el importe y cabe en el mostrador', async () => {
    const { desglosar, sumar } = await compra;
    for (const nivel of ['facil', 'dificil']) {
        for (const c of (await partidas(nivel)).flat()) {
            const piezas = desglosar(c.importe, nivel);
            assert.equal(sumar(piezas), c.importe);
            assert.ok(piezas.length <= 8);
        }
    }
});

test('los productos de una partida no salen en la siguiente', async () => {
    const todas = await partidas('facil');
    todas.slice(1).forEach((compras, i) => {
        const antes = todas[i].map(c => c.dibujo);
        assert.ok(compras.every(c => !antes.includes(c.dibujo)));
    });
});

test('los importes se escriben y se leen bien', async () => {
    const { formatoEuros, eurosHablados, nombrePieza } = await compra;
    assert.deepEqual([300, 250, 5].map(formatoEuros), ['3 €', '2,50 €', '0,05 €']);
    assert.deepEqual([100, 300, 240, 105, 50].map(eurosHablados),
        ['1 euro', '3 euros', '2 euros con 40 céntimos', '1 euro con 5 céntimos', '50 céntimos']);
    assert.deepEqual([500, 100, 20].map(nombrePieza), ['billete de 5 euros', 'moneda de 1 euro', 'moneda de 20 céntimos']);
});

test('una partida de La compra vale como mucho 50 puntos', () => {
    const partida = { juego_id: 4, puntuacion: 50, duracion_segundos: 90, nivel: 'dificil', completada: true };
    assert.ok(validarPartida(partida).datos);
    assert.ok(validarPartida({ ...partida, puntuacion: 60 }).error);
});
