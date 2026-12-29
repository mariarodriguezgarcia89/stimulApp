// Nombres que lee el lector de pantalla. Solo dicen qué es cada cosa, sin categorías ni pistas
export const NOMBRES_CARTAS = {
  '🍎': 'manzana',
  '🚗': 'coche',
  '🐶': 'perro',
  '🎵': 'nota musical',
  '⚽': 'balón',
  '📚': 'libros',
  '🌟': 'estrella',
  '🏆': 'trofeo'
}

const NOMBRES_IMAGENES = {
  barco: 'Barco',
  bici: 'Bicicleta',
  bus: 'Autobús',
  camiseta: 'Camiseta',
  coche: 'Coche',
  delfin: 'Delfín',
  gato: 'Gato',
  lobo: 'Lobo',
  mesa: 'Mesa',
  moto: 'Moto',
  nevera: 'Nevera',
  pajaro: 'Pájaro',
  pantalones: 'Pantalones',
  perro: 'Perro',
  silla: 'Silla',
  sofa: 'Sofá',
  tenis: 'Zapatillas'
}

// '/intrusos/facil_p1_perro.png' → 'Perro'. Al añadir una imagen, añade aquí su nombre
export function describirImagen(ruta) {
  const clave = ruta.match(/_([a-z]+)\.\w+$/)?.[1]
  return NOMBRES_IMAGENES[clave] ?? null
}
