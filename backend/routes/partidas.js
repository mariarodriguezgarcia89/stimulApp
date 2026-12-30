// Rutas protegidas de partidas: guarda resultados y actualiza estadísticas tras cada sesión
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth').conConsentimiento;
const { sequelize, Partida, Estadistica, Juego, Usuario } = require('../models');
const { destinatarioCuidador } = require('../services/cuidadorService');
const { enviarCorreoAlCuidador } = require('../services/emailService');
const { validarPartida, esNivelDeJuego } = require('../validaciones/partida');
const { resumirSesion } = require('../services/sesionService');
const { sugerirNivel, PARTIDAS_SEGUIDAS } = require('../services/nivelService');
const { compararRendimiento, NIVEL, MIN_PARTIDAS_RECIENTES } = require('../services/criterioRendimiento');

// Alerta al cuidador si las últimas 3 partidas quedan bastante por debajo de lo habitual
// (criterio común con el informe y las estadísticas, en criterioRendimiento.js)
// Como mucho, un aviso por juego cada 7 días: sin esto se enviaba uno por cada partida baja
const DIAS_ENTRE_ALERTAS = 7;
const MS_DIA = 24 * 60 * 60 * 1000;
const NOMBRE_NIVEL = { facil: 'Normal', dificil: 'Avanzado' };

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

// GET /partidas/sesion-hoy — los tres juegos de hoy, cuáles ha hecho, nivel que toca en cada uno, días seguidos jugando
// y si todavía no ha jugado nunca (para enseñar la bienvenida)
router.get('/sesion-hoy', auth, async (req, res) => {
    try {
        const [juegos, partidas, estadisticas] = await Promise.all([
            Juego.findAll({ where: { activo: true }, attributes: ['id_juego'], raw: true }),
            Partida.findAll({
                where: { usuario_id: req.user.id },
                attributes: ['juego_id', 'nivel', 'fecha'],
                order: [['fecha', 'DESC'], ['id_partida', 'DESC']],
                raw: true
            }),
            Estadistica.findAll({ where: { usuario_id: req.user.id }, attributes: ['juego_id', 'nivel_elegido'], raw: true })
        ]);
        const nivelesElegidos = Object.fromEntries(estadisticas.map(e => [e.juego_id, e.nivel_elegido]));
        res.json(resumirSesion(juegos, partidas, { nivelesElegidos }));
    } catch (error) {
        console.error('Error al obtener la sesión de hoy:', error);
        res.status(500).json({ error: 'Error al obtener la sesión de hoy.' });
    }
});

// Decide si hay que avisar al cuidador tras guardar una partida. Devuelve los datos del aviso o null.
// Compara solo partidas del mismo nivel: en Memory, 40 puntos es el máximo en fácil y la mitad en difícil
async function comprobarCaida({ usuario, juegoId, nivel, estadistica, transaction }) {
    const cuidador = destinatarioCuidador(usuario);
    if (!cuidador) return null;

    const ultimaAlerta = estadistica.ultima_alerta;
    if (ultimaAlerta && Date.now() - new Date(ultimaAlerta).getTime() < DIAS_ENTRE_ALERTAS * MS_DIA) return null;

    // Las 100 últimas partidas de ese juego y nivel; el id desempata partidas del mismo segundo
    const partidas = await Partida.findAll({
        where: { usuario_id: usuario.id_usuario, juego_id: juegoId, nivel },
        attributes: ['nivel', 'puntuacion'],
        order: [['fecha', 'DESC'], ['id_partida', 'DESC']],
        limit: 100,
        transaction
    });
    const comparacion = compararRendimiento(
        partidas.slice(0, MIN_PARTIDAS_RECIENTES),
        partidas.slice(MIN_PARTIDAS_RECIENTES)
    );
    if (comparacion.nivel !== NIVEL.BASTANTE_POR_DEBAJO) return null;

    // Se marca ya, dentro de la transacción, para que dos partidas seguidas no envíen dos avisos
    await estadistica.update({ ultima_alerta: new Date() }, { transaction });
    return {
        emailCuidador: cuidador.email,
        nombreCuidador: cuidador.nombre,
        nota: cuidador.nota,
        nombreUsuario: usuario.nombre,
        nivel: NOMBRE_NIVEL[nivel],
        mediaUltimas: comparacion.actual,
        mediaHabitual: comparacion.historico
    };
}

