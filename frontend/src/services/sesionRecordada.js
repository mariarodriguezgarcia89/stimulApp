// «Mantener la sesión iniciada»: renueva la sesión sin pedir la contraseña y la cierra.
// Con una persona a la que lleva su cuidador, la renueva la sesión del cuidador.
// Usa axios directamente: el interceptor de api.js llama aquí y se llamaría a sí mismo
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import { URL_API } from '@/utils/api'

const pedir = ruta => axios.post(`${URL_API}/${ruta}`, null, { withCredentials: true, timeout: 8000 })

let enCurso = null

async function pedirRenovacion() {
  const authStore = useAuthStore()
  const tokenAnterior = authStore.token
  const { gestionada } = authStore
  try {
    const { data } = await pedir(gestionada ? `cuidador/personas/${gestionada}/jugar` : 'auth/renovar')
    // Mientras llegaba la respuesta ha cerrado sesión: no se vuelve a abrir
    if (authStore.token !== tokenAnterior) return authStore.token ? 'ok' : 'caducada'
    authStore.login(data.token, data.nombre, data.foto_perfil, data.falta_consentimiento, true)
    return 'ok'
  } catch (error) {
    // Ya no vale (403 y 404: ha cambiado la política o el cuidador ha borrado a la persona). Sin conexión
    // se conserva para intentarlo más tarde
    return [401, 403, 404].includes(error.response?.status) ? 'caducada' : 'sin-conexion'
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
  if (authStore.recordada) pedir('auth/logout').catch(() => {})
  authStore.logout()
}
