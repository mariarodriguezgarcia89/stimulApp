<script setup>
// Modal de fin de partida: muestra puntuación, progreso, estadísticas y comparativa con la media histórica
import { computed, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useVentana } from '@/composables/useVentana'
import { useSesionStore } from '@/stores/sesion'
import SugerenciaNivel from '@/components/SugerenciaNivel.vue'
import { NOMBRE_NIVEL } from '@/utils/juegos.js'

// Sin Escape: hay que elegir entre jugar otra vez o volver al menú
const { ventana } = useVentana()

const props = defineProps({
    puntos: Number,
    acertados: Number,
    total: Number,
    saltados: { type: Number, default: null },
    fallos: { type: Number, default: null },
    tiempo: { type: Number, default: null },
    puntuacionHistorica: Number,
    labelAcertados: { type: String, default: 'elementos' },
    // null | 'guardando' | 'guardada' | 'error' | 'rechazada' (ver usePartida)
    estadoGuardado: { type: String, default: null },
    // { juegoId, nivel } si se propone cambiar de nivel
    sugerencia: { type: Object, default: null }
})

const emit = defineEmits(['jugarOtraVez', 'cerrar', 'reintentar'])

// Dentro de la sesión de hoy, el botón principal lleva al juego siguiente o a la felicitación final
const route = useRoute()
const router = useRouter()
const sesion = useSesionStore()
const enSesion = ref(false)

onMounted(async () => {
    if (!route.query.sesion) return
    // Al recargar la página en mitad de un juego se pierde lo cargado en el menú
    if (!sesion.cargada) await sesion.cargar()
    if (!sesion.cargada) return
    sesion.marcarHecho(route.path.split('/').pop())
    enSesion.value = true
})

function seguirSesion() {
    router.push(sesion.siguiente ? sesion.rutaDe(sesion.siguiente) : '/sesion-completada')
}

// Si ha aceptado cambiar de nivel, la siguiente partida ya es en el nuevo (App.vue vuelve a montar el juego)
const nivelNuevo = ref(null)
const textoOtraVez = computed(() => nivelNuevo.value ? `Jugar en ${NOMBRE_NIVEL[nivelNuevo.value]}` : 'Jugar otra vez')

function otraVez() {
    if (!nivelNuevo.value) return emit('jugarOtraVez')
    router.replace({ path: route.path, query: { ...route.query, dificultad: nivelNuevo.value } })
}

const medalla = computed(() => {
    const ratio = props.total > 0 ? props.acertados / props.total : 0
    if (ratio >= 0.8) return { emoji: '🥇', titulo: '¡Excelente resultado!' }
    if (ratio >= 0.5) return { emoji: '🥈', titulo: '¡Buen trabajo!' }
    return { emoji: '🥉', titulo: '¡Sigue practicando!' }
})

const progreso = computed(() =>
    props.total > 0 ? Math.round(props.acertados / props.total * 100) : 0
)

// Solo se enseña si mejora: un «-75 pts» en rojo al terminar desanima y no ayuda
const mejora = computed(() =>
    props.puntuacionHistorica != null ? Math.max(props.puntos - props.puntuacionHistorica, 0) : 0
)
</script>

