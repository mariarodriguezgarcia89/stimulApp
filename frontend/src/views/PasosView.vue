<script setup>
// Vista del juego Paso a paso: tocar en orden los pasos de una tarea cotidiana
import { useRoute, useRouter } from 'vue-router'
import { ref, computed, nextTick, onUnmounted } from 'vue'
import { usePartida } from '@/composables/usePartida'
import { useTemporizador } from '@/composables/useTemporizador'
import { useAvisos } from '@/composables/useAvisos'
import { useSonidos } from '@/composables/useSonidos'
import ModalSalir from '@/components/modals/ModalSalir.vue'
import ModalFinPartida from '@/components/modals/ModalFinPartida.vue'
import ModalAyuda from '@/components/modals/ModalAyuda.vue'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import BotonEscuchar from '@/components/BotonEscuchar.vue'
import { generarTareas, puntosPorTarea } from '@/utils/pasos.js'
import { rutaDibujo } from '@/utils/temasMemory.js'
import { UMBRAL_TIEMPO_URGENTE } from '@/utils/constantes.js'
import { instruccionesPasosFacil, instruccionesPasosDificil, elementosTableroPasos } from '@/utils/mensajes.js'

const JUEGO_PASOS = 5
const SEGUNDOS_POR_TAREA = 90
const FALLOS_PARA_PISTA = 2
const ESPERA_DOBLE_CLIC = 400

const route = useRoute()
const router = useRouter()
const { finalizarPartida, reintentarGuardado, puntuacionHistorica, estadoGuardado, sugerencia } = usePartida()
const { tiempoRestante, tiempoGuardado, iniciarTemporizador, pausarTemporizador, detenerTemporizador } = useTemporizador(SEGUNDOS_POR_TAREA)
const { aviso, avisar } = useAvisos(tiempoRestante)
const { sonarAcierto, sonarFallo } = useSonidos()

const dificultad = route.query.dificultad
const esAvanzado = dificultad === 'dificil'
const instrucciones = esAvanzado ? instruccionesPasosDificil : instruccionesPasosFacil
const elementosTablero = elementosTableroPasos(dificultad)

const tareas = ref(generarTareas(dificultad))
const indiceActual = ref(0)
const colocados = ref(0)         // pasos ya puestos: siempre los primeros de la tarea
const fallos = ref(0)            // en toda la tarea
const fallosPaso = ref(0)        // en el paso que toca ahora
const equivocado = ref(null)     // último paso tocado por error
const mensaje = ref(null)        // { tipo: 'correcto' | 'aviso', texto }
const puntos = ref(0)
const sinFallos = ref(0)
const mostrarModalSalir = ref(false)
const mostrarModalFin = ref(false)
const mostrarModalAyuda = ref(true)
const fechaInicio = ref(null)
const duracionPartida = ref(null)

const cabecera = ref(null)
const titulo = ref(null)
const zonaPasos = ref(null)
const resultado = ref(null)
const botonSiguiente = ref(null)

let ultimoToque = 0

const tarea = computed(() => tareas.value[indiceActual.value])
const resuelta = computed(() => colocados.value === tarea.value.pasos.length)
const esUltima = computed(() => indiceActual.value + 1 >= tareas.value.length)
const pista = computed(() => fallosPaso.value >= FALLOS_PARA_PISTA)
const pregunta = computed(() => colocados.value === 0 ? '¿Qué se hace primero?' : '¿Y después?')

const pendientes = computed(() => tarea.value.mezcla.filter(paso => paso >= colocados.value))

// Los colocados arriba, en su orden, y debajo los que faltan: la lista no cambia de altura
const lista = computed(() => [
  ...[...tarea.value.pasos.keys()].slice(0, colocados.value),
  ...pendientes.value
].map(paso => ({ paso, texto: tarea.value.pasos[paso], colocado: paso < colocados.value })))

// Lo que lee el botón «Escuchar»: los pasos que faltan o, al terminar, la tarea en orden
const textosLectura = computed(() => {
  const { nombre, pasos } = tarea.value
  if (resuelta.value) return [mensaje.value.texto, ...pasos.map(p => `${p}.`)]
  return [`${nombre}.`, pregunta.value, ...pendientes.value.map(p => `${pasos[p]}.`)]
})

// ── Partida ──

function empezar() {
  fechaInicio.value = Date.now()
  if (esAvanzado) iniciarTemporizador(onTiempoAgotado)
  nextTick(() => titulo.value?.focus())
}

