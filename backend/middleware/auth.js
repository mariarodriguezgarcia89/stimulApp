// Middleware que verifica el token JWT de cada petición y protege las rutas privadas
const jwt = require('jsonwebtoken');
const { VERSION_PRIVACIDAD } = require('../config/privacidad');
const { Usuario } = require('../models');

const auth = async (req, res, next) => {
    // Extrae el token de la cabecera Authorization (formato esperado: "Bearer <token>")
    const [tipo, token] = (req.header('Authorization') ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) {
        return res.status(401).json({ error: 'Por favor, autentícate.' });
    }

    let decoded;
    try {
        // Verifica la firma y la expiración del token con el secreto del .env
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        // Token inválido o expirado: siempre responde con 401 (caducar es lo normal, no se registra)
        if (error.name !== 'TokenExpiredError') console.warn('Token rechazado:', error.message);
        return res.status(401).json({ error: 'Por favor, autentícate.' });
    }

    try {
        // Un token sigue siendo válido aunque la cuenta se haya desactivado después:
        // se comprueba en cada petición que el usuario existe y está activo
        const usuario = await Usuario.findByPk(decoded.id, { attributes: ['id_usuario', 'activo', 'fecha_baja', 'privacidad_version', 'gestor_email'] });
        if (!usuario || !usuario.activo) {
            return res.status(401).json({
                error: 'Esta cuenta está desactivada.',
                codigo: usuario?.fecha_baja ? 'CUENTA_EN_BAJA' : 'CUENTA_DESACTIVADA'
            });
        }
        decoded.gestionada = Boolean(usuario.gestor_email);
        decoded.faltaConsentimiento = usuario.privacidad_version !== VERSION_PRIVACIDAD;
    } catch (error) {
        // Fallo de la base de datos: no es culpa del usuario, no se le cierra la sesión
        console.error('Error al comprobar el usuario del token:', error);
        return res.status(500).json({ error: 'Error en el servidor' });
    }

    // Adjunta el payload decodificado a req.user para que las rutas lo usen
    req.user = decoded;
    next();
};

// Exportación para aplicar como middleware en las rutas protegidas
module.exports = auth;

// El perfil es solo para quien lleva su propia cuenta. Los datos de las demás personas los cambia su
// cuidador desde su lista: así nadie los toca con los juegos abiertos
module.exports.conCuentaPropia = [auth, (req, res, next) => {
    if (!req.user.gestionada) return next();
    res.status(403).json({ error: 'Estos datos los lleva su cuidador.' });
}];

// Para jugar y ver estadísticas hace falta haber aceptado la política de privacidad vigente.
// El perfil queda fuera: sin aceptar se puede descargar los datos o eliminar la cuenta
module.exports.conConsentimiento = [auth, (req, res, next) => {
    if (!req.user.faltaConsentimiento) return next();
    res.status(403).json({ error: 'Falta aceptar la política de privacidad.', codigo: 'FALTA_CONSENTIMIENTO' });
}];
