// Cuidadores que han creado una contraseña. Quien entra solo con el enlace del correo no tiene fila
'use strict';

const TABLA = 'cuidadores';

module.exports = {
    async up(queryInterface, { INTEGER, STRING, DATE }) {
        await queryInterface.createTable(TABLA, {
            id_cuidador: { type: INTEGER, primaryKey: true, autoIncrement: true },
            email: { type: STRING, allowNull: false, unique: true },
            password_hash: { type: STRING, allowNull: false },
            createdAt: { type: DATE, allowNull: false },
            updatedAt: { type: DATE, allowNull: false }
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable(TABLA);
    },
};
