// Servicio de informes: genera PDFs de seguimiento cognitivo y los envía por correo a usuarios y cuidadores
const { sequelize, Usuario, Partida } = require('../models/index.js');
const { transporter, generarHTMLEmail, botonEmail, NOTA_PREFERENCIAS, urlWeb } = require('./emailService.js');
const { destinatarioCuidador } = require('./cuidadorService.js');
const puppeteer = require('puppeteer');
const { Op } = require('sequelize');
const fs = require('fs');
const path = require('path');
const { escaparHTML } = require('../utils/escaparHTML.js');
const { calcularDatosBase, porcentajeAciertos, REQUIERE_ATENCION } = require('./calculoInforme.js');
const { diaDe } = require('./sesionService');
const { incrustarRecursos } = require('./recursosInforme.js');
const { guardarInforme, limpiarInformesAntiguos } = require('./almacenInformes.js');

// Plantillas HTML cargadas una sola vez al iniciar el módulo
const TEMPLATE_CUIDADOR = fs.readFileSync(
    path.join(__dirname, '../templates/informe-cuidador.html'),
    'utf8'
);
const TEMPLATE_USUARIO = fs.readFileSync(
    path.join(__dirname, '../templates/informe-usuario.html'),
    'utf8'
);

// Constantes compartidas entre ambos informes
const INFO_JUEGOS = {
    1: { nombre: 'Acaba el Refrán',      area: 'Lenguaje · Memoria semántica',       areaCognitiva: 'Memoria semántica' },
    2: { nombre: 'Encuentra el Intruso',  area: 'Atención · Funciones ejecutivas',    areaCognitiva: 'Atención selectiva' },
    3: { nombre: 'Memory',               area: 'Memoria visual · Atención espacial',  areaCognitiva: 'Memoria visual' },
    4: { nombre: 'La compra',            area: 'Cálculo · Funciones ejecutivas',     areaCognitiva: 'Cálculo' },
    5: { nombre: 'Paso a paso',          area: 'Planificación · Funciones ejecutivas', areaCognitiva: 'Planificación' }
};

const COLORES_JUEGO = {
    1: '#7B2D3E',
    2: '#3A6B4A',
    3: '#1A4A6B',
    4: '#8A5A12',
    5: '#5B4A8A'
};

// Cómo se muestra cada nivel de rendimiento: clase CSS y color, etiqueta para el cuidador,
// mensaje para el usuario y grupo de recomendaciones. El criterio está en criterioRendimiento.js
const PRESENTACION = {
    'por-encima': {
        clase: 'bien', color: '#3A6B4A', etiqueta: '↑ Por encima de lo habitual',
        mensaje: '¡Este mes te has superado! 🎉', recomendaciones: 'bien'
    },
    'habitual': {
        clase: 'bien', color: '#3A6B4A', etiqueta: '✓ En su línea habitual',
        mensaje: '¡Sigues en tu línea, muy bien! 👏', recomendaciones: 'bien'
    },
    'algo-por-debajo': {
        clase: 'bajo', color: '#9C4F10', etiqueta: '↓ Algo por debajo',
        mensaje: 'Este mes te ha costado un poquito más. Es normal: no todos los meses son iguales. 💪', recomendaciones: 'bajas'
    },
    'bastante-por-debajo': {
        clase: 'bajo', color: '#9C4F10', etiqueta: '↓ Bastante por debajo',
        mensaje: 'Este mes te ha costado más. Ve a tu ritmo y elige el nivel con el que estés a gusto. 🙌', recomendaciones: 'muyBajas'
    },
    [REQUIERE_ATENCION]: {
        clase: 'alerta', color: '#8B2020', etiqueta: 'Conviene consultarlo',
        mensaje: 'Este mes te ha costado más. Ve a tu ritmo y elige el nivel con el que estés a gusto. 🙌', recomendaciones: 'muyBajas'
    },
    // Sin comparación se proponen ejercicios generales, sin valorar el rendimiento
    'sin-datos': {
        clase: 'sin-datos', color: '#6B5460', etiqueta: 'Aún sin comparación',
        mensaje: '¡Sigue jugando y pronto podrás ver aquí tu evolución! 🌱', recomendaciones: 'bajas'
    }
};

// Diferencia con la media histórica, con signo: 87 → "-13%", 120 → "+20%"
function textoVariacion(porcentaje) {
    const variacion = porcentaje - 100;
    return `${variacion > 0 ? '+' : ''}${variacion}%`;
}

function calcularFechas() {
    const hoy    = new Date();
    const hace30 = new Date(); hace30.setDate(hoy.getDate() - 30);
    return {
        fechaHoy: hoy.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }),
        fechaIni: hace30.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }),
        fechaFin: hoy.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
    };
}

