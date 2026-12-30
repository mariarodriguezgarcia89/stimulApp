// «Mantener la sesión iniciada»: el JWT sigue durando 1 hora y una cookie permite pedir otro sin
// volver a escribir la contraseña. La página no puede leer la cookie (httpOnly) y en la BD solo
// se guarda su huella, así que se puede anular en cualquier momento
const crypto = require('crypto');
const { Op } = require('sequelize');
const { SesionRecordada } = require('../models');

const COOKIE = 'stimulapp_sesion';
// Días sin entrar hasta que se vuelve a pedir la contraseña. Si cambia, actualizar PrivacidadView.vue
const DIAS_VALIDEZ = 60;
const MS_VALIDEZ = DIAS_VALIDEZ * 24 * 60 * 60 * 1000;

const calcularHuella = valor => crypto.createHash('sha256').update(valor).digest('hex');
const caducidad = ahora => new Date(ahora.getTime() + MS_VALIDEZ);

// 'strict': el navegador solo la envía desde nuestra web. El frontend y la API tienen que
// compartir dominio (app.ejemplo.com y api.ejemplo.com, por ejemplo)
const opcionesCookie = () => ({
    httpOnly: true,
    sameSite: 'strict',
    secure: (process.env.BACKEND_URL ?? '').startsWith('https://')
});

function leerCookie(req) {
    return req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{64})(?:;|$)`))?.[1] ?? null;
}

function guardarCookie(res, valor) {
    res.cookie(COOKIE, valor, { ...opcionesCookie(), maxAge: MS_VALIDEZ });
}

// Recuerda a la persona en este dispositivo
async function recordarSesion(res, usuarioId, ahora = new Date()) {
    const valor = crypto.randomBytes(32).toString('hex');
    await SesionRecordada.create({ usuario_id: usuarioId, huella: calcularHuella(valor), expira_en: caducidad(ahora) });
    guardarCookie(res, valor);
}

// Devuelve el id de la persona recordada en este dispositivo y alarga el plazo, o null si no vale
async function renovarSesion(req, res, ahora = new Date()) {
    const valor = leerCookie(req);
    const sesion = valor && await SesionRecordada.findOne({
        where: { huella: calcularHuella(valor), expira_en: { [Op.gt]: ahora } }
    });
    if (!sesion) return null;

    await sesion.update({ expira_en: caducidad(ahora) });
    guardarCookie(res, valor);
    return sesion.usuario_id;
}

// Olvida este dispositivo
async function olvidarSesion(req, res) {
    const valor = leerCookie(req);
    if (!valor) return;
    await SesionRecordada.destroy({ where: { huella: calcularHuella(valor) } });
    res.clearCookie(COOKIE, opcionesCookie());
}

// Olvida todos los dispositivos de una persona. Con `req`, conserva el que hace la petición
async function olvidarDispositivos(usuarioId, { req, transaction } = {}) {
    const actual = req && leerCookie(req);
    await SesionRecordada.destroy({
        where: { usuario_id: usuarioId, ...(actual && { huella: { [Op.ne]: calcularHuella(actual) } }) },
        transaction
    });
}

const borrarSesionesCaducadas = (ahora = new Date()) =>
    SesionRecordada.destroy({ where: { expira_en: { [Op.lte]: ahora } } });

module.exports = { recordarSesion, renovarSesion, olvidarSesion, olvidarDispositivos, borrarSesionesCaducadas };
