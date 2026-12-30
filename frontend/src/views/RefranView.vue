<script setup>
// Vista del juego Acaba el Refrán (modo fácil: elegir opción, modo difícil: escritura libre con temporizador)
import refranService from '@/services/refranService'
import ModalSalir from '@/components/modals/ModalSalir.vue'
import ModalFinPartida from '@/components/modals/ModalFinPartida.vue'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import BotonEscuchar from '@/components/BotonEscuchar.vue'
import EstadoCarga from '@/components/EstadoCarga.vue'
import { useAvisos } from '@/composables/useAvisos'
import { ref, nextTick, onMounted, onUnmounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePartida } from '@/composables/usePartida'
import { useTemporizador } from '@/composables/useTemporizador'
import { useSonidos } from '@/composables/useSonidos'
import ModalAyuda from '@/components/modals/ModalAyuda.vue'
import fondoRefran from '@/assets/fondo-refran.png'
import { barajar } from '@/utils/barajar.js'
import { corregirRefran } from '@/utils/respuestaRefran.js'
import { PUNTOS_ACIERTO, UMBRAL_TIEMPO_URGENTE } from '@/utils/constantes.js'
import { instruccionesRefranFacil, instruccionesRefranDificil, elementosTableroRefran } from '@/utils/mensajes.js'

const router = useRouter()
const route = useRoute()
const dificultad = route.query.dificultad
const instruccionesRefran = dificultad === 'facil' ? instruccionesRefranFacil : instruccionesRefranDificil
const mostrarModalAyuda = ref(true)
const avisoRespuestaVacia = ref(false)
const elementosTablero = elementosTableroRefran(dificultad)
const { finalizarPartida, reintentarGuardado, puntuacionHistorica, estadoGuardado, sugerencia } = usePartida()
const { tiempoRestante, tiempoGuardado, iniciarTemporizador, pausarTemporizador, detenerTemporizador } = useTemporizador(30)
const { aviso } = useAvisos(tiempoRestante)
const { sonarAcierto, sonarFallo } = useSonidos()
const pregunta = ref(null)
const resultado = ref(null)
const tiempoAgotado = ref(false)
const refranes = ref([])
const errorCarga = ref(false)
const indiceActual = ref(0)
const puntos = ref(0)
const respondido = ref(false)
const opcionElegida = ref(null)
const ultimaRespuestaCorrecta = ref(false)
const respuestaTexto = ref('')
const conErrata = ref(false) // acierto con alguna letra mal: se enseña cómo se escribe
const mostrarModalSalir = ref(false)
const mostrarModalFin = ref(false)
const acertados = ref(0)
const saltados = ref(0)
const fechaInicio = ref(null)
const duracionPartida = ref(null)
const refranActual = computed(() => refranes.value[indiceActual.value])

const opcionesAleatorias = computed(() => {
    if (!refranActual.value) return []
    // Solo depende de refranActual: se baraja una vez por pregunta y el orden no cambia al responder
    return barajar([
        refranActual.value.opcion_uno,
        refranActual.value.opcion_dos,
        refranActual.value.opcion_correcta
    ])
})

// Lo que lee el botón «Escuchar»: la pregunta con sus opciones o, al responder, el refrán completo
const textosLectura = computed(() => {
    const { primera_parte, opcion_correcta } = refranActual.value
    if (respondido.value) {
        const resultado = ultimaRespuestaCorrecta.value ? '¡Correcto!' : 'El refrán completo es:'
        return [resultado, `${primera_parte} ${opcion_correcta}`]
    }
    if (dificultad === 'dificil') return ['Completa el refrán:', primera_parte]
    return ['Completa el refrán:', primera_parte, ...opcionesAleatorias.value.map((opcion, i) => `Opción ${'ABC'[i]}: ${opcion}`)]
})

// Lleva el foco a lo que hay que leer ahora: el refrán o el resultado
const enfocar = (elemento) => nextTick(() => elemento.value?.focus())

function onTiempoAgotado() {
    tiempoAgotado.value = true
    sonarFallo()
    avisoRespuestaVacia.value = false
    respondido.value = true
    ultimaRespuestaCorrecta.value = false
    enfocar(resultado)
}

