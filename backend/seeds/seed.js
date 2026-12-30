// Script de seed: inserta los datos iniciales en la BD (ejecutar con: node seeds/seed.js)
const { sequelize, Usuario, Juego } = require('../models/index.js');
const { cargarRefranes, cargarIntrusos } = require('../services/contenidoService.js');
const bcryptjs = require('bcryptjs');

async function seed() {
    try {
        // Catálogo de juegos. El orden importa: la aplicación usa los ids 1 a 5
        const juegosData = [
            {
                nombre: 'Acaba el refrán',
                descripcion: 'Completa refranes populares españoles y ejercita tu memoria semántica',
                categoria_cognitiva: 'Lenguaje / memoria semántica',
                activo: true
            },
            {
                nombre: 'Encuentra el intruso',
                descripcion: 'Identifica el elemento que no pertenece al grupo y entrena tu atención',
                categoria_cognitiva: 'Atención / memoria de trabajo',
                activo: true
            },
            {
                nombre: 'Memory',
                descripcion: 'Encuentra todas las parejas de cartas y pon a prueba tu memoria visual',
                categoria_cognitiva: 'Memoria visual / espacial',
                activo: true
            },
            {
                nombre: 'La compra',
                descripcion: 'Paga con monedas y billetes y ejercita el cálculo del día a día',
                categoria_cognitiva: 'Cálculo / funciones ejecutivas',
                activo: true
            },
            {
                nombre: 'Paso a paso',
                descripcion: 'Ordena los pasos de una tarea cotidiana y ejercita la planificación',
                categoria_cognitiva: 'Planificación / funciones ejecutivas',
                activo: true
            },
        ];

        for (const juegoData of juegosData) {
            await Juego.findOrCreate({
                where: { nombre: juegoData.nombre },
                defaults: juegoData
            });
        }

        // Contraseña compartida para los usuarios de prueba
        const passwordHash = await bcryptjs.hash('password123', 10);

        const usuariosData = [
            {
                nombre: 'Sergio', apellidos: 'González',
                email: 'sergio.gonzalez@example.com',
                password_hash: passwordHash,
                fecha_nacimiento: '1988-08-29',
                foto_perfil: null,
                email_cuidador: 'cuidador@example.com', nombre_cuidador: 'María',
                activo: true
            },
            {
                nombre: 'María', apellidos: 'Rodríguez',
                email: 'maria.rodriguez@example.com',
                password_hash: passwordHash,
                fecha_nacimiento: '1989-03-14',
                foto_perfil: null,
                email_cuidador: 'cuidador2@example.com', nombre_cuidador: 'Juan',
                activo: true
            },
            {
                nombre: 'Juan', apellidos: 'Pérez',
                email: 'juan.perez@example.com',
                password_hash: passwordHash,
                fecha_nacimiento: '1970-01-01',
                foto_perfil: null,
                email_cuidador: 'cuidador3@example.com', nombre_cuidador: 'Ana',
                activo: true
            }
        ];

        for (const usuarioData of usuariosData) {
            await Usuario.findOrCreate({
                where: { email: usuarioData.email },
                defaults: usuarioData
            });
        }

        // El banco completo está en data/refranes.js
        await cargarRefranes();

        // Las rondas del Intruso están en data/intrusos.js
        await cargarIntrusos();

        console.log('✅ Datos de prueba insertados correctamente.');

    } catch (error) {
        console.error('Error al insertar datos de prueba:', error);

    } finally {
        await sequelize.close();
    }
}

seed();