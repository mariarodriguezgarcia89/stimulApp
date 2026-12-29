// Instancia axios centralizada con interceptores de autenticación y manejo de sesión expirada
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import router from '@/router'

// Instancia con la URL base del backend configurable por variable de entorno
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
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

// Cierra sesión y redirige al login si el backend responde con 401 (token expirado o inválido)
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401 && router.currentRoute.value.name !== 'Login') {
      const authStore = useAuthStore()
      authStore.logout()
      // La cuenta se ha desactivado o eliminado (por ejemplo, desde otro dispositivo): se avisa aparte
      const motivo = { CUENTA_DESACTIVADA: 'desactivada', CUENTA_EN_BAJA: 'eliminada' }[error.response.data?.codigo] ?? 'caducada'
      router.push({ name: 'Login', query: { sesion: motivo } })
    }
    // Hay una política de privacidad nueva (o nunca se aceptó): se pide antes de seguir
    if (error.response?.data?.codigo === 'FALTA_CONSENTIMIENTO') {
      useAuthStore().marcarConsentimiento(true)
      router.push({ name: 'Consentimiento' })
    }
    return Promise.reject(error)
  }
)

export default api