// Al cerrar un modal, el reloj solo sigue si hay una tarea sin resolver
function reanudarSiProcede() {
  if (!fechaInicio.value) return empezar()
  if (esAvanzado && !resuelta.value && !mostrarModalFin.value) iniciarTemporizador(onTiempoAgotado, tiempoGuardado.value)
}

function abrirModalSalir() {
  pausarTemporizador()
  mostrarModalSalir.value = true
}

function cancelarSalir() {
  mostrarModalSalir.value = false
  reanudarSiProcede()
}

function abrirModalAyuda() {
  pausarTemporizador()
  mostrarModalAyuda.value = true
}

function cerrarAyuda() {
  mostrarModalAyuda.value = false
  reanudarSiProcede()
}

onUnmounted(detenerTemporizador)

// ── Colocar los pasos ──

// Al colocar uno, los demás se mueven: un doble clic caería en otro paso y contaría como fallo
function esDobleClic() {
  const ahora = Date.now()
  const doble = ahora - ultimoToque < ESPERA_DOBLE_CLIC
  if (!doble) ultimoToque = ahora
  return doble
}

function tocar(paso) {
  if (resuelta.value || paso < colocados.value || esDobleClic()) return
  if (paso !== colocados.value) return fallar(paso)

  colocados.value++
  fallosPaso.value = 0
  equivocado.value = null
  mensaje.value = null
  if (resuelta.value) return completar()

  avisar(`Bien. Paso ${colocados.value}: ${tarea.value.pasos[paso]}. ¿Y después?`)
  nextTick(() => zonaPasos.value.querySelector('button:not([aria-disabled="true"])')?.focus({ preventScroll: true }))
}

function fallar(paso) {
  fallos.value++
  fallosPaso.value++
  equivocado.value = paso
  sonarFallo()
  const texto = pista.value ? 'Mira el que está señalado: es el que toca.' : 'Ese todavía no. Prueba con otro.'
  mensaje.value = { tipo: 'aviso', texto }
  avisar(pista.value ? `El que toca es: ${tarea.value.pasos[colocados.value]}.` : texto)
}

function terminar(tipo, texto) {
  detenerTemporizador()
  ultimoToque = Date.now()
  mensaje.value = { tipo, texto }
  // En el móvil la lista no cabe entera: se baja hasta dejar el botón a la vista
  nextTick(() => {
    resultado.value?.focus({ preventScroll: true })
    botonSiguiente.value?.scrollIntoView({ block: 'nearest' })
  })
}

function completar() {
  const ganados = puntosPorTarea(fallos.value)
  puntos.value += ganados
  if (fallos.value === 0) sinFallos.value++
  sonarAcierto()
  terminar('correcto', ganados ? `¡Muy bien! Ganas ${ganados} puntos.` : '¡Tarea completada!')
}

function onTiempoAgotado() {
  sonarFallo()
  equivocado.value = null
  colocados.value = tarea.value.pasos.length
  terminar('aviso', 'Se acabó el tiempo. Este era el orden.')
}

function prepararTarea(indice) {
  indiceActual.value = indice
  colocados.value = 0
  fallos.value = 0
  fallosPaso.value = 0
  equivocado.value = null
  mensaje.value = null
}

function siguiente() {
  if (!resuelta.value || esDobleClic()) return
  if (esUltima.value) {
    duracionPartida.value = Math.floor((Date.now() - fechaInicio.value) / 1000)
    finalizarPartida(JUEGO_PASOS, puntos.value, duracionPartida.value, dificultad, mostrarModalFin)
    return
  }
  prepararTarea(indiceActual.value + 1)
  if (esAvanzado) iniciarTemporizador(onTiempoAgotado)
  nextTick(() => {
    titulo.value?.focus({ preventScroll: true })
    cabecera.value?.scrollIntoView({ block: 'nearest' })
  })
}

function jugarOtraVez() {
  tareas.value = generarTareas(dificultad)
  puntos.value = 0
  sinFallos.value = 0
  mostrarModalFin.value = false
  prepararTarea(0)
  empezar()
}
</script>

