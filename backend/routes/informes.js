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
        'Referrer-Policy': 'no-referrer',
        // Sustituye la CSP general de helmet: el informe del cuidador necesita Chart.js
        // (cdnjs), su script en línea con los datos del gráfico y Google Fonts.
        // Todo lo que escribe el usuario va escapado; los datos del gráfico son números.
        'Content-Security-Policy': [
            "default-src 'none'",
            "script-src 'unsafe-inline' https://cdnjs.cloudflare.com",
            "style-src 'unsafe-inline' https://fonts.googleapis.com",
            "font-src https://fonts.gstatic.com",
            "img-src 'self' data:",
            "base-uri 'none'",
            "form-action 'none'",
            "frame-ancestors 'none'"
        ].join('; ')
    });

    const ruta = rutaInforme(req.params.token);
    if (!ruta) {
        return res.status(404).type('text/plain; charset=utf-8')
            .send('Este informe no existe o ha caducado. Los informes están disponibles durante 60 días.');
    }
    res.sendFile(ruta);
});

module.exports = router;
