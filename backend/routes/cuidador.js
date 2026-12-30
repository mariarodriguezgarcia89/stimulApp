// Rutas del cuidador. No tiene que registrarse: acepta los correos o se da de baja con el enlace firmado que
// llevan. Ese enlace no caduca, así que no enseña resultados: para verlos pide otro,
// de un solo uso, o entra con su contraseña si la ha creado.
// El enlace solo abre la página: aceptar exige pulsar un botón, para que no lo haga
// por su cuenta un antivirus o un filtro de correo que visite los enlaces
const express = require('express');
const router = express.Router();
const { limiteCuidador, limiteLogin } = require('../middleware/limitesPeticiones');
const { buscarPorToken, estadoCuidador, responderCuidador } = require('../services/cuidadorService');
const { crearEnlace, entrarConEnlace, entrarConPassword, cuidadorDeLaSesion, salir, personasDe } = require('../services/accesoCuidadorService');
const { enviarEnlaceCuidador } = require('../services/emailService');
const { validarEmail, validarLogin, validarPassword } = require('../validaciones/usuario');

const conErrores = accion => async (req, res) => {
    try {
        await accion(req, res);
    } catch (error) {
        console.error('Error en la página del cuidador:', error.message);
        if (!res.headersSent) res.status(500).json({ error: 'Error en el servidor' });
    }
};

// Con el enlace firmado de los correos
const conPersona = accion => conErrores(async (req, res) => {
    const usuario = await buscarPorToken(req.body?.token);
    if (!usuario) return res.status(404).json({ error: 'Este enlace ya no es válido.' });
    await accion(req, res, usuario);
});

// Con la sesión iniciada para ver resultados
const conSesion = accion => conErrores(async (req, res) => {
    const email = await cuidadorDeLaSesion(req, res);
    if (!email) return res.status(401).json({ error: 'Por favor, entre de nuevo.' });
    res.set('Cache-Control', 'no-store');
    await accion(req, res, email);
});

// POST /cuidador/consultar — de quién es el enlace y qué ha respondido hasta ahora
router.post('/consultar', limiteCuidador, conPersona((req, res, usuario) => {
    res.json({
        persona: `${usuario.nombre} ${usuario.apellidos}`,
        cuidador: usuario.nombre_cuidador,
        estado: estadoCuidador(usuario),
        panel: Boolean(usuario.cuidador_panel_desde)
    });
}));

// POST /cuidador/responder — aceptar los correos o dejar de recibirlos
router.post('/responder', limiteCuidador, conPersona(async (req, res, usuario) => {
    if (typeof req.body.acepta !== 'boolean') return res.status(400).json({ error: 'Falta la respuesta.' });
    await responderCuidador(usuario, req.body.acepta);
    res.json({ estado: estadoCuidador(usuario) });
}));

// POST /cuidador/acceso — envía un enlace para entrar a ver los resultados
router.post('/acceso', limiteCuidador, conErrores(async (req, res) => {
    const email = validarEmail(req.body?.email);
    if (!email) return res.status(400).json({ error: 'El formato del correo electrónico no es válido.' });
    const token = await crearEnlace(email);

    // La misma respuesta tenga o no permiso, y sin esperar al correo
    res.json({ mensaje: 'Si alguien comparte sus resultados con ese correo, recibirá un enlace para entrar.' });
    if (token) {
        enviarEnlaceCuidador({ email, token })
            .catch(err => console.error('Error al enviar el enlace al cuidador:', err.message));
    }
}));

// POST /cuidador/entrar — gasta el enlace e inicia la sesión en este dispositivo.
// Con password, además crea o cambia la contraseña
router.post('/entrar', limiteCuidador, conErrores(async (req, res) => {
    const { token, password } = req.body ?? {};
    const error = password !== undefined && validarPassword(password);
    if (error) return res.status(400).json({ error });
    if (await entrarConEnlace(req, res, { token, password })) return res.sendStatus(204);
    res.status(400).json({ error: 'Este enlace ya no sirve: ha caducado o ya se ha usado.', codigo: 'ENLACE_NO_VALIDO' });
}));

// POST /cuidador/login — entra con la contraseña, si la ha creado
router.post('/login', limiteLogin, conErrores(async (req, res) => {
    const { error, datos } = validarLogin(req.body);
    if (error) return res.status(400).json({ error });
    if (await entrarConPassword(req, res, datos)) return res.sendStatus(204);
    res.status(401).json({ error: 'El correo o la contraseña no son correctos. Si no tiene contraseña o no la recuerda, pida un enlace.' });
}));

// GET /cuidador/personas — personas que le dejan ver sus resultados
router.get('/personas', conSesion(async (req, res, email) => {
    res.json(await personasDe(email));
}));

// POST /cuidador/salir — cierra la sesión en este dispositivo
router.post('/salir', conErrores(async (req, res) => {
    await salir(req, res);
    res.sendStatus(204);
}));

module.exports = router;
