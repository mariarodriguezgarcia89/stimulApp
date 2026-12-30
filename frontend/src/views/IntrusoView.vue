<script setup>
// Vista del juego Encuentra el Intruso: identificar la imagen que no pertenece al grupo
import { useRoute, useRouter } from 'vue-router'
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import intrusoService from '@/services/intrusoService'
import { usePartida } from '@/composables/usePartida'
import { useTemporizador } from '@/composables/useTemporizador'
import { useAvisos } from '@/composables/useAvisos'
import { useSonidos } from '@/composables/useSonidos'
import ModalSalir from '@/components/modals/ModalSalir.vue'
import ModalFinPartida from '@/components/modals/ModalFinPartida.vue'
import ModalAyuda from '@/components/modals/ModalAyuda.vue'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import BotonEscuchar from '@/components/BotonEscuchar.vue'
import EstadoCarga from '@/components/EstadoCarga.vue'
import fondoIntruso from '@/assets/fondo-intruso.png'
import { barajar } from '@/utils/barajar.js'
import { PUNTOS_ACIERTO, UMBRAL_TIEMPO_URGENTE } from '@/utils/constantes.js'
import { instruccionesIntrusoFacil, instruccionesIntrusoDificil, elementosTableroIntruso } from '@/utils/mensajes.js'

const { finalizarPartida, reintentarGuardado, puntuacionHistorica, estadoGuardado, sugerencia } = usePartida()
const route = useRoute()
const router = useRouter()
const { tiempoRestante, tiempoGuardado, iniciarTemporizador, pausarTemporizador, detenerTemporizador } = useTemporizador(30)
const { aviso } = useAvisos(tiempoRestante)
const { sonarAcierto, sonarFallo } = useSonidos()
const pregunta = ref(null)
const resultado = ref(null)
const intrusos = ref([])
const errorCarga = ref(false)
const puntos = ref(0)
const indiceActual = ref(0)
const opcionElegida = ref(null)
const respondido = ref(false)
const esCorrecta = ref(false)
const mostrarModalSalir = ref(false)
const mostrarModalFin = ref(false)
const mostrarModalAyuda = ref(true)
const acertados = ref(0)
const fechaInicio = ref(null)
const duracionPartida = ref(null)
const dificultad = route.query.dificultad

const instruccionesIntruso = dificultad === 'facil' ? instruccionesIntrusoFacil : instruccionesIntrusoDificil
const elementosTablero = elementosTableroIntruso(dificultad)

const ronda = computed(() => intrusos.value[indiceActual.value])

// En la base de datos el intruso va siempre el último: se barajan una vez por ronda
const imagenes = computed(() => ronda.value
    ? barajar([ronda.value.imagen_uno, ronda.value.imagen_dos, ronda.value.imagen_tres, ronda.value.imagen_cuatro])
    : [])

function etiquetaImagen(imagen, indice) {
    const nombre = ronda.value.nombres?.[imagen] ?? `Imagen ${indice + 1}`
    if (!respondido.value) return nombre
    if (imagen === ronda.value.imagen_intrusa) return `${nombre}, el intruso`
    return imagen === opcionElegida.value ? `${nombre}, tu respuesta` : nombre
}

// Lo que lee el botón «Escuchar»: los cuatro dibujos o, al responder, la explicación
const textosLectura = computed(() => respondido.value
    ? [esCorrecta.value ? '¡Correcto!' : 'No era ese.', ronda.value.explicacion]
    : ['¿Cuál es el intruso?', ...imagenes.value.map(etiquetaImagen)])

// Lleva el foco a lo que hay que leer ahora: la pregunta o el resultado
const enfocar = (elemento) => nextTick(() => elemento.value?.focus())

function cargarIntrusos() {
    errorCarga.value = false
    intrusoService.obtenerIntrusos(dificultad)
        .then(data => {
            if (!Array.isArray(data) || data.length === 0) throw new Error('Sin rondas')
            intrusos.value = data
            empezarSiListo()
        })
        .catch(() => { errorCarga.value = true })
}

onMounted(cargarIntrusos)

// La partida empieza cuando hay rondas cargadas y la ayuda inicial está cerrada
function empezarSiListo() {
    if (fechaInicio.value || mostrarModalAyuda.value || intrusos.value.length === 0) return
    fechaInicio.value = Date.now()
    if (dificultad === 'dificil') iniciarTemporizador(onTiempoAgotado)
    enfocar(pregunta)
}

