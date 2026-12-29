// Añade a la base de datos las rondas de data/intrusos.js que falten: npm run db:intrusos
// Se puede repetir sin miedo. Solo retira las seis rondas de ejemplo de la primera versión
require('dotenv').config({ path: require('path').join(__dirname, '../.env'), quiet: true });

const { sequelize } = require('../models');
const { cargarIntrusos } = require('../services/contenidoService');

cargarIntrusos()
    .then(({ nuevas, retiradas, total }) => console.log(`✅ ${nuevas} rondas nuevas y ${retiradas} antiguas retiradas. Hay ${total} en total.`))
    .catch(err => {
        console.error('❌ No se han podido cargar las rondas:', err.message);
        process.exitCode = 1;
    })
    .finally(() => sequelize.close());