<template>
  <div class="pasos-page">

    <AppTopbar :modoJuego="true" />
    <p class="solo-lector" aria-live="polite">{{ aviso }}</p>

    <div class="pasos-container">

      <aside class="tablero" :class="{ 'tablero--dificil': esAvanzado }">
        <div class="tablero-dato">
          <span class="tablero-icono" aria-hidden="true">📝</span>
          <span class="tablero-valor">{{ indiceActual + 1 }}/{{ tareas.length }}</span>
          <span class="tablero-etiqueta">Tarea</span>
        </div>
        <div class="tablero-dato">
          <span class="tablero-icono" aria-hidden="true">⭐</span>
          <span class="tablero-valor">{{ puntos }}</span>
          <span class="tablero-etiqueta">Puntos</span>
        </div>
        <div class="tablero-dato">
          <span class="tablero-icono" aria-hidden="true">✅</span>
          <span class="tablero-valor">{{ sinFallos }}</span>
          <span class="tablero-etiqueta">Aciertos</span>
        </div>
        <div class="tablero-dato" v-if="esAvanzado">
          <span class="tablero-icono" aria-hidden="true">⏱</span>
          <span class="tablero-valor" :class="{ 'tiempo-urgente': tiempoRestante <= UMBRAL_TIEMPO_URGENTE }">{{ tiempoRestante }}s</span>
          <span class="tablero-etiqueta">Tiempo</span>
        </div>
        <button class="tablero-salir" @click="abrirModalSalir"><span aria-hidden="true">✕</span> <span>Salir</span></button>
        <button class="tablero-ayuda" @click="abrirModalAyuda"><span aria-hidden="true">❓</span> <span>Ayuda</span></button>
      </aside>

      <div class="barra-progreso-wrapper">
        <div class="barra-progreso-fill" :style="{ width: ((indiceActual + 1) / tareas.length * 100) + '%' }"></div>
      </div>

      <section class="tarea">
        <div class="cabecera" ref="cabecera">
          <img :key="indiceActual" :src="rutaDibujo(tarea.dibujo)" alt="" class="dibujo" />
          <h1 ref="titulo" tabindex="-1"><span class="solo-lector">Tarea {{ indiceActual + 1 }} de {{ tareas.length }}.</span> {{ tarea.nombre }}</h1>
          <BotonEscuchar :textos="textosLectura" />
        </div>

        <!-- La pregunta, el aviso y el resultado comparten sitio: los pasos no se mueven al fallar -->
        <p v-if="mensaje" key="mensaje" class="indicacion" :class="mensaje.tipo" ref="resultado" tabindex="-1">
          <span aria-hidden="true">{{ mensaje.tipo === 'correcto' ? '✅' : '💡' }}</span> {{ mensaje.texto }}
        </p>
        <p v-else key="pregunta" class="indicacion">{{ pregunta }}</p>

        <div ref="zonaPasos">
          <TransitionGroup :key="indiceActual" tag="ol" name="paso" class="pasos">
            <li v-for="{ paso, texto, colocado } in lista" :key="paso">
              <button
                type="button"
                class="paso"
                :class="{ colocado, equivocado: equivocado === paso, pista: pista && paso === colocados }"
                :aria-disabled="colocado"
                @click="tocar(paso)"
              >
                <span class="numero" aria-hidden="true">{{ colocado ? paso + 1 : pista && paso === colocados ? '👉' : '' }}</span>
                <span><span v-if="colocado" class="solo-lector">Paso {{ paso + 1 }}: </span>{{ texto }}</span>
              </button>
            </li>
          </TransitionGroup>
        </div>
      </section>

      <button v-if="resuelta" ref="botonSiguiente" class="btn-siguiente" @click="siguiente">
        {{ esUltima ? 'Ver resultados' : 'Siguiente tarea' }} <span aria-hidden="true">→</span>
      </button>

    </div>

    <ModalSalir
      v-if="mostrarModalSalir"
      @confirmar="router.push('/menu')"
      @cancelar="cancelarSalir"
    />
    <ModalFinPartida
      v-if="mostrarModalFin"
      :puntos="puntos"
      :acertados="sinFallos"
      :total="tareas.length"
      :tiempo="duracionPartida"
      :puntuacionHistorica="puntuacionHistorica"
      labelAcertados="tareas sin fallos"
      :estadoGuardado="estadoGuardado"
      :sugerencia="sugerencia"
      @reintentar="reintentarGuardado"
      @cerrar="router.push('/menu')"
      @jugarOtraVez="jugarOtraVez"
    />
    <ModalAyuda
      v-if="mostrarModalAyuda"
      :instrucciones="instrucciones"
      :elementos="elementosTablero"
      @cerrar="cerrarAyuda"
    />

  </div>
</template>

