// Tareas de Paso a paso. Cada una debe tener un solo orden posible: si alguien puede hacerla
// de otra manera y tener razón, no sirve. Los dibujos están en public/intrusos/dibujos
import { barajar } from './barajar.js'
import { elegirSinRepetir } from './sinRepetir.js'
import { PUNTOS_ACIERTO } from './constantes.js'

export const TAREAS_POR_PARTIDA = 3

export const TAREAS = {
  facil: [
    ['jabon', 'Lavarse las manos', 'Mojarse las manos', 'Frotarlas con jabón', 'Aclararlas', 'Secarlas con la toalla'],
    ['cafe', 'Hacer café en cafetera italiana', 'Echar el agua', 'Poner el café molido', 'Ponerla al fuego', 'Servir el café'],
    ['carta', 'Enviar una carta', 'Escribir la carta', 'Meterla en el sobre', 'Cerrar el sobre', 'Echarlo al buzón'],
    ['huevo', 'Freír un huevo', 'Calentar el aceite', 'Echar el huevo', 'Sacarlo al plato', 'Comerlo con pan'],
    ['rosa', 'Regar una maceta', 'Coger la regadera vacía', 'Llenarla de agua', 'Regar la maceta', 'Guardar la regadera'],
    ['calcetines', 'Lavar la ropa', 'Meter la ropa sucia', 'Poner la lavadora', 'Sacar la ropa mojada', 'Tenderla'],
    ['autobus', 'Ir en autobús', 'Esperar en la parada', 'Subir', 'Pagar el billete', 'Bajar en su parada'],
    ['plato', 'Fregar un plato', 'Enjabonarlo', 'Aclararlo', 'Secarlo con el paño', 'Guardarlo'],
    ['pan', 'Preparar una tostada', 'Meter el pan en el tostador', 'Sacarlo tostado', 'Untar la mantequilla', 'Comerla'],
    ['aguja', 'Coser un botón', 'Enhebrar la aguja', 'Coser el botón', 'Hacer un nudo', 'Cortar el hilo que sobra'],
    ['telefono', 'Llamar por teléfono', 'Marcar el número', 'Esperar a que contesten', 'Hablar', 'Despedirse y colgar'],
    ['tulipan', 'Plantar una semilla', 'Hacer un hoyo', 'Poner la semilla', 'Taparla con tierra', 'Ver salir el brote']
  ],
  dificil: [
    ['patata', 'Tortilla de patatas', 'Pelar las patatas', 'Cortarlas', 'Freírlas', 'Mezclarlas con el huevo', 'Cuajarla por un lado', 'Darle la vuelta'],
    ['tarta', 'Hacer un bizcocho', 'Mezclar los ingredientes', 'Echar la masa en el molde', 'Meterlo en el horno', 'Sacarlo', 'Dejarlo enfriar', 'Cortarlo'],
    ['fuego', 'Hacer croquetas', 'Preparar la bechamel', 'Dejar enfriar la masa', 'Darles forma', 'Rebozarlas', 'Freírlas', 'Servirlas'],
    ['tomate', 'Hacer gazpacho', 'Lavar los tomates', 'Trocearlos', 'Triturarlos', 'Colarlo', 'Enfriarlo en la nevera', 'Servirlo en vasos'],
    ['hospital', 'Ir al médico', 'Pedir cita', 'Ir al centro de salud', 'Esperar en la sala', 'Contar lo que le pasa', 'Recoger la receta', 'Ir a la farmacia'],
    ['cama', 'Cambiar la cama', 'Quitar la colcha', 'Quitar las sábanas usadas', 'Poner la bajera', 'Poner la encimera', 'Poner la manta', 'Poner la colcha'],
    ['tren', 'Viajar en tren', 'Comprar el billete', 'Llegar a la estación', 'Buscar el andén', 'Subir al tren', 'Sentarse en su asiento', 'Bajar en su destino'],
    ['pincel', 'Pintar una pared', 'Tapar los agujeros con masilla', 'Lijar la masilla seca', 'Dar la primera mano', 'Dejarla secar', 'Dar la segunda mano', 'Colgar los cuadros'],
    ['vela', 'Celebrar un cumpleaños', 'Poner las velas', 'Encenderlas', 'Cantar', 'Soplarlas', 'Quitarlas', 'Repartir la tarta'],
    ['cuchara', 'Comer en un restaurante', 'Sentarse a la mesa', 'Leer la carta', 'Pedir la comida', 'Comer', 'Pedir la cuenta', 'Pagar'],
    ['camiseta', 'Cuidar una camisa', 'Lavarla', 'Tenderla', 'Recogerla seca', 'Plancharla', 'Colgarla en el armario', 'Ponérsela'],
    ['manzana', 'Hacer la compra', 'Escribir la lista', 'Ir al supermercado', 'Llenar el carro', 'Hacer cola en la caja', 'Pagar', 'Guardarlo todo en casa']
  ]
}

for (const nivel of Object.keys(TAREAS)) {
  TAREAS[nivel] = TAREAS[nivel].map(([dibujo, nombre, ...pasos]) => ({ dibujo, nombre, pasos }))
}

// Posiciones de los pasos barajadas. Nunca salen ya ordenadas
function desordenar(cantidad) {
  const orden = Array.from({ length: cantidad }, (_, i) => i)
  let mezcla
  do mezcla = barajar(orden)
  while (mezcla.every((paso, i) => paso === i))
  return mezcla
}

// Cada tarea: { dibujo, nombre, pasos, mezcla }. `pasos` va en el orden correcto; `mezcla`, en el que se enseñan
export const generarTareas = nivel =>
  elegirSinRepetir(`tareasVistas-${nivel}`, TAREAS[nivel], TAREAS_POR_PARTIDA)
    .map(tarea => ({ ...tarea, mezcla: desordenar(tarea.pasos.length) }))

// Todos los puntos sin fallos, la mitad con uno y ninguno con más. Por paso no serviría:
// tocando al azar se acierta la mitad de los pasos
export function puntosPorTarea(fallos) {
  if (fallos === 0) return PUNTOS_ACIERTO
  return fallos === 1 ? PUNTOS_ACIERTO / 2 : 0
}
