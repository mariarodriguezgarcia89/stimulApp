// Lo que recibe el frontend al entrar, al renovar la sesión o cuando un cuidador abre los juegos a nombre
// de otra persona: un JWT de 1 hora y los datos de la cabecera
const jwt = require('jsonwebtoken');
const { VERSION_PRIVACIDAD } = require('../config/privacidad');

const datosSesion = usuario => ({
    token: jwt.sign({ id: usuario.id_usuario }, process.env.JWT_SECRET, { expiresIn: '1h' }),
    nombre: usuario.nombre,
    foto_perfil: usuario.foto_perfil,
    falta_consentimiento: usuario.privacidad_version !== VERSION_PRIVACIDAD
});

module.exports = { datosSesion };
