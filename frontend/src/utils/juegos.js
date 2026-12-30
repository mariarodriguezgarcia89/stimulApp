// Juegos que pueden salir en la sesión de hoy; los elige el servidor (backend/services/sesionService.js). El id es el de la base de datos; la clave, la de su ruta
export const JUEGOS = [
  { id: 1, clave: 'refran', nombre: 'Acaba el refrán' },
  { id: 3, clave: 'memory', nombre: 'Memory' },
  { id: 2, clave: 'intruso', nombre: 'Encuentra el intruso' },
  { id: 4, clave: 'compra', nombre: 'La compra' },
  { id: 5, clave: 'pasos', nombre: 'Paso a paso' }
]

export const NOMBRE_NIVEL = { facil: 'Normal', dificil: 'Avanzado' }
