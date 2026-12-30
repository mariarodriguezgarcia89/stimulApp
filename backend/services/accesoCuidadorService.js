// Entrada del cuidador: con un enlace que le llega por correo o, si la ha creado, con su
// contraseña. El enlace demuestra que el correo es suyo: por eso solo desde él se crea o se cambia. Lo que ve depende siempre del permiso que tenga cada persona en ese momento
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { sequelize, Usuario, Partida, Juego, AccesoCuidador, Cuidador } = require('../models');
const { nuevoSecreto, esSecreto, calcularHuella, leerCookie, guardarCookie, borrarCookie } = require('../utils/cookieSecreta');
const { resumirResultados } = require('./panelCuidadorService');
const { estaRegistrado, aceptacion } = require('./personasGestionadasService');
const { fechaBorrado } = require('./bajaService');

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

// Personas cuyos resultados puede ver: las que le dejan y las que lleva él
const quePuedeVer = email => ({ [Op.or]: [quePermiten(email), { gestor_email: email, activo: true }] });

const nombreDe = persona => `${persona.nombre} ${persona.apellidos ?? ''}`.trim();

async function crearAcceso(email, tipo, ms, ahora) {
    const valor = nuevoSecreto();
    await AccesoCuidador.create({ email, tipo, huella: calcularHuella(valor), expira_en: new Date(ahora.getTime() + ms) });
    return valor;
}

const vigente = (tipo, valor, ahora) => ({ tipo, huella: calcularHuella(valor), expira_en: { [Op.gt]: ahora } });

const TIPOS_ENLACE = ['enlace', 'registro'];

// Devuelve el token del enlace, o null si nadie le ha dado permiso ni se ha registrado, o si ha pedido demasiados
async function crearEnlace(email, ahora = new Date()) {
    const conoce = await Usuario.count({ where: quePermiten(email) })
        || await Cuidador.count({ where: { email, privacidad_version: { [Op.ne]: null } } });
    return conoce ? crearDeUnSoloUso(email, 'enlace', ahora) : null;
}

// Enlace que confirma el correo de un cuidador nuevo: queda registrado al usarlo, no al pedirlo
const crearEnlaceRegistro = (email, ahora = new Date()) => crearDeUnSoloUso(email, 'registro', ahora);

async function crearDeUnSoloUso(email, tipo, ahora) {
    const recientes = await AccesoCuidador.count({
        where: { email, tipo: { [Op.in]: TIPOS_ENLACE }, createdAt: { [Op.gt]: new Date(ahora.getTime() - MS_HORA) } }
    });
    return recientes >= MAX_POR_HORA ? null : crearAcceso(email, tipo, MINUTOS_ENLACE * MS_MINUTO, ahora);
}

async function iniciarSesion(req, res, email, ahora = new Date()) {
    await salir(req, res);
    guardarCookie(res, COOKIE, await crearAcceso(email, 'sesion', MS_SESION, ahora), MS_SESION);
}

// Gasta el enlace e inicia la sesión en este dispositivo. Con `password`, además la crea o la cambia.
// Devuelve false si el enlace no existe, ha caducado o ya se usó
async function entrarConEnlace(req, res, { token, password }, ahora = new Date()) {
    if (!esSecreto(token)) return false;
    const enlace = await AccesoCuidador.findOne({ where: vigente({ [Op.in]: TIPOS_ENLACE }, token, ahora) });
    // Con dos peticiones a la vez, solo una llega a borrarlo
    if (!enlace || !(await AccesoCuidador.destroy({ where: { id_acceso: enlace.id_acceso } }))) return false;

    const datos = {
        ...(enlace.tipo === 'registro' && aceptacion()),
        ...(password !== undefined && { password_hash: await bcrypt.hash(password, 10) })
    };
    if (Object.keys(datos).length) await Cuidador.upsert({ email: enlace.email, ...datos });
    if (password !== undefined) {
        // Si la cambia porque alguien más la sabía, esa persona también queda fuera
        await AccesoCuidador.destroy({ where: { email: enlace.email, tipo: 'sesion' } });
    }
    await iniciarSesion(req, res, enlace.email, ahora);
    return true;
}