const plural = (n, singular, varios) => `${n} ${n === 1 ? singular : varios}`;

// ['Memory', 'Acaba el Refrán'] → "Memory y Acaba el Refrán"
const unirNombres = ids => new Intl.ListFormat('es').format(ids.map(id => INFO_JUEGOS[id]?.nombre || `Juego ${id}`));

// Resumen que abre el informe del cuidador: cómo ha ido el mes y si tiene que hacer algo.
// Manda el peor nivel del mes: lo demás está en la tarjeta de cada juego
function resumenCuidador(nombre, juegosConDatos, comparacionPorJuego) {
    const conNivel = (...niveles) => juegosConDatos.filter(id => niveles.includes(comparacionPorJuego[id].nivel));

    const consultar = conNivel(REQUIERE_ATENCION);
    if (consultar.length)
        return `${nombre} lleva dos meses bastante por debajo de lo habitual en ${unirNombres(consultar)}. Le recomendamos comentarlo con su médico.`;

    const porDebajo = conNivel('algo-por-debajo', 'bastante-por-debajo');
    if (porDebajo.length)
        return `${nombre} ha bajado en ${unirNombres(porDebajo)}. Puede ser una variación normal. Basta con observar cómo está en el día a día.`;

    const porEncima = conNivel('por-encima');
    if (porEncima.length)
        return `${nombre} ha ido mejor de lo habitual en ${unirNombres(porEncima)}. No tiene que hacer nada especial.`;

    if (conNivel('habitual').length)
        return `${nombre} ha tenido un mes dentro de lo habitual. No tiene que hacer nada especial.`;

    return 'Todavía no hay partidas suficientes para comparar este mes con los anteriores.';
}

