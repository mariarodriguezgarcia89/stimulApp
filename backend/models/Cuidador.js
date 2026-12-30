// Modelo Sequelize para la tabla cuidadores: los que se han registrado para llevar la aplicación de otra persona
// y los que han creado una contraseña para entrar sin el enlace del correo
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Cuidador = sequelize.define('cuidadores', {

    id_cuidador: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },

    password_hash: {
        type: DataTypes.STRING,
        allowNull: true
    },

    // Versión de la política de privacidad que aceptó al registrarse y cuándo (null si solo mira resultados)
    privacidad_version: { type: DataTypes.STRING(20), allowNull: true },
    privacidad_aceptada_en: { type: DataTypes.DATE, allowNull: true }

}, { freezeTableName: true });

module.exports = Cuidador;
