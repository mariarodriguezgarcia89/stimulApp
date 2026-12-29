// Servicio de usuario: obtener, actualizar, descargar y eliminar los datos del usuario autenticado
import api from './api'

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
  const url = URL.createObjectURL(data)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = `mis-datos-stimulapp.${formato}`
  document.body.append(enlace)
  enlace.click()
  enlace.remove()
  // Algunos navegadores leen el archivo un poco después del clic
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

export default { obtenerPerfil, actualizarPerfil, eliminarCuenta, descargarDatos, guardarCuidador, reenviarInvitacion, aceptarPrivacidad }