// Genera el HTML del informe para el cuidador: gráficos, valoraciones orientativas y notas
function generarHTMLCuidador(usuario, partidas, historico, diasUnicos) {

    let html = TEMPLATE_CUIDADOR;

    // Construye el nombre completo evitando duplicar nombre dentro de apellidos
        // Escapados: van dentro del HTML del informe
        const nombre = escaparHTML((usuario.nombre || '').trim());
        const apellidos = escaparHTML((usuario.apellidos || '').trim());

        let nombreCompleto;
        if (!apellidos) {
            nombreCompleto = nombre;
        } else if (apellidos.toLowerCase().startsWith(nombre.toLowerCase() + ' ')) {
            nombreCompleto = apellidos;
        } else {
            nombreCompleto = `${nombre} ${apellidos}`;
        }

    const { partidasPorJuego, juegosConDatos, comparacionPorJuego } = calcularDatosBase(partidas, historico);

    // Datos para el gráfico de barras
    const datosBarras = {
        labels:    juegosConDatos.map(id => INFO_JUEGOS[id]?.nombre || `Juego ${id}`),
        historico: juegosConDatos.map(id => comparacionPorJuego[id].historico),
        actual:    juegosConDatos.map(id => comparacionPorJuego[id].actual)
    };

    const coloresActual = juegosConDatos.map(id => PRESENTACION[comparacionPorJuego[id].nivel].color);

    // Datos para el gráfico de línea temporal: en porcentaje de aciertos, porque
    // cada juego y nivel tiene un máximo de puntos distinto
    const coloresLinea = juegosConDatos.map(id => COLORES_JUEGO[id] || '#7B2D3E');
    const todasLasFechas = [...new Set(
        partidas.map(p => diaDe(p.fecha))
    )].sort();
    const fechasFormateadas = todasLasFechas.map(f =>
        new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
    );
    const seriesLinea = juegosConDatos.map((id, idx) => {
        const puntosPorFecha = {};
        partidasPorJuego[id].forEach(p => {
            const fecha = diaDe(p.fecha);
            if (!puntosPorFecha[fecha]) puntosPorFecha[fecha] = [];
            puntosPorFecha[fecha].push(porcentajeAciertos(p));
        });
        return {
            label: INFO_JUEGOS[id]?.nombre || `Juego ${id}`,
            data: todasLasFechas.map(f => {
                const vals = puntosPorFecha[f];
                if (!vals) return null;
                return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
            }),
            borderColor: coloresLinea[idx],
            backgroundColor: coloresLinea[idx] + '15',
            tension: 0.4,
            pointRadius: 4,
            pointBackgroundColor: coloresLinea[idx],
            pointBorderColor: '#FDFAF5',
            pointBorderWidth: 2,
            spanGaps: true,
            fill: true
        };
    });
    const datosLinea = { fechas: fechasFormateadas, series: seriesLinea };

    const perfilCognitivo = generarPerfilCognitivoHTML(juegosConDatos, comparacionPorJuego);

    // Tarjetas de juego con valoración orientativa para el cuidador
    let tarjetasHTML = '';
    juegosConDatos.forEach(id => {
        const { actual: mediaActual, historico: mediaAnterior, porcentaje, nivel } = comparacionPorJuego[id];
        const { clase, etiqueta } = PRESENTACION[nivel];
        const variacion     = porcentaje === null ? null : textoVariacion(porcentaje);
        const anchoBar      = Math.min(porcentaje ?? 0, 100);

        const valoracion = obtenerValoracionCuidador(id, comparacionPorJuego[id], nombreCompleto);

        // Recomendación adicional solo tras dos meses seguidos bastante por debajo
        const recomendacionHTML = nivel === REQUIERE_ATENCION ? `
            <div class="clinical-note">
                <div class="clinical-note__title">Recomendación</div>
                <p class="clinical-note__text">Le recomendamos comentar estos resultados con el equipo médico de referencia de ${nombreCompleto} para una valoración más detallada, especialmente si usted ha observado dificultades en su vida diaria: desorientación, olvidos frecuentes de objetos o dificultad para seguir instrucciones visuales.</p>
            </div>` : '';

        tarjetasHTML += `
        <article class="juego-card juego-card--${clase}">
            <div class="juego-card__header">
                <div>
                    <h3 class="juego-card__title">${INFO_JUEGOS[id]?.nombre || `Juego ${id}`}</h3>
                    <div class="juego-card__area">${INFO_JUEGOS[id]?.area || ''}</div>
                </div>
                <span class="juego-card__badge juego-card__badge--${clase}">${etiqueta}</span>
            </div>
            <div class="juego-card__metrics">
                <div class="juego-card__metric">
                    <span class="juego-card__metric-value">${mediaAnterior ?? '—'}</span>
                    <span class="juego-card__metric-label">Media histórica</span>
                </div>
                <div class="juego-card__metric-divider"></div>
                <div class="juego-card__metric">
                    <span class="juego-card__metric-value">${mediaActual}</span>
                    <span class="juego-card__metric-label">Media actual</span>
                </div>
                <div class="juego-card__metric-divider"></div>
                <div class="juego-card__metric">
                    <span class="juego-card__metric-value juego-card__metric-value--${clase}">${variacion ?? '—'}</span>
                    <span class="juego-card__metric-label">Variación</span>
                </div>
            </div>
            <div class="juego-card__progress">
                <div class="juego-card__progress-labels">
                    <span>Rendimiento actual</span>
                    <span>${porcentaje === null ? 'Sin datos para comparar' : `${porcentaje}% respecto a histórico`}</span>
                </div>
                <div class="juego-card__progress-track">
                    <div class="juego-card__progress-fill juego-card__progress-fill--${clase}" style="width:${anchoBar}%"></div>
                </div>
            </div>
            <div class="juego-card__interpretation-block">
                <h4 class="juego-card__interpretation-title">Valoración orientativa</h4>
                <p class="juego-card__interpretation">${valoracion}</p>
            </div>
            ${recomendacionHTML}
        </article>`;
    });

    // Mensaje final adaptado según la frecuencia de uso del período
    const { fechaHoy, fechaIni, fechaFin } = calcularFechas();

    const mensajeFinal = diasUnicos >= 7
        ? `${nombreCompleto} ha demostrado constancia utilizando StimulApp durante este período. Su participación activa es clave para el seguimiento cognitivo. Le animamos a seguir a su lado en este proceso — su apoyo como cuidador/a marca la diferencia.`
        : `${nombreCompleto} ha utilizado StimulApp ${diasUnicos} días este período. Recordamos que cuantos más días practique, más completo y fiable será el seguimiento. Le animamos a motivar a ${nombreCompleto} para que use la aplicación con mayor frecuencia.`;

    const nombreCuidador = escaparHTML((usuario.nombre_cuidador || '').trim());

    // Sustitución de placeholders en la plantilla HTML del cuidador
    html = html.replaceAll('{{SALUDO}}',         nombreCuidador ? `Hola, ${nombreCuidador}` : 'Hola');
    html = html.replaceAll('{{NOMBRE_CORTO}}',   nombre);
    html = html.replaceAll('{{RESUMEN}}',        resumenCuidador(nombre, juegosConDatos, comparacionPorJuego));
    html = html.replaceAll('{{NOMBRE_USUARIO}}', nombreCompleto);
    html = html.replaceAll('{{INICIAL_USUARIO}}',       escaparHTML((usuario.nombre || '').trim().charAt(0).toUpperCase()));
    html = html.replaceAll('{{TOTAL_PARTIDAS}}',        partidas.length);
    html = html.replaceAll('{{DIAS_USO}}',              diasUnicos);
    html = html.replaceAll('{{TOTAL_JUEGOS}}',          juegosConDatos.length);
    html = html.replaceAll('{{FECHA_INICIO}}',          fechaIni);
    html = html.replaceAll('{{FECHA_FIN}}',             fechaFin);
    html = html.replaceAll('{{FECHA_GENERACION}}',      fechaHoy);
    html = html.replaceAll('{{MENSAJE_FINAL}}',         mensajeFinal);
    html = html.replaceAll('{{EMAIL_REMITENTE}}',       process.env.EMAIL_USER || 'stimulapp.alertas@gmail.com');
    html = html.replaceAll('{{TARJETAS_JUEGOS}}',       tarjetasHTML);
    html = html.replaceAll('{{PERFIL_COGNITIVO_HTML}}', perfilCognitivo);
    html = html.replaceAll('{{DATOS_BARRAS_JSON}}',     JSON.stringify(datosBarras));
    html = html.replaceAll('{{DATOS_LINEA_JSON}}',      JSON.stringify(datosLinea));
    html = html.replaceAll('{{COLORES_ACTUAL_JSON}}',   JSON.stringify(coloresActual));

    return html;
}

