// Cuidador: la persona da permiso, el cuidador recibe un correo y solo si acepta
// se le envían informes y avisos. El mismo enlace le sirve después para darse de baja
const crypto = require('crypto');
const { Usuario } = require('../models');
const { enviarInvitacionCuidador, enviarAvisoPanel, notaBajaCuidador, notaCorreosGestor } = require('./emailService');

const MS_ENTRE_INVITACIONES = 24 * 60 * 60 * 1000;

// Enlace firmado: no se guarda en la BD y deja de valer si la persona cambia de cuidador
const firma = (id, email) => crypto.createHmac('sha256', process.env.JWT_SECRET)
    .update(`cuidador:${id}:${email}`).digest('base64url');
const tokenCuidador = usuario => `${usuario.id_usuario}.${firma(usuario.id_usuario, usuario.email_cuidador)}`;

function estadoCuidador(usuario) {
    if (!usuario.email_cuidador) return 'sin_cuidador';
    if (!usuario.cuidador_autorizado_en) return 'sin_autorizar';
    if (usuario.cuidador_rechazado_en) return 'rechazado';
    return usuario.cuidador_aceptado_en ? 'aceptado' : 'pendiente';
}

// Única condición para enviarle resultados de la persona
const cuidadorRecibe = usuario => estadoCuidador(usuario) === 'aceptado';

// A quién se envían el informe del cuidador y los avisos, y cómo puede dejar de recibirlos; null si a nadie.
// Quien lleva la aplicación de la persona lo elige en los datos de ella (recibe_informe)
function destinatarioCuidador(usuario) {
    if (usuario.gestor_email) {
        return usuario.recibe_informe ? { email: usuario.gestor_email, nombre: null, nota: notaCorreosGestor(usuario) } : null;
    }
    if (!cuidadorRecibe(usuario)) return null;
    return { email: usuario.email_cuidador, nombre: usuario.nombre_cuidador, nota: notaBajaCuidador(tokenCuidador(usuario)) };
}

// Ver los resultados en la aplicación es un permiso aparte, que la persona da en su perfil
const cuidadorPuedeVer = usuario => cuidadorRecibe(usuario) && Boolean(usuario.cuidador_panel_desde);

// Se puede repetir la invitación si aún no ha respondido y ha pasado un día (o si falló el envío)
const puedeReenviar = usuario => estadoCuidador(usuario) === 'pendiente'
    && (!usuario.cuidador_invitado_en || Date.now() - new Date(usuario.cuidador_invitado_en) >= MS_ENTRE_INVITACIONES);

const SIN_RESPUESTA = { cuidador_invitado_en: null, cuidador_aceptado_en: null, cuidador_rechazado_en: null };
const SIN_PANEL = { cuidador_panel_desde: null };

const datosAutorizacion = () => ({ ...SIN_RESPUESTA, cuidador_autorizado_en: new Date() });

// Envía la invitación sin hacer esperar a la persona. Si falla, se podrá reenviar
async function invitarCuidador(usuario) {
    await usuario.update({ cuidador_invitado_en: new Date() });
    enviarInvitacionCuidador({ usuario, token: tokenCuidador(usuario) }).catch(async err => {
        console.error(`Invitación al cuidador no enviada (usuario ${usuario.id_usuario}):`, err.message);
        await usuario.update({ cuidador_invitado_en: null }).catch(() => {});
    });
}

// Da o quita el permiso para ver los resultados. Si el cuidador ya había aceptado, se le cuenta por correo
async function permitirPanel(usuario, permite) {
    if (permite === undefined || permite === Boolean(usuario.cuidador_panel_desde)) return;
    await usuario.update({ cuidador_panel_desde: permite ? new Date() : null });
    if (cuidadorPuedeVer(usuario)) {
        enviarAvisoPanel({ usuario })
            .catch(err => console.error(`Aviso del panel no enviado (usuario ${usuario.id_usuario}):`, err.message));
    }
}

// Guarda, cambia o quita (email null) al cuidador. Devuelve false si falta el permiso de la persona.
// El permiso para ver los resultados es de un cuidador concreto: al cambiarlo hay que darlo de nuevo
async function guardarCuidador(usuario, { nombre, email, autoriza, permitePanel }) {
    if (!email) {
        await usuario.update({ ...SIN_RESPUESTA, ...SIN_PANEL, nombre_cuidador: null, email_cuidador: null, cuidador_autorizado_en: null });
        return true;
    }
    const esElMismo = email === usuario.email_cuidador?.toLowerCase() && usuario.cuidador_autorizado_en;
    if (esElMismo) {
        await usuario.update({ nombre_cuidador: nombre });
        await permitirPanel(usuario, permitePanel);
        return true;
    }
    if (!autoriza) return false;
    await usuario.update({ ...datosAutorizacion(), ...SIN_PANEL, nombre_cuidador: nombre, email_cuidador: email });
    await permitirPanel(usuario, permitePanel);
    await invitarCuidador(usuario);
    return true;
}

// Persona a la que corresponde el enlace de un cuidador, o null si ya no vale
async function buscarPorToken(token) {
    const partes = /^(\d{1,10})\.([\w-]{43})$/.exec(typeof token === 'string' ? token : '');
    if (!partes) return null;
    const usuario = await Usuario.findByPk(Number(partes[1]));
    if (!usuario || !usuario.activo || !usuario.email_cuidador || !usuario.cuidador_autorizado_en) return null;
    const esperada = Buffer.from(firma(usuario.id_usuario, usuario.email_cuidador));
    return crypto.timingSafeEqual(Buffer.from(partes[2]), esperada) ? usuario : null;
}

async function responderCuidador(usuario, acepta) {
    await usuario.update({
        cuidador_aceptado_en: acepta ? new Date() : null,
        cuidador_rechazado_en: acepta ? null : new Date()
    });
}

module.exports = {
    estadoCuidador, cuidadorRecibe, destinatarioCuidador, cuidadorPuedeVer, puedeReenviar, datosAutorizacion, invitarCuidador,
    guardarCuidador, buscarPorToken, responderCuidador, tokenCuidador
};
