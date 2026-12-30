// Elige contenido al azar sin repetir hasta que ha salido todo. Lo ya visto se recuerda en el dispositivo
import { barajar } from './barajar.js'

function leerVistos(clave) {
  try {
    const vistos = JSON.parse(localStorage.getItem(clave))
    return Array.isArray(vistos) ? vistos : []
  } catch {
    return []
  }
}

// Las opciones se distinguen por su `nombre`. Al agotarse vuelve a empezar, sin repetir las últimas
export function elegirSinRepetir(clave, opciones, cantidad = 1) {
  let vistos = leerVistos(clave)
  const elegidas = barajar(opciones.filter(o => !vistos.includes(o.nombre))).slice(0, cantidad)
  if (elegidas.length < cantidad) {
    const recientes = vistos.slice(-cantidad)
    const otras = opciones.filter(o => !recientes.includes(o.nombre) && !elegidas.includes(o))
    elegidas.push(...barajar(otras).slice(0, cantidad - elegidas.length))
    vistos = []
  }
  localStorage.setItem(clave, JSON.stringify([...vistos, ...elegidas.map(o => o.nombre)]))
  return elegidas
}