// Genera el HTML del informe para el usuario: puntuaciones, mensaje y un consejo por juego
function generarHTMLInformeUsuario(usuario, partidas, historico, diasUnicos) {

    let html = TEMPLATE_USUARIO;

    // Construye el nombre completo evitando duplicar nombre dentro de apellidos
        // Escapados: van dentro del HTML del informe
        const nombre = escaparHTML((usuario.nombre || '').trim());
        const apellidos = escaparHTML((usuario.apellidos || '').trim());

        let nombreCompleto;
        if (!apellidos) {
            nombreCompleto = nombre;
        } else if (apellidos.toLowerCase().startsWith(nombre.toLowerCase() + ' ')) {
            nombreCompleto = apellidos;
        } else {
            nombreCompleto = `${nombre} ${apellidos}`;
        }

    const { juegosConDatos, comparacionPorJuego } = calcularDatosBase(partidas, historico);

    let tarjetasHTML = '';
    juegosConDatos.forEach(id => {
        const { actual: mediaActual, historico: mediaAnterior, nivel } = comparacionPorJuego[id];
        const { clase, mensaje } = PRESENTACION[nivel];

        // Lo habitual solo se muestra si hay con qué comparar
        const mediaAnteriorHTML = mediaAnterior === null ? '' : `
                <div class="score-compare__item">
                    <div class="score-compare__label">Lo habitual en ti</div>
                    <div class="score-compare__value">${mediaAnterior}</div>
                    <div class="score-compare__unit">puntos</div>
                </div>
                <div class="score-compare__arrow" aria-hidden="true">→</div>`;

        // Nota solo tras dos meses seguidos bastante por debajo
        const notaHTML = nivel === REQUIERE_ATENCION
            ? '<p class="nota-box">Si has notado algún cambio que te preocupe, coméntalo con alguien de confianza o con tu médico.</p>'
            : '';

        tarjetasHTML += `
        <article class="juego-card juego-card--${clase}">
            <h3 class="juego-card__title">${INFO_JUEGOS[id]?.nombre || `Juego ${id}`}</h3>
            <div class="juego-card__message juego-card__message--${clase}">${mensaje}</div>
            <div class="score-compare">
                ${mediaAnteriorHTML}
                <div class="score-compare__item score-compare__item--highlight score-compare__item--${clase}">
                    <div class="score-compare__label">Este mes</div>
                    <div class="score-compare__value">${mediaActual}</div>
                    <div class="score-compare__unit">puntos</div>
                </div>
            </div>
            ${clase === 'bien' ? '' : '<div class="reco-title">Te recomendamos</div>'}
            <ul class="reco-list">
                <li>${obtenerConsejoUsuario(id, nivel)}</li>
            </ul>
            ${notaHTML}
        </article>`;
    });

    // Mensaje final adaptado según la frecuencia de uso del período
    const { fechaHoy, fechaIni, fechaFin } = calcularFechas();

    const mensajeFinal = diasUnicos >= 7
        ? `Has jugado ${diasUnicos} días este mes. ¡Gracias por tu constancia, ${nombre}!`
        : `Unos minutos de vez en cuando ya cuentan. ¡Te esperamos, ${nombre}!`;

    // Sustitución de placeholders en la plantilla HTML del usuario
    html = html.replaceAll('{{NOMBRE_CORTO}}',     nombre);
    html = html.replaceAll('{{ACTIVIDAD}}',        `${plural(partidas.length, 'partida', 'partidas')} en ${plural(diasUnicos, 'día', 'días')}`);
    html = html.replaceAll('{{NOMBRE_USUARIO}}', nombreCompleto);
    html = html.replaceAll('{{INICIAL_USUARIO}}',  escaparHTML((usuario.nombre || '').trim().charAt(0).toUpperCase()));
    html = html.replaceAll('{{TOTAL_PARTIDAS}}',   partidas.length);
    html = html.replaceAll('{{DIAS_USO}}',         diasUnicos);
    html = html.replaceAll('{{TOTAL_JUEGOS}}',     juegosConDatos.length);
    html = html.replaceAll('{{FECHA_INICIO}}',     fechaIni);
    html = html.replaceAll('{{FECHA_FIN}}',        fechaFin);
    html = html.replaceAll('{{FECHA_GENERACION}}', fechaHoy);
    html = html.replaceAll('{{MENSAJE_FINAL}}',    mensajeFinal);
    html = html.replaceAll('{{EMAIL_REMITENTE}}',  process.env.EMAIL_USER || 'stimulapp.alertas@gmail.com');
    html = html.replaceAll('{{TARJETAS_JUEGOS}}',  tarjetasHTML);

    return html;
}

