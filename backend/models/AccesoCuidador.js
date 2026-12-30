// Modelo Sequelize para la tabla accesos_cuidador: enlaces con los que entra el cuidador
// y sesiones abiertas en sus dispositivos
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const AccesoCuidador = sequelize.define('accesos_cuidador', {

    id_acceso: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    email: {
        type: DataTypes.STRING,
        allowNull: false
    },

    // 'enlace' (el del correo, de un solo uso), 'registro' (igual, pero además lo registra) o 'sesion' (la cookie del dispositivo)
    tipo: {
        type: DataTypes.STRING(10),
        allowNull: false
    },

    // SHA-256 del valor del enlace o de la cookie: quien lea la BD no puede usarlo
    huella: {
        type: DataTypes.STRING(64),
        allowNull: false,
        unique: true
    },

    expira_en: {
        type: DataTypes.DATE,
        allowNull: false
    }

}, { freezeTableName: true, indexes: [{ fields: ['email'], name: 'ix_accesos_cuidador_email' }] });

module.exports = AccesoCuidador;
