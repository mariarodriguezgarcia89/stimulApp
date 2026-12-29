// Servicio de la página del cuidador: usa el enlace firmado de sus correos, sin sesión
import api from './api'

function consultar(token) {
  return api.post('/cuidador/consultar', { token }).then(res => res.data)
}

function responder(token, acepta) {
  return api.post('/cuidador/responder', { token, acepta }).then(res => res.data)
}

export default { consultar, responder }
