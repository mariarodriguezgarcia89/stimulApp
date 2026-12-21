// Configura y exporta la conexión a la base de datos MariaDB mediante Sequelize
const { Sequelize } = require('sequelize');

require('dotenv').config({ quiet: true });

// Instancia de conexión con credenciales leídas del .env
const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT) || 3306,
        dialect: 'mysql',
        logging: false,
    }
);

// Exportación para usar en models/index.js
module.exports = sequelize;
