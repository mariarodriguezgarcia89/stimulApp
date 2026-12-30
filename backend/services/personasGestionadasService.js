// Personas a las que un cuidador lleva la aplicación: no tienen correo ni contraseña. Él las añade, cambia
// sus datos y las borra. A quien tiene su propia cuenta no se le puede tocar desde aquí
const { Usuario, Cuidador } = require('../models');
const { cerrarCuenta, recuperarCuenta } = require('./bajaService');
const { VERSION_PRIVACIDAD } = require('../config/privacidad');

// Margen de sobra para una familia: las residencias necesitarán otra solución
const MAX_PERSONAS = 10;

// Ha confirmado su correo y ha aceptado la política vigente
const estaRegistrado = async email => (await Cuidador.count({ where: { email, privacidad_version: VERSION_PRIVACIDAD } })) > 0;

const aceptacion = () => ({ privacidad_version: VERSION_PRIVACIDAD, privacidad_aceptada_en: new Date() });
const registrarCuidador = email => Cuidador.upsert({ email, ...aceptacion() });

// Devuelve el id, o null si ya ha llegado al máximo
async function anadirPersona(email, { nombre, anio, permisoDe, recibeCorreos }) {
    if (await Usuario.count({ where: { gestor_email: email } }) >= MAX_PERSONAS) return null;
    const persona = await Usuario.create({
        nombre,
        apellidos: '',
        anio_nacimiento: anio,
        gestor_email: email,
        permiso_de: permisoDe,
        // La acepta el cuidador por ella
        ...aceptacion(),
        // El informe y los avisos llegan al cuidador. El recordatorio es para la persona, que no tiene correo
        recibe_informe: recibeCorreos,
        recibe_recordatorio: false
    });
    return persona.id_usuario;
}

// La persona, solo si la lleva este cuidador
const buscarGestionada = (email, id) =>
    Number.isInteger(id) ? Usuario.findOne({ where: { id_usuario: id, gestor_email: email } }) : null;

const cambiarPersona = (persona, { nombre, anio, recibeCorreos }) =>
    persona.update({ nombre, anio_nacimiento: anio, recibe_informe: recibeCorreos });

// Ha cambiado la política de privacidad: la acepta el cuidador, por él y por la persona
async function aceptarPolitica(persona) {
    await registrarCuidador(persona.gestor_email);
    await persona.update(aceptacion());
}

module.exports = {
    MAX_PERSONAS, estaRegistrado, aceptacion, registrarCuidador, anadirPersona, buscarGestionada, cambiarPersona, aceptarPolitica,
    borrarPersona: persona => cerrarCuenta(persona.id_usuario),
    recuperarPersona: persona => recuperarCuenta(persona.id_usuario)
};
