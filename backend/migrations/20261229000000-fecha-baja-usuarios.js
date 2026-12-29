// Fecha en que la persona pidió eliminar su cuenta. A los 30 días se borran todos sus datos.
// Las cuentas desactivadas antes de este cambio se quedan sin fecha y no se borran solas.
'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('usuarios', 'fecha_baja', { type: Sequelize.DATE, allowNull: true, after: 'activo' });
    },

    async down(queryInterface) {
        await queryInterface.removeColumn('usuarios', 'fecha_baja');
    },
};