// Al cerrar un modal, el reloj solo sigue si hay una ronda en juego sin responder
function reanudarSiProcede() {
    if (!fechaInicio.value) return empezarSiListo()
    if (dificultad === 'dificil' && !respondido.value && !mostrarModalFin.value) reanudarTemporizador()
}

function cerrarAyuda() {
    mostrarModalAyuda.value = false
    reanudarSiProcede()
}

function cancelarSalir() {
    mostrarModalSalir.value = false
    reanudarSiProcede()
}

onUnmounted(() => detenerTemporizador())

function onTiempoAgotado() {
    respondido.value = true
    esCorrecta.value = false
    sonarFallo()
    enfocar(resultado)
}

function abrirModalSalir() {
    pausarTemporizador()
    mostrarModalSalir.value = true
}

function abrirModalAyuda() {
    pausarTemporizador()
    mostrarModalAyuda.value = true
}

function reanudarTemporizador() {
    iniciarTemporizador(onTiempoAgotado, tiempoGuardado.value)
}

function seleccionarOpcion(imagen) {
    if (respondido.value) return
    opcionElegida.value = imagen
    respondido.value = true
    esCorrecta.value = imagen === ronda.value.imagen_intrusa
    if (esCorrecta.value) {
        puntos.value += PUNTOS_ACIERTO
        acertados.value++
        sonarAcierto()
    } else {
        sonarFallo()
    }
    if (dificultad === 'dificil') detenerTemporizador()
    enfocar(resultado)
}

function siguiente() {
    if (!respondido.value) return // un doble clic en "Siguiente" se saltaría una ronda
    if (indiceActual.value + 1 >= intrusos.value.length) {
        detenerTemporizador()
        duracionPartida.value = Math.floor((Date.now() - fechaInicio.value) / 1000)
        finalizarPartida(2, puntos.value, duracionPartida.value, dificultad, mostrarModalFin)
        return
    }
    indiceActual.value++
    respondido.value = false
    opcionElegida.value = null
    esCorrecta.value = false
    if (dificultad === 'dificil') iniciarTemporizador(onTiempoAgotado)
    enfocar(pregunta)
}

// Pide otras rondas. Sin conexión se juega con las que ya hay
async function jugarOtraVez() {
    const anteriores = intrusos.value
    intrusos.value = [] // mientras llegan se ve «Cargando imágenes...»
    fechaInicio.value = null
    indiceActual.value = 0
    puntos.value = 0
    acertados.value = 0
    respondido.value = false
    opcionElegida.value = null
    esCorrecta.value = false
    mostrarModalFin.value = false

    const nuevas = await intrusoService.obtenerIntrusos(dificultad).catch(() => null)
    intrusos.value = nuevas?.length ? nuevas : anteriores
    empezarSiListo()
}
</script>

