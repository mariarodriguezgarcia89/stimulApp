// Middleware que verifica el token JWT de cada petición y protege las rutas privadas
const jwt = require('jsonwebtoken');

const auth = (req, res, next) => {
    // Extrae el token de la cabecera Authorization (formato esperado: "Bearer <token>")
    const [tipo, token] = (req.header('Authorization') ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) {
        return res.status(401).json({ error: 'Por favor, autentícate.' });
    }

    try {
        // Verifica la firma y la expiración del token con el secreto del .env
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Adjunta el payload decodificado a req.user para que las rutas lo usen
        req.user = decoded;

        next();

    } catch (error) {
        // Token inválido o expirado: siempre responde con 401 (caducar es lo normal, no se registra)
        if (error.name !== 'TokenExpiredError') console.warn('Token rechazado:', error.message);
        res.status(401).json({ error: 'Por favor, autentícate.' });
    }
};

// Exportación para aplicar como middleware en las rutas protegidas
module.exports = auth;