function cargarRefranes() {
    errorCarga.value = false
    refranService.obtenerRefranes()
        .then(data => {
            if (!Array.isArray(data) || data.length === 0) throw new Error('Sin refranes')
            refranes.value = data
            empezarSiListo()
        })
        .catch(() => { errorCarga.value = true })
}

onMounted(cargarRefranes)

// La partida empieza cuando hay refranes cargados y la ayuda inicial está cerrada
function empezarSiListo() {
    if (fechaInicio.value || mostrarModalAyuda.value || refranes.value.length === 0) return
    fechaInicio.value = Date.now()
    if (dificultad === 'dificil') iniciarTemporizador(onTiempoAgotado)
    enfocar(pregunta)
}

onUnmounted(() => detenerTemporizador())

function responder(opcion) {
    if (respondido.value) return // evita sumar dos veces con clics rápidos
    respondido.value = true
    opcionElegida.value = opcion
    puntuar(opcion === refranActual.value.opcion_correcta)
}

function puntuar(acierto) {
    ultimaRespuestaCorrecta.value = acierto
    if (acierto) {
        puntos.value += PUNTOS_ACIERTO
        acertados.value++
        sonarAcierto()
    } else {
        sonarFallo()
    }
    enfocar(resultado)
}

function responderTexto() {
    if (respondido.value) return // Enter + clic en el botón contarían dos veces
    if (!respuestaTexto.value.trim()) {
        avisoRespuestaVacia.value = true
        return
    }
    avisoRespuestaVacia.value = false
    detenerTemporizador()
    respondido.value = true
    const correccion = corregirRefran(respuestaTexto.value, refranActual.value)
    conErrata.value = correccion === 'errata'
    puntuar(correccion !== 'incorrecta')
}

function siguiente() {
    if (!respondido.value) return // un doble clic en "Siguiente" se saltaría un refrán
    avanzar()
}

function saltar() {
    if (respondido.value) return
    saltados.value++
    avanzar()
}

function avanzar() {
    if (indiceActual.value + 1 >= refranes.value.length) {
      detenerTemporizador()
      duracionPartida.value = Math.floor((Date.now() - fechaInicio.value) / 1000)
      finalizarPartida(1, puntos.value, duracionPartida.value, dificultad, mostrarModalFin)
      return
    }
    indiceActual.value++
    respondido.value = false
    conErrata.value = false
    opcionElegida.value = null
    ultimaRespuestaCorrecta.value = false
    respuestaTexto.value = ''
    tiempoAgotado.value = false
    avisoRespuestaVacia.value = false
    if (dificultad === 'dificil') iniciarTemporizador(onTiempoAgotado)
    enfocar(pregunta)
}

// Pide otros refranes. Sin conexión se juega con los que ya hay
async function jugarOtraVez() {
    const anteriores = refranes.value
    refranes.value = [] // mientras llegan se ve «Cargando refranes...»
    fechaInicio.value = null
    indiceActual.value = 0
    puntos.value = 0
    respondido.value = false
    conErrata.value = false
    opcionElegida.value = null
    ultimaRespuestaCorrecta.value = false
    respuestaTexto.value = ''
    mostrarModalFin.value = false
    acertados.value = 0
    saltados.value = 0
    tiempoAgotado.value = false
    avisoRespuestaVacia.value = false

    const nuevos = await refranService.obtenerRefranes().catch(() => null)
    refranes.value = nuevos?.length ? nuevos : anteriores
    empezarSiListo()
}

function abrirModalSalir() {
    pausarTemporizador()
    mostrarModalSalir.value = true
}

function abrirModalAyuda() {
    pausarTemporizador()
    mostrarModalAyuda.value = true
}

// Al cerrar un modal, el reloj solo sigue si hay una pregunta en juego sin responder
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

function reanudarTemporizador() {
    iniciarTemporizador(onTiempoAgotado, tiempoGuardado.value)
}

</script>

