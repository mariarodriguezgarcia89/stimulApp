// Modelo de estadísticas: resumen agregado por usuario y juego (mejor puntuación, media, total de partidas)
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Estadisticas = sequelize.define('estadisticas_usuario', {

    id_estadisticas: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    usuario_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },

    juego_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },

    mejor_puntuacion: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    total_partidas: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    puntuacion_media: {
        type: DataTypes.DECIMAL(6, 2),
        allowNull: false
    },

    ultima_partida: {
        type: DataTypes.DATE,
        allowNull: false
    },

    // Último aviso de rendimiento enviado al cuidador por este juego (para espaciar los avisos)
    ultima_alerta: {
        type: DataTypes.DATE,
        allowNull: true
    }

}, {
    // Una sola fila por usuario y juego (lo crea la migración estadisticas-unica-por-juego)
    indexes: [{ unique: true, fields: ['usuario_id', 'juego_id'], name: 'uq_estadisticas_usuario_juego' }]
});

module.exports = Estadisticas;
