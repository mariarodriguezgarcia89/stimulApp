// Rutas de usuario: consultar, actualizar, descargar y eliminar los datos del usuario autenticado
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth').conCuentaPropia;
const { Usuario } = require('../models');  
const bcrypt = require('bcryptjs')
const { VERSION_PRIVACIDAD } = require('../config/privacidad');
const cuidadorService = require('../services/cuidadorService');
const { fechaNacimientoValida, validarPassword, validarPrivacidad, validarCuidador } = require('../validaciones/usuario');
const { limiteCambioPassword, limiteInvitaciones } = require('../middleware/limitesPeticiones');
const { cerrarCuenta } = require('../services/bajaService');
const { olvidarDispositivos } = require('../services/sesionRecordadaService');
const { reunirDatos, paginaDatos } = require('../services/misDatosService');

// Lo que el perfil necesita saber del cuidador
const resumenCuidador = usuario => ({
    cuidador_estado: cuidadorService.estadoCuidador(usuario),
    cuidador_puede_reenviar: cuidadorService.puedeReenviar(usuario),
    cuidador_permite_panel: Boolean(usuario.cuidador_panel_desde)
});

// GET /usuarios/me
// Devuelve los datos del usuario actualmente autenticado
// Ruta protegida: requiere token JWT válido en la cabecera Authorization
router.get('/me', auth, async (req, res) => {
    try {
        // findByPk es equivalente a SELECT * FROM usuarios WHERE id_usuario = ?
        // attributes: { exclude } le dice a Sequelize que devuelva todos los campos
        // excepto password_hash, que nunca debe exponerse en una respuesta de la API.
        const user = await Usuario.findByPk(req.user.id, {
            attributes: { exclude: ['password_hash'] }
        });

        if (!user) return res.status(404).json({ error: 'Usuario no encontrado.' });
        res.json({ ...user.toJSON(), ...resumenCuidador(user) });

    } catch (error) {
        console.error('Error al obtener usuario:', error);
        res.status(500).json({ error: 'Error al obtener el usuario.' });
    }
});

// GET /usuarios/me/datos
// Descarga todo lo que se guarda de la persona: página legible o, con ?formato=json, JSON
router.get('/me/datos', auth, async (req, res) => {
    try {
        const datos = await reunirDatos(req.user.id);
        const enJson = req.query.formato === 'json';

        res.set('Cache-Control', 'no-store');
        res.attachment(`mis-datos-stimulapp.${enJson ? 'json' : 'html'}`);
        res.send(enJson ? JSON.stringify(datos, null, 2) : paginaDatos(datos));
    } catch (error) {
        console.error('Error al preparar la descarga de datos:', error.message);
        res.status(500).json({ error: 'Error al preparar los datos.' });
    }
});

// PUT /usuarios/me 
// Actualiza los datos del perfil del usuario autenticado
// Ruta protegida: requiere token JWT válido en la cabecera Authorization
router.put('/me', auth, limiteCambioPassword, async (req, res) => {
    try {
        // Extraemos del body solo los campos que el usuario tiene permitido modificar
        // El email y el password_hash no están incluidos
        const { nombre, apellidos, fecha_nacimiento, foto_perfil, recibe_informe, recibe_recordatorio, password, password_actual } = req.body;

        if ([recibe_informe, recibe_recordatorio].some(v => v !== undefined && typeof v !== 'boolean')) {
            return res.status(400).json({ error: 'Los datos de los correos no son válidos.' })
        }

        if (fecha_nacimiento !== undefined && !fechaNacimientoValida(fecha_nacimiento)) {
            return res.status(400).json({ error: 'La fecha de nacimiento no es correcta.' })
        }

        const datosActualizar = { nombre, apellidos, fecha_nacimiento, foto_perfil, recibe_informe, recibe_recordatorio };

        // Cambio de contraseña: exige la actual, para que quien encuentre la sesión
        // abierta (tablet compartida, móvil prestado) no pueda quedarse con la cuenta
        if (password !== undefined && password !== '') {
            const errorPassword = validarPassword(password);
            if (errorPassword) return res.status(400).json({ error: errorPassword });

            if (typeof password_actual !== 'string' || password_actual === '') {
                return res.status(400).json({ error: 'Para cambiar la contraseña, escriba también la contraseña actual.' });
            }
            const usuario = await Usuario.findByPk(req.user.id, { attributes: ['password_hash'] });
            // 400 y no 401: un 401 cerraría la sesión en el frontend
            if (!(await bcrypt.compare(password_actual, usuario.password_hash))) {
                return res.status(400).json({ error: 'La contraseña actual no es correcta.' });
            }
            datosActualizar.password_hash = await bcrypt.hash(password, 10);
        }

        await Usuario.update(datosActualizar, { where: { id_usuario: req.user.id } });
        // Con la contraseña nueva, los demás dispositivos tienen que volver a entrar
        if (datosActualizar.password_hash) await olvidarDispositivos(req.user.id, { req });

        res.json({ mensaje: 'Usuario actualizado exitosamente.' });

    } catch (error) {
        console.error('Error al actualizar el usuario:', error);
        res.status(500).json({ error: 'Error al actualizar el usuario.' });
    }
});

