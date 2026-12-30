// Días de juego: racha de días seguidos y sesión de hoy (una partida de tres juegos, que van rotando)

// Los días van de medianoche a medianoche en España. Con toISOString (UTC), una partida
// de las 00:30 contaría como del día anterior
const formatoDia = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit'
});
const diaDe = fecha => formatoDia.format(new Date(fecha)); // 'AAAA-MM-DD'

// Días entre dos 'AAAA-MM-DD'. Se comparan en UTC para que el cambio de hora no afecte
const diasEntre = (antes, despues) => Math.round((Date.parse(despues) - Date.parse(antes)) / 86400000);

// Racha actual (sigue viva si se jugó hoy o ayer) y récord de días seguidos
function calcularRacha(fechas, ahora = new Date()) {
    const dias = [...new Set(fechas.map(diaDe))].sort();
    if (dias.length === 0) return { actual: 0, record: 0, ultima_partida: null };

    let seguidos = 0;
    let record = 0;
    dias.forEach((dia, i) => {
        seguidos = i > 0 && diasEntre(dias[i - 1], dia) === 1 ? seguidos + 1 : 1;
        record = Math.max(record, seguidos);
    });
    const ultima = dias.at(-1);
    return { actual: diasEntre(ultima, diaDe(ahora)) <= 1 ? seguidos : 0, record, ultima_partida: ultima };
}

// Orden en que rotan los juegos: refrán, Memory, La compra, intruso y Paso a paso
const ROTACION = [1, 3, 4, 2, 5];
const JUEGOS_POR_SESION = 3;

// Tres juegos seguidos de la rotación: cada día empieza donde acabó el anterior. Se cuentan los días que ha
// jugado la persona y no los del calendario, así pasa por todos aunque no entre a diario
function elegirJuegos(activos, diasJugados) {
    const orden = ROTACION.filter(id => activos.includes(id));
    if (orden.length <= JUEGOS_POR_SESION) return orden;
    const inicio = diasJugados * JUEGOS_POR_SESION;
    return Array.from({ length: JUEGOS_POR_SESION }, (_, i) => orden[(inicio + i) % orden.length]);
}

// Qué juegos tocan hoy, cuáles se han hecho y con qué nivel toca cada uno: el que haya elegido para la
// próxima vez o, si no, el último que usó.
// `partidas` va de la más reciente a la más antigua
function resumirSesion(juegos, partidas, { ahora = new Date(), nivelesElegidos = {} } = {}) {
    const hoy = diaDe(ahora);
    // Sin contar hoy: la sesión no cambia mientras se juega
    const diasJugados = new Set(partidas.map(p => diaDe(p.fecha)).filter(dia => dia !== hoy)).size;
    return {
        juegos: elegirJuegos(juegos.map(j => j.id_juego), diasJugados).map(id_juego => {
            const ultima = partidas.find(p => p.juego_id === id_juego);
            return {
                juego_id: id_juego,
                nivel: nivelesElegidos[id_juego] ?? ultima?.nivel ?? 'facil',
                hecho: ultima !== undefined && diaDe(ultima.fecha) === hoy
            };
        }),
        primeraVez: partidas.length === 0,
        racha: calcularRacha(partidas.map(p => p.fecha), ahora).actual
    };
}

module.exports = { diaDe, calcularRacha, elegirJuegos, resumirSesion };
