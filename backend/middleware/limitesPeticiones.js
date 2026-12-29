// Límites de intentos en las rutas públicas de autenticación.
// Frenan a quien prueba contraseñas a ciegas o recorre emails para saber cuáles
// están registrados. Se cuentan por IP; en una residencia varias personas pueden
// compartir IP, así que los límites dejan margen de sobra para el uso normal.
const { rateLimit } = require('express-rate-limit');

const QUINCE_MINUTOS = 15 * 60 * 1000;
const UNA_HORA = 60 * 60 * 1000;

function limitador({ ventana, maximo, mensaje, soloFallos = false, porCuenta = false }) {
    return rateLimit({
        windowMs: ventana,
        limit: maximo,
        skipSuccessfulRequests: soloFallos,   // en el login solo cuentan los intentos fallidos
        standardHeaders: 'draft-8',           // cabecera RateLimit con lo que queda
        legacyHeaders: false,
        // Tras el middleware auth se puede contar por cuenta en vez de por IP
        ...(porCuenta && { keyGenerator: req => `cuenta-${req.user.id}` }),
        message: { error: mensaje }
    });
}

// Login: 20 intentos fallidos cada 15 minutos
const limiteLogin = limitador({
    ventana: QUINCE_MINUTOS,
    maximo: 20,
    soloFallos: true,
    mensaje: 'Se han hecho demasiados intentos de entrar. Por seguridad, espere 15 minutos y vuelva a intentarlo.'
});

// Registro: 10 cuentas por hora
const limiteRegistro = limitador({
    ventana: UNA_HORA,
    maximo: 10,
    mensaje: 'Se han creado demasiadas cuentas desde esta conexión. Por favor, espere una hora y vuelva a intentarlo.'
});

// Comprobación de email: 30 consultas cada 15 minutos
const limiteCheckEmail = limitador({
    ventana: QUINCE_MINUTOS,
    maximo: 30,
    mensaje: 'Se han hecho demasiadas comprobaciones seguidas. Por favor, espere 15 minutos y vuelva a intentarlo.'
});

// Guardar el perfil: 10 intentos fallidos cada 15 minutos. Frena a quien tenga una
// sesión ajena abierta y pruebe contraseñas actuales para cambiarla
const limiteCambioPassword = limitador({
    ventana: QUINCE_MINUTOS,
    maximo: 10,
    soloFallos: true,
    mensaje: 'Se han hecho demasiados intentos seguidos. Por seguridad, espere 15 minutos y vuelva a intentarlo.'
});

// Pedir el enlace de recuperación: 20 cada 15 minutos (además, máximo 3 correos por cuenta y hora)
const limiteRecuperar = limitador({
    ventana: QUINCE_MINUTOS,
    maximo: 20,
    mensaje: 'Se han pedido demasiados correos seguidos. Por favor, espere 15 minutos y vuelva a intentarlo.'
});

// Cambiar la contraseña con el enlace: 20 intentos fallidos cada 15 minutos
const limiteRestablecer = limitador({
    ventana: QUINCE_MINUTOS,
    maximo: 20,
    soloFallos: true,
    mensaje: 'Se han hecho demasiados intentos seguidos. Por seguridad, espere 15 minutos y vuelva a intentarlo.'
});

// Cambios de cuidador: 10 al día por cuenta. Cada uno puede enviar un correo a otra persona
const limiteInvitaciones = limitador({
    ventana: 24 * UNA_HORA,
    maximo: 10,
    porCuenta: true,
    mensaje: 'Hoy se ha cambiado el cuidador demasiadas veces. Por favor, vuelva a intentarlo mañana.'
});

// Página del cuidador: 30 peticiones cada 15 minutos
const limiteCuidador = limitador({
    ventana: QUINCE_MINUTOS,
    maximo: 30,
    mensaje: 'Se han hecho demasiados intentos seguidos. Por favor, espere 15 minutos y vuelva a intentarlo.'
});

module.exports = {
    limiteInvitaciones,
    limiteCuidador,
    limiteLogin,
    limiteRegistro,
    limiteCheckEmail,
    limiteCambioPassword,
    limiteRecuperar,
    limiteRestablecer
};