<template>
  <div class="refran-page">

    <AppTopbar :modoJuego="true" />
    <p class="solo-lector" aria-live="polite">{{ aviso }}</p>

    <div class="refran-container">
      <div class="ilustracion-wrapper">
        <img 
          :src="fondoRefran" 
          alt="" 
          aria-hidden="true"
          class="ilustracion" />
      </div>

      <div class="zona-juego" v-if="refranes && refranes.length > 0 && indiceActual < refranes.length">
        
        <div class="tablero" :class="{ 'tablero--dificil': dificultad === 'dificil' }">
          <div class="tablero-dato">
            <span class="tablero-icono" aria-hidden="true">📖</span>
            <span class="tablero-valor">{{ indiceActual + 1 }}/{{ refranes.length }}</span>
            <span class="tablero-etiqueta">Refrán</span>
          </div>
          <div class="tablero-dato">
            <span class="tablero-icono" aria-hidden="true">⭐</span>
            <span class="tablero-valor">{{ puntos }}</span>
            <span class="tablero-etiqueta">Puntos</span>
          </div>
          <div class="tablero-dato" v-if="dificultad === 'dificil'">
            <span class="tablero-icono" aria-hidden="true">⏱</span>
            <span class="tablero-valor" :class="{ 'tiempo-urgente': tiempoRestante <= UMBRAL_TIEMPO_URGENTE }">{{ tiempoRestante }}s</span>
            <span class="tablero-etiqueta">Tiempo</span>
          </div>
          <div class="tablero-dato">
            <span class="tablero-icono" aria-hidden="true">✅</span>
            <span class="tablero-valor">{{ acertados }}</span>
            <span class="tablero-etiqueta">Aciertos</span>
          </div>
          <button class="tablero-salir" @click="abrirModalSalir"><span aria-hidden="true">✕</span> <span>Salir</span></button>
          <button class="tablero-ayuda" @click="abrirModalAyuda"><span aria-hidden="true">❓</span> <span>Ayuda</span></button>
        </div>

        <div class="barra-progreso-wrapper">
          <div class="barra-progreso-fill" :style="{ width: ((indiceActual + 1) / refranes.length * 100) + '%' }"></div>
        </div>

        <div class="refran-card">
          <p class="etiqueta">Completa el refrán:</p>
          <h2 class="primera-parte" ref="pregunta" tabindex="-1"><span class="solo-lector">Refrán {{ indiceActual + 1 }} de {{ refranes.length }}.</span> {{ refranActual.primera_parte }}</h2>
          <BotonEscuchar :textos="textosLectura" />
        </div>

        <div class="opciones" v-if="dificultad === 'facil'">
          <button
            v-for="(opcion, i) in opcionesAleatorias"
            :key="opcion"
            class="btn-opcion"
            :class="{
              'correcta': respondido && opcion === refranActual.opcion_correcta,
              'incorrecta': respondido && opcion !== refranActual.opcion_correcta && opcion === opcionElegida
            }"
            :disabled="respondido"
            @click="responder(opcion)"
          >
            <span class="opcion-letra" aria-hidden="true">{{ 'ABC'[i] }}</span>
            <span>{{ opcion }}</span>
          </button>
        </div>

        <div class="opciones" v-if="dificultad === 'dificil'">
          <input
            v-model="respuestaTexto"
            class="input-respuesta"
            type="text"
            aria-label="Cómo termina el refrán"
            placeholder="Escribe cómo termina el refrán..."
            :disabled="respondido"
            @keyup.enter="responderTexto"
          />
          <p class="aviso-vacio" role="alert" v-if="avisoRespuestaVacia">
        ⚠️ Debes escribir la segunda parte del refrán antes de confirmar.
          </p>
          <button class="btn-principal" :disabled="respondido" @click="responderTexto">
            Confirmar respuesta
          </button>
        </div>

        <div class="feedback correcto" v-if="respondido && ultimaRespuestaCorrecta" ref="resultado" tabindex="-1">
          ✅ ¡Correcto!<template v-if="conErrata"> Se escribe así: <strong>{{ refranActual.opcion_correcta }}</strong></template>
        </div>
        <div class="feedback incorrecto" v-else-if="respondido" ref="resultado" tabindex="-1">
          {{ tiempoAgotado ? '⏱ Se acabó el tiempo.' : '❌' }} La respuesta correcta era: <strong>{{ refranActual.opcion_correcta }}</strong>
        </div>

        <div class="acciones">
          <button v-if="respondido" class="btn-siguiente" @click="siguiente">
            {{ indiceActual + 1 < refranes.length ? 'Siguiente refrán' : 'Ver resultados' }} <span aria-hidden="true">→</span>
          </button>
          <button v-if="!respondido" class="btn-saltar" @click="saltar">
            Saltar este refrán
          </button>
        </div>

      </div>
      <EstadoCarga v-else :error="errorCarga" texto="Cargando refranes..." @reintentar="cargarRefranes" />

    </div> <ModalSalir
      v-if="mostrarModalSalir"
      @confirmar="router.push('/menu')"
      @cancelar="cancelarSalir"
    />
    <ModalFinPartida
      v-if="mostrarModalFin"
      :puntos="puntos"
      :puntuacionHistorica="puntuacionHistorica"
      labelAcertados="refranes"
      :acertados="acertados"
      :total="refranes.length"
      :saltados="saltados"
      :tiempo="duracionPartida"
      :estadoGuardado="estadoGuardado"
      :sugerencia="sugerencia"
      @reintentar="reintentarGuardado"
      @jugarOtraVez="jugarOtraVez"
      @cerrar="router.push('/menu')"
    />
    <ModalAyuda
      v-if="mostrarModalAyuda"
      :instrucciones="instruccionesRefran"
      :elementos="elementosTablero"
      @cerrar="cerrarAyuda"
    />

  </div>
