// Rutas públicas de autenticación: registro, login y comprobación de email
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Usuario } = require('../models');
const { validarRegistro, validarLogin } = require('../validaciones/usuario');
const { limiteLogin, limiteRegistro, limiteCheckEmail } = require('../middleware/limitesPeticiones');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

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

        await Usuario.create({
            nombre,
            apellidos,
            email,
            password_hash: hashedPassword,
            fecha_nacimiento,
            nombre_cuidador,
            email_cuidador
        });

        res.status(201).json({ mensaje: 'Usuario registrado correctamente.' });

    } catch (error) {
        console.error('Error en el registro:', error);
        res.status(500).json({ error: 'Error en el servidor' });
    }
});

// POST /auth/login — valida credenciales y devuelve un token JWT con expiración de 1 hora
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
        if (!user.activo) {
            return res.status(403).json({ error: 'Esta cuenta ha sido desactivada' });
        }

        const token = jwt.sign({ id: user.id_usuario }, JWT_SECRET, { expiresIn: '1h' });

        res.json({
            token,
            nombre: user.nombre,
            foto_perfil: user.foto_perfil
        });

    } catch (error) {
        console.error('Error en el inicio de sesión:', error);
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

module.exports = router;
