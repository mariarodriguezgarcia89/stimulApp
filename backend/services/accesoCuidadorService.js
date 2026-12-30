// Entrada del cuidador para ver resultados: con un enlace que le llega por correo o, si la ha creado, con su
// contraseña. El enlace demuestra que el correo es suyo: por eso solo desde él se crea o se cambia. Lo que ve depende siempre del permiso que tenga cada persona en ese momento
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { sequelize, Usuario, Partida, Juego, AccesoCuidador, Cuidador } = require('../models');
const { nuevoSecreto, esSecreto, calcularHuella, leerCookie, guardarCookie, borrarCookie } = require('../utils/cookieSecreta');
const { resumirResultados } = require('./panelCuidadorService');

const COOKIE = 'stimulapp_cuidador';
const MS_MINUTO = 60 * 1000;
const MS_HORA = 60 * MS_MINUTO;
// Si cambia, actualizar también el correo (emailService.js) y EntrarCuidadorView.vue
const MINUTOS_ENLACE = 15;
// Días sin entrar hasta que hay que hacerlo de nuevo. Si cambia, actualizar también PrivacidadView.vue y EntrarCuidadorView.vue
const DIAS_SESION = 30;
const MS_SESION = DIAS_SESION * 24 * MS_HORA;
// Correos por cuidador y hora: nadie puede llenarle el buzón a otra persona
const MAX_POR_HORA = 3;

// Personas que le dejan ver sus resultados. Las mismas condiciones que cuidadorPuedeVer (cuidadorService)
const quePermiten = email => ({
    email_cuidador: email,
    activo: true,
    cuidador_autorizado_en: { [Op.ne]: null },
    cuidador_aceptado_en: { [Op.ne]: null },
    cuidador_rechazado_en: null,
    cuidador_panel_desde: { [Op.ne]: null }
});

async function crearAcceso(email, tipo, ms, ahora) {
    const valor = nuevoSecreto();
    await AccesoCuidador.create({ email, tipo, huella: calcularHuella(valor), expira_en: new Date(ahora.getTime() + ms) });
    return valor;
}

const vigente = (tipo, valor, ahora) => ({ tipo, huella: calcularHuella(valor), expira_en: { [Op.gt]: ahora } });

// Devuelve el token del enlace, o null si nadie le ha dado permiso o ha pedido demasiados
async function crearEnlace(email, ahora = new Date()) {
    if (!(await Usuario.count({ where: quePermiten(email) }))) return null;
    const recientes = await AccesoCuidador.count({
        where: { email, tipo: 'enlace', createdAt: { [Op.gt]: new Date(ahora.getTime() - MS_HORA) } }
    });
    return recientes >= MAX_POR_HORA ? null : crearAcceso(email, 'enlace', MINUTOS_ENLACE * MS_MINUTO, ahora);
}

async function iniciarSesion(req, res, email, ahora = new Date()) {
    await salir(req, res);
    guardarCookie(res, COOKIE, await crearAcceso(email, 'sesion', MS_SESION, ahora), MS_SESION);
}

// Gasta el enlace e inicia la sesión en este dispositivo. Con `password`, además la crea o la cambia.
// Devuelve false si el enlace no existe, ha caducado o ya se usó
async function entrarConEnlace(req, res, { token, password }, ahora = new Date()) {
    if (!esSecreto(token)) return false;
    const enlace = await AccesoCuidador.findOne({ where: vigente('enlace', token, ahora) });
    // Con dos peticiones a la vez, solo una llega a borrarlo
    if (!enlace || !(await AccesoCuidador.destroy({ where: { id_acceso: enlace.id_acceso } }))) return false;

    if (password !== undefined) {
        await Cuidador.upsert({ email: enlace.email, password_hash: await bcrypt.hash(password, 10) });
        // Si la cambia porque alguien más la sabía, esa persona también queda fuera
        await AccesoCuidador.destroy({ where: { email: enlace.email, tipo: 'sesion' } });
    }
    await iniciarSesion(req, res, enlace.email, ahora);
    return true;
}

