// Eliminar la cuenta: se cierra al momento, se puede recuperar durante 30 días
// y después se borran de verdad todos los datos de la persona
const { Op } = require('sequelize');
const { sequelize, Usuario, Partida, Estadistica, Tokens } = require('../models');
const { borrarInformesDe } = require('./almacenInformes');
const { olvidarDispositivos } = require('./sesionRecordadaService');

const DIAS_PARA_RECUPERAR = 30;
const MS_PLAZO = DIAS_PARA_RECUPERAR * 24 * 60 * 60 * 1000;

// Día en que se borrarán los datos
const fechaBorrado = fechaBaja => new Date(fechaBaja.getTime() + MS_PLAZO);

async function cerrarCuenta(id, ahora = new Date()) {
    await Usuario.update({ activo: false, fecha_baja: ahora }, { where: { id_usuario: id, activo: true } });
    await olvidarDispositivos(id);
    return fechaBorrado(ahora);
}

// Devuelve false si la cuenta no estaba pendiente de borrarse
async function recuperarCuenta(id) {
    const [cambiadas] = await Usuario.update(
        { activo: true, fecha_baja: null },
        { where: { id_usuario: id, activo: false, fecha_baja: { [Op.ne]: null } } }
    );
    return cambiadas > 0;
}

// Borra las cuentas que han agotado el plazo. Devuelve cuántas ha borrado
async function borrarCuentasCaducadas(ahora = new Date()) {
    const caducada = { activo: false, fecha_baja: { [Op.lte]: new Date(ahora.getTime() - MS_PLAZO) } };
    const cuentas = await Usuario.findAll({ where: caducada, attributes: ['id_usuario'] });
    let borradas = 0;

    for (const { id_usuario } of cuentas) {
        try {
            const borrada = await sequelize.transaction(async transaction => {
                // Se vuelve a comprobar con la fila bloqueada, por si la acaba de recuperar
                const usuario = await Usuario.findOne({
                    where: { ...caducada, id_usuario },
                    transaction,
                    lock: transaction.LOCK.UPDATE
                });
                if (!usuario) return false;

                const deUsuario = { where: { usuario_id: id_usuario }, transaction };
                await Partida.destroy(deUsuario);
                await Estadistica.destroy(deUsuario);
                await Tokens.destroy(deUsuario);
                await usuario.destroy({ transaction });

                // Lo último: si no se pudieran borrar los archivos, se deshace todo y se reintenta mañana
                borrarInformesDe(id_usuario);
                return true;
            });
            if (borrada) borradas++;
        } catch (error) {
            // Que falle una cuenta no impide borrar las demás
            console.error('Error al borrar una cuenta caducada:', error.message);
        }
    }
    return borradas;
}

module.exports = { cerrarCuenta, recuperarCuenta, borrarCuentasCaducadas, fechaBorrado };
