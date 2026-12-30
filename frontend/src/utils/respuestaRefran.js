// Corrige lo que se escribe en Acaba el refrán (Avanzado): perdona las erratas, no los finales falsos

// Sin mayúsculas, tildes, signos ni espacios de más
export const normalizarTexto = texto => texto
  .trim()
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9\s]/g, '')
  .replace(/\s+/g, ' ')

// Letras que faltan, sobran, están cambiadas o bailan entre dos seguidas
function contarErratas(a, b) {
  const filas = Array.from({ length: a.length + 1 }, (_, i) => [i])
  for (let j = 1; j <= b.length; j++) filas[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      filas[i][j] = Math.min(
        filas[i - 1][j] + 1,
        filas[i][j - 1] + 1,
        filas[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        filas[i][j] = Math.min(filas[i][j], filas[i - 2][j - 2] + 1)
      }
    }
  }
  return filas[a.length][b.length]
}

// En un final corto, una letra ya puede ser otra palabra
const erratasPermitidas = largo => (largo < 5 ? 0 : largo < 10 ? 1 : 2)

// Devuelve 'exacta', 'errata' (vale, pero conviene enseñar cómo se escribe) o 'incorrecta'
export function corregirRefran(texto, { opcion_correcta, opcion_uno, opcion_dos }) {
  const respuesta = normalizarTexto(texto)
  const correcta = normalizarTexto(opcion_correcta)
  if (respuesta === correcta) return 'exacta'

  const erratas = contarErratas(respuesta, correcta)
  if (erratas > erratasPermitidas(correcta.length)) return 'incorrecta'
  // «Sí se le mira» está a dos letras de «no se le mira», pero dice lo contrario
  if (correcta.includes('no') && !respuesta.includes('no')) return 'incorrecta'
  // «Techo» está a una letra de «pecho», pero es uno de los finales falsos
  const masCercaDeFalsa = [opcion_uno, opcion_dos].some(falsa => contarErratas(respuesta, normalizarTexto(falsa)) <= erratas)
  return masCercaDeFalsa ? 'incorrecta' : 'errata'
}
