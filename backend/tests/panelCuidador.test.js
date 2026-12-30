// Tests de los resultados que ve el cuidador. No usa la BD
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { resumirResultados } = require('../services/panelCuidadorService');

const AHORA = new Date('2026-12-30T10:00:00Z');
const JUEGOS = [{ id_juego: 1, nombre: 'Refrán' }, { id_juego: 3, nombre: 'Memory' }, { id_juego: 4, nombre: 'La compra' }];
// Una partida al día, de la más reciente a la más antigua
const serie = (juego_id, nivel, puntos, desde = 0) => puntos.map((puntuacion, i) =>
    ({ juego_id, nivel, puntuacion, fecha: new Date(AHORA - (i + desde) * 86400000) }));
const HABITUAL = [80, 70, 80, 70, 80, 70, 80, 70];
const estados = r => r.juegos.map(j => j.estado);

test('el calendario son los últimos 28 días en España, hasta hoy', () => {
    // 23:30 UTC del día 28 ya es 29 en Madrid
    const { calendario } = resumirResultados(JUEGOS, [{ juego_id: 1, nivel: 'facil', puntuacion: 10, fecha: new Date('2026-12-28T23:30:00Z') }], AHORA);
    assert.equal(calendario.length, 28);
    assert.deepEqual([calendario[0].dia, calendario.at(-1).dia], ['2026-12-03', '2026-12-30']);
    assert.deepEqual(calendario.filter(d => d.jugado).map(d => d.dia), ['2026-12-29']);
    // Con el cambio de hora no se salta ni se repite ningún día
    const abril = resumirResultados(JUEGOS, [], new Date('2027-04-10T22:30:00Z')).calendario;
    assert.equal(new Set(abril.map(d => d.dia)).size, 28);
    assert.equal(abril.at(-1).dia, '2027-04-11');
});

test('compara las últimas cinco partidas con las anteriores y abre el juego que más ha bajado', () => {
    const partidas = [...serie(1, 'facil', [100, 100, 100, 100, 100, ...HABITUAL]), ...serie(3, 'dificil', [20, 20, 20, 20, 20, ...HABITUAL], 1)];
    const r = resumirResultados(JUEGOS, partidas, AHORA);
    assert.deepEqual(estados(r), ['por-encima', 'bastante-por-debajo', 'sin-jugar']);
    assert.equal(r.destacado, 3);
    assert.equal(r.juegos[1].maximo, 80);
    assert.doesNotMatch(JSON.stringify(r), /diferencia/);
});

test('la gráfica solo lleva las últimas partidas del nivel actual, en orden', () => {
    const r = resumirResultados(JUEGOS, [...serie(4, 'dificil', [30, 20]), ...serie(4, 'facil', Array(20).fill(50), 2)], AHORA);
    const compra = r.juegos[2];
    assert.equal(compra.nivel, 'dificil');
    assert.deepEqual(compra.partidas.map(p => p.puntuacion), [20, 30]);
    // Las tres anteriores, en Normal, sí se pueden comparar
    assert.equal(compra.estado, 'habitual');
    assert.equal(resumirResultados(JUEGOS, serie(4, 'facil', Array(20).fill(50)), AHORA).juegos[2].partidas.length, 15);
});

test('sin nada que comparar abre el último juego, y sin partidas ninguno', () => {
    // Un juego desactivado no cuenta
    assert.equal(resumirResultados(JUEGOS, [...serie(9, 'facil', [10]), ...serie(4, 'facil', [10], 1), ...serie(1, 'facil', [10], 2)], AHORA).destacado, 4);
    const vacio = resumirResultados(JUEGOS, [], AHORA);
    assert.deepEqual([vacio.destacado, vacio.ultima_partida], [null, null]);
    assert.deepEqual(estados(vacio), ['sin-jugar', 'sin-jugar', 'sin-jugar']);
});
