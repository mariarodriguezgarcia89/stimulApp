// Rutas públicas de autenticación: registro, login, renovar y cerrar la sesión, comprobación de email y recuperación de contraseña
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Usuario } = require('../models');
const { validarRegistro, validarLogin, validarEmail, validarPassword } = require('../validaciones/usuario');
const { VERSION_PRIVACIDAD } = require('../config/privacidad');
const { datosAutorizacion, invitarCuidador } = require('../services/cuidadorService');
const { recuperarCuenta, fechaBorrado } = require('../services/bajaService');
const { crearRecuperacion, restablecerPassword } = require('../services/recuperacionService');
const { recordarSesion, renovarSesion, olvidarSesion } = require('../services/sesionRecordadaService');
const { enviarCorreoRecuperacion } = require('../services/emailService');
const { limiteLogin, limiteRegistro, limiteCheckEmail, limiteRecuperar, limiteRestablecer } = require('../middleware/limitesPeticiones');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

// Lo que recibe el frontend al entrar o al renovar la sesión: un JWT de 1 hora y los datos de la cabecera
const datosSesion = usuario => ({
    token: jwt.sign({ id: usuario.id_usuario }, JWT_SECRET, { expiresIn: '1h' }),
    nombre: usuario.nombre,
    foto_perfil: usuario.foto_perfil,
    falta_consentimiento: usuario.privacidad_version !== VERSION_PRIVACIDAD
});

// POST /auth/register — crea un nuevo usuario tras validar los campos del body
router.post('/register', limiteRegistro, async (req, res) => {

    const { error, datos } = validarRegistro(req.body);
    if (error) return res.status(400).json({ error });
    const { nombre, apellidos, email, password, fecha_nacimiento, nombre_cuidador, email_cuidador } = datos;

    try {
        // Verifica que el email no esté ya registrado
        const existingUser = await Usuario.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ error: 'Este correo electrónico ya está registrado. Si ya tiene una cuenta, puede iniciar sesión pulsando en "Inicia sesión aquí".' });
        }

        // Hashea la contraseña antes de guardarla (bcrypt es irreversible)
        const hashedPassword = await bcrypt.hash(password, 10);

        const usuario = await Usuario.create({
            nombre,
            apellidos,
            email,
            password_hash: hashedPassword,
            fecha_nacimiento,
            nombre_cuidador,
            email_cuidador,
            privacidad_version: VERSION_PRIVACIDAD,
            privacidad_aceptada_en: new Date(),
            ...(email_cuidador && datosAutorizacion())
        });
        if (email_cuidador) await invitarCuidador(usuario);

        res.status(201).json({ mensaje: 'Usuario registrado correctamente.' });

    } catch (error) {
        console.error('Error en el registro:', error);
        res.status(500).json({ error: 'Error en el servidor' });
    }
});

// POST /auth/login — valida credenciales y devuelve un token JWT con expiración de 1 hora.
// Con recordar: true, mantiene la sesión iniciada en este dispositivo
router.post('/login', limiteLogin, async (req, res) => {

    const { error, datos } = validarLogin(req.body);
    if (error) return res.status(400).json({ error });
    const { email, password } = datos;

    try {
        const user = await Usuario.findOne({ where: { email } });

        // Compara la contraseña recibida con el hash almacenado en la BD
        const isPasswordValid = user ? await bcrypt.compare(password, user.password_hash) : false;
        if (!isPasswordValid) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        // Solo tras acertar la contraseña: así no se revela qué correos tienen cuenta desactivada
        if (!user.activo && user.fecha_baja) {
            // Pidió eliminarla y aún está a tiempo: la recupera si lo confirma (reactivar: true)
            const recuperada = req.body.reactivar === true && await recuperarCuenta(user.id_usuario);
            if (!recuperada) {
                return res.status(403).json({
                    error: 'Esta cuenta se va a borrar.',
                    codigo: 'CUENTA_EN_BAJA',
                    fecha_borrado: fechaBorrado(user.fecha_baja)
                });
            }
        } else if (!user.activo) {
            return res.status(403).json({ error: 'Esta cuenta ha sido desactivada' });
        }

        // Primero se olvida a quien estuviera recordado: en un dispositivo compartido puede ser otra persona
        await olvidarSesion(req, res);
        if (req.body.recordar === true) await recordarSesion(res, user.id_usuario);

        res.json(datosSesion(user));

    } catch (error) {
        console.error('Error en el inicio de sesión:', error);
        res.status(500).json({ error: 'Error en el servidor' });
    }
});

// POST /auth/renovar — da un token nuevo a quien mantiene la sesión iniciada en este dispositivo
router.post('/renovar', async (req, res) => {
    try {
        const id = await renovarSesion(req, res);
        const usuario = id && await Usuario.findByPk(id);
        if (!usuario?.activo) {
            await olvidarSesion(req, res);
            return res.status(401).json({ error: 'Por favor, inicie sesión.' });
        }
        res.json(datosSesion(usuario));
    } catch (error) {
        console.error('Error al renovar la sesión:', error.message);
        res.status(500).json({ error: 'Error en el servidor' });
    }
});

// POST /auth/logout — deja de mantener la sesión iniciada en este dispositivo
router.post('/logout', async (req, res) => {
    try {
        await olvidarSesion(req, res);
        res.sendStatus(204);
    } catch (error) {
        console.error('Error al cerrar la sesión:', error.message);
        res.status(500).json({ error: 'Error en el servidor' });
    }
});

// GET /auth/check-email — comprueba si un email ya está registrado
router.get('/check-email', limiteCheckEmail, async (req, res) => {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) return res.status(400).json({ error: 'Email requerido' });
    try {
        const existingUser = await Usuario.findOne({ where: { email } });
        res.json({ exists: !!existingUser });
    } catch (error) {
        console.error('Error al comprobar email:', error);
        res.status(500).json({ error: 'Error en el servidor' });
    }
});

// POST /auth/recuperar — envía un enlace para poner una contraseña nueva
router.post('/recuperar', limiteRecuperar, async (req, res) => {
    const email = validarEmail(req.body?.email);
    if (!email) return res.status(400).json({ error: 'El formato del correo electrónico no es válido.' });

    try {
        const recuperacion = await crearRecuperacion(email);

        // La misma respuesta haya o no cuenta, y sin esperar al correo
        res.json({ mensaje: 'Si hay una cuenta con ese correo, recibirá un enlace para cambiar la contraseña.' });

        if (recuperacion) {
            enviarCorreoRecuperacion(recuperacion)
                .catch(err => console.error('Error al enviar el correo de recuperación:', err.message));
        }
    } catch (error) {
        console.error('Error al pedir la recuperación:', error.message);
        res.status(500).json({ error: 'Error en el servidor' });
    }
});

// POST /auth/restablecer — cambia la contraseña con el token del enlace
router.post('/restablecer', limiteRestablecer, async (req, res) => {
    const { token, password } = req.body ?? {};
    const errorPassword = validarPassword(password);
    if (errorPassword) return res.status(400).json({ error: errorPassword });

    try {
        const cambiada = /^[0-9a-f]{64}$/.test(typeof token === 'string' ? token : '')
            && await restablecerPassword(token, password);
        if (!cambiada) {
            return res.status(400).json({
                error: 'Este enlace ya no sirve: ha caducado o ya se ha usado.',
                codigo: 'ENLACE_NO_VALIDO'
            });
        }
        res.json({ mensaje: 'Contraseña cambiada correctamente.' });
    } catch (error) {
        console.error('Error al restablecer la contraseña:', error.message);
        res.status(500).json({ error: 'Error en el servidor' });
    }
});

module.exports = router;
