// Añade La compra al catálogo de juegos. Con la tabla vacía (instalación nueva) no hace nada:
// los juegos los crea el seed, y deben conservar los ids 1 a 4 que usa la aplicación
'use strict';

const ID = 4;

module.exports = {
    async up(queryInterface) {
        const [juegos] = await queryInterface.sequelize.query('SELECT id_juego, nombre FROM juegos');
        if (juegos.length === 0 || juegos.some(j => j.nombre === 'La compra')) return;
        const ahora = new Date();
        await queryInterface.bulkInsert('juegos', [{
            id_juego: ID,
            nombre: 'La compra',
            descripcion: 'Paga con monedas y billetes y ejercita el cálculo del día a día',
            categoria_cognitiva: 'Cálculo / funciones ejecutivas',
            activo: true,
            createdAt: ahora,
            updatedAt: ahora
        }]);
    },

    // Borra también sus partidas y estadísticas (ON DELETE CASCADE)
    async down(queryInterface) {
        await queryInterface.bulkDelete('juegos', { id_juego: ID, nombre: 'La compra' });
    },
};