// Genera las barras horizontales del perfil cognitivo para el informe del cuidador
function generarPerfilCognitivoHTML(juegosConDatos, comparacionPorJuego) {
    // Ordena las áreas de mayor a menor porcentaje y genera las barras HTML
    const areas = juegosConDatos.map(id => ({
        nombre:     INFO_JUEGOS[id]?.areaCognitiva || `Área ${id}`,
        porcentaje: comparacionPorJuego[id].porcentaje,
        clase:      PRESENTACION[comparacionPorJuego[id].nivel].clase
    }));
    areas.sort((a, b) => b.porcentaje - a.porcentaje);

    return areas.map(a => `
          <div class="perfil-bar">
            <div class="perfil-bar__label">${a.nombre}</div>
            <div class="perfil-bar__track"><div class="perfil-bar__fill perfil-bar__fill--${a.clase}" style="width:${Math.min(a.porcentaje ?? 0, 100)}%"></div></div>
            <div class="perfil-bar__value">${a.porcentaje === null ? '—' : `${a.porcentaje}%`}</div>
          </div>`
    ).join('');
}

// Qué conviene observar en el día a día según el área de cada juego
const AREA_JUEGO = {
    1: {
        tareas: 'lenguaje y memoria semántica',
        observar: 'le cuesta encontrar palabras en las conversaciones o completar frases habituales'
    },
    2: {
        tareas: 'atención selectiva y funciones ejecutivas',
        observar: 'se distrae con frecuencia o le cuesta completar tareas cotidianas'
    },
    3: {
        tareas: 'memoria visual y atención espacial',
        observar: 'le cuesta orientarse o recordar dónde están los objetos'
    },
    4: {
        tareas: 'cálculo y manejo del dinero',
        observar: 'le cuesta contar el dinero, comprobar el cambio o hacer la compra'
    },
    5: {
        tareas: 'planificación y organización de tareas',
        observar: 'le cuesta seguir los pasos de tareas habituales, como cocinar o poner la lavadora'
    }
};

// Compara la media del mes con la histórica, sin valorar si es mucho o poco
function compararConHistorico(porcentaje) {
    const variacion = porcentaje - 100;
    if (variacion > 0) return `supera su media histórica en un ${variacion}%`;
    if (variacion === 0) return 'está al nivel de su media histórica';
    return `se sitúa un ${Math.abs(variacion)}% por debajo de su media histórica`;
}

