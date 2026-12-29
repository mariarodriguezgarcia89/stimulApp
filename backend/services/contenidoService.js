// Contenido de los juegos: carga el banco en la base de datos y elige qué toca en cada partida
const crypto = require('crypto');
const { Refran } = require('../models');
const { REFRANES } = require('../data/refranes');

// Añade los refranes del banco que falten. No modifica ni borra los que ya están
async function cargarRefranes() {
    const guardados = await Refran.findAll({ attributes: ['primera_parte'], raw: true });
    const existentes = new Set(guardados.map(r => r.primera_parte));
    const nuevos = REFRANES.filter(r => !existentes.has(r.primera_parte));
    if (nuevos.length > 0) await Refran.bulkCreate(nuevos);
    return { nuevos: nuevos.length, total: guardados.length + nuevos.length };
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

module.exports = { cargarRefranes, elegirSinRepetir };
