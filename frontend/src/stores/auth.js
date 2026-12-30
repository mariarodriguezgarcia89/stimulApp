// Store de autenticación: persiste token, nombre y foto del usuario en localStorage entre sesiones
import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('token'))
  const nombre = ref(localStorage.getItem('nombre'))
  const foto_perfil = ref(localStorage.getItem('foto_perfil'))
  // true si aún no ha aceptado la política de privacidad vigente
  const faltaConsentimiento = ref(localStorage.getItem('faltaConsentimiento') === 'true')

  // true si marcó «Mantener la sesión iniciada»: al caducar el token se pide otro (services/sesionRecordada.js)
  const recordada = ref(localStorage.getItem('sesionRecordada') === 'true')

  // Id de la persona a la que un cuidador le ha abierto los juegos, o null si es una sesión propia
  const gestionada = ref(Number(localStorage.getItem('gestionada')) || null)

  function marcarConsentimiento(falta) {
    faltaConsentimiento.value = falta
    if (falta) localStorage.setItem('faltaConsentimiento', 'true')
    else localStorage.removeItem('faltaConsentimiento')
  }

  // Guarda la sesión del usuario tras el login exitoso
  function login(tokenValue, nombreValue, fotoPerfilValue, falta = false, recordar = false) {
    marcarConsentimiento(falta)
    recordada.value = recordar
    if (recordar) localStorage.setItem('sesionRecordada', 'true')
    else localStorage.removeItem('sesionRecordada')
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
    recordada.value = false
    gestionada.value = null
    localStorage.removeItem('gestionada')
    localStorage.removeItem('sesionRecordada')
    token.value = null
    nombre.value = null
    foto_perfil.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('nombre')
    localStorage.removeItem('foto_perfil')
  }

  // El cuidador abre los juegos a nombre de otra persona. Si alguien tenía su propia sesión en este
  // dispositivo, se aparta y vuelve al terminar
  function empezarConPersona(id, datos) {
    if (token.value && !gestionada.value) {
      localStorage.setItem('sesionApartada', JSON.stringify([token.value, nombre.value, foto_perfil.value, faltaConsentimiento.value, recordada.value]))
    }
    login(datos.token, datos.nombre, datos.foto_perfil, false, true)
    gestionada.value = id
    localStorage.setItem('gestionada', id)
  }

  function terminarConPersona() {
    const apartada = localStorage.getItem('sesionApartada')
    localStorage.removeItem('sesionApartada')
    logout()
    if (apartada) login(...JSON.parse(apartada))
  }

  return { token, nombre, foto_perfil, faltaConsentimiento, recordada, gestionada, marcarConsentimiento, login, logout, empezarConPersona, terminarConPersona }
})
