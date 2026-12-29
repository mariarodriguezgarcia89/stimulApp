// Rutas protegidas del juego Refranes: devuelve las preguntas de cada partida
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth').conConsentimiento;
const { Refran, Partida } = require('../models');
const { elegirSinRepetir } = require('../services/contenidoService');

const JUEGO_REFRANES = 1;
const REFRANES_POR_PARTIDA = 10;

// GET /refranes/partida — devuelve 10 refranes, sin repetir hasta que la persona ha recorrido el banco
router.get('/partida', auth, async (req, res) => {
    try {
        const [refranes, jugadas] = await Promise.all([
            Refran.findAll({ raw: true }),
            Partida.count({ where: { usuario_id: req.user.id, juego_id: JUEGO_REFRANES } })
        ]);
        res.json(elegirSinRepetir(refranes, {
            id: r => r.id_refran,
            clave: req.user.id,
            jugadas,
            cantidad: REFRANES_POR_PARTIDA
        }));
    } catch (error) {
        console.error('Error al obtener refranes:', error);
        res.status(500).json({ error: 'Error al obtener los refranes.' });
    }
});

module.exports = router;