<template>
    <div class="modal">
        <div class="modal-content caja modal-fin" ref="ventana" role="dialog" aria-modal="true" aria-labelledby="titulo-ventana" tabindex="-1">

            <!-- Header con gradiente y medalla -->
            <div class="fin-header">
                <span class="fin-medalla" aria-hidden="true">{{ medalla.emoji }}</span>
                <div class="fin-header-texto">
                    <h2 id="titulo-ventana">¡Partida completada!</h2>
                    <p class="fin-nivel">{{ medalla.titulo }}</p>
                </div>
            </div>

            <div class="fin-cuerpo">

                <!-- Aviso si la partida no se ha podido guardar -->
                <div v-if="estadoGuardado === 'error' || estadoGuardado === 'guardando'" class="aviso-guardado" role="status">
                    <template v-if="estadoGuardado === 'guardando'">Guardando la partida…</template>
                    <template v-else>
                        ⚠️ No se ha podido guardar la partida. Revisa la conexión: se volverá a intentar automáticamente.
                        <button class="btn-reintentar" @click="$emit('reintentar')">Reintentar ahora</button>
                    </template>
                </div>
                <p v-else-if="estadoGuardado === 'rechazada'" class="aviso-guardado" role="status">
                    ⚠️ Esta partida no se ha podido registrar.
                </p>

                <!-- Puntuación destacada -->
                <div class="puntos-hero">
                    <span class="puntos-valor">{{ puntos }}</span>
                    <span class="puntos-etiqueta">puntos</span>
                </div>

                <!-- Barra de progreso de aciertos -->
                <div class="progreso-wrapper">
                    <div class="progreso-fill" :style="{ width: progreso + '%' }"></div>
                    <span class="progreso-label">{{ acertados }} de {{ total }} {{ labelAcertados }}</span>
                </div>

                <!-- Stats secundarias (solo si existen) -->
                <div class="stats-row" v-if="saltados !== null || fallos !== null || tiempo !== null">
                    <div class="stat-pill" v-if="saltados !== null">
                        <span class="stat-pill-icono" aria-hidden="true">⏭️</span>
                        <span class="stat-pill-valor">{{ saltados }}</span>
                        <span class="stat-pill-label">Saltados</span>
                    </div>
                    <div class="stat-pill" v-if="fallos !== null">
                        <span class="stat-pill-icono" aria-hidden="true">❌</span>
                        <span class="stat-pill-valor">{{ fallos }}</span>
                        <span class="stat-pill-label">Fallos</span>
                    </div>
                    <div class="stat-pill" v-if="tiempo !== null">
                        <span class="stat-pill-icono" aria-hidden="true">⏱️</span>
                        <span class="stat-pill-valor">{{ tiempo }}s</span>
                        <span class="stat-pill-label">Tiempo</span>
                    </div>
                </div>

                <!-- Comparativa con histórico -->
                <div class="historico" v-if="puntuacionHistorica !== null">
                    <span class="historico-label">📊 Media histórica: <strong>{{ puntuacionHistorica }} pts</strong></span>
                    <span v-if="mejora > 0" class="historico-diff">+{{ mejora }} pts</span>
                </div>

                <SugerenciaNivel v-if="sugerencia" v-bind="sugerencia" @aceptado="nivelNuevo = sugerencia.nivel" />

                <!-- Acciones -->
                <div class="acciones">
                    <template v-if="enSesion">
                        <p class="sesion-progreso">Sesión de hoy: {{ sesion.hechos }} de {{ sesion.juegos.length }}</p>
                        <button class="btn-principal" @click="seguirSesion">
                            {{ sesion.siguiente ? `Siguiente: ${sesion.siguiente.nombre}` : 'Terminar la sesión' }} <span aria-hidden="true">→</span>
                        </button>
                        <button class="btn-menu" @click="otraVez">🔄 {{ textoOtraVez }}</button>
                    </template>
                    <button v-else class="btn-principal" @click="otraVez">🔄 {{ textoOtraVez }}</button>
                    <button class="btn-menu" @click="$emit('cerrar')">← Volver al menú</button>
                </div>

            </div>
        </div>
    </div>
</template>

<style scoped>
.aviso-guardado {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.6rem;
}

.btn-reintentar {
    min-height: 44px;
    padding: 0.5rem 1.2rem;
    border-radius: 8px;
    border: 2px solid var(--color-principal);
    background: var(--color-caja);
    color: var(--color-principal);
    font-weight: 700;
    cursor: pointer;
}

.modal-fin {
    padding: 0 !important;
    gap: 0 !important;
    border-top: none !important;
    overflow: hidden auto !important; /* con letra grande no cabe: los botones deben alcanzarse */
}

.fin-header,
.fin-cuerpo { flex-shrink: 0; }

/* ── Header ── */
.fin-header {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 1.4rem 1.75rem;
    background: linear-gradient(135deg, var(--color-principal) 0%, var(--color-principal-claro) 100%);
}

