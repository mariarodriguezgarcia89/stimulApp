// Servicio de las páginas del cuidador
import api from './api'
import { descargar } from '@/utils/descargar.js'

const SIN_CUENTA = { sinCuenta: true }

// Aceptar los correos o darse de baja, con el enlace firmado que llevan

function consultar(token) {
  return api.post('/cuidador/consultar', { token }).then(res => res.data)
}

function responder(token, acepta) {
  return api.post('/cuidador/responder', { token, acepta }).then(res => res.data)
}

// Con el mismo enlace, pide el de un solo uso para entrar a ver los resultados
function pedirEnlaceConToken(token) {
  return api.post('/cuidador/enlace', { token }, SIN_CUENTA)
}

// Entrar a ver los resultados, con el enlace del correo o con contraseña. La sesión es una cookie
function pedirEnlace(email) {
  return api.post('/cuidador/acceso', { email }, SIN_CUENTA)
}

// Con `password`, además la crea o la cambia
function entrar(token, password) {
  return api.post('/cuidador/entrar', { token, password }, SIN_CUENTA)
}

function entrarConPassword(email, password) {
  return api.post('/cuidador/login', { email, password }, SIN_CUENTA)
}

// Envía el enlace que confirma el correo de un cuidador nuevo
function registrar(email, privacidad_version) {
  return api.post('/cuidador/registro', { email, privacidad_version }, SIN_CUENTA)
}

function salir() {
  return api.post('/cuidador/salir', null, SIN_CUENTA)
}

function obtenerPersonas() {
  return api.get('/cuidador/personas', SIN_CUENTA).then(res => res.data)
}

function obtenerResultados(id) {
  return api.get(`/cuidador/personas/${id}`, SIN_CUENTA).then(res => res.data)
}

// Personas a las que lleva la aplicación
function anadirPersona(datos) {
  return api.post('/cuidador/personas', datos, SIN_CUENTA)
}

function cambiarPersona(id, datos) {
  return api.put(`/cuidador/personas/${id}`, datos, SIN_CUENTA)
}

function borrarPersona(id) {
  return api.delete(`/cuidador/personas/${id}`, SIN_CUENTA)
}

function recuperarPersona(id) {
  return api.post(`/cuidador/personas/${id}/recuperar`, null, SIN_CUENTA)
}

// Abre los juegos a su nombre. `privacidad_version`, solo si hay una política nueva que aceptar
function jugar(id, privacidad_version) {
  return api.post(`/cuidador/personas/${id}/jugar`, { privacidad_version }, SIN_CUENTA).then(res => res.data)
}

async function descargarDatos(id) {
  const { data } = await api.get(`/cuidador/personas/${id}/datos`, { ...SIN_CUENTA, responseType: 'blob' })
  descargar(data, 'datos-stimulapp.html')
}

export default { consultar, responder, pedirEnlaceConToken, pedirEnlace, entrar, entrarConPassword, salir, obtenerPersonas, obtenerResultados, registrar, anadirPersona, cambiarPersona, borrarPersona, recuperarPersona, jugar, descargarDatos }
