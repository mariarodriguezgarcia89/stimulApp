// Recuperación de contraseña: crea enlaces de un solo uso y cambia la contraseña con ellos
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { sequelize, Usuario, Tokens } = require('../models');
const { olvidarDispositivos } = require('./sesionRecordadaService');

const MS_HORA = 60 * 60 * 1000;
// Si cambia, actualizar también el texto del correo (emailService.js)
const HORAS_VALIDEZ = 1;
// Correos por cuenta y hora: nadie puede llenarle el buzón a otra persona
const MAX_POR_HORA = 3;

// En la BD solo se guarda la huella: quien la lea no puede usar los enlaces
const huella = token => crypto.createHash('sha256').update(token).digest('hex');

// Crea un enlace para la cuenta de ese correo. Devuelve null si no hay cuenta
// o si ya se han pedido demasiados
async function crearRecuperacion(email, ahora = new Date()) {
    const usuario = await Usuario.findOne({ where: { email }, attributes: ['id_usuario', 'nombre', 'email', 'activo', 'fecha_baja'] });
    // Quien ha eliminado la cuenta también puede: necesita la contraseña para recuperarla
    if (!usuario || (!usuario.activo && !usuario.fecha_baja)) return null;

    const haceUnaHora = new Date(ahora.getTime() - MS_HORA);
    const recientes = await Tokens.count({ where: { usuario_id: usuario.id_usuario, createdAt: { [Op.gt]: haceUnaHora } } });
    if (recientes >= MAX_POR_HORA) return null;

    // Limpieza: los de hace más de una hora ya han caducado y no cuentan para el límite
    await Tokens.destroy({ where: { usuario_id: usuario.id_usuario, createdAt: { [Op.lte]: haceUnaHora } } });

    // Los enlaces anteriores siguen valiendo: si pide dos, puede abrir cualquiera de los correos
    const token = crypto.randomBytes(32).toString('hex');
    await Tokens.create({
        usuario_id: usuario.id_usuario,
        token: huella(token),
        expira_en: new Date(ahora.getTime() + HORAS_VALIDEZ * MS_HORA)
    });
    return { nombre: usuario.nombre, email: usuario.email, token };
}

// Cambia la contraseña con un enlace. Devuelve false si no existe, ha caducado o ya se usó
async function restablecerPassword(token, password, ahora = new Date()) {
    const vigente = { token: huella(token), usado: false, expira_en: { [Op.gt]: ahora } };
    if (!(await Tokens.findOne({ where: vigente }))) return false;

    // Fuera de la transacción: es lento a propósito y tendría la fila bloqueada
    const password_hash = await bcrypt.hash(password, 10);

    return sequelize.transaction(async transaction => {
        // La fila queda bloqueada: con dos peticiones a la vez, la segunda ya lo encuentra usado
        const fila = await Tokens.findOne({ where: vigente, transaction, lock: transaction.LOCK.UPDATE });
        if (!fila) return false;

        const [cambiados] = await Usuario.update(
            { password_hash },
            { where: { id_usuario: fila.usuario_id, [Op.or]: [{ activo: true }, { fecha_baja: { [Op.ne]: null } }] }, transaction }
        );
        if (!cambiados) return false;

        // Anula este enlace y los demás que hubiera pedido
        await Tokens.update({ usado: true }, { where: { usuario_id: fila.usuario_id }, transaction });
        // Si la cambia porque alguien más la sabía, esa persona también queda fuera
        await olvidarDispositivos(fila.usuario_id, { transaction });
        return true;
    });
}

module.exports = { crearRecuperacion, restablecerPassword };
