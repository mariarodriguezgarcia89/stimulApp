// Modelo Sequelize para la tabla sesiones_recordadas: un dispositivo en el que se mantiene la sesión iniciada
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const SesionRecordada = sequelize.define('sesiones_recordadas', {

    id_sesion: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    usuario_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    // SHA-256 del valor de la cookie: quien lea la BD no puede usarla
    huella: {
        type: DataTypes.STRING(64),
        allowNull: false,
        unique: true
    },

    expira_en: {
        type: DataTypes.DATE,
        allowNull: false
    }

});

module.exports = SesionRecordada;