</template>

<style scoped>
.refran-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden auto; /* si la ventana es baja, los botones deben poder alcanzarse */
  position: relative;
  isolation: isolate;
}

.refran-container {
  flex: 1;
  min-height: 0;
  max-width: 720px;
  margin: 0 auto;
  padding: 14px 24px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
}

.zona-juego {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* ── ILUSTRACIÓN ── */
.ilustracion-wrapper {
  position: absolute;
  bottom: 0;
  /* Crece con el hueco libre: al lado del contenido o, si la ventana es estrecha, debajo */
  --ancho-dibujo: clamp(220px, max(calc((50vw - 352px) * 1.45), min(450px, calc((100vh - 36rem) * 1.5))), 600px);
  right: calc(var(--ancho-dibujo) * -0.078);
  z-index: -1; /* detrás del contenido si la ventana es muy baja */
  pointer-events: none;
}

.ilustracion {
  width: var(--ancho-dibujo);
  height: auto;
  display: block;
}

/* ── CARTA DEL REFRÁN ── */
.refran-card {
  background-color: var(--color-caja);
  border-radius: 16px;
  padding: 18px 22px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.09), 0 1px 4px rgba(0,0,0,0.05), inset 0 1px 0 rgba(255,255,255,0.7);
  border-left: 6px solid var(--color-principal);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.etiqueta {
  font-size: 1rem;
  color: var(--color-texto-suave);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-weight: 700;
}

.refran-card .btn-escuchar {
  align-self: flex-start;
}

.primera-parte {
  font-size: 1.5rem;
  color: var(--color-principal);
  font-weight: 800;
  line-height: 1.35;
}

/* ── OPCIONES: grandes y fáciles de pulsar ── */
.opciones {
  display: flex;
  flex-direction: column;
  gap: var(--esp-3);
}

.btn-opcion {
  display: flex;
  align-items: center;
  gap: var(--esp-4);
  min-height: 64px;
  background: var(--color-caja);
  border: 2px solid var(--color-borde);
  border-radius: var(--radio-m);
  padding: var(--esp-3) var(--esp-5) var(--esp-3) var(--esp-3);
  font-size: var(--texto-m);
  font-family: inherit;
  cursor: pointer;
  text-align: left;
  transition: all 0.18s;
  color: var(--color-texto);
  font-weight: 600;
  box-shadow: var(--sombra-s);
}

/* Letra A/B/C en un círculo: ayuda a localizar cada opción */
.opcion-letra {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--color-principal-suave);
  color: var(--color-principal);
  font-weight: 900;
  font-size: var(--texto-base);
}

[data-theme="dark"] .opcion-letra {
  color: var(--color-texto);
  border: 1px solid var(--color-principal-borde);
}

.btn-opcion:hover:not(:disabled) {
  border-color: var(--color-principal);
  background: var(--color-principal-suave);
  box-shadow: var(--sombra-m);
}

.btn-opcion:disabled { cursor: default; }

.btn-opcion.correcta .opcion-letra {
  background: var(--color-exito);
  color: var(--color-sobre-principal);
}

.btn-opcion.incorrecta .opcion-letra {
  background: var(--color-error);
  color: var(--color-sobre-principal);
}

