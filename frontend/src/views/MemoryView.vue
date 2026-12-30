<script setup>
// Vista del juego Memory: encontrar parejas de cartas (4 parejas en fácil, 8 con temporizador en difícil)
import ModalSalir from '@/components/modals/ModalSalir.vue'
import ModalFinPartida from '@/components/modals/ModalFinPartida.vue'
import { usePartida } from '@/composables/usePartida'
import { useTemporizador } from '@/composables/useTemporizador'
import { useAvisos } from '@/composables/useAvisos'
import { useSonidos } from '@/composables/useSonidos'
import { ref, nextTick, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import cartaReverso from '@/assets/carta-reverso.png'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import ModalAyuda from '@/components/modals/ModalAyuda.vue'
import fondoMemory from '@/assets/fondo-memory.png'
import { barajar } from '@/utils/barajar.js'
import { nombreCarta } from '@/utils/descripciones.js'
import { elegirTema, elegirDibujos, rutaDibujo } from '@/utils/temasMemory.js'
import { PUNTOS_ACIERTO, UMBRAL_TIEMPO_URGENTE, PUNTOS_PENALIZACION } from '@/utils/constantes.js'
import { instruccionesMemoryFacil, instruccionesMemoryDificil, elementosTableroMemory } from '@/utils/mensajes.js'

const { finalizarPartida, reintentarGuardado, puntuacionHistorica, estadoGuardado, sugerencia } = usePartida()
const route = useRoute()
const router = useRouter()
const { tiempoRestante, tiempoGuardado, iniciarTemporizador, pausarTemporizador, detenerTemporizador } = useTemporizador(60)
const { aviso, avisar } = useAvisos(tiempoRestante)
const { sonarAcierto, sonarFallo } = useSonidos()
const zonaCartas = ref(null)
const tema = ref(null)
const cartas = ref([])
const cartasVolteadas = ref([])
const puntos = ref(0)
const mostrarModalSalir = ref(false)
const mostrarModalFin = ref(false)
const fechaInicio = ref(null)
const duracionPartida = ref(null)
const dificultad = route.query.dificultad
const bloqueado = ref(false)
const fallos = ref(0)
const acertados = ref(0)

const mostrarModalAyuda = ref(true)
const instruccionesMemory = dificultad === 'facil' ? instruccionesMemoryFacil : instruccionesMemoryDificil
const elementosTablero = elementosTableroMemory(dificultad)

const totalParejas = dificultad === 'facil' ? 4 : 8

// Fases de la partida: 'espera' (ayuda inicial abierta), 'vistaPrevia' (cartas boca arriba 3 s),
// 'jugando' y 'fin'. Solo se pueden voltear cartas en 'jugando'.
const fase = ref('espera')
const DURACION_VISTA_PREVIA = 3000
const DURACION_FALLO = 1000
const ESPERA_MAXIMA_DIBUJOS = 5000
let timeoutVistaPrevia = null
let timeoutFallo = null
let dibujosListos = Promise.resolve()
let intentoInicio = 0

function limpiarTimeouts() {
    clearTimeout(timeoutVistaPrevia)
    clearTimeout(timeoutFallo)
    timeoutVistaPrevia = null
    timeoutFallo = null
}

function terminarPartida() {
    fase.value = 'fin'
    detenerTemporizador()
    limpiarTimeouts()
    duracionPartida.value = Math.floor((Date.now() - fechaInicio.value) / 1000)
    finalizarPartida(3, puntos.value, duracionPartida.value, dificultad, mostrarModalFin)
}

function onTiempoAgotado() {
    terminarPartida()
}

function generarCartas() {
    tema.value = elegirTema()
    const dibujos = elegirDibujos(tema.value, totalParejas / tema.value.grupos.length)
    dibujosListos = cargarDibujos(dibujos)
    const pares = dibujos.flatMap((dibujo, index) => [
        { id: index * 2,     valor: dibujo, visible: false, emparejada: false, incorrecta: false },
        { id: index * 2 + 1, valor: dibujo, visible: false, emparejada: false, incorrecta: false }
    ])
    cartas.value = barajar(pares)
}

// Termina cuando se han descargado los dibujos, o a los 5 s si la conexión va muy lenta
function cargarDibujos(dibujos) {
    const cargas = dibujos.map(dibujo => new Promise(resolver => {
        const imagen = new Image()
        imagen.onload = imagen.onerror = resolver
        imagen.src = rutaDibujo(dibujo)
    }))
    return Promise.race([Promise.all(cargas), new Promise(resolver => setTimeout(resolver, ESPERA_MAXIMA_DIBUJOS))])
}

function etiquetaCarta(carta, indice) {
    const nombre = `Carta ${indice + 1}`
    if (carta.emparejada) return `${nombre}: ${nombreCarta(carta.valor)}, pareja encontrada`
    if (carta.visible) return `${nombre}: ${nombreCarta(carta.valor)}`
    return `${nombre}, boca abajo`
}

// Enseña las cartas 3 s y después empieza la partida (y el reloj, en difícil).
// Antes espera a los dibujos, para que los 3 s sean de verdad
async function iniciarVistaPrevia() {
    const intento = ++intentoInicio
    await dibujosListos
    // Mientras esperaba se ha salido, se ha pedido otra partida o se ha abierto una ventana
    if (intento !== intentoInicio || mostrarModalAyuda.value || mostrarModalSalir.value) return

    fase.value = 'vistaPrevia'
    avisar(`Tema: ${tema.value.nombre}. Las cartas se ven durante 3 segundos.`)
    nextTick(() => zonaCartas.value?.focus({ preventScroll: true }))
    cartas.value.forEach(carta => carta.visible = true)
    timeoutVistaPrevia = setTimeout(() => {
        timeoutVistaPrevia = null
        cartas.value.forEach(carta => carta.visible = false)
        fase.value = 'jugando'
        avisar('Cartas boca abajo. Ya puedes jugar.')
        fechaInicio.value = Date.now()
        if (dificultad === 'dificil') iniciarTemporizador(onTiempoAgotado)
    }, DURACION_VISTA_PREVIA)
}

// Pausa lo que esté en marcha al abrir un modal (reloj o vista previa)
function pausarJuego() {
    pausarTemporizador()
    if (fase.value === 'vistaPrevia') {
        clearTimeout(timeoutVistaPrevia)
        timeoutVistaPrevia = null
    }
}

// Al cerrar un modal: la primera vez empieza la partida; si no, se retoma donde estaba
function reanudarJuego() {
    if (fase.value === 'espera' || fase.value === 'vistaPrevia') iniciarVistaPrevia()
    else if (fase.value === 'jugando' && dificultad === 'dificil') reanudarTemporizador()
}

onMounted(generarCartas)

onUnmounted(() => {
    intentoInicio++
    detenerTemporizador()
    limpiarTimeouts()
})

function abrirModalSalir() {
    pausarJuego()
    mostrarModalSalir.value = true
}

function cancelarSalir() {
    mostrarModalSalir.value = false
    reanudarJuego()
}

function abrirModalAyuda() {
    pausarJuego()
    mostrarModalAyuda.value = true
}

function cerrarAyuda() {
    mostrarModalAyuda.value = false
    reanudarJuego()
}

function reanudarTemporizador() {
    iniciarTemporizador(onTiempoAgotado, tiempoGuardado.value)
}

function voltearCarta(carta) {
    if (fase.value !== 'jugando') return
    if (bloqueado.value) return
    if (carta.emparejada) return
    if (carta.visible) return

    carta.visible = true
    cartasVolteadas.value.push(carta)
    const nombre = nombreCarta(carta.valor)
    if (cartasVolteadas.value.length === 1) avisar(`${nombre}.`)

    if (cartasVolteadas.value.length === 2) {
        const carta1 = cartasVolteadas.value[0]
        const carta2 = cartasVolteadas.value[1]

        if (carta1.valor === carta2.valor) {
            carta1.emparejada = true
            carta2.emparejada = true
            sonarAcierto()
            acertados.value++
            avisar(`${nombre}. ¡Pareja! Llevas ${acertados.value} de ${totalParejas}.`)
            puntos.value += PUNTOS_ACIERTO
            cartasVolteadas.value = []
            if (acertados.value === totalParejas) terminarPartida()
        } else {
            bloqueado.value = true
            sonarFallo()
            avisar(`${nombre}. No son pareja.`)
            carta1.incorrecta = true
            carta2.incorrecta = true
            timeoutFallo = setTimeout(() => {
                timeoutFallo = null
                carta1.visible = false
                carta2.visible = false
                carta1.incorrecta = false
                carta2.incorrecta = false
                fallos.value++
                puntos.value = Math.max(0, puntos.value - PUNTOS_PENALIZACION)
                cartasVolteadas.value = []
                bloqueado.value = false
            }, DURACION_FALLO)
        }
    }
}

function jugarOtraVez() {
    limpiarTimeouts()
    detenerTemporizador()
    puntos.value = 0
    fallos.value = 0
    acertados.value = 0
    cartasVolteadas.value = []
    bloqueado.value = false
    mostrarModalFin.value = false
    fase.value = 'espera'
    generarCartas()
    iniciarVistaPrevia()
}
</script>

<template>
  <div class="memory-page">

    <AppTopbar :modoJuego="true" />
    <p class="solo-lector" aria-live="polite">{{ aviso }}</p>

    <div class="memory-container">

      <!-- TABLERO DE DATOS -->
      <div class="tablero" :class="{ 'tablero--dificil': dificultad === 'dificil' }">
        <div class="tablero-dato">
          <span class="tablero-icono" aria-hidden="true">✅</span>
          <span class="tablero-valor">{{ acertados }}/{{ totalParejas }}</span>
          <span class="tablero-etiqueta">Aciertos</span>
        </div>
        <div class="tablero-dato">
          <span class="tablero-icono" aria-hidden="true">⭐</span>
          <span class="tablero-valor">{{ puntos }}</span>
          <span class="tablero-etiqueta">Puntos</span>
        </div>
        <div class="tablero-dato">
          <span class="tablero-icono" aria-hidden="true">❌</span>
          <span class="tablero-valor">{{ fallos }}</span>
          <span class="tablero-etiqueta">Fallos</span>
        </div>
        <div class="tablero-dato" v-if="dificultad === 'dificil'">
          <span class="tablero-icono" aria-hidden="true">⏱</span>
          <span class="tablero-valor" :class="{ 'tiempo-urgente': tiempoRestante <= UMBRAL_TIEMPO_URGENTE }">{{ tiempoRestante }}s</span>
          <span class="tablero-etiqueta">Tiempo</span>
        </div>
        <button class="tablero-salir" @click="abrirModalSalir"><span aria-hidden="true">✕</span> <span>Salir</span></button>
        <button class="tablero-ayuda" @click="abrirModalAyuda"><span aria-hidden="true">❓</span> <span>Ayuda</span></button>
      </div>

      <!-- BARRA DE PROGRESO -->
      <div class="barra-progreso-wrapper">
        <div class="barra-progreso-fill" :style="{ width: (acertados / totalParejas * 100) + '%' }"></div>
      </div>

      <!-- TABLERO DE CARTAS -->
      <div class="cartas-card" :class="{ 'cartas-card--dificil': dificultad === 'dificil' }">
        <p v-if="tema" class="tema">{{ tema.nombre }}</p>
        <div class="tablero-cartas" ref="zonaCartas" role="group" aria-label="Cartas" tabindex="-1">
          <button
            type="button"
            v-for="(carta, i) in cartas"
            :key="carta.id"
            class="carta"
            :class="{ visible: carta.visible, emparejada: carta.emparejada, incorrecta: carta.incorrecta }"
            :aria-label="etiquetaCarta(carta, i)"
            :aria-disabled="carta.emparejada"
            @click="voltearCarta(carta)"
          >
            <!-- Las dos caras están siempre: el nombre lo da el aria-label, que no desvela las tapadas -->
            <span class="cara cara-reverso"><img :src="cartaReverso" alt="" class="carta-img" /></span>
            <span class="cara cara-dibujo"><img :src="rutaDibujo(carta.valor)" alt="" class="carta-dibujo" /></span>
          </button>
        </div>
      </div>

      <div class="ilustracion-wrapper">
        <img :src="fondoMemory" alt="" aria-hidden="true" class="ilustracion" />
      </div>

    </div>
    <ModalSalir
    v-if="mostrarModalSalir"
    @confirmar="router.push('/menu')"
    @cancelar="cancelarSalir"
/>
<ModalFinPartida
    v-if="mostrarModalFin"
    :puntos="puntos"
    :acertados="acertados"
    :total="totalParejas"
    :saltados="null"
    :fallos="fallos"
    :tiempo="duracionPartida"
    labelAcertados="parejas"
      :puntuacionHistorica="puntuacionHistorica"
    @cerrar="router.push('/menu')"
    :estadoGuardado="estadoGuardado"
    :sugerencia="sugerencia"
    @reintentar="reintentarGuardado"
    @jugarOtraVez="jugarOtraVez"
/>
<ModalAyuda
    v-if="mostrarModalAyuda"
    :instrucciones="instruccionesMemory"
    :elementos="elementosTablero"
    @cerrar="cerrarAyuda"
/>
  </div>
</template>

<style scoped>
.memory-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}