// Devuelve el texto de valoración por juego y nivel, dirigido al cuidador.
// Describe las puntuaciones y orienta: no interpreta causas ni diagnostica
function obtenerValoracionCuidador(juegoId, { nivel, porcentaje, actual }, nombreUsuario) {
    if (nivel === 'sin-datos')
        return `Todavía no hay partidas suficientes del mismo nivel para comparar este mes con los anteriores. Cuando ${nombreUsuario} juegue más, el informe mostrará su evolución en esta área.`;

    const { tareas, observar } = AREA_JUEGO[juegoId];
    const inicio = `El rendimiento de ${nombreUsuario} en tareas de ${tareas}`;
    const puntos = `La puntuación actual (${actual} puntos) ${compararConHistorico(porcentaje)}`;

    const valoraciones = {
        'por-encima': `${inicio} está <strong>por encima de lo habitual</strong>. ${puntos}. Anímele a seguir practicando.`,
        'habitual': `${inicio} está <strong>en su línea habitual</strong>. ${puntos}, dentro de lo que suelen variar sus partidas. Anímele a seguir practicando.`,
        'algo-por-debajo': `${inicio} está <strong>algo por debajo</strong> de lo habitual. ${puntos}. Puede ser una variación normal de un mes a otro. Si le parece, observe si ${observar}.`,
        'bastante-por-debajo': `${inicio} está <strong>bastante por debajo</strong> de lo habitual. ${puntos}. Un solo mes con peores resultados puede deberse a muchos motivos, como el cansancio, el estado de ánimo o un cambio de medicación. Le recomendamos observar si ${observar}. Si se repite el próximo mes, se lo indicaremos.`,
        [REQUIERE_ATENCION]: `${inicio} lleva <strong>dos meses seguidos bastante por debajo</strong> de lo habitual. ${puntos}. Le pedimos que preste atención a si ${observar}.`
    };
    return valoraciones[nivel];
}

// Devuelve un consejo según el juego y el nivel de rendimiento para el informe del usuario.
// Cambia cada mes para que no se repita siempre el mismo
function obtenerConsejoUsuario(juegoId, nivel) {
    const categoria = PRESENTACION[nivel].recomendaciones;
    if (categoria === 'bien') return 'Se te da bien este juego. ¡Sigue disfrutándolo!';

    const recomendacionesPorJuego = {
        1: { // Acaba el refrán
            bajas: [
                "Elige una palabra nueva del diccionario y úsala 3 veces al día.",
                "Haz una lista de 10 nombres de flores, ciudades o países.",
                "Lee una noticia breve y resúmela en voz alta al terminar."
            ],
            muyBajas: [
                "Canta canciones populares para estimular la evocación de palabras.",
                "Nombra 5 objetos que veas en la habitación ahora mismo.",
                "Completa frases cotidianas simples (ej: 'Bebo agua en un...') en voz alta."
            ]
        },
        2: { // Encuentra el intruso
            bajas: [
                "Realiza la lista de la compra clasificando los productos por categorías.",
                "Intenta cepillarte los dientes con la mano no dominante.",
                "Lleva el cálculo mental aproximado de los precios en el supermercado."
            ],
            muyBajas: [
                "Separa un puñado de legumbres mezcladas (lentejas de garbanzos).",
                "Sigue visualmente el segundero de un reloj durante un minuto.",
                "Ordena los cubiertos del cajón prestando atención total a su forma."
            ]
        },
        3: { // Memory
            bajas: [
                "Observa un escaparate 30 segundos y recuerda 5 objetos al girarte.",
                "Resuelve un pasatiempo de 'encuentra las 7 diferencias'."
            ],
            muyBajas: [
                "Mira una foto familiar y describe el color de la ropa de todos.",
                "Trata de visualizar mentalmente el plato de comida de ayer.",
                "Juega a esconder un objeto en la sala y recuérdalo tras 2 minutos."
            ]
        },
        4: { // La compra
            bajas: [
                "Suma de cabeza lo que cuestan dos o tres productos antes de pagar.",
                "Comprueba el cambio con calma cuando te lo den.",
                "Repasa un tique de la compra y busca lo más caro y lo más barato."
            ],
            muyBajas: [
                "Separa las monedas de tu monedero por su valor.",
                "Cuenta de 5 en 5 hasta 50, y luego de 10 en 10 hasta 100.",
                "Junta 2 euros con monedas de distintas maneras."
            ]
        },
        5: { // Paso a paso
            bajas: [
                "Antes de cocinar, repasa la receta y piensa qué harás primero.",
                "Escribe por la mañana tres cosas que quieras hacer hoy y en qué orden.",
                "Explica a alguien, paso a paso, cómo se hace tu plato preferido."
            ],
            muyBajas: [
                "Haz una sola cosa cada vez y termínala antes de empezar otra.",
                "Prepara todo lo que necesitas antes de ponerte con una tarea.",
                "Di en voz alta cada paso mientras preparas el desayuno."
            ]
        }
    };

    const consejos = recomendacionesPorJuego[juegoId][categoria];
    return consejos[new Date().getMonth() % consejos.length];
}

// Partidas anteriores a la fecha dada, con lo justo para calcular la referencia de la persona
function obtenerHistorico(usuarioId, antesDe) {
    return Partida.findAll({
        where: { usuario_id: usuarioId, fecha: { [Op.lt]: antesDe } },
        attributes: ['juego_id', 'nivel', 'puntuacion', 'fecha'],
        raw: true
    });
}