// PUT /usuarios/me/cuidador
// Cambia o quita al cuidador. Si es nuevo, exige el permiso de la persona y le envía la invitación.
// Con permite_panel da o quita el permiso para ver los resultados en la aplicación
router.put('/me/cuidador', auth, limiteInvitaciones, async (req, res) => {
    const { error, datos } = validarCuidador(req.body);
    if (error) return res.status(400).json({ error });
    try {
        const usuario = await Usuario.findByPk(req.user.id);
        if (!(await cuidadorService.guardarCuidador(usuario, datos))) {
            return res.status(400).json({ error: 'Para añadir a su cuidador, marque la casilla que nos permite escribirle.' });
        }
        res.json(resumenCuidador(usuario));
    } catch (error) {
        console.error('Error al guardar el cuidador:', error.message);
        res.status(500).json({ error: 'Error al guardar el cuidador.' });
    }
});

// POST /usuarios/me/cuidador/reenviar
// Repite la invitación al cuidador que aún no ha respondido (como mucho, una al día)
router.post('/me/cuidador/reenviar', auth, limiteInvitaciones, async (req, res) => {
    try {
        const usuario = await Usuario.findByPk(req.user.id);
        if (!cuidadorService.puedeReenviar(usuario)) {
            return res.status(400).json({ error: 'Ya se le ha escrito hoy. Espere un día para volver a enviarlo.' });
        }
        await cuidadorService.invitarCuidador(usuario);
        res.json(resumenCuidador(usuario));
    } catch (error) {
        console.error('Error al reenviar la invitación:', error.message);
        res.status(500).json({ error: 'Error al reenviar el correo.' });
    }
});

// POST /usuarios/me/consentimiento
// Acepta la política de privacidad vigente y, si lo marca, da permiso para escribir a su cuidador
router.post('/me/consentimiento', auth, async (req, res) => {
    const error = validarPrivacidad(req.body?.privacidad_version);
    if (error) return res.status(400).json({ error });
    try {
        const usuario = await Usuario.findByPk(req.user.id);
        await usuario.update({ privacidad_version: VERSION_PRIVACIDAD, privacidad_aceptada_en: new Date() });

        if (req.body.autoriza_cuidador === true && cuidadorService.estadoCuidador(usuario) === 'sin_autorizar') {
            await usuario.update(cuidadorService.datosAutorizacion());
            await cuidadorService.invitarCuidador(usuario);
        }
        res.json({ mensaje: 'Política de privacidad aceptada.' });
    } catch (error) {
        console.error('Error al guardar el consentimiento:', error.message);
        res.status(500).json({ error: 'Error al guardar el consentimiento.' });
    }
});

// DELETE /usuarios/me
// Cierra la cuenta. Se puede recuperar durante 30 días; después se borran todos los datos
// Ruta protegida: requiere token JWT válido en la cabecera Authorization
router.delete('/me', auth, async (req, res) => {
    try {
        const fecha_borrado = await cerrarCuenta(req.user.id);
        res.json({ mensaje: 'Cuenta cerrada correctamente.', fecha_borrado });

    } catch (error) {
        console.error('Error al cerrar la cuenta:', error);
        res.status(500).json({ error: 'Error al cerrar la cuenta.' });
    }
});



module.exports = router;