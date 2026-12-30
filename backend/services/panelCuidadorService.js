// Resultados de una persona para su cuidador: días que ha jugado y cómo va en cada juego.
// No calcula una nota global: las puntuaciones de juegos distintos no se pueden sumar
const { valorarUltimas } = require('./criterioRendimiento');
const { diaDe } = require('./sesionService');
const { MAX_PUNTUACION } = require('../validaciones/partida');

const DIAS_CALENDARIO = 28;
const PARTIDAS_GRAFICA = 15;
const MS_DIA = 24 * 60 * 60 * 1000;

// Los últimos 28 días, de más antiguo a hoy. Desde mediodía en UTC, el cambio de hora no salta ni repite días
function calendario(partidas, ahora) {
    const jugados = new Set(partidas.map(p => diaDe(p.fecha)));
    const hoy = Date.parse(`${diaDe(ahora)}T12:00:00Z`);
    return Array.from({ length: DIAS_CALENDARIO }, (_, i) => {
        const dia = new Date(hoy - (DIAS_CALENDARIO - 1 - i) * MS_DIA).toISOString().slice(0, 10);
        return { dia, jugado: jugados.has(dia) };
    });
}

// `partidas`: las de un juego, de la más reciente a la más antigua
function resumirJuego(juego, partidas) {
    const base = { juego_id: juego.id_juego, nombre: juego.nombre };
    if (!partidas.length) return { ...base, estado: 'sin-jugar' };

    // La gráfica solo une partidas del mismo nivel: pasar a Avanzado no debe parecer una bajada
    const { nivel } = partidas[0];
    const { nivel: estado, diferenciaDT } = valorarUltimas(partidas);
    return {
        ...base,
        estado,
        diferencia: diferenciaDT,
        nivel,
        maximo: MAX_PUNTUACION[juego.id_juego]?.[nivel] ?? null,
        partidas: partidas.filter(p => p.nivel === nivel).slice(0, PARTIDAS_GRAFICA).reverse()
            .map(({ fecha, puntuacion }) => ({ fecha, puntuacion }))
    };
}

// Juego que se abre al entrar: el que más se aleja hacia abajo de lo habitual o, si no se puede comparar, el último
function elegirDestacado(juegos, partidas) {
    const conDatos = juegos.filter(j => typeof j.diferencia === 'number');
    if (conDatos.length) return conDatos.reduce((peor, j) => (j.diferencia < peor.diferencia ? j : peor)).juego_id;
    return partidas.find(p => juegos.some(j => j.juego_id === p.juego_id))?.juego_id ?? null;
}

// `partidas`: todas las de la persona, de la más reciente a la más antigua
function resumirResultados(activos, partidas, ahora = new Date()) {
    const juegos = activos.map(juego => resumirJuego(juego, partidas.filter(p => p.juego_id === juego.id_juego)));
    return {
        ultima_partida: partidas[0]?.fecha ?? null,
        calendario: calendario(partidas, ahora),
        destacado: elegirDestacado(juegos, partidas),
        juegos: juegos.map(({ diferencia, ...juego }) => juego)
    };
}

module.exports = { resumirResultados };