// Genera y envía los informes mensuales en PDF a cada usuario y su cuidador
async function enviarInformes() {
    limpiarInformesAntiguos();

    // Ni las cuentas desactivadas ni quien no ha aceptado la política de privacidad
    const usuarios = await Usuario.findAll({ where: { activo: true, privacidad_version: { [Op.ne]: null } } });
    const browser = await puppeteer.launch();

    try {
        for (const usuario of usuarios) {
            try {
                const cuidador = destinatarioCuidador(usuario);
                // Sin correo propio, recibe_informe es el del cuidador que le lleva la aplicación
                const paraUsuario = usuario.recibe_informe && usuario.email;
                if (!paraUsuario && !cuidador) continue;

                const hoy = new Date();
                const hace30dias = new Date();
                hace30dias.setDate(hoy.getDate() - 30);

                const partidas = await Partida.findAll({
                    where: { usuario_id: usuario.id_usuario, fecha: { [Op.gte]: hace30dias } }
                });

                if (partidas.length === 0) continue;

                const historico = await obtenerHistorico(usuario.id_usuario, hace30dias);
                const diasUso    = new Set(partidas.map(p => new Date(p.fecha).toDateString()));
                const diasUnicos = diasUso.size;
                if (paraUsuario) {
                    await enviarInformeUsuario(browser, usuario, generarHTMLInformeUsuario(usuario, partidas, historico, diasUnicos));
                }
                if (cuidador) {
                    await enviarInformeCuidador(browser, usuario, cuidador, generarHTMLCuidador(usuario, partidas, historico, diasUnicos));
                }

                // Solo el id en el log: nada de datos personales
                console.log(`✅ Informes enviados (usuario ${usuario.id_usuario})`);

            } catch (err) {
                console.error(`❌ Error en los informes del usuario ${usuario.id_usuario}:`, err.message);
            }
        }
    } finally {
        await browser.close();
    }
}

// Convierte un informe en PDF de una sola página continua, con la altura de su contenido
async function crearPDF(browser, html, { conGraficos = false } = {}) {
    const page = await browser.newPage();
    try {
        await page.setViewport({ width: 794, height: 1123 });
        await page.setContent(html, { waitUntil: 'networkidle0' });
        await page.emulateMediaType('screen');
        await page.evaluate(() => document.fonts.ready);
        if (conGraficos) {
            await page.waitForFunction('window.chartsReady === true', { timeout: 10000 });
            await new Promise(r => setTimeout(r, 500));
        }

        const altura = await page.evaluate(() => {
            const rect = document.querySelector('.report-footer').getBoundingClientRect();
            return Math.ceil(rect.bottom + window.scrollY);
        });
        return await page.pdf({
            printBackground: true,
            width: '794px',
            height: `${altura}px`,
            margin: { top: '0', bottom: '0', left: '0', right: '0' },
            pageRanges: '1'
        });
    } finally {
        await page.close();
    }
}

async function enviarInformeUsuario(browser, usuario, htmlInforme) {
    const nombre = escaparHTML(usuario.nombre);
    const informe = incrustarRecursos(htmlInforme);
    const enlace = guardarInforme(informe, usuario.id_usuario);
    const pdf = await crearPDF(browser, informe);

    await transporter.sendMail({
        from:        process.env.EMAIL_USER,
        to:          usuario.email,
        subject:     'Tu informe mensual de StimulApp 📋',
        html:        generarHTMLEmail({
            saludo:  `Hola, ${nombre} 😊`,
            icono:   '📋',
            titulo:  'Tu informe mensual está listo',
            cuerpo:  `<p>Te enviamos tu informe de seguimiento del último mes en StimulApp.</p>
                      <p>En él encontrarás un resumen de todas las partidas que has jugado, cómo ha evolucionado tu rendimiento en cada juego y recomendaciones personalizadas para seguir mejorando.</p>
                      <p>Puedes verlo pulsando el botón o descargarlo en PDF desde el archivo adjunto.</p>
                      <p>¡Sigue adelante, ${nombre}! Cada día que practicas estás cuidando tu mente. 🧠</p>`,
            boton:   botonEmail(enlace, 'Ver mi informe') + NOTA_PREFERENCIAS
        }),
        attachments: [{ filename: 'informe_usuario.pdf', content: pdf }]
    });
}

