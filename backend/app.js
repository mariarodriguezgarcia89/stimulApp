// Aplicación Express: middlewares y rutas. No abre ningún puerto ni programa tareas
// (eso lo hace server.js), así los tests pueden usarla sin arrancar el servidor
require('dotenv').config({ quiet: true });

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
const cuidadorRouter = require('./routes/cuidador');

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
// credentials: deja pasar la cookie de «Mantener la sesión iniciada»
app.use(cors({ origin: origenesPermitidos, credentials: true }));
app.use(express.json());

// Registro de rutas agrupadas por entidad
app.use('/auth', authRouter);
app.use('/usuarios', usuariosRouter);
app.use('/partidas', partidasRouter);
app.use('/estadisticas', estadisticasRouter);
app.use('/refranes', refranesRouter);
app.use('/intrusos', intrusosRouter);
app.use('/cuidador', cuidadorRouter);   // respuesta del cuidador (enlace firmado del correo)
app.use('/informes', informesRouter);   // informes enlazados en los correos (token aleatorio)

// Cualquier otra ruta: 404 en JSON (por defecto Express respondería con una página HTML)
app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada.' });
});

module.exports = app;