.memory-container {
  flex: 1;
  min-height: 0;
  max-width: 720px;
  margin: 0 auto;
  padding: 12px 24px 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  position: relative;
}

/* ── ILUSTRACIÓN: a la izquierda del tablero, solo si cabe entera ── */
.ilustracion-wrapper {
  position: absolute;
  /* Crece con el hueco libre junto al contenido */
  --ancho-dibujo: clamp(280px, calc((50vw - 376px) * 1.36), 540px);
  left: calc(var(--ancho-dibujo) * -0.86);
  bottom: 12px;
  z-index: 1;
  pointer-events: none;
}

.ilustracion {
  width: var(--ancho-dibujo);
  height: auto;
  display: block;
}

@media (max-width: 1340px) {
  .ilustracion-wrapper { display: none; }
}

/* ── CONTENEDOR DEL TABLERO DE CARTAS ──
   En fácil la caja se ajusta a las cartas (no ocupa toda la altura);
   en difícil (4×4) sí se estira para que quepan sin scroll. */
.cartas-card {
  background-color: var(--color-caja);
  border-radius: var(--radio-l);
  padding: var(--esp-5);
  box-shadow: var(--sombra-m);
  border-left: 6px solid var(--color-principal);
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.tema {
  margin: 0 0 var(--esp-3);
  color: var(--color-principal);
  font-size: var(--texto-base);
  font-weight: 800;
  text-align: center;
}

[data-theme="dark"] .tema {
  color: var(--color-texto);
}

.tablero-cartas {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--esp-3);
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
}

