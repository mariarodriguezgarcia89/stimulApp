// Configuración de sequelize-cli: usa las mismas variables del .env que la aplicación
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const config = {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    logging: false,
};

// sequelize-cli elige el bloque según NODE_ENV; los tres leen del .env
module.exports = { development: config, test: config, production: config };
