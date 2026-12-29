// Añade a la base de datos los refranes de data/refranes.js que falten: npm run db:refranes
// Se puede repetir sin miedo: no duplica, no modifica y no borra nada
require('dotenv').config({ path: require('path').join(__dirname, '../.env'), quiet: true });

const { sequelize } = require('../models');
const { cargarRefranes } = require('../services/contenidoService');

cargarRefranes()
    .then(({ nuevos, total }) => console.log(`✅ ${nuevos} refranes nuevos. Hay ${total} en total.`))
    .catch(err => {
        console.error('❌ No se han podido cargar los refranes:', err.message);
        process.exitCode = 1;
    })
    .finally(() => sequelize.close());