// Devuelve false si el correo o la contraseña no son correctos
async function entrarConPassword(req, res, { email, password }, ahora = new Date()) {
    const cuidador = await Cuidador.findOne({ where: { email } });
    if (!cuidador || !(await bcrypt.compare(password, cuidador.password_hash))) return false;
    await iniciarSesion(req, res, email, ahora);
    return true;
}

// Correo del cuidador que tiene la sesión iniciada en este dispositivo, o null. Si la hay, alarga el plazo
async function cuidadorDeLaSesion(req, res, ahora = new Date()) {
    const valor = leerCookie(req, COOKIE);
    const sesion = valor && await AccesoCuidador.findOne({ where: vigente('sesion', valor, ahora) });
    if (!sesion) return null;
    await sesion.update({ expira_en: new Date(ahora.getTime() + MS_SESION) });
    guardarCookie(res, COOKIE, valor, MS_SESION);
    return sesion.email;
}

async function salir(req, res) {
    const valor = leerCookie(req, COOKIE);
    if (!valor) return;
    await AccesoCuidador.destroy({ where: { tipo: 'sesion', huella: calcularHuella(valor) } });
    borrarCookie(res, COOKIE);
}

// Personas a las que cuida y cuándo jugó cada una por última vez (null si aún no ha jugado)
async function personasDe(email) {
    const personas = await Usuario.findAll({
        where: quePermiten(email),
        attributes: ['id_usuario', 'nombre', 'apellidos'],
        order: [['nombre', 'ASC'], ['apellidos', 'ASC']],
        raw: true
    });
    if (!personas.length) return [];

    const ultimas = await Partida.findAll({
        where: { usuario_id: personas.map(p => p.id_usuario) },
        attributes: ['usuario_id', [sequelize.fn('MAX', sequelize.col('fecha')), 'ultima']],
        group: ['usuario_id'],
        raw: true
    });
    const ultimaDe = new Map(ultimas.map(u => [u.usuario_id, u.ultima]));
    return personas.map(p => ({
        id: p.id_usuario,
        nombre: `${p.nombre} ${p.apellidos}`,
        ultima_partida: ultimaDe.get(p.id_usuario) ?? null
    }));
}

// Resultados de una de esas personas, o null si no le deja verlos
async function resultadosDe(email, id) {
    const permitidas = await Usuario.findAll({
        where: quePermiten(email),
        attributes: ['id_usuario', 'nombre', 'apellidos'],
        raw: true
    });
    const persona = permitidas.find(p => p.id_usuario === id);
    if (!persona) return null;

    const [juegos, partidas] = await Promise.all([
        Juego.findAll({ where: { activo: true }, attributes: ['id_juego', 'nombre'], order: [['id_juego', 'ASC']], raw: true }),
        Partida.findAll({
            where: { usuario_id: id },
            attributes: ['juego_id', 'nivel', 'puntuacion', 'fecha'],
            order: [['fecha', 'DESC'], ['id_partida', 'DESC']],
            raw: true
        })
    ]);
    return {
        nombre: `${persona.nombre} ${persona.apellidos}`,
        cuida_a_varias: permitidas.length > 1,
        ...resumirResultados(juegos, partidas)
    };
}

// Limpieza diaria: lo caducado (los enlaces cuentan una hora para el límite) y lo de quien ya no cuida a nadie
async function borrarAccesosSinUso(ahora = new Date()) {
    const sinPersonas = { email: { [Op.notIn]: sequelize.literal('(SELECT email_cuidador FROM usuarios WHERE email_cuidador IS NOT NULL)') } };
    await Cuidador.destroy({ where: sinPersonas });
    await AccesoCuidador.destroy({
        where: { [Op.or]: [{ expira_en: { [Op.lte]: new Date(ahora.getTime() - MS_HORA) } }, sinPersonas] }
    });
}

module.exports = { crearEnlace, iniciarSesion, entrarConEnlace, entrarConPassword, cuidadorDeLaSesion, salir, personasDe, resultadosDe, borrarAccesosSinUso };
