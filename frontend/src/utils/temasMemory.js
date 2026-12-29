// Temas de Memory. Los dibujos están en public/intrusos/dibujos/<clave>.svg (OpenMoji, CC BY-SA 4.0)
import { barajar } from './barajar.js'

// Cada tema tiene cuatro grupos de dibujos parecidos. En fácil sale uno de cada grupo, para que se
// distingan bien; en difícil salen dos de cada uno, para que haya que fijarse más
export const TEMAS = [
  { nombre: 'Frutas', grupos: ['manzana fresa cerezas', 'platano limon', 'pera sandia', 'uvas naranja'] },
  { nombre: 'De la huerta', grupos: ['zanahoria patata', 'brocoli lechuga pepino', 'berenjena ajo', 'tomate pimiento cebolla'] },
  { nombre: 'La merienda', grupos: ['tarta galleta', 'croissant chocolate', 'cafe te zumo', 'helado pan'] },
  { nombre: 'Animales de granja', grupos: ['vaca caballo cabra', 'cerdo oveja', 'gallo pavo pato', 'conejo gato'] },
  { nombre: 'Animales salvajes', grupos: ['leon tigre', 'elefante lobo', 'jirafa cebra', 'mono oso'] },
  { nombre: 'Animales del mar', grupos: ['delfin tiburon', 'ballena pez', 'foca pinguino', 'cangrejo langosta pulpo'] },
  { nombre: 'Transportes', grupos: ['coche autobus', 'bicicleta patinete moto', 'avion helicoptero cohete', 'tren tranvia locomotora'] },
  { nombre: 'Ropa y calzado', grupos: ['camiseta pantalones', 'guantes bufanda', 'zapato botas abrigo', 'gorra sombrero'] },
  { nombre: 'Instrumentos musicales', grupos: ['violin guitarra banjo', 'trompeta saxofon', 'piano acordeon', 'tambor flauta'] },
  { nombre: 'Cosas de casa', grupos: ['silla sofa cama', 'television radio', 'telefono llave', 'puerta escoba'] },
  { nombre: 'Juegos y deportes', grupos: ['futbol voleibol', 'baloncesto tenis', 'rugby pingpong', 'cometa dado'] },
  { nombre: 'En el campo', grupos: ['rosa tulipan girasol', 'arbol pino palmera', 'mariposa abeja', 'sol nube'] }
].map(tema => ({ ...tema, grupos: tema.grupos.map(g => g.split(' ')) }))

const CLAVE_VISTOS = 'temasMemoryVistos'

function leerVistos() {
  try {
    const vistos = JSON.parse(localStorage.getItem(CLAVE_VISTOS))
    return Array.isArray(vistos) ? vistos : []
  } catch {
    return []
  }
}

// Elige un tema al azar que no haya salido. Cuando han salido todos, vuelve a empezar sin repetir el último
export function elegirTema() {
  let vistos = leerVistos()
  let libres = TEMAS.filter(t => !vistos.includes(t.nombre))
  if (libres.length === 0) {
    const ultimo = vistos.at(-1)
    vistos = []
    libres = TEMAS.filter(t => t.nombre !== ultimo)
  }
  const [tema] = barajar(libres)
  localStorage.setItem(CLAVE_VISTOS, JSON.stringify([...vistos, tema.nombre]))
  return tema
}

export const elegirDibujos = (tema, porGrupo) =>
  tema.grupos.flatMap(grupo => barajar(grupo).slice(0, porGrupo))

export const rutaDibujo = clave => `/intrusos/dibujos/${clave}.svg`
