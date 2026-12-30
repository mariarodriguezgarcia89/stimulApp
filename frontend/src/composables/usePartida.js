// Composable compartido por todos los juegos: guarda la partida y recupera la media histórica.
// La partida se encola en localStorage antes de enviarla, así no se pierde si falla la red
// o caduca la sesión: se reintenta desde el modal de fin o automáticamente más tarde.
import { ref } from 'vue'
import estadisticasService from '@/services/estadisticasService'
import { encolarPartida, enviarPartida, esperaALaPersona, esRechazoDefinitivo } from '@/services/partidasPendientes'

export function usePartida() {
    const puntuacionHistorica = ref(null)
    // null | 'guardando' | 'guardada' | 'error' (reintentable) | 'rechazada' (el servidor no la acepta)
    const estadoGuardado = ref(null)
    // { juegoId, nivel } si el servidor propone cambiar de nivel
    const sugerencia = ref(null)

    let finalizando = false
    let pendiente = null

    // Devuelve 'ok', 'sesion' (el interceptor ya lleva al login o a la política de privacidad), 'error' o 'rechazada'
    async function intentarGuardar() {
        estadoGuardado.value = 'guardando'
        try {
            const guardada = await enviarPartida(pendiente)
            if (guardada?.sugerencia) sugerencia.value = { juegoId: pendiente.datos.juego_id, nivel: guardada.sugerencia }
            estadoGuardado.value = 'guardada'
            return 'ok'
        } catch (error) {
            if (esperaALaPersona(error)) return 'sesion'
            estadoGuardado.value = esRechazoDefinitivo(error) ? 'rechazada' : 'error'
            return estadoGuardado.value
        }
    }

    async function cargarMediaHistorica(juego_id) {
        try {
            const resumen = await estadisticasService.obtenerResumen()
            const juego = resumen.find(r => r.juego_id === juego_id)
            puntuacionHistorica.value = juego?.puntuacion_media != null
                ? Math.round(juego.puntuacion_media)
                : null
        } catch {
            puntuacionHistorica.value = null
        }
    }

    // Guarda la partida y muestra el modal de fin. Ignora llamadas repetidas
    // (p. ej. última pareja y fin del tiempo en el mismo instante).
    async function finalizarPartida(juego_id, puntuacion, duracion_segundos, nivel, mostrarModalFin) {
        if (finalizando || mostrarModalFin.value) return
        finalizando = true
        sugerencia.value = null

        pendiente = encolarPartida({ juego_id, puntuacion, duracion_segundos, nivel, completada: true })
        const resultado = await intentarGuardar()

        // Sesión caducada: la partida queda en cola y se enviará al volver a iniciar sesión
        if (resultado === 'sesion') {
            finalizando = false
            return
        }

        puntuacionHistorica.value = null
        if (resultado === 'ok') await cargarMediaHistorica(juego_id)

        mostrarModalFin.value = true
        finalizando = false
    }

    async function reintentarGuardado() {
        if (!pendiente || estadoGuardado.value !== 'error') return
        const resultado = await intentarGuardar()
        if (resultado === 'ok') await cargarMediaHistorica(pendiente.datos.juego_id)
    }

    return { finalizarPartida, reintentarGuardado, puntuacionHistorica, estadoGuardado, sugerencia }
}
