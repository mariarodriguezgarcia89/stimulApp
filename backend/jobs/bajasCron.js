// Tarea programada que borra los datos de las cuentas eliminadas hace más de 30 días
const nodeCron = require('node-cron');
const { borrarCuentasCaducadas } = require('../services/bajaService');

async function borrarCuentas() {
    try {
        const borradas = await borrarCuentasCaducadas();
        if (borradas > 0) console.log(`Cuentas eliminadas y borradas: ${borradas}`);
    } catch (error) {
        console.error('Error al borrar las cuentas eliminadas:', error.message);
    }
}

// Cada día a las 4:00 (zona horaria Madrid) y al arrancar, por si a esa hora estaba apagado
nodeCron.schedule('0 4 * * *', borrarCuentas, { timezone: 'Europe/Madrid' });
borrarCuentas();
