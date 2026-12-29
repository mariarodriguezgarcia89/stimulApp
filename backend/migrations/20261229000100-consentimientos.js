// Consentimientos: política de privacidad, permiso y respuesta del cuidador, y correos que quiere recibir la persona.
// Las cuentas anteriores se quedan sin aceptar nada: se les pide la próxima vez que entren.
'use strict';

const TABLA = 'usuarios';

const columnas = ({ DATE, STRING, BOOLEAN }) => ({
    privacidad_version: { type: STRING(20), allowNull: true },
    privacidad_aceptada_en: { type: DATE, allowNull: true },
    cuidador_autorizado_en: { type: DATE, allowNull: true },
    cuidador_invitado_en: { type: DATE, allowNull: true },
    cuidador_aceptado_en: { type: DATE, allowNull: true },
    cuidador_rechazado_en: { type: DATE, allowNull: true },
    recibe_informe: { type: BOOLEAN, allowNull: false, defaultValue: true },
    recibe_recordatorio: { type: BOOLEAN, allowNull: false, defaultValue: true },
});

module.exports = {
    async up(queryInterface, Sequelize) {
        for (const [nombre, definicion] of Object.entries(columnas(Sequelize))) {
            await queryInterface.addColumn(TABLA, nombre, definicion);
        }
    },

    async down(queryInterface, Sequelize) {
        for (const nombre of Object.keys(columnas(Sequelize))) {
            await queryInterface.removeColumn(TABLA, nombre);
        }
    },
};