.fin-medalla {
    font-size: 2.8rem;
    line-height: 1;
    flex-shrink: 0;
    filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.3));
}

.fin-header h2 {
    color: white !important;
    font-size: 1.2rem;
    text-align: left !important;
    margin: 0;
}

.fin-nivel {
    margin: 3px 0 0 0;
    font-size: 1rem;
    color: rgba(255, 255, 255, 0.82);
    font-weight: 600;
}

/* ── Cuerpo ── */
.fin-cuerpo {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1.25rem 1.75rem 1.75rem;
}

/* ── Puntuación ── */
.puntos-hero {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 0.4rem;
}

.puntos-valor {
    font-size: 3.5rem;
    font-weight: 900;
    color: var(--color-principal);
    line-height: 1;
}

.puntos-etiqueta {
    font-size: 1.1rem;
    font-weight: 700;
    color: var(--color-texto-suave);
}

/* ── Barra de progreso ── */
.progreso-wrapper {
    position: relative;
    height: 34px;
    background: var(--color-fondo);
    border-radius: 8px;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--color-borde);
}

.progreso-fill {
    position: absolute;
    left: 0; top: 0; bottom: 0;
    background: linear-gradient(90deg, var(--color-exito), var(--color-exito));
    border-radius: 8px;
    transition: width 0.9s cubic-bezier(0.4, 0, 0.2, 1);
}

.progreso-label {
    position: relative;
    z-index: 1;
    font-size: 1rem;
    font-weight: 700;
    color: var(--color-texto);
}

/* ── Stats secundarias ── */
.stats-row {
    display: flex;
    justify-content: center;
    gap: 0.75rem;
    flex-wrap: wrap;
}

.stat-pill {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.1rem;
    background: var(--color-fondo);
    border: 1px solid var(--color-borde);
    border-radius: 12px;
    padding: 0.6rem 1.1rem;
    min-width: 72px;
}

.stat-pill-icono { font-size: 1rem; }

.stat-pill-valor {
    font-size: 1.3rem;
    font-weight: 900;
    color: var(--color-principal);
    line-height: 1;
}

.stat-pill-label {
    font-size: 1rem;
    font-weight: 700;
    color: var(--color-texto-suave);
}

/* ── Histórico ── */
.historico {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: var(--color-fondo);
    border: 1px solid var(--color-borde);
    border-radius: 10px;
    padding: 0.65rem 1rem;
    font-size: 1rem;
    gap: 0.5rem;
    flex-wrap: wrap;
}

.historico-label {
    color: var(--color-texto);
    font-weight: 600;
}

.historico-label strong {
    color: var(--color-principal);
}

.historico-diff {
    font-weight: 800;
    font-size: 1rem;
    padding: 3px 10px;
    border-radius: 20px;
    color: var(--color-exito);
    background: var(--color-exito-fondo);
}

/* ── Acciones ── */
.acciones {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
}

.sesion-progreso {
    margin: 0;
    text-align: center;
    font-size: 1rem;
    font-weight: 700;
    color: var(--color-texto);
}

.btn-menu {
    width: 100%;
    background: transparent;
    color: var(--color-texto-suave);
    border: 1.5px solid var(--color-borde);
    border-radius: 12px;
    padding: 13px 20px;
    font-size: 1rem;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
    transition: all 0.2s;
}

.btn-menu:hover {
    background: var(--color-fondo);
    color: var(--color-texto);
    border-color: var(--color-texto-suave);
}

@media (max-width: 768px) {
    .fin-header { padding: 1.1rem 1.25rem; gap: 0.75rem; }
    .fin-medalla { font-size: 2.2rem; }
    .fin-header h2 { font-size: 1rem; }
    .puntos-valor { font-size: 2.8rem; }
    .fin-cuerpo { padding: 1rem 1.25rem 1.25rem; gap: 0.75rem; }
    .stats-row { gap: 0.4rem; }
    .stat-pill { padding: 0.5rem 0.4rem; flex: 1 1 0; min-width: 0; }
}
</style>
