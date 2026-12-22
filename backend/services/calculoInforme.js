// Cálculos del informe mensual: compara el mes con las partidas anteriores a él.
// Sin acceso a la BD, para poder probarlos solos
const { MAX_PUNTUACION } = require('../validaciones/partida');
const { compararRendimiento, NIVEL } = require('./criterioRendimiento');

// Nivel propio del informe: dos meses seguidos bastante por debajo
const REQUIERE_ATENCION = 'requiere-atencion';

const DIAS_PERIODO = 30;
const MS_DIA = 24 * 60 * 60 * 1000;

function agruparPor(lista, clave) {
    const grupos = {};
    lista.forEach(elemento => (grupos[elemento[clave]] ??= []).push(elemento));
    return grupos;
}

// Compara el mes de UN juego con lo anterior. Un mes malo aislado puede ser casualidad: solo
// "requiere atención" si el mes previo también lo fue. En ese caso los dos meses se miden
// contra las partidas de antes de ambos, para que el primero no rebaje la referencia
function compararMes(partidas, anteriores, inicioMesPrevio) {
    const mesPrevio = anteriores.filter(p => new Date(p.fecha) >= inicioMesPrevio);
    const antesDeAmbos = anteriores.filter(p => new Date(p.fecha) < inicioMesPrevio);

    if (compararRendimiento(mesPrevio, antesDeAmbos).nivel === NIVEL.BASTANTE_POR_DEBAJO) {
        const comparacion = compararRendimiento(partidas, antesDeAmbos);
        if (comparacion.nivel === NIVEL.BASTANTE_POR_DEBAJO)
            return { ...comparacion, nivel: REQUIERE_ATENCION };
    }
    return compararRendimiento(partidas, anteriores);
}

// Agrupa las partidas del periodo por juego y calcula la comparación de cada uno.
// anteriores: partidas previas al periodo, [{ juego_id, nivel, puntuacion, fecha }]
function calcularDatosBase(partidas, anteriores, ahora = new Date()) {
    const partidasPorJuego = agruparPor(partidas, 'juego_id');
    const juegosConDatos = Object.keys(partidasPorJuego).map(Number);
    const inicioMesPrevio = new Date(ahora.getTime() - 2 * DIAS_PERIODO * MS_DIA);

    const comparacionPorJuego = {};
    juegosConDatos.forEach(id => {
        comparacionPorJuego[id] =
            compararMes(partidasPorJuego[id], anteriores.filter(p => p.juego_id === id), inicioMesPrevio);
    });

    return { partidasPorJuego, juegosConDatos, comparacionPorJuego };
}

// Puntuación como porcentaje del máximo de ese juego y nivel (10 puntos por acierto).
// Permite dibujar en una misma gráfica juegos y niveles con máximos distintos
function porcentajeAciertos({ juego_id, nivel, puntuacion }) {
    return (puntuacion / MAX_PUNTUACION[juego_id][nivel]) * 100;
}

module.exports = { calcularDatosBase, porcentajeAciertos, REQUIERE_ATENCION };
