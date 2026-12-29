// Store de autenticación: persiste token, nombre y foto del usuario en localStorage entre sesiones
import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('token'))
  const nombre = ref(localStorage.getItem('nombre'))
  const foto_perfil = ref(localStorage.getItem('foto_perfil'))
  // true si aún no ha aceptado la política de privacidad vigente
  const faltaConsentimiento = ref(localStorage.getItem('faltaConsentimiento') === 'true')

  function marcarConsentimiento(falta) {
    faltaConsentimiento.value = falta
    if (falta) localStorage.setItem('faltaConsentimiento', 'true')
    else localStorage.removeItem('faltaConsentimiento')
  }

  // Guarda la sesión del usuario tras el login exitoso
  function login(tokenValue, nombreValue, fotoPerfilValue, falta = false) {
    marcarConsentimiento(falta)
    token.value = tokenValue
    nombre.value = nombreValue
    foto_perfil.value = fotoPerfilValue
    localStorage.setItem('token', tokenValue)
    localStorage.setItem('nombre', nombreValue)
    localStorage.setItem('foto_perfil', fotoPerfilValue)
  }

  // Limpia todos los datos de sesión (logout manual o por token expirado)
  function logout() {
    marcarConsentimiento(false)
    token.value = null
    nombre.value = null
    foto_perfil.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('nombre')
    localStorage.removeItem('foto_perfil')
  }

  return { token, nombre, foto_perfil, faltaConsentimiento, marcarConsentimiento, login, logout }
})
