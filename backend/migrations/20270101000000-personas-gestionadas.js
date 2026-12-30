// Personas sin correo ni contraseña, a las que un cuidador lleva la aplicación. El cuidador se registra
// (acepta la política de privacidad) y puede no tener contraseña: también entra con el enlace del correo
'use strict';

module.exports = {
    async up(queryInterface, { STRING, SMALLINT, DATE }) {
        await queryInterface.addColumn('usuarios', 'gestor_email', { type: STRING, allowNull: true });
        await queryInterface.addColumn('usuarios', 'permiso_de', { type: STRING(20), allowNull: true });
        await queryInterface.addColumn('usuarios', 'anio_nacimiento', { type: SMALLINT, allowNull: true });
        await queryInterface.addIndex('usuarios', ['gestor_email'], { name: 'ix_usuarios_gestor_email' });
        await queryInterface.changeColumn('cuidadores', 'password_hash', { type: STRING, allowNull: true });
        await queryInterface.addColumn('cuidadores', 'privacidad_version', { type: STRING(20), allowNull: true });
        await queryInterface.addColumn('cuidadores', 'privacidad_aceptada_en', { type: DATE, allowNull: true });
    },

    async down(queryInterface, { STRING }) {
        await queryInterface.removeColumn('cuidadores', 'privacidad_aceptada_en');
        await queryInterface.removeColumn('cuidadores', 'privacidad_version');
        // Sin contraseña no cabe en la tabla anterior: podrá volver a entrar con el enlace del correo
        await queryInterface.bulkDelete('cuidadores', { password_hash: null });
        await queryInterface.changeColumn('cuidadores', 'password_hash', { type: STRING, allowNull: false });
        await queryInterface.removeIndex('usuarios', 'ix_usuarios_gestor_email');
        await queryInterface.removeColumn('usuarios', 'anio_nacimiento');
        await queryInterface.removeColumn('usuarios', 'permiso_de');
        await queryInterface.removeColumn('usuarios', 'gestor_email');
    },
};
