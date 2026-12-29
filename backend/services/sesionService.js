// Días de juego: racha de días seguidos y sesión de hoy (una partida de cada juego)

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

// Qué juegos se han hecho hoy y con qué nivel toca cada uno: el último que usó la persona.
// `partidas` va de la más reciente a la más antigua
function resumirSesion(juegos, partidas, ahora = new Date()) {
    const hoy = diaDe(ahora);
    return {
        juegos: juegos.map(({ id_juego }) => {
            const ultima = partidas.find(p => p.juego_id === id_juego);
            return {
                juego_id: id_juego,
                nivel: ultima?.nivel ?? 'facil',
                hecho: ultima !== undefined && diaDe(ultima.fecha) === hoy
            };
        }),
        primeraVez: partidas.length === 0,
        racha: calcularRacha(partidas.map(p => p.fecha), ahora).actual
    };
}

module.exports = { diaDe, calcularRacha, resumirSesion };