// Devuelve false si el correo o la contraseña no son correctos
async function entrarConPassword(req, res, { email, password }, ahora = new Date()) {
    const cuidador = await Cuidador.findOne({ where: { email } });
    if (!cuidador?.password_hash || !(await bcrypt.compare(password, cuidador.password_hash))) return false;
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

// A quien solo mira los resultados de una persona se le enseñan directamente, sin pasar por la lista
const necesitaLista = (registrado, personas) => registrado || personas.length > 1 || personas.some(p => p.gestor_email);

// Personas a las que cuida y cuándo jugó cada una por última vez (null si aún no ha jugado). Las que
// lleva él siguen en la lista hasta que se borran de verdad, para que pueda recuperarlas
async function personasDe(email) {
    const registrado = await estaRegistrado(email);
    const personas = await Usuario.findAll({
        where: { [Op.or]: [quePermiten(email), { gestor_email: email }] },
        attributes: ['id_usuario', 'nombre', 'apellidos', 'gestor_email', 'anio_nacimiento', 'recibe_informe', 'activo', 'fecha_baja'],
        order: [['nombre', 'ASC'], ['apellidos', 'ASC']],
        raw: true
    });
    const ultimas = !personas.length ? [] : await Partida.findAll({
        where: { usuario_id: personas.map(p => p.id_usuario) },
        attributes: ['usuario_id', [sequelize.fn('MAX', sequelize.col('fecha')), 'ultima']],
        group: ['usuario_id'],
        raw: true
    });
    const ultimaDe = new Map(ultimas.map(u => [u.usuario_id, u.ultima]));
    return {
        registrado,
        con_lista: necesitaLista(registrado, personas),
        personas: personas.map(p => ({
            id: p.id_usuario,
            nombre: nombreDe(p),
            ultima_partida: ultimaDe.get(p.id_usuario) ?? null,
            gestionada: Boolean(p.gestor_email),
            ...(p.gestor_email && { anio: p.anio_nacimiento, recibe_correos: Boolean(p.recibe_informe), borrado_el: p.activo ? null : fechaBorrado(p.fecha_baja) })
        }))
    };
}

// Resultados de una de esas personas, o null si no le deja verlos
async function resultadosDe(email, id) {
    const permitidas = await Usuario.findAll({
        where: quePuedeVer(email),
        attributes: ['id_usuario', 'nombre', 'apellidos', 'gestor_email'],
        raw: true
    });
    const persona = permitidas.find(p => p.id_usuario === id);
    if (!persona) return null;

    const [registrado, juegos, partidas] = await Promise.all([
        estaRegistrado(email),
        Juego.findAll({ where: { activo: true }, attributes: ['id_juego', 'nombre'], order: [['id_juego', 'ASC']], raw: true }),
        Partida.findAll({
            where: { usuario_id: id },
            attributes: ['juego_id', 'nivel', 'puntuacion', 'fecha'],
            order: [['fecha', 'DESC'], ['id_partida', 'DESC']],
            raw: true
        })
    ]);
    return {
        nombre: nombreDe(persona),
        con_lista: necesitaLista(registrado, permitidas),
        ...resumirResultados(juegos, partidas)
    };
}

const emailFueraDe = consulta => ({ email: { [Op.notIn]: sequelize.literal(`(${consulta})`) } });

// Limpieza diaria: lo caducado (los enlaces cuentan una hora para el límite) y lo de quien ya no cuida a nadie.
// Quien se registra pero aún no ha añadido a nadie se conserva mientras tenga una sesión
async function borrarAccesosSinUso(ahora = new Date()) {
    const sinPersonas = emailFueraDe(`SELECT email_cuidador FROM usuarios WHERE email_cuidador IS NOT NULL
        UNION SELECT gestor_email FROM usuarios WHERE gestor_email IS NOT NULL`);
    const sinRegistrar = emailFueraDe('SELECT email FROM cuidadores WHERE privacidad_version IS NOT NULL');
    await AccesoCuidador.destroy({
        where: { [Op.or]: [{ expira_en: { [Op.lte]: new Date(ahora.getTime() - MS_HORA) } },
            { tipo: { [Op.ne]: 'registro' }, [Op.and]: [sinPersonas, sinRegistrar] }] }
    });
    await Cuidador.destroy({ where: { [Op.and]: [sinPersonas, emailFueraDe('SELECT email FROM accesos_cuidador')] } });
}

module.exports = { crearEnlace, crearEnlaceRegistro, iniciarSesion, entrarConEnlace, entrarConPassword, cuidadorDeLaSesion, salir, personasDe, resultadosDe, borrarAccesosSinUso };
