// Ruta pública de los informes enlazados en los correos: GET /informes/:token
// No pide sesión (el cuidador no tiene cuenta): el token aleatorio hace de llave
const express = require('express');
const router = express.Router();
const { rutaInforme } = require('../services/almacenInformes');

router.get('/:token', (req, res) => {
    // Datos de salud: que no los guarde ninguna caché, no se indexen ni se filtre la URL
    res.set({
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
        'Referrer-Policy': 'no-referrer'
    });

    const ruta = rutaInforme(req.params.token);
    if (!ruta) {
        return res.status(404).type('text/plain; charset=utf-8')
            .send('Este informe no existe o ha caducado. Los informes están disponibles durante 60 días.');
    }
    res.sendFile(ruta);
});

module.exports = router;
