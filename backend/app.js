// Punto de entrada del servidor: configura middlewares, monta rutas y arranca Express

// Carga de variables de entorno y registro de tareas programadas al arrancar
require('dotenv').config();
require('./jobs/informesCron');
require('./jobs/inactividadCron');

// Dependencias principales del servidor
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

// Routers de cada entidad de la aplicación
const authRouter = require('./routes/auth');
const usuariosRouter = require('./routes/usuarios');
const partidasRouter = require('./routes/partidas');
const estadisticasRouter = require('./routes/estadisticas');
const refranesRouter = require('./routes/refranes');
const intrusosRouter = require('./routes/intrusos');
const informesRouter = require('./routes/informes');

// Instancia principal de la aplicación Express
const app = express();

// Detrás de un proxy (Render, Railway, Nginx...) la IP real llega en X-Forwarded-For.
// TRUST_PROXY = número de proxies delante; sin él, los límites de intentos verían
// la IP del proxy y bloquearían a todos a la vez.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));

// Orígenes que pueden llamar a la API desde el navegador: el frontend de FRONTEND_URL
// (admite varios separados por comas). Sin configurar, los de desarrollo de Vite.
const origenesPermitidos = (process.env.FRONTEND_URL || 'http://localhost:5173,http://localhost:4173')
    .split(',').map(o => o.trim().replace(/\/$/, '')).filter(Boolean);

// Middlewares globales: cabeceras de seguridad, CORS restringido y lectura de JSON
app.use(helmet());
app.use(cors({ origin: origenesPermitidos }));
app.use(express.json());

// Registro de rutas agrupadas por entidad
app.use('/auth', authRouter);
app.use('/usuarios', usuariosRouter);
app.use('/partidas', partidasRouter);
app.use('/estadisticas', estadisticasRouter);
app.use('/refranes', refranesRouter);
app.use('/intrusos', intrusosRouter);
app.use('/informes', informesRouter);   // informes enlazados en los correos (token aleatorio)

// Puerto de escucha
const PORT = process.env.PORT || 3000;

// Las tareas de correo se lanzan a mano con `npm run correos:informes` o
// `npm run correos:inactividad` (scripts/enviarCorreos.js), nunca desde la API

// Arranque del servidor en el puerto configurado
app.listen(PORT, () => {
    console.log(`Servidor escuchando en el puerto ${PORT}`);
});

// Exportación para poder usar la app en tests
module.exports = app;