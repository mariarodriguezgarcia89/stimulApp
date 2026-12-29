// Punto de entrada del servidor: comprueba conexiones, programa las tareas y arranca Express
require('dotenv').config({ quiet: true });

const app = require('./app');
const sequelize = require('./config/database');
const { transporter } = require('./services/emailService');

// Tareas programadas (informes mensuales, recordatorio de inactividad y borrado de cuentas).
// Los correos también se pueden lanzar a mano con `npm run correos:informes` o `npm run correos:inactividad`
require('./jobs/informesCron');
require('./jobs/inactividadCron');
require('./jobs/bajasCron');

// Comprobación de la base de datos y del correo al arrancar
sequelize.authenticate()
    .then(() => console.log('✅ Conexión a MariaDB establecida correctamente'))
    .catch(err => console.error('❌ Error al conectar con MariaDB:', err));

transporter.verify((error) => {
    if (error) console.error('❌ Error en la configuración del correo:', error);
    else console.log('✅ Servidor de correo listo para enviar mensajes');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor escuchando en el puerto ${PORT}`);
});
