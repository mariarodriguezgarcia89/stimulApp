// Rutas del cuidador. Para ver resultados no tiene que registrarse: acepta los correos o se da de baja con el enlace firmado que
// llevan. Ese enlace no caduca, así que solo abre los resultados la primera vez, al aceptar. Después
// pide otro, de un solo uso, o entra con su contraseña si la ha creado.
// Si se registra, puede además añadir a personas sin correo ni contraseña y llevarles la aplicación.
// El enlace solo abre la página: aceptar exige pulsar un botón, para que no lo haga
// por su cuenta un antivirus o un filtro de correo que visite los enlaces
const express = require('express');
const router = express.Router();
const { limiteCuidador, limiteLogin, limiteRegistro } = require('../middleware/limitesPeticiones');
const { buscarPorToken, estadoCuidador, cuidadorPuedeVer, responderCuidador } = require('../services/cuidadorService');
const { crearEnlace, crearEnlaceRegistro, iniciarSesion, entrarConEnlace, entrarConPassword, cuidadorDeLaSesion, salir, personasDe, resultadosDe } = require('../services/accesoCuidadorService');
const gestion = require('../services/personasGestionadasService');
const { reunirDatos, paginaDatos } = require('../services/misDatosService');
const { datosSesion } = require('../utils/datosSesion');
const { VERSION_PRIVACIDAD } = require('../config/privacidad');
const { enviarEnlaceCuidador, enviarRegistroCuidador } = require('../services/emailService');
const { validarEmail, validarLogin, validarPassword, validarPersona, validarPrivacidad } = require('../validaciones/usuario');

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

// Una persona a la que lleva la aplicación
const conGestionada = accion => conSesion(async (req, res, email) => {
    const persona = await gestion.buscarGestionada(email, Number(req.params.id));
    if (!persona) return res.status(404).json({ error: 'No se ha encontrado a esa persona.' });
    await accion(req, res, persona);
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
    const primeraVez = estadoCuidador(usuario) === 'pendiente';
    await responderCuidador(usuario, req.body.acepta);
    // Acaba de llegar desde su correo: entra ya, sin pedirle otro enlace
    if (primeraVez && cuidadorPuedeVer(usuario)) await iniciarSesion(req, res, usuario.email_cuidador);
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

// POST /cuidador/registro — envía el enlace que confirma el correo de un cuidador nuevo
router.post('/registro', limiteRegistro, conErrores(async (req, res) => {
    const email = validarEmail(req.body?.email);
    if (!email) return res.status(400).json({ error: 'El formato del correo electrónico no es válido.' });
    const error = validarPrivacidad(req.body.privacidad_version);
    if (error) return res.status(400).json({ error });
    const token = await crearEnlaceRegistro(email);

    // La misma respuesta aunque ya esté registrado o haya pedido demasiados
    res.json({ mensaje: 'Le hemos enviado un correo para terminar el registro.' });
    if (token) {
        enviarRegistroCuidador({ email, token })
            .catch(err => console.error('Error al enviar el registro del cuidador:', err.message));
    }
}));

// POST /cuidador/enlace — lo mismo desde el enlace firmado: el correo ya se sabe y no hay que escribirlo
router.post('/enlace', limiteCuidador, conPersona(async (req, res, usuario) => {
    if (!cuidadorPuedeVer(usuario)) return res.status(403).json({ error: 'Esta persona no comparte sus resultados con usted.' });
    const email = usuario.email_cuidador;
    const token = await crearEnlace(email);
    if (!token) return res.status(429).json({ error: 'Ya le hemos enviado varios correos. Use el último o espere una hora.' });
    await enviarEnlaceCuidador({ email, token });
    res.sendStatus(204);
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

// GET /cuidador/personas/:id — días que ha jugado una persona y cómo va en cada juego
router.get('/personas/:id', conSesion(async (req, res, email) => {
    const resultados = await resultadosDe(email, Number(req.params.id));
    if (!resultados) return res.status(404).json({ error: 'Esta persona no comparte sus resultados con usted.' });
    res.json(resultados);
}));

// POST /cuidador/personas — añade a una persona sin correo ni contraseña. Si aún no se había
// registrado (solo miraba resultados), acepta aquí la política de privacidad
router.post('/personas', limiteCuidador, conSesion(async (req, res, email) => {
    const { error, datos } = validarPersona(req.body, { nueva: true });
    if (error) return res.status(400).json({ error });
    if (!(await gestion.estaRegistrado(email))) {
        const errorPrivacidad = validarPrivacidad(req.body.privacidad_version);
        if (errorPrivacidad) return res.status(400).json({ error: errorPrivacidad });
        await gestion.registrarCuidador(email);
    }
    const id = await gestion.anadirPersona(email, datos);
    if (!id) return res.status(400).json({ error: `Puede añadir a ${gestion.MAX_PERSONAS} personas como máximo.` });
    res.status(201).json({ id });
}));

// PUT /cuidador/personas/:id — cambia sus datos
router.put('/personas/:id', conGestionada(async (req, res, persona) => {
    const { error, datos } = validarPersona(req.body, { nueva: false });
    if (error) return res.status(400).json({ error });
    await gestion.cambiarPersona(persona, datos);
    res.sendStatus(204);
}));

// POST /cuidador/personas/:id/jugar — abre los juegos a nombre de la persona. También renueva esa sesión
router.post('/personas/:id/jugar', conGestionada(async (req, res, persona) => {
    if (!persona.activo) return res.status(404).json({ error: 'No se ha encontrado a esa persona.' });
    if (persona.privacidad_version !== VERSION_PRIVACIDAD) {
        if (validarPrivacidad(req.body?.privacidad_version))
            return res.status(403).json({ error: 'La política de privacidad ha cambiado.', codigo: 'POLITICA_NUEVA' });
        await gestion.aceptarPolitica(persona);
    }
    res.json(datosSesion(persona));
}));

// GET /cuidador/personas/:id/datos — descarga todo lo que se guarda de ella
router.get('/personas/:id/datos', conGestionada(async (req, res, persona) => {
    res.attachment('datos-stimulapp.html');
    res.send(paginaDatos(await reunirDatos(persona.id_usuario)));
}));

// DELETE /cuidador/personas/:id — la borra. Se puede recuperar durante 30 días
router.delete('/personas/:id', conGestionada(async (req, res, persona) => {
    res.json({ fecha_borrado: await gestion.borrarPersona(persona) });
}));

// POST /cuidador/personas/:id/recuperar — deshace el borrado dentro del plazo
router.post('/personas/:id/recuperar', conGestionada(async (req, res, persona) => {
    await gestion.recuperarPersona(persona);
    res.sendStatus(204);
}));

// POST /cuidador/salir — cierra la sesión en este dispositivo
router.post('/salir', conErrores(async (req, res) => {
    await salir(req, res);
    res.sendStatus(204);
}));

module.exports = router;