.btn-opcion.correcta {
  background: linear-gradient(180deg, var(--color-exito-fondo) 0%, var(--color-exito-fondo) 100%);
  border-color: var(--color-exito);
  color: var(--color-exito-texto);
  box-shadow: 0 2px 8px rgba(40,167,69,0.2);
}

.btn-opcion.incorrecta {
  background: linear-gradient(180deg, var(--color-error-fondo) 0%, var(--color-error-fondo) 100%);
  border-color: var(--color-error);
  color: var(--color-error-texto);
  box-shadow: 0 2px 8px rgba(220,53,69,0.2);
}

.input-respuesta {
  border: 2px solid var(--color-borde);
  border-radius: 13px;
  padding: 14px 20px;
  font-size: 1.05rem;
  width: 100%;
  font-family: inherit;
  color: var(--color-texto);
  background-color: var(--color-caja);
  transition: border-color 0.2s, box-shadow 0.2s;
  box-shadow: inset 0 2px 4px rgba(0,0,0,0.06);
  box-sizing: border-box;
}

.input-respuesta:focus {
  outline: none;
  border-color: var(--color-principal);
  box-shadow: 0 0 0 3px rgba(139,26,42,0.12), inset 0 2px 4px rgba(0,0,0,0.04);
}

/* ── FEEDBACK ── */
.feedback {
  border-radius: var(--radio-m);
  padding: var(--esp-4) var(--esp-5);
  font-size: var(--texto-m);
  font-weight: bold;
  text-align: center;
}

.feedback.correcto {
  background: linear-gradient(180deg, var(--color-exito-fondo) 0%, var(--color-exito-fondo) 100%);
  color: var(--color-exito-texto);
  border: 1.5px solid var(--color-exito);
  box-shadow: 0 2px 8px rgba(40,167,69,0.15);
}

.feedback.incorrecto {
  background: linear-gradient(180deg, var(--color-error-fondo) 0%, var(--color-error-fondo) 100%);
  color: var(--color-error-texto);
  border: 1.5px solid var(--color-error);
  box-shadow: 0 2px 8px rgba(220,53,69,0.15);
}

.aviso-vacio {
  color: var(--color-aviso-texto);
  background-color: var(--color-aviso-fondo);
  border: 1px solid var(--color-aviso-borde);
  border-radius: 10px;
  padding: 8px 14px;
  font-size: 1rem;
  font-weight: 600;
  text-align: center;
}

/* ── ACCIONES ── */
.acciones {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* Acción principal: la más grande y la única granate rellena */
.btn-siguiente {
  width: 100%;
  min-height: 60px;
  background: var(--color-principal);
  color: var(--color-sobre-principal);
  border: none;
  border-radius: var(--radio-m);
  padding: var(--esp-4);
  font-size: var(--texto-m);
  font-weight: bold;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.18s;
  box-shadow: var(--sombra-m);
}

.btn-siguiente:hover {
  background: var(--color-principal-hover);
  box-shadow: var(--sombra-l);
}

/* Saltar es secundaria: discreta, sin competir con las opciones */
.btn-saltar {
  align-self: center;
  min-height: var(--tactil-min);
  background: none;
  color: var(--color-texto-suave);
  border: none;
  border-radius: var(--radio-m);
  padding: var(--esp-2) var(--esp-5);
  font-size: var(--texto-base);
  font-weight: 700;
  font-family: inherit;
  text-decoration: underline;
  text-underline-offset: 4px;
  cursor: pointer;
}

.btn-saltar:hover {
  background: var(--color-neutro-fondo);
  color: var(--color-texto);
}

@media (max-width: 768px) {
  .refran-page {
    height: auto;
    overflow: visible;
  }

  .ilustracion-wrapper {
    display: none !important;
  }

  .refran-container {
    padding: 12px 12px 30px;
    gap: 10px;
  }

  .refran-card {
    padding: 14px 14px;
  }

  .primera-parte {
    font-size: 1.25rem;
  }

  .btn-opcion {
    min-height: 60px;
    font-size: var(--texto-base);
  }

  .feedback {
    padding: var(--esp-3) var(--esp-4);
  }

  .input-respuesta {
    padding: 12px 14px;
    font-size: 1rem;
  }

}

</style>