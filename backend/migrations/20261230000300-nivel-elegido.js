// Sugerencia de cambiar de nivel: el que ha aceptado la persona en cada juego y cuántas partidas
// llevaba cuando se le preguntó por última vez (para no insistir)
'use strict';

const TABLA = 'estadisticas_usuarios';

module.exports = {
    async up(queryInterface, { STRING, INTEGER }) {
        await queryInterface.addColumn(TABLA, 'nivel_elegido', { type: STRING(10), allowNull: true });
        await queryInterface.addColumn(TABLA, 'partidas_al_sugerir', { type: INTEGER, allowNull: true });
    },

    async down(queryInterface) {
        await queryInterface.removeColumn(TABLA, 'nivel_elegido');
        await queryInterface.removeColumn(TABLA, 'partidas_al_sugerir');
    },
};
