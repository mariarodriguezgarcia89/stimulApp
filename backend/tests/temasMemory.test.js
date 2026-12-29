// Tests de los temas de Memory: el frontend no tiene tests propios y el archivo no depende de Vue
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const FRONTEND = path.join(__dirname, '../../frontend');
const temas = import('../../frontend/src/utils/temasMemory.js');

let guardado;
beforeEach(() => {
    guardado = {};
    globalThis.localStorage = { getItem: k => guardado[k] ?? null, setItem: (k, v) => { guardado[k] = v; } };
});

test('cada tema da 4 dibujos en fácil y 8 en difícil, distintos y con archivo', async () => {
    const { TEMAS, elegirDibujos, rutaDibujo } = await temas;
    for (const tema of TEMAS) {
        assert.equal(tema.grupos.length, 4, tema.nombre);
        for (const [porGrupo, total] of [[1, 4], [2, 8]]) {
            assert.equal(new Set(elegirDibujos(tema, porGrupo)).size, total, tema.nombre);
        }
        const claves = tema.grupos.flat();
        assert.equal(new Set(claves).size, claves.length, `repetidos en ${tema.nombre}`);
        for (const c of claves) assert.ok(fs.existsSync(path.join(FRONTEND, 'public', rutaDibujo(c))), `falta ${c}`);
    }
});

test('no repite tema hasta que han salido todos, ni dos veces seguidas al volver a empezar', async () => {
    const { TEMAS, elegirTema } = await temas;
    const n = TEMAS.length;
    const salidos = Array.from({ length: n * 5 }, () => elegirTema().nombre);
    for (let i = 0; i < salidos.length; i += n) assert.equal(new Set(salidos.slice(i, i + n)).size, n);
    assert.ok(salidos.every((t, i) => t !== salidos[i - 1]));
});

test('si lo guardado está estropeado, elige igualmente', async () => {
    const { elegirTema } = await temas;
    for (const malo of ['{', 'null', '5']) {
        guardado.temasMemoryVistos = malo;
        assert.ok(elegirTema().nombre);
    }
});