<template>
  <div class="intruso-page">

    <AppTopbar :modoJuego="true" />
    <p class="solo-lector" aria-live="polite">{{ aviso }}</p>

    <div class="intruso-container" v-if="intrusos.length > 0 && indiceActual < intrusos.length">

      <aside class="tablero" :class="{ 'tablero--dificil': dificultad === 'dificil' }">
        <div class="tablero-dato">
          <span class="tablero-icono" aria-hidden="true">🖼️</span>
          <span class="tablero-valor">{{ indiceActual + 1 }}/{{ intrusos.length }}</span>
          <span class="tablero-etiqueta">Ronda</span>
        </div>
        <div class="tablero-dato">
          <span class="tablero-icono" aria-hidden="true">⭐</span>
          <span class="tablero-valor">{{ puntos }}</span>
          <span class="tablero-etiqueta">Puntos</span>
        </div>
        <div class="tablero-dato">
          <span class="tablero-icono" aria-hidden="true">✅</span>
          <span class="tablero-valor">{{ acertados }}</span>
          <span class="tablero-etiqueta">Aciertos</span>
        </div>
        <div class="tablero-dato" v-if="dificultad === 'dificil'">
          <span class="tablero-icono" aria-hidden="true">⏱</span>
          <span class="tablero-valor" :class="{ 'tiempo-urgente': tiempoRestante <= UMBRAL_TIEMPO_URGENTE }">{{ tiempoRestante }}s</span>
          <span class="tablero-etiqueta">Tiempo</span>
        </div>
        <button class="tablero-salir" @click="abrirModalSalir"><span aria-hidden="true">✕</span> <span>Salir</span></button>
        <button class="tablero-ayuda" @click="abrirModalAyuda"><span aria-hidden="true">❓</span> <span>Ayuda</span></button>
      </aside>

      <div class="zona-juego">

        <div class="barra-progreso-wrapper">
          <div class="barra-progreso-fill" :style="{ width: ((indiceActual + 1) / intrusos.length * 100) + '%' }"></div>
        </div>

        <div class="intruso-card">
          <div class="cabecera">
            <p class="etiqueta" ref="pregunta" tabindex="-1"><span class="solo-lector">Ronda {{ indiceActual + 1 }} de {{ intrusos.length }}.</span> ¿Cuál es el intruso?</p>
            <BotonEscuchar :textos="textosLectura" />
          </div>

          <div class="imagenes-grid">
            <button
              type="button"
              v-for="(imagen, i) in imagenes"
              :key="imagen"
              class="imagen-card"
              :class="{
                correcta: respondido && imagen === ronda.imagen_intrusa,
                incorrecta: respondido && opcionElegida === imagen && imagen !== ronda.imagen_intrusa,
                deshabilitada: respondido
              }"
              :aria-label="etiquetaImagen(imagen, i)"
              :aria-disabled="respondido"
              @click="seleccionarOpcion(imagen)"
            >
              <img :src="imagen" alt="" />
            </button>
          </div>

          <div class="area-resolucion">
            <div class="feedback" :class="esCorrecta ? 'correcto' : 'incorrecto'" v-if="respondido" ref="resultado" tabindex="-1">
              <template v-if="esCorrecta">✅ ¡Correcto!</template>
              <template v-else-if="opcionElegida">❌ No era ese...</template>
              <template v-else>⏱ Se acabó el tiempo.</template>
              {{ ronda.explicacion }}
            </div>

            <div class="acciones" v-if="respondido">
              <button class="btn-siguiente" @click="siguiente">
                {{ indiceActual + 1 < intrusos.length ? 'Siguiente' : 'Ver resultados' }} <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>

        </div> </div>


      <div class="ilustracion-wrapper">
        <img :src="fondoIntruso" alt="" aria-hidden="true" class="ilustracion" />
      </div>

    </div>

    <EstadoCarga v-else-if="intrusos.length === 0" :error="errorCarga" texto="Cargando imágenes..." @reintentar="cargarIntrusos" />

    <ModalSalir
      v-if="mostrarModalSalir"
      @confirmar="router.push('/menu')"
      @cancelar="cancelarSalir"
    />
    <ModalFinPartida
      v-if="mostrarModalFin"
      :puntos="puntos"
      :acertados="acertados"
      :total="intrusos.length"
      :tiempo="duracionPartida"
        :puntuacionHistorica="puntuacionHistorica"
      labelAcertados="intrusos"
      :estadoGuardado="estadoGuardado"
      :sugerencia="sugerencia"
      @reintentar="reintentarGuardado"
      @cerrar="router.push('/menu')"
      @jugarOtraVez="jugarOtraVez"
    />
    <ModalAyuda
      v-if="mostrarModalAyuda"
      :instrucciones="instruccionesIntruso"
      :elementos="elementosTablero"
      @cerrar="cerrarAyuda"
    />

  </div>
</template>

<style scoped>
.intruso-page {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden auto; /* si la ventana es baja, se desplaza en vez de encoger los dibujos */
}

/* Una sola columna con el marcador arriba, igual que Refrán y Memory */
.intruso-container {
  max-width: 720px;
  width: 100%;
  margin: 0 auto;
  padding: 12px 24px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
  min-height: 0;
  position: relative;
}

/* ── ILUSTRACIÓN ── */
.ilustracion-wrapper {
  position: absolute;
  /* Crece con el hueco libre junto al contenido */
  --ancho-dibujo: clamp(290px, calc((50vw - 376px) * 1.4), 520px);
  left: calc(var(--ancho-dibujo) * -0.84);
  bottom: 12px;
  z-index: 1;
  pointer-events: none;
}

.ilustracion {
  width: var(--ancho-dibujo);
  height: auto;
  display: block;
}

@media (max-width: 1300px) {
  .ilustracion-wrapper { display: none; }
}

/* ── BARRA DE PROGRESO ── */
.barra-progreso-wrapper {
  height: 8px;
  background-color: var(--color-borde);
  border-radius: 99px;
  overflow: hidden;
}

