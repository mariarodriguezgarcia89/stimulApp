// Rutas protegidas del juego Intruso: devuelve las rondas de cada partida según el nivel
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth').conConsentimiento;
const { Intruso, Partida } = require('../models');
const { nombreDibujo } = require('../data/intrusos');
const { elegirSinRepetir } = require('../services/contenidoService');

const JUEGO_INTRUSO = 2;
const RONDAS_POR_PARTIDA = 3;

// Añade el nombre de cada dibujo, para el lector de pantalla
function conNombres(ronda) {
    const imagenes = [ronda.imagen_uno, ronda.imagen_dos, ronda.imagen_tres, ronda.imagen_cuatro];
    return { ...ronda, nombres: Object.fromEntries(imagenes.map(i => [i, nombreDibujo(i)])) };
}

// GET /intrusos/partida — devuelve 3 rondas del nivel, sin repetir hasta que la persona las ha recorrido
router.get('/partida', auth, async (req, res) => {
    try {
        const { nivel } = req.query;

        if (!nivel || !['facil', 'dificil'].includes(nivel)) {
            return res.status(400).json({ error: 'El parámetro nivel debe ser "facil" o "dificil".' });
        }

        const [rondas, jugadas] = await Promise.all([
            Intruso.findAll({ where: { nivel }, raw: true }),
            Partida.count({ where: { usuario_id: req.user.id, juego_id: JUEGO_INTRUSO, nivel } })
        ]);
        const elegidas = elegirSinRepetir(rondas, {
            id: r => r.id_intruso,
            clave: `${req.user.id}:${nivel}`,
            jugadas,
            cantidad: RONDAS_POR_PARTIDA
        });
        res.json(elegidas.map(conNombres));
    } catch (error) {
        console.error('Error al obtener intrusos:', error);
        res.status(500).json({ error: 'Error al obtener los intrusos.' });
    }
});

module.exports = router;
