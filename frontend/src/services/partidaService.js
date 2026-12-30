// Servicio de partidas: guarda el resultado de cada partida completada en el backend
import api from './api';

function guardarPartida(datos){
    return api.post('/partidas/nueva-partida', datos)
    .then(res => res.data)
    .catch(err => {
        console.error('Error al guardar la partida:', err);
        throw err;
    });

}

// Juegos hechos hoy, nivel de cada uno y días seguidos jugando
function obtenerSesionHoy() {
    return api.get('/partidas/sesion-hoy').then(res => res.data);
}

// Nivel que la persona quiere probar la próxima vez en ese juego
function elegirNivel(juego_id, nivel) {
    return api.put('/partidas/nivel', { juego_id, nivel });
}

export default { guardarPartida, obtenerSesionHoy, elegirNivel };