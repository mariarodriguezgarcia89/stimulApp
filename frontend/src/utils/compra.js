// Productos, precios y dinero de La compra. Los importes van siempre en céntimos: con decimales,
// 0,1 + 0,2 no da exactamente 0,3 y un pago correcto podría salir mal
import { barajar } from './barajar.js'

export const COMPRAS_POR_PARTIDA = 5
const COMPRAS_CON_CAMBIO = 2 // solo en Avanzado

// Dinero del monedero en cada nivel, de mayor a menor
export const DINERO = {
  facil: [500, 200, 100, 50],
  dificil: [1000, 500, 200, 100, 50, 20, 10, 5]
}

// Cada producto: dibujo (public/intrusos/dibujos), nombre y precio mínimo y máximo
export const PRODUCTOS = [
  ['pan', 'Una barra de pan', 100, 200],
  ['queso', 'Un queso', 400, 850],
  ['manzana', 'Unas manzanas', 150, 350],
  ['platano', 'Unos plátanos', 150, 300],
  ['naranja', 'Unas naranjas', 200, 400],
  ['pera', 'Unas peras', 200, 350],
  ['uvas', 'Unas uvas', 250, 450],
  ['fresa', 'Unas fresas', 250, 450],
  ['sandia', 'Una sandía', 350, 650],
  ['tomate', 'Unos tomates', 150, 350],
  ['lechuga', 'Una lechuga', 100, 200],
  ['zanahoria', 'Unas zanahorias', 100, 200],
  ['patata', 'Unas patatas', 200, 450],
  ['pimiento', 'Unos pimientos', 150, 350],
  ['huevo', 'Unos huevos', 200, 350],
  ['pez', 'Un pescado', 500, 950],
  ['cafe', 'Un café', 100, 200],
  ['zumo', 'Un zumo', 150, 350],
  ['croissant', 'Un cruasán', 100, 250],
  ['chocolate', 'Una tableta de chocolate', 150, 350],
  ['helado', 'Un helado', 200, 400],
  ['tarta', 'Una tarta', 600, 950],
  ['periodico', 'Un periódico', 150, 250],
  ['jabon', 'Un jabón', 150, 350],
  ['bombilla', 'Una bombilla', 250, 500],
  ['rosa', 'Una rosa', 200, 400]
].map(([dibujo, nombre, minimo, maximo]) => ({ dibujo, nombre, minimo, maximo }))

// Precio al azar dentro del rango. En Normal acaba en 0 o 50 céntimos; en Avanzado, nunca
function precioDe({ minimo, maximo }, nivel) {
  const paso = nivel === 'facil' ? 50 : 5
  const posibles = []
  for (let precio = minimo; precio <= maximo; precio += paso) {
    if (nivel === 'facil' || precio % 50 !== 0) posibles.push(precio)
  }
  return posibles[Math.floor(Math.random() * posibles.length)]
}

// Billete con el que pagan cuando hay que dar el cambio: el más pequeño que llega
const billetePara = precio => (precio < 500 ? 500 : 1000)

let anteriores = [] // los productos de la última partida no salen en la siguiente

// Cada compra: { dibujo, nombre, precio, pagan, importe }. `importe` es lo que hay que poner:
// el precio o, si `pagan` tiene un billete, el cambio
export function generarCompras(nivel) {
  const productos = barajar(PRODUCTOS.filter(p => !anteriores.includes(p.dibujo))).slice(0, COMPRAS_POR_PARTIDA)
  anteriores = productos.map(p => p.dibujo)

  const conCambio = nivel === 'dificil'
    ? barajar(productos.map((_, i) => i)).slice(0, COMPRAS_CON_CAMBIO)
    : []

  return productos.map((producto, i) => {
    const precio = precioDe(producto, nivel)
    const pagan = conCambio.includes(i) ? billetePara(precio) : null
    return { dibujo: producto.dibujo, nombre: producto.nombre, precio, pagan, importe: pagan ? pagan - precio : precio }
  })
}

export const sumar = piezas => piezas.reduce((total, pieza) => total + pieza, 0)

// Reparte un importe en las monedas y billetes del nivel, usando las menos posibles
export function desglosar(importe, nivel) {
  const piezas = []
  for (const pieza of DINERO[nivel]) {
    while (importe >= pieza) {
      piezas.push(pieza)
      importe -= pieza
    }
  }
  return piezas
}

// Para la pantalla: «2,40 €», «3 €»
export const formatoEuros = centimos =>
  `${centimos % 100 ? (centimos / 100).toFixed(2).replace('.', ',') : centimos / 100} €`

// Para leer en alto: «2 euros con 40 céntimos»
export function eurosHablados(centimos) {
  const euros = Math.floor(centimos / 100)
  const resto = centimos % 100
  const textoEuros = euros === 1 ? '1 euro' : `${euros} euros`
  if (!resto) return textoEuros
  return euros ? `${textoEuros} con ${resto} céntimos` : `${resto} céntimos`
}

export const nombrePieza = pieza => `${pieza >= 500 ? 'billete' : 'moneda'} de ${eurosHablados(pieza)}`
