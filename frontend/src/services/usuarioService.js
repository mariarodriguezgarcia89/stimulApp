// Servicio de usuario: obtener, actualizar, descargar y eliminar los datos del usuario autenticado
import api from './api'
import { descargar } from '@/utils/descargar.js'

function obtenerPerfil() {
  return api.get('/usuarios/me')
    .then(res => res.data)
    .catch(err => {
      console.error('Error al obtener el perfil:', err)
      throw err
    })
}

function actualizarPerfil(datos) {
  return api.put('/usuarios/me', datos)
    .then(res => res.data)
    .catch(err => {
      console.error('Error al actualizar el perfil:', err)
      throw err
    })
}

function eliminarCuenta() {
  return api.delete('/usuarios/me')
    .then(res => res.data)
    .catch(err => {
      console.error('Error al eliminar la cuenta:', err)
      throw err
    })
}

// Cambia o quita (sin correo) al cuidador. Devuelve su estado
function guardarCuidador(datos) {
  return api.put('/usuarios/me/cuidador', datos).then(res => res.data)
}

function reenviarInvitacion() {
  return api.post('/usuarios/me/cuidador/reenviar').then(res => res.data)
}

function aceptarPrivacidad(privacidad_version, autoriza_cuidador) {
  return api.post('/usuarios/me/consentimiento', { privacidad_version, autoriza_cuidador })
}

// Descarga los datos de la persona en un archivo ('html' o 'json')
async function descargarDatos(formato) {
  const { data } = await api.get('/usuarios/me/datos', { params: { formato }, responseType: 'blob' })
  descargar(data, `mis-datos-stimulapp.${formato}`)
}

export default { obtenerPerfil, actualizarPerfil, eliminarCuenta, descargarDatos, guardarCuidador, reenviarInvitacion, aceptarPrivacidad }