// El cuidador puede ver los resultados en la aplicación: permiso de la persona (nadie lo tiene hasta
// que lo marque en su perfil) y enlaces y sesiones con los que entra
'use strict';

const COLUMNA = 'cuidador_panel_desde';
const TABLA = 'accesos_cuidador';

module.exports = {
    async up(queryInterface, { INTEGER, STRING, DATE }) {
        await queryInterface.addColumn('usuarios', COLUMNA, { type: DATE, allowNull: true });
        await queryInterface.createTable(TABLA, {
            id_acceso: { type: INTEGER, primaryKey: true, autoIncrement: true },
            email: { type: STRING, allowNull: false },
            tipo: { type: STRING(10), allowNull: false },
            huella: { type: STRING(64), allowNull: false, unique: true },
            expira_en: { type: DATE, allowNull: false },
            createdAt: { type: DATE, allowNull: false },
            updatedAt: { type: DATE, allowNull: false }
        });
        await queryInterface.addIndex(TABLA, ['email'], { name: 'ix_accesos_cuidador_email' });
    },

    async down(queryInterface) {
        await queryInterface.dropTable(TABLA);
        await queryInterface.removeColumn('usuarios', COLUMNA);
    },
};
