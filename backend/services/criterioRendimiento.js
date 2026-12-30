// Criterio común para valorar el rendimiento: lo usan el informe mensual, el aviso al
// cuidador, la tendencia de la pantalla de estadísticas y el panel del cuidador.
//
// Compara a cada persona consigo misma: cuánto se aleja de su media en relación con lo que
// suelen variar sus propias partidas (desviación típica, DT). Un porcentaje fijo no sirve
// porque un fallo es un 10 % en Refranes y un 33 % en Intruso.
// Los cortes de 1 y 2 DT son una convención estadística, no baremos validados para estos
// juegos: el resultado orienta, no diagnostica.

const MIN_PARTIDAS_RECIENTES = 3;
const MIN_PARTIDAS_ANTERIORES = 8;   // con menos, la DT es poco fiable

// La DT cuenta como mínimo un acierto (10 puntos): a quien casi siempre saca lo mismo
// le saldría casi 0 y un solo fallo parecería una caída importante
const DT_MINIMA = 10;

const PARTIDAS_TENDENCIA = 5;

const NIVEL = {
    POR_ENCIMA: 'por-encima',
    HABITUAL: 'habitual',
    ALGO_POR_DEBAJO: 'algo-por-debajo',
    BASTANTE_POR_DEBAJO: 'bastante-por-debajo',
    SIN_DATOS: 'sin-datos'
};

const media = lista => lista.reduce((suma, valor) => suma + valor, 0) / lista.length;

function desviacionTipica(lista) {
    const m = media(lista);
    return Math.sqrt(lista.reduce((suma, valor) => suma + (valor - m) ** 2, 0) / (lista.length - 1));
}

function clasificar(diferenciaDT) {
    if (diferenciaDT > 1) return NIVEL.POR_ENCIMA;
    if (diferenciaDT >= -1) return NIVEL.HABITUAL;
    if (diferenciaDT >= -2) return NIVEL.ALGO_POR_DEBAJO;
    return NIVEL.BASTANTE_POR_DEBAJO;
}

const puntuaciones = (partidas, nivel) => partidas.filter(p => p.nivel === nivel).map(p => p.puntuacion);

// Compara partidas recientes con anteriores, todas del mismo juego: [{ nivel, puntuacion }].
// Cada partida se compara solo con las de su nivel, y solo cuentan los niveles con partidas
// suficientes en los dos lados. Si hay más de uno, cada nivel pesa igual en ambas medias (sus
// partidas recientes): así, cambiar de nivel no parece una subida o una bajada.
function compararRendimiento(recientes, anteriores) {
    let sumaActual = 0;
    let sumaHistorica = 0;
    let sumaDT = 0;
    let total = 0;

    for (const nivel of new Set(recientes.map(p => p.nivel))) {
        const ahora = puntuaciones(recientes, nivel);
        const antes = puntuaciones(anteriores, nivel);
        if (ahora.length < MIN_PARTIDAS_RECIENTES || antes.length < MIN_PARTIDAS_ANTERIORES) continue;

        const mediaAntes = media(antes);
        if (mediaAntes <= 0) continue;

        const diferenciaDT = (media(ahora) - mediaAntes) / Math.max(desviacionTipica(antes), DT_MINIMA);
        sumaActual += media(ahora) * ahora.length;
        sumaHistorica += mediaAntes * ahora.length;
        sumaDT += diferenciaDT * ahora.length;
        total += ahora.length;
    }

    if (total === 0) {
        return {
            actual: recientes.length ? Math.round(media(recientes.map(p => p.puntuacion))) : null,
            historico: null,
            porcentaje: null,
            diferenciaDT: null,
            nivel: NIVEL.SIN_DATOS
        };
    }

    const diferenciaDT = Number((sumaDT / total).toFixed(2));
    return {
        actual: Math.round(sumaActual / total),
        historico: Math.round(sumaHistorica / total),
        porcentaje: Math.round((sumaActual / sumaHistorica) * 100),
        diferenciaDT,
        nivel: clasificar(diferenciaDT)
    };
}

// Compara las últimas cinco partidas de un juego con todas las anteriores. Van de la más reciente a la más antigua
const valorarUltimas = partidas =>
    compararRendimiento(partidas.slice(0, PARTIDAS_TENDENCIA), partidas.slice(PARTIDAS_TENDENCIA));

module.exports = { compararRendimiento, valorarUltimas, NIVEL, MIN_PARTIDAS_RECIENTES, MIN_PARTIDAS_ANTERIORES };
