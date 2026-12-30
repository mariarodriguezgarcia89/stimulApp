// Modelo Sequelize para la tabla cuidadores: los que han creado una contraseña para entrar sin el enlace del correo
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
        allowNull: false
    }

}, { freezeTableName: true });

module.exports = Cuidador;