/* ── CARTAS ── */
.carta {
  --giro: 0.35s;
  border: none;
  padding: 0;
  font-family: inherit;
  background: none;
  border-radius: var(--radio-m);
  aspect-ratio: 1;
  cursor: pointer;
  transition: transform 0.2s;
}

.carta:hover:not(.emparejada) {
  transform: scale(1.04);
}

/* Las dos caras giran a la vez y cada una se oculta al quedar de espaldas */
.cara {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid transparent;
  border-radius: inherit;
  box-shadow: var(--sombra-s);
  backface-visibility: hidden;
  transition: transform var(--giro) ease-in-out, background-color 0.3s ease;
}

.cara-reverso {
  background-color: var(--color-principal);
  transform: perspective(600px) rotateY(0deg);
}

.cara-dibujo {
  background-color: var(--color-caja);
  border-color: var(--color-borde);
  transform: perspective(600px) rotateY(-180deg);
}

.carta.visible .cara-reverso {
  transform: perspective(600px) rotateY(180deg);
}

.carta.visible .cara-dibujo {
  transform: perspective(600px) rotateY(0deg);
}

.carta.emparejada {
  cursor: default;
}

.carta.emparejada .cara-dibujo {
  background-color: var(--color-exito-fondo);
  border-color: var(--color-exito);
}

