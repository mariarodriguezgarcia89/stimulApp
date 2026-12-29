// Contenido de los juegos: carga el banco en la base de datos y elige qué toca en cada partida
const crypto = require('crypto');
const { Refran, Intruso } = require('../models');
const { REFRANES } = require('../data/refranes');
const { RONDAS } = require('../data/intrusos');

// Añade los refranes del banco que falten. No modifica ni borra los que ya están
async function cargarRefranes() {
    const guardados = await Refran.findAll({ attributes: ['primera_parte'], raw: true });
    const existentes = new Set(guardados.map(r => r.primera_parte));
    const nuevos = REFRANES.filter(r => !existentes.has(r.primera_parte));
    if (nuevos.length > 0) await Refran.bulkCreate(nuevos);
    return { nuevos: nuevos.length, total: guardados.length + nuevos.length };
}

// Las seis rondas de ejemplo que traía la primera versión, con dibujos de otro estilo
const INTRUSOS_ANTIGUOS = ['facil_p1_coche', 'facil_p2_perro', 'facil_p3_perro', 'dificil_p1_delfin', 'dificil_p2_nevera', 'dificil_p3_barco']
    .map(nombre => `/intrusos/${nombre}.png`);

// Una ronda es la misma si coinciden el nivel y los cuatro dibujos, en cualquier orden
const claveRonda = r => [r.nivel, ...[r.imagen_uno, r.imagen_dos, r.imagen_tres, r.imagen_cuatro].sort()].join('|');

// Añade las rondas del Intruso que falten y retira las seis de ejemplo. No toca ninguna otra
async function cargarIntrusos() {
    const retiradas = await Intruso.destroy({ where: { imagen_intrusa: INTRUSOS_ANTIGUOS } });
    const guardadas = await Intruso.findAll({ raw: true });
    const existentes = new Set(guardadas.map(claveRonda));
    const nuevas = RONDAS.filter(r => !existentes.has(claveRonda(r)));
    if (nuevas.length > 0) await Intruso.bulkCreate(nuevas);
    return { nuevas: nuevas.length, retiradas, total: guardadas.length + nuevas.length };
}

// Elige `cantidad` elementos sin repetir hasta haber pasado por el banco entero.
// Cada persona tiene su propio orden (sale de la clave, siempre el mismo) y avanza un grupo por
// partida jugada; al completar la vuelta, el orden cambia. Así no hay que guardar lo que ha visto.
// Si el banco no es múltiplo de `cantidad`, los que sobran se quedan fuera de esa vuelta
function elegirSinRepetir(elementos, { id, clave, jugadas, cantidad }) {
    const grupos = Math.max(1, Math.floor(elementos.length / cantidad));
    const vuelta = Math.floor(jugadas / grupos);
    const inicio = (jugadas % grupos) * cantidad;
    const posicion = e => crypto.createHash('sha256').update(`${clave}:${vuelta}:${id(e)}`).digest('hex');

    return elementos
        .map(e => [posicion(e), e])
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .slice(inicio, inicio + cantidad)
        .map(([, e]) => e);
}

module.exports = { cargarRefranes, cargarIntrusos, elegirSinRepetir };
