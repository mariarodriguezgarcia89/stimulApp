// «Mantener la sesión iniciada»: renueva la sesión sin pedir la contraseña y la cierra.
// Usa axios directamente: el interceptor de api.js llama aquí y se llamaría a sí mismo
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import { URL_API } from '@/utils/api'

const pedir = ruta => axios.post(`${URL_API}/auth/${ruta}`, null, { withCredentials: true, timeout: 8000 })

let enCurso = null

async function pedirRenovacion() {
  const authStore = useAuthStore()
  const tokenAnterior = authStore.token
  try {
    const { data } = await pedir('renovar')
    // Mientras llegaba la respuesta ha cerrado sesión: no se vuelve a abrir
    if (authStore.token !== tokenAnterior) return authStore.token ? 'ok' : 'caducada'
    authStore.login(data.token, data.nombre, data.foto_perfil, data.falta_consentimiento, true)
    return 'ok'
  } catch (error) {
    // Solo un 401 significa que ya no vale. Sin conexión se conserva para intentarlo más tarde
    return error.response?.status === 401 ? 'caducada' : 'sin-conexion'
  }
}

// Devuelve 'ok', 'caducada' o 'sin-conexion'. Si varias peticiones la piden a la vez, se hace una sola
export function renovarSesion() {
  enCurso ??= pedirRenovacion().finally(() => { enCurso = null })
  return enCurso
}

// Cierra la sesión que ha pedido cerrar la persona. Sin conexión se cierra igualmente en el dispositivo
export function cerrarSesion() {
  const authStore = useAuthStore()
  if (authStore.recordada) pedir('logout').catch(() => {})
  authStore.logout()
}