async function enviarInformeCuidador(browser, usuario, destinatario, htmlInforme) {
    const nombre = escaparHTML(usuario.nombre);
    const cuidador = escaparHTML(destinatario.nombre || '');
    const informe = incrustarRecursos(htmlInforme);
    const enlace = guardarInforme(informe, usuario.id_usuario);
    const pdf = await crearPDF(browser, informe, { conGraficos: true });

    await transporter.sendMail({
        from:        process.env.EMAIL_USER,
        to:          destinatario.email,
        subject:     `Informe mensual de ${usuario.nombre} — StimulApp 📋`,
        html:        generarHTMLEmail({
            saludo:  cuidador ? `Hola, ${cuidador}:` : 'Hola:',
            icono:   '📋',
            titulo:  `Informe mensual de ${nombre}`,
            cuerpo:  `<p>Le adjuntamos el informe de seguimiento cognitivo correspondiente al último mes de actividad de <strong>${nombre}</strong> en StimulApp. Puede consultarlo en PDF adjunto o verlo online pulsando el botón.</p>`,
            boton:   botonEmail(enlace, 'Ver informe online') + destinatario.nota
        }),
        attachments: [{ filename: 'informe_cuidador.pdf', content: pdf }]
    });
}

// Días sin actividad tras los que se envía el recordatorio
const DIAS_INACTIVIDAD = 7;
const MS_DIA = 24 * 60 * 60 * 1000;

// Devuelve los usuarios activos cuya última actividad (última partida o, si nunca han
// jugado, el alta) cae en la franja de 24 horas que empezó hace DIAS_INACTIVIDAD + 1 días.
// Como la tarea corre una vez al día, cada periodo de inactividad entra en la franja
// un solo día: un único recordatorio por periodo, y otro si vuelve a jugar y lo deja
async function usuariosParaRecordatorio(ahora) {
    const desde = new Date(ahora.getTime() - (DIAS_INACTIVIDAD + 1) * MS_DIA);
    const hasta = new Date(ahora.getTime() - DIAS_INACTIVIDAD * MS_DIA);
    const enFranja = { [Op.gte]: desde, [Op.lt]: hasta };

    // Quienes jugaron por última vez dentro de la franja (el filtro se hace en la BD)
    const ultimas = await Partida.findAll({
        attributes: ['usuario_id'],
        group: ['usuario_id'],
        having: sequelize.where(sequelize.fn('MAX', sequelize.col('fecha')), enFranja),
        raw: true
    });

    // Quienes se dieron de alta dentro de la franja y no han jugado nunca
    const nuevos = await Usuario.findAll({
        where: { activo: true, createdAt: enFranja },
        attributes: ['id_usuario'],
        include: [{ model: Partida, attributes: [], required: false }],
        group: ['usuarios.id_usuario'],
        having: sequelize.where(sequelize.fn('COUNT', sequelize.col('partidas.id_partida')), 0),
        raw: true
    });

    const ids = [...ultimas.map(p => p.usuario_id), ...nuevos.map(u => u.id_usuario)];
    if (ids.length === 0) return [];
    return Usuario.findAll({
        where: { id_usuario: ids, activo: true, recibe_recordatorio: true, privacidad_version: { [Op.ne]: null } },
        attributes: ['id_usuario', 'nombre', 'email']
    });
}

// Envía el recordatorio a quienes han dejado de jugar. Un fallo con un usuario
// no impide enviar a los demás. Devuelve el recuento para el log
async function enviarRecordatorioInactividad(ahora = new Date()) {
    const usuarios = await usuariosParaRecordatorio(ahora);
    const enlace = urlWeb();
    let enviados = 0;
    let fallidos = 0;

    for (const usuario of usuarios) {
        try {
            const htmlInactividad = generarHTMLEmail({
                saludo:  `Hola, ${escaparHTML(usuario.nombre)}`,
                icono:   '🧠',
                titulo:  '¡Te echamos de menos!',
                cuerpo:  `<p>Llevamos unos días sin verte por aquí. Tu gimnasio mental sigue abierto y tus juegos favoritos te están esperando.</p>
                          <p>Recuerda que unos pocos minutos al día marcan la diferencia. ¿Te animas con una partida hoy?</p>`,
                boton:   botonEmail(enlace, 'Volver a jugar') + NOTA_PREFERENCIAS
            });

            await transporter.sendMail({
                from:    process.env.EMAIL_USER,
                to:      usuario.email,
                subject: '¡Te echamos de menos! 🧠 — StimulApp',
                html:    htmlInactividad
            });
            enviados++;
        } catch (err) {
            fallidos++;
            // Solo el id en el log: nada de datos personales
            console.error(`❌ Recordatorio no enviado al usuario ${usuario.id_usuario}:`, err.message);
        }
    }

    console.log(`Recordatorios de inactividad: ${enviados} enviados, ${fallidos} fallidos`);
    return { enviados, fallidos };
}

module.exports = { enviarInformes, obtenerHistorico, generarHTMLCuidador, generarHTMLInformeUsuario, enviarRecordatorioInactividad };