.barra-progreso-fill {
  height: 100%;
  background-color: var(--color-principal);
  border-radius: 99px;
  transition: width 0.4s ease;
}

/* ── ZONA DE JUEGO ── */
.zona-juego {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
  min-height: 0;
}

.intruso-card {
  background-color: var(--color-caja);
  border-radius: 16px;
  padding: var(--esp-4);
  box-shadow: var(--sombra-m);
  border-left: 6px solid var(--color-principal);
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

.etiqueta {
  text-align: center;
  font-size: 1rem;
  color: var(--color-principal);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  font-weight: 800;
}

.cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--esp-2) var(--esp-4);
  margin-bottom: var(--esp-3);
}

/* ── GRID DE IMÁGENES ── */
.imagenes-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(100px, 220px));
  grid-template-rows: repeat(2, 1fr);
  justify-content: center;
  gap: 16px;
  flex: 1;
  min-height: 0;
}

.imagen-card {
  background: var(--color-caja);
  border: 3px solid var(--color-borde);
  border-radius: var(--radio-m);
  box-shadow: var(--sombra-s);
  padding: 10px;
  font: inherit;
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 0;
}

.imagen-card:hover:not(.deshabilitada) {
  border-color: var(--color-principal);
  box-shadow: var(--sombra-m);
}

.imagen-card img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.imagen-card.correcta {
  border-color: var(--color-exito);
  background-color: var(--color-exito-fondo);
}

.imagen-card.incorrecta {
  border-color: var(--color-error);
  background-color: var(--color-error-fondo);
}

.imagen-card.deshabilitada {
  cursor: default;
}

/* ── ÁREA DE RESOLUCIÓN ── */
.area-resolucion {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 8px;
  min-height: 150px;
  flex-shrink: 0;
}

/* ── FEEDBACK ── */
.feedback {
  border-radius: var(--radio-m);
  padding: var(--esp-3) var(--esp-4);
  font-size: var(--texto-base);
  font-weight: 600;
  text-align: center;
  line-height: 1.4;
}

.feedback.correcto {
  background-color: var(--color-exito-fondo);
  color: var(--color-exito-texto);
  border: 2px solid var(--color-exito);
}

.feedback.incorrecto {
  background-color: var(--color-error-fondo);
  color: var(--color-error-texto);
  border: 2px solid var(--color-error);
}

/* ── ACCIONES ── */
.acciones {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.btn-siguiente {
  width: 100%;
  min-height: 60px;
  background-color: var(--color-principal);
  color: var(--color-sobre-principal);
  border: none;
  border-radius: var(--radio-m);
  padding: var(--esp-4);
  font-size: var(--texto-m);
  box-shadow: var(--sombra-m);
  font-weight: bold;
  font-family: inherit;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-siguiente:hover {
  background-color: var(--color-principal-hover);
}

/* ── MODO OSCURO ── */
/* Los dibujos tienen el contorno negro: necesitan una tarjeta clara */
[data-theme="dark"] .imagen-card:not(.correcta, .incorrecta) {
  background-color: #f5f0e8;
}

[data-theme="dark"] .imagen-card.correcta {
  background-color: #dcefe0;
}

[data-theme="dark"] .imagen-card.incorrecta {
  background-color: #f8dcd9;
}

/* ── RESPONSIVE ── */
/* En pantallas anchas los dibujos llenan el alto libre, pero nunca bajan de un tamaño que se vea bien */
@media (min-width: 769px) {
  .intruso-container,
  .zona-juego,
  .intruso-card {
    min-height: auto;
    flex-shrink: 0;
  }

  .imagenes-grid {
    grid-template-rows: repeat(2, minmax(130px, 1fr));
  }

  .imagen-card {
    position: relative;
  }

  .imagen-card img {
    position: absolute;
    inset: 10px;
    width: calc(100% - 20px);
    height: calc(100% - 20px);
  }
}

@media (max-width: 768px) {
  .ilustracion-wrapper {
    display: none !important;
  }

  .area-resolucion {
    height: auto;
    min-height: 0;
    justify-content: flex-start;
    margin-top: 16px;
  }

  .feedback {
    padding: 14px 16px;
    font-size: 1rem;
  }

  .intruso-page {
    height: auto;
    overflow: visible;
  }

  .intruso-container {
    padding: 12px 12px 30px;
  }

  .intruso-card {
    padding: 16px;
  }

  .imagenes-grid {
    gap: 12px;
  }
}

</style>