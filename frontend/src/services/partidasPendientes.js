// Cola local de partidas sin guardar: si falla la red o caduca la sesión, la partida
// se conserva en localStorage y se envía en cuanto vuelve a haber conexión o sesión
import partidaService from './partidaService'
import { useAuthStore } from '@/stores/auth'

const CLAVE = 'partidasPendientes'

// Partidas que se están enviando ahora mismo (evita enviar la misma dos veces a la vez)
const enviando = new Set()

function leer() {
    try {
        const lista = JSON.parse(localStorage.getItem(CLAVE))
        return Array.isArray(lista) ? lista : []
    } catch {
        return []
    }
}

function escribir(lista) {
    if (lista.length) localStorage.setItem(CLAVE, JSON.stringify(lista))
    else localStorage.removeItem(CLAVE)
}

// Extrae el id de usuario del JWT (aunque esté caducado) para no mezclar partidas entre cuentas
export function usuarioDelToken(token) {
    try {
        const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
        return JSON.parse(atob(payload)).id ?? null
    } catch {
        return null
    }
}

function nuevoId() {
    return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

// La partida es válida, pero antes hay que iniciar sesión o aceptar la política de privacidad
export function esperaALaPersona(error) {
    return error.response?.status === 401 || error.response?.data?.codigo === 'FALTA_CONSENTIMIENTO'
}

// Los demás errores 4xx significan que el servidor rechaza los datos: reintentar no sirve
export function esRechazoDefinitivo(error) {
    const status = error.response?.status
    return status >= 400 && status < 500 && !esperaALaPersona(error)
}

export function encolarPartida(datos) {
    const authStore = useAuthStore()
    const pendiente = { uid: nuevoId(), usuario: usuarioDelToken(authStore.token), datos }
    escribir([...leer(), pendiente])
    return pendiente
}

// Juegos con alguna partida sin enviar de la persona que tiene la sesión iniciada
export function juegosPendientes() {
    const usuario = usuarioDelToken(useAuthStore().token)
    return leer().filter(p => p.usuario === usuario).map(p => p.datos.juego_id)
}

export function quitarPartida(uid) {
    escribir(leer().filter(p => p.uid !== uid))
}

// Envía una partida de la cola. Devuelve la partida guardada o false si ya se estaba enviando; lanza el error de axios si falla.
export async function enviarPartida(pendiente) {
    if (enviando.has(pendiente.uid)) return false
    enviando.add(pendiente.uid)
    try {
        const guardada = await partidaService.guardarPartida(pendiente.datos)
        quitarPartida(pendiente.uid)
        return guardada
    } catch (error) {
        if (esRechazoDefinitivo(error)) quitarPartida(pendiente.uid)
        throw error
    } finally {
        enviando.delete(pendiente.uid)
    }
}

// Envía todas las partidas pendientes del usuario con sesión iniciada. Devuelve cuántas se guardaron.
export async function enviarPendientes() {
    const authStore = useAuthStore()
    const usuario = usuarioDelToken(authStore.token)
    if (usuario == null || authStore.faltaConsentimiento) return 0

    let guardadas = 0
    for (const pendiente of leer().filter(p => p.usuario === usuario)) {
        try {
            if (await enviarPartida(pendiente)) guardadas++
        } catch (error) {
            // Sin conexión o sesión caducada: se reintentará más adelante
            if (!esRechazoDefinitivo(error)) break
        }
    }
    return guardadas
}