<style scoped>
.pasos-container {
  max-width: 760px;
  margin: 0 auto;
  padding: 12px 24px 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tarea {
  padding: var(--esp-4) var(--esp-5) var(--esp-5);
  border-radius: var(--radio-xl);
  background-color: var(--color-caja);
  box-shadow: var(--sombra-m);
}

/* ── CABECERA ── */
.cabecera {
  display: flex;
  align-items: center;
  gap: var(--esp-4);
  scroll-margin-top: 12px;
}

.dibujo {
  width: 104px;
  height: 104px;
  flex-shrink: 0;
  padding: 8px;
  border-radius: 50%;
  background-color: #fdf3df; /* también en oscuro: el contorno de los dibujos es negro */
  animation: entrar 0.4s ease-out;
}

@keyframes entrar {
  from { transform: scale(0.85); opacity: 0; }
}

.cabecera h1 {
  flex: 1;
  color: var(--color-texto);
  font-size: 1.7rem;
  font-weight: 800;
  line-height: 1.2;
  text-align: left;
}

/* ── PREGUNTA, AVISO Y RESULTADO ── */
.indicacion {
  margin: var(--esp-3) 0;
  padding: var(--esp-2) var(--esp-3);
  border: 2px solid transparent;
  border-radius: var(--radio-m);
  color: var(--color-principal);
  font-size: 1.35rem;
  font-weight: 800;
  line-height: 1.35;
  text-align: center;
}

.indicacion.correcto {
  background-color: var(--color-exito-fondo);
  border-color: var(--color-exito);
  color: var(--color-exito-texto);
}

.indicacion.aviso {
  background-color: var(--color-aviso-fondo);
  border-color: var(--color-aviso-borde);
  color: var(--color-aviso-texto);
}

/* ── PASOS ── */
.pasos {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.paso-move { transition: transform 0.3s ease; }

.paso {
  display: flex;
  align-items: center;
  gap: var(--esp-3);
  width: 100%;
  min-height: 62px;
  padding: var(--esp-2) var(--esp-4);
  border: 3px solid var(--color-borde);
  border-radius: var(--radio-l);
  background-color: var(--color-caja);
  color: var(--color-texto);
  font-family: inherit;
  font-size: 1.3rem;
  font-weight: 700;
  line-height: 1.25;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s;
}

.paso:hover:not([aria-disabled="true"]) { border-color: var(--color-principal); }

.numero {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.4rem;
  height: 2.4rem;
  flex-shrink: 0;
  border: 3px dashed var(--color-borde);
  border-radius: 50%;
  font-size: 1.3rem;
  font-weight: 800;
}

.paso.colocado {
  background-color: var(--color-exito-fondo);
  border-color: var(--color-exito);
  color: var(--color-exito-texto);
  cursor: default;
}

.paso.colocado .numero {
  border-style: solid;
  border-color: var(--color-exito);
}

.paso.equivocado {
  border-color: var(--color-aviso-borde);
  animation: temblar 0.35s;
}

.paso.pista {
  background-color: var(--color-aviso-fondo);
  border-color: var(--color-principal);
  color: var(--color-aviso-texto);
}

.paso.pista .numero { border-color: transparent; }

@keyframes temblar {
  25% { transform: translateX(-6px); }
  75% { transform: translateX(6px); }
}

/* ── BOTÓN ── */
.btn-siguiente {
  scroll-margin-bottom: 12px;
  width: 100%;
  min-height: 64px;
  border: none;
  border-radius: var(--radio-m);
  background-color: var(--color-principal);
  color: var(--color-sobre-principal);
  box-shadow: var(--sombra-m);
  font-family: inherit;
  font-size: 1.4rem;
  font-weight: 800;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-siguiente:hover { background-color: var(--color-principal-hover); }

/* ── MODO OSCURO ── */
[data-theme="dark"] .indicacion:not(.correcto, .aviso) { color: var(--color-acento); }
[data-theme="dark"] .paso.pista { border-color: var(--color-acento); }

/* ── MÓVIL ── */
@media (max-width: 768px) {
  .pasos-container { padding: 10px 10px 24px; gap: 10px; }
  .tarea { padding: var(--esp-3); }
  .cabecera { flex-wrap: wrap; justify-content: center; gap: var(--esp-2) var(--esp-3); }
  .dibujo { width: 72px; height: 72px; }
  .cabecera h1 { flex: 1 1 150px; font-size: 1.35rem; }
  .indicacion { margin: var(--esp-2) 0; padding: var(--esp-1) var(--esp-2); font-size: 1.2rem; }
  .pasos { gap: 8px; }
  .paso { min-height: 56px; padding: var(--esp-1) var(--esp-3); font-size: 1.15rem; }
  .numero { width: 2.1rem; height: 2.1rem; font-size: 1.1rem; }
}
</style>
