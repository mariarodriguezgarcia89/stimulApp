// Letra y gráficos de los informes, dentro del propio HTML: al abrirlo no se pide nada a
// otros servidores (verían la IP de quien lo abre) y se genera igual sin conexión
const fs = require('fs');
const path = require('path');

const FUENTES = [
    { familia: 'Cormorant Garamond', paquete: 'cormorant-garamond', pesos: [300, 400, 600, 700] },
    { familia: 'Jost', paquete: 'jost', pesos: [400, 500, 600] }
];

// latin-ext añade letras de otros idiomas (Ł, Ș, Ğ...) que pueden aparecer en los nombres
const ALFABETOS = {
    'latin-ext': 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1E00-1E9F, U+1EF2-1EFF, U+20A0-20AB, U+20AD-20C0',
    latin: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'
};

function cargarFuentes() {
    return FUENTES.flatMap(({ familia, paquete, pesos }) => pesos.flatMap(peso =>
        Object.entries(ALFABETOS).map(([alfabeto, rango]) => {
            const fichero = require.resolve(`@fontsource/${paquete}/files/${paquete}-${alfabeto}-${peso}-normal.woff2`);
            const datos = fs.readFileSync(fichero).toString('base64');
            return `@font-face{font-family:'${familia}';font-weight:${peso};font-display:swap;`
                + `src:url(data:font/woff2;base64,${datos}) format('woff2');unicode-range:${rango}}`;
        })
    )).join('\n');
}

function cargarChart() {
    const fichero = path.join(path.dirname(require.resolve('chart.js')), 'chart.umd.js');
    return fs.readFileSync(fichero, 'utf8').replace(/\/\/# sourceMappingURL=.*\s*$/, '');
}

// Se leen una sola vez, al generar el primer informe
let recursos = null;

// Sustituye las marcas de la cabecera de la plantilla (solo la primera de cada una)
function incrustarRecursos(html) {
    recursos ??= { fuentes: cargarFuentes(), chart: cargarChart() };
    return html
        .replace('/*@FUENTES*/', () => recursos.fuentes)
        .replace('/*@CHART_JS*/', () => recursos.chart);
}

module.exports = { incrustarRecursos };
