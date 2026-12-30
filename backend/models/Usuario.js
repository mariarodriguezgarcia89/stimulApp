// Modelo Sequelize para la tabla usuarios: datos personales, credenciales, foto de perfil y datos del cuidador
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Usuario = sequelize.define('usuarios', {

    id_usuario: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    nombre: {
        type: DataTypes.STRING,
    },

    apellidos: {
        type: DataTypes.STRING,
    },

    email: {
        type: DataTypes.STRING,
        unique: true
    },

    password_hash: {
        type: DataTypes.STRING
    },

    fecha_nacimiento: {
        type: DataTypes.DATE
    },

    foto_perfil: {
        type: DataTypes.STRING
    },

    email_cuidador: {
        type: DataTypes.STRING
    },

    nombre_cuidador: {
        type: DataTypes.STRING
    },

    activo: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },

    // Cuándo pidió eliminar la cuenta (null si no lo ha pedido)
    fecha_baja: {
        type: DataTypes.DATE,
        allowNull: true
    },

    // Versión de la política de privacidad que aceptó y cuándo (null si aún no la ha aceptado)
    privacidad_version: { type: DataTypes.STRING(20), allowNull: true },
    privacidad_aceptada_en: { type: DataTypes.DATE, allowNull: true },

    // Permiso de la persona para escribir a su cuidador, y lo que ha respondido el cuidador
    cuidador_autorizado_en: { type: DataTypes.DATE, allowNull: true },
    cuidador_invitado_en: { type: DataTypes.DATE, allowNull: true },
    cuidador_aceptado_en: { type: DataTypes.DATE, allowNull: true },
    cuidador_rechazado_en: { type: DataTypes.DATE, allowNull: true },
    // Desde cuándo le deja ver sus resultados en la aplicación (null si no le deja). Es un permiso aparte
    cuidador_panel_desde: { type: DataTypes.DATE, allowNull: true },

    // Correo del cuidador que le lleva la aplicación. Entonces la persona no tiene correo ni contraseña
    gestor_email: { type: DataTypes.STRING, allowNull: true },
    // Quién dio el permiso para guardar sus datos: 'persona' (está de acuerdo) o 'representante'
    permiso_de: { type: DataTypes.STRING(20), allowNull: true },
    anio_nacimiento: { type: DataTypes.SMALLINT, allowNull: true },

    // Correos que quiere recibir la propia persona
    recibe_informe: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    recibe_recordatorio: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }

}, { indexes: [{ fields: ['gestor_email'], name: 'ix_usuarios_gestor_email' }] });

module.exports = Usuario;