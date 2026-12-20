// Almacén privado de los informes HTML que se enlazan desde los correos.
// Los ficheros viven fuera de /public y se nombran con un token aleatorio de 256 bits:
// solo quien recibe el enlace puede abrir el informe, y no se puede adivinar el de otra persona.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DIRECTORIO = path.join(__dirname, '../storage/informes');
const FORMATO_TOKEN = /^[A-Za-z0-9_-]{43}$/;   // 32 bytes en base64url
const DIAS_CADUCIDAD = 60;

const urlBackend = () => (process.env.BACKEND_URL || 'http://localhost:3000').replace(/\/+$/, '');

// Guarda el HTML y devuelve el enlace público (con el token) para el correo
function guardarInforme(html) {
    fs.mkdirSync(DIRECTORIO, { recursive: true });
    const token = crypto.randomBytes(32).toString('base64url');
    fs.writeFileSync(path.join(DIRECTORIO, `${token}.html`), html);
    return `${urlBackend()}/informes/${token}`;
}

// Ruta del fichero de un token, o null si el token no es válido, no existe o ha caducado
function rutaInforme(token) {
    if (!FORMATO_TOKEN.test(token)) return null;
    const ruta = path.join(DIRECTORIO, `${token}.html`);
    try {
        const { mtimeMs } = fs.statSync(ruta);
        if (Date.now() - mtimeMs > DIAS_CADUCIDAD * 24 * 60 * 60 * 1000) return null;
        return ruta;
    } catch {
        return null;
    }
}

// Borra los informes que ya han caducado
function limpiarInformesAntiguos(diasMaximos = DIAS_CADUCIDAD) {
    if (!fs.existsSync(DIRECTORIO)) return;

    const limiteMs = diasMaximos * 24 * 60 * 60 * 1000;
    let borrados = 0;

    for (const fichero of fs.readdirSync(DIRECTORIO)) {
        if (!fichero.endsWith('.html')) continue;
        const ruta = path.join(DIRECTORIO, fichero);
        try {
            if (Date.now() - fs.statSync(ruta).mtimeMs > limiteMs) {
                fs.unlinkSync(ruta);
                borrados++;
            }
        } catch (err) {
            console.error(`⚠️  No se pudo procesar ${fichero}:`, err.message);
        }
    }

    if (borrados > 0) console.log(`🧹 Limpieza: ${borrados} informe(s) antiguo(s) borrado(s).`);
}

module.exports = { guardarInforme, rutaInforme, limpiarInformesAntiguos, DIAS_CADUCIDAD };
