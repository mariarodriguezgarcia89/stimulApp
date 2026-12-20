// Rutas protegidas de partidas: guarda resultados y actualiza estadísticas tras cada sesión
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { sequelize, Partida, Estadistica, Juego, Usuario } = require('../models');
const { enviarCorreoAlCuidador } = require('../services/emailService');
const { validarPartida } = require('../validaciones/partida');

// Alerta al cuidador si la media de las últimas 3 partidas baja del 40% de la media habitual
const UMBRAL_ALERTA_CUIDADOR = 0.4;
// Partidas anteriores necesarias (del mismo nivel) para que la media habitual sea fiable
const MIN_PARTIDAS_HISTORICO = 5;
// Como mucho, un aviso por juego cada 7 días: sin esto se enviaba uno por cada partida baja
const DIAS_ENTRE_ALERTAS = 7;
const MS_DIA = 24 * 60 * 60 * 1000;
const NOMBRE_NIVEL = { facil: 'fácil', dificil: 'difícil' };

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

// Decide si hay que avisar al cuidador tras guardar una partida. Devuelve los datos del aviso o null.
// Compara solo partidas del mismo nivel: en Memory, 40 puntos es el máximo en fácil y la mitad en difícil
async function comprobarCaida({ usuario, juegoId, nivel, estadistica, transaction }) {
    if (!usuario.email_cuidador) return null;

    const ultimaAlerta = estadistica.ultima_alerta;
    if (ultimaAlerta && Date.now() - new Date(ultimaAlerta).getTime() < DIAS_ENTRE_ALERTAS * MS_DIA) return null;

    // Las 100 últimas partidas de ese juego y nivel; el id desempata partidas del mismo segundo
    const partidas = await Partida.findAll({
        where: { usuario_id: usuario.id_usuario, juego_id: juegoId, nivel },
        attributes: ['puntuacion'],
        order: [['fecha', 'DESC'], ['id_partida', 'DESC']],
        limit: 100,
        transaction
    });
    if (partidas.length < 3 + MIN_PARTIDAS_HISTORICO) return null;

    const media = lista => lista.reduce((suma, p) => suma + p.puntuacion, 0) / lista.length;
    const mediaUltimas = media(partidas.slice(0, 3));
    const mediaAnterior = media(partidas.slice(3));
    if (mediaAnterior <= 0 || mediaUltimas >= mediaAnterior * UMBRAL_ALERTA_CUIDADOR) return null;

    // Se marca ya, dentro de la transacción, para que dos partidas seguidas no envíen dos avisos
    await estadistica.update({ ultima_alerta: new Date() }, { transaction });
    return {
        emailCuidador: usuario.email_cuidador,
        nombreUsuario: usuario.nombre,
        nivel,
        mediaUltimas: Math.round(mediaUltimas),
        mediaAnterior
    };
}

// Envía la alerta de rendimiento al cuidador. Se llama sin esperar a que termine
async function avisarAlCuidador(juegoId, alerta) {
    const juego = await Juego.findByPk(juegoId);
    const nombreJuego = `${juego ? juego.nombre : 'el juego'} (nivel ${NOMBRE_NIVEL[alerta.nivel]})`;
    await enviarCorreoAlCuidador(alerta.emailCuidador, alerta.nombreUsuario, nombreJuego, alerta.mediaUltimas, alerta.mediaAnterior);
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
            const usuario = await Usuario.findByPk(req.user.id, {
                attributes: ['id_usuario', 'nombre', 'email_cuidador'],
                transaction: t,
                lock: t.LOCK.UPDATE
            });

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

            if (!creada) {
                // DECIMAL llega como texto desde MariaDB: se convierte antes de operar
                const media = Number(estadisticaUsuario.puntuacion_media);
                const total = estadisticaUsuario.total_partidas;
                await estadisticaUsuario.update({
                    total_partidas: total + 1,
                    puntuacion_media: (media * total + puntuacion) / (total + 1),
                    mejor_puntuacion: Math.max(estadisticaUsuario.mejor_puntuacion, puntuacion),
                    ultima_partida: new Date()
                }, { transaction: t });
            }

            const alerta = await comprobarCaida({ usuario, juegoId: juego_id, nivel, estadistica: estadisticaUsuario, transaction: t });
            return { nuevaPartida, alerta };
        });

        res.json(nuevaPartida);

        // El correo sale después de responder: la persona no espera a Gmail y, si el envío
        // falla, la partida ya está guardada (solo queda el error en el log)
        if (alerta) {
            avisarAlCuidador(juego_id, alerta)
                .catch(err => console.error('Error al enviar la alerta al cuidador:', err));
        }

    } catch (error) {
        console.error('Error al guardar partida:', error);
        res.status(500).json({ error: 'Error al guardar la partida.' });
    }
});

module.exports = router;
