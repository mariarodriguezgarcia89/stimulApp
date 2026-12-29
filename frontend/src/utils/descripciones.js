// Nombres de los dibujos de Memory que lee el lector de pantalla. Solo están los que llevan tilde
// o se llaman distinto que su archivo. Los del Intruso los envía el servidor con cada ronda
const NOMBRES_CARTAS = {
  platano: 'plátano',
  limon: 'limón',
  sandia: 'sandía',
  brocoli: 'brócoli',
  croissant: 'cruasán',
  cafe: 'café',
  te: 'té',
  leon: 'león',
  delfin: 'delfín',
  tiburon: 'tiburón',
  pinguino: 'pingüino',
  autobus: 'autobús',
  avion: 'avión',
  helicoptero: 'helicóptero',
  tranvia: 'tranvía',
  botas: 'bota',
  violin: 'violín',
  saxofon: 'saxofón',
  acordeon: 'acordeón',
  sofa: 'sofá',
  television: 'televisión',
  telefono: 'teléfono',
  futbol: 'balón de fútbol',
  voleibol: 'balón de voleibol',
  baloncesto: 'balón de baloncesto',
  tenis: 'pelota de tenis',
  rugby: 'balón de rugby',
  pingpong: 'pala de ping-pong',
  tulipan: 'tulipán',
  arbol: 'árbol'
}

export const nombreCarta = clave => NOMBRES_CARTAS[clave] ?? clave
