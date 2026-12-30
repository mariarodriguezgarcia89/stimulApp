// Instancia axios centralizada con interceptores de autenticación y manejo de sesión expirada
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import router from '@/router'
import { renovarSesion } from './sesionRecordada'
import { URL_API } from '@/utils/api'

const api = axios.create({
  baseURL: URL_API,
  // Envía la cookie de «Mantener la sesión iniciada»
  withCredentials: true,
  // Sin límite, una conexión mala deja la app esperando para siempre
  timeout: 15000
})

// Añade el JWT a cada petición si el usuario está autenticado
api.interceptors.request.use(config => {
  const authStore = useAuthStore()
  if (authStore.token) {
    config.headers.Authorization = `Bearer ${authStore.token}`
  }
  return config
})

// Si el backend responde con 401 (token expirado o inválido), renueva la sesión y repite la petición.
// Si no se mantiene iniciada, la cierra y redirige al login. `sinCuenta` marca las peticiones del cuidador,
// que tiene su propia sesión: puede compartir el dispositivo con la persona y no debe cerrar la suya
api.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401 && !error.config.sinCuenta && router.currentRoute.value.name !== 'Login') {
      const authStore = useAuthStore()
      if (authStore.recordada && !error.config.repetida) {
        const resultado = await renovarSesion()
        if (resultado === 'ok') return api({ ...error.config, repetida: true })
        if (resultado === 'sin-conexion') return Promise.reject(new axios.AxiosError('Sin conexión al renovar la sesión', axios.AxiosError.ERR_NETWORK, error.config))
      }
      // Los juegos los había abierto su cuidador: se vuelve a su lista
      if (authStore.gestionada) {
        authStore.terminarConPersona()
        router.replace({ name: 'PersonasCuidador' })
        return Promise.reject(error)
      }
      authStore.logout()
      // La cuenta se ha desactivado o eliminado (por ejemplo, desde otro dispositivo): se avisa aparte
      const motivo = { CUENTA_DESACTIVADA: 'desactivada', CUENTA_EN_BAJA: 'eliminada' }[error.response.data?.codigo] ?? 'caducada'
      router.push({ name: 'Login', query: { sesion: motivo } })
    }
    // Hay una política de privacidad nueva (o nunca se aceptó): se pide antes de seguir
    if (error.response?.data?.codigo === 'FALTA_CONSENTIMIENTO') {
      const authStore = useAuthStore()
      if (authStore.gestionada) {
        authStore.terminarConPersona()
        router.replace({ name: 'PersonasCuidador' })
      } else {
        authStore.marcarConsentimiento(true)
        router.push({ name: 'Consentimiento' })
      }
    }
    return Promise.reject(error)
  }
)

export default api
