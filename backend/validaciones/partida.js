// Validación de los datos de una partida antes de guardarla: tipos estrictos y rangos posibles en cada juego

const NIVELES_VALIDOS = ['facil', 'dificil'];

// Puntuación máxima alcanzable por juego y nivel (10 puntos por acierto; en Paso a paso, por tarea sin fallos)
// Refrán: 10 refranes · Intruso: 3 rondas · Memory: 4 parejas en fácil y 8 en difícil · La compra: 5 compras · Paso a paso: 3 tareas
const MAX_PUNTUACION = {
    1: { facil: 100, dificil: 100 },
    2: { facil: 30, dificil: 30 },
    3: { facil: 40, dificil: 80 },
    4: { facil: 50, dificil: 50 },
    5: { facil: 30, dificil: 30 }
};

// Una partida no dura más de un día: por encima es un dato corrupto o manipulado
const MAX_DURACION_SEGUNDOS = 24 * 60 * 60;

const esEnteroEntre = (valor, min, max) => Number.isInteger(valor) && valor >= min && valor <= max;

// Devuelve { error } con el primer problema encontrado, o { datos } con los valores ya validados
function validarPartida(body) {
    const { juego_id, puntuacion, duracion_segundos, nivel, completada } = body ?? {};

    if (!Number.isInteger(juego_id) || !MAX_PUNTUACION[juego_id])
        return { error: 'Juego no válido.' };
    if (!NIVELES_VALIDOS.includes(nivel))
        return { error: 'Nivel no válido.' };
    if (!esEnteroEntre(puntuacion, 0, MAX_PUNTUACION[juego_id][nivel]))
        return { error: 'Puntuación no válida.' };
    if (!esEnteroEntre(duracion_segundos, 0, MAX_DURACION_SEGUNDOS))
        return { error: 'Duración no válida.' };
    if (typeof completada !== 'boolean')
        return { error: 'El campo completada no es válido.' };

    return { datos: { juego_id, puntuacion, duracion_segundos, nivel, completada } };
}

// El nivel que elige la persona para la próxima vez que juegue a ese juego
const esNivelDeJuego = ({ juego_id, nivel } = {}) =>
    Number.isInteger(juego_id) && Boolean(MAX_PUNTUACION[juego_id]) && NIVELES_VALIDOS.includes(nivel);

module.exports = { validarPartida, esNivelDeJuego, MAX_PUNTUACION, MAX_DURACION_SEGUNDOS };
