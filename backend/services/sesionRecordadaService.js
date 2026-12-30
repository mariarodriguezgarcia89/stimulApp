// «Mantener la sesión iniciada»: el JWT sigue durando 1 hora y una cookie permite pedir otro sin
// volver a escribir la contraseña. Se puede anular en cualquier momento
const { Op } = require('sequelize');
const { SesionRecordada } = require('../models');
const { nuevoSecreto, calcularHuella, leerCookie, guardarCookie, borrarCookie } = require('../utils/cookieSecreta');

const COOKIE = 'stimulapp_sesion';
// Días sin entrar hasta que se vuelve a pedir la contraseña. Si cambia, actualizar PrivacidadView.vue
const DIAS_VALIDEZ = 60;
const MS_VALIDEZ = DIAS_VALIDEZ * 24 * 60 * 60 * 1000;

const caducidad = ahora => new Date(ahora.getTime() + MS_VALIDEZ);

// Recuerda a la persona en este dispositivo
async function recordarSesion(res, usuarioId, ahora = new Date()) {
    const valor = nuevoSecreto();
    await SesionRecordada.create({ usuario_id: usuarioId, huella: calcularHuella(valor), expira_en: caducidad(ahora) });
    guardarCookie(res, COOKIE, valor, MS_VALIDEZ);
}

// Devuelve el id de la persona recordada en este dispositivo y alarga el plazo, o null si no vale
async function renovarSesion(req, res, ahora = new Date()) {
    const valor = leerCookie(req, COOKIE);
    const sesion = valor && await SesionRecordada.findOne({
        where: { huella: calcularHuella(valor), expira_en: { [Op.gt]: ahora } }
    });
    if (!sesion) return null;

    await sesion.update({ expira_en: caducidad(ahora) });
    guardarCookie(res, COOKIE, valor, MS_VALIDEZ);
    return sesion.usuario_id;
}

// Olvida este dispositivo
async function olvidarSesion(req, res) {
    const valor = leerCookie(req, COOKIE);
    if (!valor) return;
    await SesionRecordada.destroy({ where: { huella: calcularHuella(valor) } });
    borrarCookie(res, COOKIE);
}

// Olvida todos los dispositivos de una persona. Con `req`, conserva el que hace la petición
async function olvidarDispositivos(usuarioId, { req, transaction } = {}) {
    const actual = req && leerCookie(req, COOKIE);
    await SesionRecordada.destroy({
        where: { usuario_id: usuarioId, ...(actual && { huella: { [Op.ne]: calcularHuella(actual) } }) },
        transaction
    });
}

const borrarSesionesCaducadas = (ahora = new Date()) =>
    SesionRecordada.destroy({ where: { expira_en: { [Op.lte]: ahora } } });

module.exports = { recordarSesion, renovarSesion, olvidarSesion, olvidarDispositivos, borrarSesionesCaducadas };
