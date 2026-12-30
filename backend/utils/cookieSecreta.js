// Cookies que guardan un valor secreto al azar. La página no puede leerlas (httpOnly) y en la BD
// solo se guarda su huella
const crypto = require('crypto');

const nuevoSecreto = () => crypto.randomBytes(32).toString('hex');
const esSecreto = valor => typeof valor === 'string' && /^[0-9a-f]{64}$/.test(valor);
const calcularHuella = valor => crypto.createHash('sha256').update(valor).digest('hex');

// 'strict': el navegador solo la envía desde nuestra web. El frontend y la API tienen que
// compartir dominio (app.ejemplo.com y api.ejemplo.com, por ejemplo)
const opciones = () => ({
    httpOnly: true,
    sameSite: 'strict',
    secure: (process.env.BACKEND_URL ?? '').startsWith('https://')
});

const leerCookie = (req, nombre) =>
    req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${nombre}=([0-9a-f]{64})(?:;|$)`))?.[1] ?? null;
const guardarCookie = (res, nombre, valor, maxAge) => res.cookie(nombre, valor, { ...opciones(), maxAge });
const borrarCookie = (res, nombre) => res.clearCookie(nombre, opciones());

module.exports = { nuevoSecreto, esSecreto, calcularHuella, leerCookie, guardarCookie, borrarCookie };
