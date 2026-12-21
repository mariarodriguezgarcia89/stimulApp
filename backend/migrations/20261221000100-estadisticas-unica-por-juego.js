// Una sola fila de estadísticas por usuario y juego.
// La ruta de partidas ya procesa de una en una las partidas del mismo usuario;
// este índice lo garantiza también en la propia base de datos.
'use strict';

const TABLA = 'estadisticas_usuarios';
const INDICE = 'uq_estadisticas_usuario_juego';

module.exports = {
    async up(queryInterface) {
        // Si hubiera duplicados, el índice no se podría crear: mejor avisar con un mensaje claro
        const [duplicados] = await queryInterface.sequelize.query(
            `SELECT usuario_id, juego_id, COUNT(*) AS filas FROM ${TABLA}
             GROUP BY usuario_id, juego_id HAVING COUNT(*) > 1`
        );
        if (duplicados.length) {
            throw new Error(`Hay ${duplicados.length} pares usuario/juego con estadísticas duplicadas: hay que unificarlos antes de migrar.`);
        }

        await queryInterface.addIndex(TABLA, ['usuario_id', 'juego_id'], { unique: true, name: INDICE });
    },

    async down(queryInterface) {
        await queryInterface.removeIndex(TABLA, INDICE);
    },
};
