// Rutas públicas del cuidador: no tiene cuenta, entra con el enlace firmado de sus correos.
// El enlace solo abre la página: aceptar exige pulsar un botón, para que no lo haga
// por su cuenta un antivirus o un filtro de correo que visite los enlaces
const express = require('express');
const router = express.Router();
const { limiteCuidador } = require('../middleware/limitesPeticiones');
const { buscarPorToken, estadoCuidador, responderCuidador } = require('../services/cuidadorService');

const conPersona = accion => async (req, res) => {
    try {
        const usuario = await buscarPorToken(req.body?.token);
        if (!usuario) return res.status(404).json({ error: 'Este enlace ya no es válido.' });
        await accion(req, res, usuario);
    } catch (error) {
        console.error('Error en la página del cuidador:', error.message);
        res.status(500).json({ error: 'Error en el servidor' });
    }
};

// POST /cuidador/consultar — de quién es el enlace y qué ha respondido hasta ahora
router.post('/consultar', limiteCuidador, conPersona((req, res, usuario) => {
    res.json({
        persona: `${usuario.nombre} ${usuario.apellidos}`,
        cuidador: usuario.nombre_cuidador,
        estado: estadoCuidador(usuario)
    });
}));

// POST /cuidador/responder — aceptar los correos o dejar de recibirlos
router.post('/responder', limiteCuidador, conPersona(async (req, res, usuario) => {
    if (typeof req.body.acepta !== 'boolean') return res.status(400).json({ error: 'Falta la respuesta.' });
    await responderCuidador(usuario, req.body.acepta);
    res.json({ estado: estadoCuidador(usuario) });
}));

module.exports = router;