// Envía la alerta de rendimiento al cuidador. Se llama sin esperar a que termine
async function avisarAlCuidador(juegoId, alerta) {
    const juego = await Juego.findByPk(juegoId);
    await enviarCorreoAlCuidador({ ...alerta, nombreJuego: juego ? juego.nombre : 'un juego' });
}

// Decide si se propone cambiar de nivel tras guardar una partida y, si se propone, lo apunta para no insistir
async function comprobarNivel({ usuarioId, juegoId, estadistica, transaction }) {
    const ultimas = await Partida.findAll({
        where: { usuario_id: usuarioId, juego_id: juegoId },
        attributes: ['nivel', 'puntuacion'],
        order: [['fecha', 'DESC'], ['id_partida', 'DESC']],
        limit: PARTIDAS_SEGUIDAS,
        transaction
    });
    const totalPartidas = estadistica.total_partidas;
    const sugerencia = sugerirNivel({ juegoId, ultimas, totalPartidas, partidasAlSugerir: estadistica.partidas_al_sugerir });
    if (sugerencia) await estadistica.update({ partidas_al_sugerir: totalPartidas }, { transaction });
    return sugerencia;
}

// PUT /partidas/nivel — la persona acepta probar otro nivel la próxima vez que juegue a ese juego
router.put('/nivel', auth, async (req, res) => {
    if (!esNivelDeJuego(req.body)) return res.status(400).json({ error: 'Juego o nivel no válido.' });
    const { juego_id, nivel } = req.body;
    try {
        const estadistica = await Estadistica.findOne({ where: { usuario_id: req.user.id, juego_id } });
        if (!estadistica) return res.status(404).json({ error: 'Todavía no hay partidas de ese juego.' });
        await estadistica.update({ nivel_elegido: nivel });
        res.json({ nivel });
    } catch (error) {
        console.error('Error al guardar el nivel:', error.message);
        res.status(500).json({ error: 'Error al guardar el nivel.' });
    }
});

// POST /partidas/nueva-partida — guarda la partida y actualiza estadísticas; alerta al cuidador si hay bajada significativa
// y devuelve en `sugerencia` el nivel que se propone para la próxima vez, si lo hay
router.post('/nueva-partida', auth, async (req, res) => {
    try {
        // Tipos estrictos: un "10" en texto se sumaría como cadena al calcular la media
        const { error, datos } = validarPartida(req.body);
        if (error) return res.status(400).json({ error });
        const { juego_id, puntuacion, duracion_segundos, nivel, completada } = datos;

        // Partida y estadísticas van juntas: o se guardan las dos o ninguna.
        // Si algo falla a mitad, la transacción se deshace y no quedan descuadradas
        const { nuevaPartida, alerta, sugerencia } = await sequelize.transaction(async (t) => {
            // Bloquea la fila del usuario hasta el final de la transacción: si llegan dos
            // partidas a la vez (dos pestañas, un reintento), se procesan de una en una
            // y no se pierde ninguna suma ni se duplica la fila de estadísticas
            const usuario = await Usuario.findByPk(req.user.id, {
                attributes: ['id_usuario', 'nombre', 'nombre_cuidador', 'email_cuidador', 'cuidador_autorizado_en', 'cuidador_aceptado_en', 'cuidador_rechazado_en', 'gestor_email', 'recibe_informe'],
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
                    ultima_partida: new Date(),
                    nivel_elegido: null
                }, { transaction: t });
            }

            const alerta = await comprobarCaida({ usuario, juegoId: juego_id, nivel, estadistica: estadisticaUsuario, transaction: t });
            const sugerencia = await comprobarNivel({ usuarioId: req.user.id, juegoId: juego_id, estadistica: estadisticaUsuario, transaction: t });
            return { nuevaPartida, alerta, sugerencia };
        });

        res.json({ ...nuevaPartida.toJSON(), sugerencia });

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
