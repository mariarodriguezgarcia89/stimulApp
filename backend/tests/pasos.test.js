// Tests de Paso a paso: tareas, desorden y puntos (el frontend no tiene tests propios)
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { validarPartida } = require('../validaciones/partida');

const DIBUJOS = path.join(__dirname, '../../frontend/public/intrusos/dibujos');
const PASOS_POR_NIVEL = { facil: 4, dificil: 6 };
const pasos = import('../../frontend/src/utils/pasos.js');

beforeEach(() => {
    const datos = new Map();
    globalThis.localStorage = { getItem: c => datos.get(c) ?? null, setItem: (c, v) => datos.set(c, v) };
});

test('hay 12 tareas por nivel, con dibujo y sin pasos repetidos', async () => {
    const { TAREAS } = await pasos;
    for (const [nivel, cantidad] of Object.entries(PASOS_POR_NIVEL)) {
        assert.equal(new Set(TAREAS[nivel].map(t => t.nombre)).size, 12);
        for (const t of TAREAS[nivel]) {
            assert.equal(new Set(t.pasos).size, cantidad, t.nombre);
            assert.ok(fs.existsSync(path.join(DIBUJOS, `${t.dibujo}.svg`)), `falta ${t.dibujo}`);
        }
    }
});

test('los pasos salen todos y nunca ya ordenados', async () => {
    const { generarTareas } = await pasos;
    for (const [nivel, cantidad] of Object.entries(PASOS_POR_NIVEL)) {
        for (let i = 0; i < 200; i++) {
            for (const { mezcla } of generarTareas(nivel)) {
                const ordenada = Array.from({ length: cantidad }, (_, p) => p);
                assert.notDeepEqual(mezcla, ordenada);
                assert.deepEqual([...mezcla].sort(), ordenada);
            }
        }
    }
});

test('no se repite ninguna tarea en cuatro partidas, ni entre una vuelta y la siguiente', async () => {
    const { generarTareas } = await pasos;
    for (let vuelta = 0; vuelta < 30; vuelta++) {
        const partidas = Array.from({ length: 5 }, () => generarTareas('facil').map(t => t.nombre));
        for (let i = 1; i < 5; i++) assert.ok(partidas[i].every(n => !partidas[i - 1].includes(n)));
        if (vuelta === 0) assert.equal(new Set(partidas.slice(0, 4).flat()).size, 12);
    }
});

test('al agotarse a mitad de una elección se completa sin repetir', async () => {
    const { elegirSinRepetir } = await import('../../frontend/src/utils/sinRepetir.js');
    const opciones = ['a', 'b', 'c', 'd', 'e'].map(nombre => ({ nombre }));
    for (let i = 0; i < 100; i++) assert.equal(new Set(elegirSinRepetir('prueba', opciones, 2)).size, 2);
});

test('una tarea vale 10 puntos sin fallos, 5 con uno y 0 con más', async () => {
    const { puntosPorTarea } = await pasos;
    assert.deepEqual([0, 1, 2, 5].map(puntosPorTarea), [10, 5, 0, 0]);
});

test('una partida de Paso a paso vale como mucho 30 puntos', () => {
    const partida = { juego_id: 5, puntuacion: 25, duracion_segundos: 90, nivel: 'dificil', completada: true };
    assert.ok(validarPartida(partida).datos);
    assert.ok(validarPartida({ ...partida, puntuacion: 35 }).error);
});
