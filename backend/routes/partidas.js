// Rutas protegidas de partidas: guarda resultados y actualiza estadísticas tras cada sesión
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { sequelize, Partida, Estadistica, Juego, Usuario } = require('../models');
const { enviarCorreoAlCuidador } = require('../services/emailService');
const { validarPartida } = require('../validaciones/partida');

// Umbral para alertar al cuidador si la media de las últimas 3 partidas baja al 40% de la media histórica
const UMBRAL_ALERTA_CUIDADOR = 0.4;

// GET /partidas/mis-partidas — devuelve todas las partidas del usuario autenticado
router.get('/mis-partidas', auth, async (req, res) => {
    try {
        const partidas = await Partida.findAll({
            where: { usuario_id: req.user.id },
        });
        res.json(partidas);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener las partidas del usuario.' });
    }
});

// Envía la alerta de rendimiento al cuidador. Se llama sin esperar a que termine
async function avisarAlCuidador(usuarioId, juegoId, { mediaUltimas, mediaAnterior }) {
    const juego = await Juego.findByPk(juegoId);
    const nombreJuego = juego ? juego.nombre : 'el juego';
    const usuario = await Usuario.findByPk(usuarioId);
    await enviarCorreoAlCuidador(usuario.email_cuidador, usuario.nombre, nombreJuego, mediaUltimas, mediaAnterior);
}

// POST /partidas/nueva-partida — guarda la partida y actualiza estadísticas; alerta al cuidador si hay bajada significativa
router.post('/nueva-partida', auth, async (req, res) => {
    try {
        // Tipos estrictos: un "10" en texto se sumaría como cadena al calcular la media
        const { error, datos } = validarPartida(req.body);
        if (error) return res.status(400).json({ error });
        const { juego_id, puntuacion, duracion_segundos, nivel, completada } = datos;

        // Partida y estadísticas van juntas: o se guardan las dos o ninguna.
        // Si algo falla a mitad, la transacción se deshace y no quedan descuadradas
        const { nuevaPartida, alerta } = await sequelize.transaction(async (t) => {
            // Bloquea la fila del usuario hasta el final de la transacción: si llegan dos
            // partidas a la vez (dos pestañas, un reintento), se procesan de una en una
            // y no se pierde ninguna suma ni se duplica la fila de estadísticas
            await Usuario.findByPk(req.user.id, { attributes: ['id_usuario'], transaction: t, lock: t.LOCK.UPDATE });

            const nuevaPartida = await Partida.create({
                usuario_id: req.user.id,
                juego_id,
                puntuacion,
                duracion_segundos,
                nivel,
                completada,
                fecha: new Date()
            }, { transaction: t });

            // Crea la fila de estadísticas si es la primera partida del usuario en este juego, o la actualiza
            const [estadisticaUsuario, creada] = await Estadistica.findOrCreate({
                where: { usuario_id: req.user.id, juego_id: juego_id },
                defaults: {
                    mejor_puntuacion: puntuacion,
                    total_partidas: 1,
                    puntuacion_media: puntuacion,
                    ultima_partida: new Date()
                },
                transaction: t
            });

            if (creada) return { nuevaPartida, alerta: null };

            // DECIMAL llega como texto desde MariaDB: se convierte antes de operar
            const mediaAnterior = Number(estadisticaUsuario.puntuacion_media);
            const total = estadisticaUsuario.total_partidas;

            await estadisticaUsuario.update({
                total_partidas: total + 1,
                puntuacion_media: (mediaAnterior * total + puntuacion) / (total + 1),
                mejor_puntuacion: Math.max(estadisticaUsuario.mejor_puntuacion, puntuacion),
                ultima_partida: new Date()
            }, { transaction: t });

            // Comprueba si las últimas 3 partidas muestran una caída significativa respecto a la media histórica
            const ultimasPartidas = await Partida.findAll({
                where: { usuario_id: req.user.id, juego_id },
                order: [['fecha', 'DESC'], ['id_partida', 'DESC']], // el id desempata partidas del mismo segundo
                limit: 3,
                transaction: t
            });

            if (mediaAnterior > 0 && ultimasPartidas.length === 3) {
                const mediaUltimas = Math.round(
                    ultimasPartidas.reduce((sum, p) => sum + p.puntuacion, 0) / 3
                );
                if (mediaUltimas < mediaAnterior * UMBRAL_ALERTA_CUIDADOR) {
                    return { nuevaPartida, alerta: { mediaUltimas, mediaAnterior } };
                }
            }
            return { nuevaPartida, alerta: null };
        });

        res.json(nuevaPartida);

        // El correo sale después de responder: la persona no espera a Gmail y, si el envío
        // falla, la partida ya está guardada (solo queda el error en el log)
        if (alerta) {
            avisarAlCuidador(req.user.id, juego_id, alerta)
                .catch(err => console.error('Error al enviar la alerta al cuidador:', err));
        }

    } catch (error) {
        console.error('Error al guardar partida:', error);
        res.status(500).json({ error: 'Error al guardar la partida.' });
    }
});

module.exports = router;
