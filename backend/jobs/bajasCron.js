// Tarea programada que borra los datos de las cuentas eliminadas hace más de 30 días
// y las sesiones que ya han caducado, también las de los cuidadores
const nodeCron = require('node-cron');
const { borrarCuentasCaducadas } = require('../services/bajaService');
const { borrarSesionesCaducadas } = require('../services/sesionRecordadaService');
const { borrarAccesosSinUso } = require('../services/accesoCuidadorService');

async function borrarCuentas() {
    try {
        const borradas = await borrarCuentasCaducadas();
        if (borradas > 0) console.log(`Cuentas eliminadas y borradas: ${borradas}`);
        await borrarSesionesCaducadas();
        await borrarAccesosSinUso();
    } catch (error) {
        console.error('Error al borrar cuentas eliminadas o sesiones caducadas:', error.message);
    }
}

// Cada día a las 4:00 (zona horaria Madrid) y al arrancar, por si a esa hora estaba apagado
nodeCron.schedule('0 4 * * *', borrarCuentas, { timezone: 'Europe/Madrid' });
borrarCuentas();
