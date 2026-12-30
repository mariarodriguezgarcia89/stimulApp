// Sugiere cambiar de nivel en un juego cuando las últimas partidas van muy bien o cuestan mucho.
// Solo propone: decide la persona. Los cortes son orientativos, no están validados
const { MAX_PUNTUACION } = require('../validaciones/partida');

const PARTIDAS_SEGUIDAS = 3;
const PARTIDAS_ENTRE_SUGERENCIAS = 5;

// Parte de la puntuación máxima: desde `subir` se propone Avanzado y por debajo de `bajar`, Normal
const CORTES = { subir: 0.8, bajar: 0.4 };
// Memory resta puntos al fallar, y hay que fallar para descubrir las cartas
const CORTES_POR_JUEGO = { 3: { subir: 0.6, bajar: 0.25 } };

// `ultimas`: partidas de ese juego, de la más reciente a la más antigua.
// Devuelve el nivel que se propone ('facil' o 'dificil') o null
function sugerirNivel({ juegoId, ultimas, totalPartidas, partidasAlSugerir }) {
    const recientes = ultimas.slice(0, PARTIDAS_SEGUIDAS);
    if (recientes.length < PARTIDAS_SEGUIDAS) return null;
    if (partidasAlSugerir != null && totalPartidas - partidasAlSugerir < PARTIDAS_ENTRE_SUGERENCIAS) return null;

    const { nivel } = recientes[0];
    if (recientes.some(p => p.nivel !== nivel)) return null;

    const media = recientes.reduce((suma, p) => suma + p.puntuacion, 0) / PARTIDAS_SEGUIDAS;
    const parte = media / MAX_PUNTUACION[juegoId][nivel];
    const { subir, bajar } = CORTES_POR_JUEGO[juegoId] ?? CORTES;

    if (nivel === 'facil' && parte >= subir) return 'dificil';
    if (nivel === 'dificil' && parte < bajar) return 'facil';
    return null;
}

module.exports = { sugerirNivel, PARTIDAS_SEGUIDAS };
