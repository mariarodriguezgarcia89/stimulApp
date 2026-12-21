// Lanza a mano las tareas de correo programadas, sin esperar al cron.
// Sustituye a los antiguos endpoints /test-informe y /test-inactividad, que cualquiera
// podía llamar desde internet. Se ejecuta solo desde la terminal del servidor:
//   npm run correos:informes      → informes mensuales (usuarios y cuidadores)
//   npm run correos:inactividad   → recordatorio a quien lleva 7 días sin jugar
//                                   (lanzado dos veces el mismo día, lo envía dos veces)
// OJO: envía correos REALES a los usuarios de la base de datos a la que apunte el .env.
require('dotenv').config({ path: require('path').join(__dirname, '../.env'), quiet: true });

const TAREAS = {
    informes:    'enviarInformes',
    inactividad: 'enviarRecordatorioInactividad'
};

async function main() {
    const tarea = process.argv[2];
    if (!TAREAS[tarea]) {
        console.error(`Uso: node scripts/enviarCorreos.js <${Object.keys(TAREAS).join('|')}>`);
        process.exit(1);
    }

    const servicio = require('../services/informeService');
    const sequelize = require('../config/database');

    try {
        console.log(`▶ Ejecutando "${tarea}"...`);
        await servicio[TAREAS[tarea]]();
        console.log('✔ Terminado.');
    } catch (error) {
        console.error('✖ Error:', error);
        process.exitCode = 1;
    } finally {
        await sequelize.close();
        process.exit();   // cierra también la conexión SMTP
    }
}

main();
