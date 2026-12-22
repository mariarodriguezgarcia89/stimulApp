// Cálculos de los informes mensuales: compara el mes con las partidas anteriores a él,
// siempre dentro del mismo juego y nivel. Sin acceso a la BD, para poder probarlos solos
const { MAX_PUNTUACION } = require('../validaciones/partida');

// Partidas necesarias en un mismo nivel para que comparar tenga sentido.
// Son los mismos mínimos que usa la alerta al cuidador
const MIN_PARTIDAS_PERIODO = 3;
const MIN_PARTIDAS_HISTORICO = 5;

const media = lista => lista.reduce((suma, valor) => suma + valor, 0) / lista.length;

function agruparPor(lista, clave) {
    const grupos = {};
    lista.forEach(elemento => (grupos[elemento[clave]] ??= []).push(elemento));
    return grupos;
}

// Compara las partidas del periodo de UN juego con su histórico ([{ nivel, media, total }]).
// Solo cuentan los niveles con partidas suficientes en los dos lados. Si hay más de uno, cada
// nivel pesa igual en ambas medias (sus partidas del periodo): así, cambiar de nivel no
// parece una subida o una bajada. Sin ningún nivel comparable, historico y porcentaje son null
function compararJuego(partidas, historico) {
    let sumaActual = 0;
    let sumaHistorica = 0;
    let total = 0;

    for (const [nivel, delNivel] of Object.entries(agruparPor(partidas, 'nivel'))) {
        const anterior = historico.find(h => h.nivel === nivel);
        if (delNivel.length < MIN_PARTIDAS_PERIODO) continue;
        if (!anterior || anterior.total < MIN_PARTIDAS_HISTORICO || anterior.media <= 0) continue;

        sumaActual += media(delNivel.map(p => p.puntuacion)) * delNivel.length;
        sumaHistorica += anterior.media * delNivel.length;
        total += delNivel.length;
    }

    if (total === 0) {
        return { actual: Math.round(media(partidas.map(p => p.puntuacion))), historico: null, porcentaje: null };
    }
    return {
        actual: Math.round(sumaActual / total),
        historico: Math.round(sumaHistorica / total),
        porcentaje: Math.round((sumaActual / sumaHistorica) * 100)
    };
}

// Agrupa las partidas del periodo por juego y calcula la comparación de cada uno.
// historico: [{ juego_id, nivel, media, total }] con las partidas anteriores al periodo
function calcularDatosBase(partidas, historico) {
    const partidasPorJuego = agruparPor(partidas, 'juego_id');
    const juegosConDatos = Object.keys(partidasPorJuego).map(Number);

    const comparacionPorJuego = {};
    juegosConDatos.forEach(id => {
        comparacionPorJuego[id] = compararJuego(partidasPorJuego[id], historico.filter(h => h.juego_id === id));
    });

    return { partidasPorJuego, juegosConDatos, comparacionPorJuego };
}

// Puntuación como porcentaje del máximo de ese juego y nivel (10 puntos por acierto).
// Permite dibujar en una misma gráfica juegos y niveles con máximos distintos
function porcentajeAciertos({ juego_id, nivel, puntuacion }) {
    return (puntuacion / MAX_PUNTUACION[juego_id][nivel]) * 100;
}

module.exports = { calcularDatosBase, porcentajeAciertos, MIN_PARTIDAS_PERIODO, MIN_PARTIDAS_HISTORICO };