.carta.incorrecta .cara-dibujo {
  background-color: var(--color-error-fondo);
  border-color: var(--color-error);
}

/* El signo de acierto o fallo sale cuando la carta ya ha girado */
@media (prefers-reduced-motion: no-preference) {
  .carta.emparejada::after,
  .carta.incorrecta::after {
    animation: aparecer 0.1s var(--giro) backwards;
  }
}

@keyframes aparecer {
  from { opacity: 0; }
}

.carta-img {
  width: 70%;
  height: 70%;
  object-fit: contain;
}

.carta-dibujo {
  width: 88%;
  height: 88%;
  object-fit: contain;
}

/* Los dibujos tienen el contorno negro: necesitan una carta clara */
[data-theme="dark"] .cara-dibujo {
  background-color: #f5f0e8;
}

[data-theme="dark"] .carta.emparejada .cara-dibujo {
  background-color: #dcefe0;
}

[data-theme="dark"] .carta.incorrecta .cara-dibujo {
  background-color: #f8dcd9;
}

/* ── MODO DIFÍCIL: 4×4, cartas llenan la altura disponible ── */
.cartas-card--dificil {
  flex: 1;
  min-height: 0;
  padding: var(--esp-3);
  overflow: hidden;
}

.cartas-card--dificil .tablero-cartas {
  flex: 1 1 0;
  min-height: 0;
  grid-template-rows: repeat(4, 1fr);
  gap: 8px;
}

.cartas-card--dificil .carta {
  aspect-ratio: unset;
  min-height: 0;
}

@media (max-width: 768px) {
  .memory-page {
    height: auto;
    overflow: visible;
  }

  .ilustracion-wrapper {
    display: none !important;
  }

  .memory-container {
    padding: 12px 12px 30px;
    gap: 10px;
  }

  .cartas-card {
    padding: 12px;
    flex: none;
  }

  .tablero-cartas {
    gap: 8px;
  }

  .carta {
    aspect-ratio: 3 / 4;
  }

  .cartas-card--dificil {
    padding: 8px;
  }

  .cartas-card--dificil .tablero-cartas {
    flex: none;
    grid-template-rows: unset;
    gap: 5px;
  }

  .cartas-card--dificil .carta {
    aspect-ratio: 1;
  }
}

</style>