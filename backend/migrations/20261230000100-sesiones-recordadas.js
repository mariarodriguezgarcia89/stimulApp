// Dispositivos en los que la persona ha marcado «Mantener la sesión iniciada»
'use strict';

const TABLA = 'sesiones_recordadas';

module.exports = {
    async up(queryInterface, { INTEGER, STRING, DATE }) {
        await queryInterface.createTable(TABLA, {
            id_sesion: { type: INTEGER, primaryKey: true, autoIncrement: true },
            usuario_id: {
                type: INTEGER,
                allowNull: false,
                references: { model: 'usuarios', key: 'id_usuario' },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            huella: { type: STRING(64), allowNull: false, unique: true },
            expira_en: { type: DATE, allowNull: false },
            createdAt: { type: DATE, allowNull: false },
            updatedAt: { type: DATE, allowNull: false }
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable(TABLA);
    },
};
