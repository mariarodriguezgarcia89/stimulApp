<script setup>
// Vista del juego La compra: pagar justo o devolver el cambio con monedas y billetes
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
import PiezaDinero from '@/components/PiezaDinero.vue'
import { DINERO, generarCompras, sumar, desglosar, formatoEuros, eurosHablados, nombrePieza } from '@/utils/compra.js'
import { rutaDibujo } from '@/utils/temasMemory.js'
import { PUNTOS_ACIERTO, UMBRAL_TIEMPO_URGENTE } from '@/utils/constantes.js'
import { instruccionesCompraFacil, instruccionesCompraDificil, elementosTableroCompra } from '@/utils/mensajes.js'

const JUEGO_COMPRA = 4
const SEGUNDOS_POR_COMPRA = 60
const MAX_PIEZAS = 10       // las que caben en el mostrador
const ESPERA_DOBLE_CLIC = 400

const route = useRoute()
const router = useRouter()
const { finalizarPartida, reintentarGuardado, puntuacionHistorica, estadoGuardado, sugerencia } = usePartida()
const { tiempoRestante, tiempoGuardado, iniciarTemporizador, pausarTemporizador, detenerTemporizador } = useTemporizador(SEGUNDOS_POR_COMPRA)
const { aviso, avisar } = useAvisos(tiempoRestante)
const { sonarAcierto, sonarFallo } = useSonidos()

const dificultad = route.query.dificultad
const esAvanzado = dificultad === 'dificil'
const instrucciones = esAvanzado ? instruccionesCompraDificil : instruccionesCompraFacil
const elementosTablero = elementosTableroCompra(dificultad)

const compras = ref(generarCompras(dificultad))
const indiceActual = ref(0)
const mesa = ref([])             // dinero puesto, de mayor a menor: [{ id, valor }]
const mensaje = ref(null)        // { tipo: 'correcto' | 'aviso', texto }
const haFallado = ref(false)     // ya ha fallado una vez en esta compra
const resuelta = ref(false)
const puntos = ref(0)
const acertados = ref(0)
const mostrarModalSalir = ref(false)
const mostrarModalFin = ref(false)
const mostrarModalAyuda = ref(true)
const fechaInicio = ref(null)
const duracionPartida = ref(null)

const puesto = ref(null)
const titulo = ref(null)
const bandeja = ref(null)
const resultado = ref(null)

let siguienteId = 0
let resueltaEn = 0

const compra = computed(() => compras.value[indiceActual.value])
const total = computed(() => sumar(mesa.value.map(p => p.valor)))
const esUltima = computed(() => indiceActual.value + 1 >= compras.value.length)

// En Avanzado la suma no se ve hasta resolver la compra
const textoSuma = computed(() => {
  if (resuelta.value) return 'En total son'
  return !esAvanzado && mesa.value.length > 0 ? 'Has puesto' : null
})
const textoBandeja = computed(() => mesa.value.length === 0
  ? 'Toca tu dinero para ponerlo aquí'
  : 'Toca una pieza para quitarla')

// Lo que lee el botón «Escuchar»: la compra o, al resolverla, el resultado
const textosLectura = computed(() => {
  if (resuelta.value) return [mensaje.value.hablado]
  const { nombre, precio, pagan } = compra.value
  return [
    `${nombre}. Precio: ${eurosHablados(precio)}.`,
    pagan ? `Te pagan con un ${nombrePieza(pagan)}. ¿Cuánto cambio devuelves?` : 'Pon el dinero justo para pagar.'
  ]
})

// ── Partida ──

function empezar() {
  fechaInicio.value = Date.now()
  if (esAvanzado) iniciarTemporizador(onTiempoAgotado)
  nextTick(() => titulo.value?.focus())
}

// Al cerrar un modal, el reloj solo sigue si hay una compra sin resolver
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

// ── Dinero ──

const pieza = valor => ({ id: siguienteId++, valor })

function anunciar(accion, valor) {
  const suma = esAvanzado ? '' : ` Llevas ${eurosHablados(total.value)}.`
  avisar(`${accion}: ${nombrePieza(valor)}.${suma}`)
}

function poner(valor) {
  if (mesa.value.length >= MAX_PIEZAS) {
    return avisarFallo('Ya no caben más piezas. Quita alguna para seguir.')
  }
  mesa.value = [...mesa.value, pieza(valor)].sort((a, b) => b.valor - a.valor)
  mensaje.value = null
  anunciar('Puesto', valor)
}

function quitar(indice) {
  if (resuelta.value) return
  const [{ valor }] = mesa.value.splice(indice, 1)
  mensaje.value = null
  anunciar('Quitado', valor)
  // El botón pulsado desaparece: el foco pasa a la pieza vecina o a la bandeja
  nextTick(() => {
    const botones = bandeja.value.querySelectorAll('button')
    ;(botones[Math.min(indice, botones.length - 1)] ?? bandeja.value).focus()
  })
}

// ── Resolver la compra ──

function avisarFallo(texto, revisar = false) {
  mensaje.value = { tipo: 'aviso', texto, revisar }
  avisar(texto)
}

function resolver(tipo, texto) {
  const { precio, pagan, importe } = compra.value
  // Con cambio se enseña la cuenta entera
  const cuenta = formato => pagan
    ? `${formato(pagan)} menos ${formato(precio)} son ${formato(importe)}.`
    : `Son ${formato(importe)}.`
  resuelta.value = true
  resueltaEn = Date.now()
  detenerTemporizador()
  mensaje.value = { tipo, texto: `${texto} ${cuenta(formatoEuros)}`, hablado: `${texto} ${cuenta(eurosHablados)}` }
  nextTick(() => resultado.value?.focus())
}

function resolverConSolucion(texto) {
  sonarFallo()
  mesa.value = desglosar(compra.value.importe, dificultad).map(pieza)
  resolver('aviso', texto)
}

function onTiempoAgotado() {
  resolverConSolucion('Se acabó el tiempo. Así se hacía.')
}

function textoCorreccion(diferencia) {
  if (esAvanzado) return diferencia < 0 ? 'Falta un poco. Prueba otra vez.' : 'Hay de más. Prueba otra vez.'
  return diferencia < 0
    ? `Faltan ${formatoEuros(-diferencia)}. Añade un poco más.`
    : `Sobran ${formatoEuros(diferencia)}. Quita alguna pieza.`
}

function pagar() {
  if (mesa.value.length === 0) return avisarFallo('Pon primero algo de dinero.')
  if (mensaje.value?.revisar) return // un doble clic gastaría el segundo intento sin querer

  const diferencia = total.value - compra.value.importe
  if (diferencia === 0) {
    if (!haFallado.value) {
      puntos.value += PUNTOS_ACIERTO
      acertados.value++
    }
    sonarAcierto()
    return resolver('correcto', '¡Muy bien!')
  }
  if (haFallado.value) return resolverConSolucion('Así se hace.')

  haFallado.value = true
  sonarFallo()
  avisarFallo(textoCorreccion(diferencia), true)
}

function prepararCompra(indice) {
  indiceActual.value = indice
  mesa.value = []
  mensaje.value = null
  haFallado.value = false
  resuelta.value = false
}

function siguiente() {
  if (!resuelta.value || Date.now() - resueltaEn < ESPERA_DOBLE_CLIC) return
  if (esUltima.value) {
    duracionPartida.value = Math.floor((Date.now() - fechaInicio.value) / 1000)
    finalizarPartida(JUEGO_COMPRA, puntos.value, duracionPartida.value, dificultad, mostrarModalFin)
    return
  }
  prepararCompra(indiceActual.value + 1)
  if (esAvanzado) iniciarTemporizador(onTiempoAgotado)
  nextTick(() => {
    titulo.value?.focus({ preventScroll: true })
    puesto.value?.scrollIntoView({ block: 'nearest' })
  })
}

function jugarOtraVez() {
  compras.value = generarCompras(dificultad)
  puntos.value = 0
  acertados.value = 0
  mostrarModalFin.value = false
  prepararCompra(0)
  empezar()
}
</script>

<template>
  <div class="compra-page">

    <AppTopbar :modoJuego="true" />
    <p class="solo-lector" aria-live="polite">{{ aviso }}</p>

    <div class="compra-container" :class="{ avanzado: esAvanzado }">

      <aside class="tablero" :class="{ 'tablero--dificil': esAvanzado }">
        <div class="tablero-dato">
          <span class="tablero-icono" aria-hidden="true">🛒</span>
          <span class="tablero-valor">{{ indiceActual + 1 }}/{{ compras.length }}</span>
          <span class="tablero-etiqueta">Compra</span>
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
        <div class="tablero-dato" v-if="esAvanzado">
          <span class="tablero-icono" aria-hidden="true">⏱</span>
          <span class="tablero-valor" :class="{ 'tiempo-urgente': tiempoRestante <= UMBRAL_TIEMPO_URGENTE }">{{ tiempoRestante }}s</span>
          <span class="tablero-etiqueta">Tiempo</span>
        </div>
        <button class="tablero-salir" @click="abrirModalSalir"><span aria-hidden="true">✕</span> <span>Salir</span></button>
        <button class="tablero-ayuda" @click="abrirModalAyuda"><span aria-hidden="true">❓</span> <span>Ayuda</span></button>
      </aside>

      <div class="barra-progreso-wrapper">
        <div class="barra-progreso-fill" :style="{ width: ((indiceActual + 1) / compras.length * 100) + '%' }"></div>
      </div>

      <section class="puesto" ref="puesto">
        <svg class="toldo" viewBox="0 0 800 46" preserveAspectRatio="none" aria-hidden="true">
          <path v-for="n in 16" :key="n" :d="`M${(n - 1) * 50} 0h50v28a25 18 0 0 1-50 0z`" :fill="n % 2 ? '#9b2335' : '#fff'" />
        </svg>

        <div class="escena">
          <img :key="indiceActual" :src="rutaDibujo(compra.dibujo)" alt="" class="producto" />
          <div class="info">
            <h1 ref="titulo" tabindex="-1"><span class="solo-lector">Compra {{ indiceActual + 1 }} de {{ compras.length }}.</span> {{ compra.nombre }}</h1>
            <p class="precio"><span class="solo-lector">Precio:</span> {{ formatoEuros(compra.precio) }}</p>
            <p v-if="compra.pagan" class="orden">Te pagan con un billete de {{ formatoEuros(compra.pagan) }}. <strong>¿Cuánto cambio devuelves?</strong></p>
            <p v-else class="orden">Pon el dinero justo para pagar.</p>
          </div>
          <BotonEscuchar class="escuchar" :textos="textosLectura" />
        </div>

        <div class="mostrador">
          <div class="bandeja" ref="bandeja" tabindex="-1" role="group" aria-label="Dinero en el mostrador">
            <p v-if="textoSuma" class="llevas">{{ textoSuma }} <strong>{{ formatoEuros(total) }}</strong></p>
            <p v-else>{{ textoBandeja }}</p>
            <div class="piezas">
              <button
                v-for="(p, i) in mesa"
                :key="p.id"
                type="button"
                class="pieza"
                :aria-label="resuelta ? nombrePieza(p.valor) : `Quitar ${nombrePieza(p.valor)}`"
                :aria-disabled="resuelta"
                @click="quitar(i)"
              ><PiezaDinero :valor="p.valor" /></button>
            </div>
          </div>
        </div>
      </section>

      <!-- Al resolver la compra se quita el monedero: «Siguiente» queda a mano sin bajar -->
      <section v-if="!resuelta" class="monedero" aria-labelledby="titulo-monedero">
        <!-- El aviso ocupa el sitio del título: así el botón «Pagar» no se mueve ni se sale de la pantalla -->
        <h2 id="titulo-monedero" :class="{ 'solo-lector': mensaje }">Tu monedero</h2>
        <p v-if="mensaje" class="feedback aviso"><span aria-hidden="true">💡</span> {{ mensaje.texto }}</p>
        <div class="piezas">
          <button
            v-for="valor in DINERO[dificultad]"
            :key="valor"
            type="button"
            class="pieza"
            :aria-label="`Poner ${nombrePieza(valor)}`"
            @click="poner(valor)"
          ><PiezaDinero :valor="valor" /></button>
        </div>
      </section>

      <p v-if="resuelta" class="feedback" :class="mensaje.tipo" ref="resultado" tabindex="-1">
        <span aria-hidden="true">{{ mensaje.tipo === 'correcto' ? '✅' : '💡' }}</span> {{ mensaje.texto }}
      </p>

      <button v-if="!resuelta" key="pagar" class="btn-pagar" @click="pagar">{{ compra.pagan ? 'Dar el cambio' : 'Pagar' }}</button>
      <button v-else key="siguiente" class="btn-pagar" @click="siguiente">
        {{ esUltima ? 'Ver resultados' : 'Siguiente compra' }} <span aria-hidden="true">→</span>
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
      :acertados="acertados"
      :total="compras.length"
      :tiempo="duracionPartida"
      :puntuacionHistorica="puntuacionHistorica"
      labelAcertados="compras a la primera"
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
.compra-container {
  --ancho-moneda: 5.25rem;
  --ancho-billete: 7.75rem;
  max-width: 820px;
  margin: 0 auto;
  padding: 12px 24px 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* Las ocho piezas de Avanzado, en una sola fila */
.compra-container.avanzado {
  --ancho-moneda: 4.6rem;
  --ancho-billete: 6.8rem;
}

/* ── EL PUESTO ── */
.puesto {
  border-radius: var(--radio-xl);
  overflow: hidden;
  background-color: #fdf3df;
  box-shadow: var(--sombra-m);
  scroll-margin-top: 12px;
}

.toldo {
  display: block;
  width: 100%;
  height: 40px;
}

.escena {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--esp-5);
  padding: var(--esp-2) var(--esp-5) 0;
}

.producto {
  width: 140px;
  height: 140px;
  flex-shrink: 0;
  filter: drop-shadow(0 8px 6px rgba(31, 26, 23, 0.2));
  animation: entrar 0.4s ease-out;
}

@keyframes entrar {
  from { transform: translateY(-14px) scale(0.9); opacity: 0; }
}

.info { max-width: 380px; }

.info h1 {
  color: var(--color-texto);
  font-size: 1.6rem;
  font-weight: 800;
  line-height: 1.2;
  text-align: left;
}

.precio {
  display: inline-block;
  margin: var(--esp-2) 0;
  padding: 0 1.1rem;
  background-color: #fff;
  border: 3px solid #7b1f2e;
  border-radius: var(--radio-m);
  color: #7b1f2e;
  font-size: 2.4rem;
  font-weight: 800;
  line-height: 1.3;
  transform: rotate(-2deg);
}

.orden {
  color: var(--color-texto);
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 1.3;
}

/* ── EL MOSTRADOR ── */
.mostrador {
  margin-top: var(--esp-3);
  padding: 12px 14px 14px;
  background-color: #b9794a;
  border-top: 10px solid #d39a68;
}

.bandeja {
  min-height: calc(var(--ancho-moneda) + 3.9rem);
  padding: 10px 12px;
  border-radius: var(--radio-l);
  background-color: #fff8ec;
  box-shadow: inset 0 2px 8px rgba(31, 26, 23, 0.15);
}

.bandeja p {
  margin-bottom: var(--esp-2);
  color: var(--color-texto);
  font-size: 1.15rem;
  font-weight: 600;
  text-align: center;
}

.llevas strong {
  color: var(--color-principal);
  font-size: 1.45rem;
  font-weight: 800;
}

/* ── MONEDAS Y BILLETES ── */
.piezas {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.pieza {
  padding: 0;
  border: 0;
  border-radius: var(--radio-m);
  background: none;
  line-height: 0;
  cursor: pointer;
  transition: transform 0.15s;
}

.pieza:hover:not([aria-disabled="true"]) { transform: translateY(-4px); }
.pieza[aria-disabled="true"] { cursor: default; }
.bandeja .pieza { animation: caer 0.22s ease-out; }

@keyframes caer {
  from { transform: translateY(24px); opacity: 0.2; }
}

/* ── MONEDERO ── */
.monedero {
  padding: 12px 14px 16px;
  border-radius: var(--radio-xl);
  background-color: var(--color-caja);
  box-shadow: var(--sombra-m);
}

.monedero h2 {
  margin-bottom: var(--esp-3);
  color: var(--color-texto);
  font-size: 1.25rem;
  font-weight: 800;
  text-align: center;
}

.monedero .feedback {
  margin-bottom: var(--esp-3);
  padding: var(--esp-1) var(--esp-3);
}

/* ── RESULTADO Y BOTÓN ── */
.feedback {
  padding: var(--esp-3) var(--esp-4);
  border: 2px solid;
  border-radius: var(--radio-m);
  font-size: 1.25rem;
  font-weight: 800;
  line-height: 1.35;
  text-align: center;
}

.feedback.correcto {
  background-color: var(--color-exito-fondo);
  border-color: var(--color-exito);
  color: var(--color-exito-texto);
}

.feedback.aviso {
  background-color: var(--color-aviso-fondo);
  border-color: var(--color-aviso-borde);
  color: var(--color-aviso-texto);
}

.btn-pagar {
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

.btn-pagar:hover { background-color: var(--color-principal-hover); }

/* ── MODO OSCURO ── */
[data-theme="dark"] .puesto { background-color: #3a322a; }
[data-theme="dark"] .mostrador { background-color: #6d4527; border-top-color: #8a5c38; }
[data-theme="dark"] .bandeja { background-color: var(--color-caja-hundida); }
[data-theme="dark"] .llevas strong { color: var(--color-acento); }

/* Los dibujos tienen el contorno negro: necesitan un fondo claro */
[data-theme="dark"] .producto {
  padding: 8px;
  border-radius: 50%;
  background-color: #f5f0e8;
  filter: none;
}

/* ── MÓVIL ── */
@media (max-width: 768px) {
  .compra-container,
  .compra-container.avanzado {
    /* Tres piezas en la primera fila y cinco en la segunda: el monedero de Avanzado ocupa dos filas */
    --ancho-moneda: min(calc((100vw - 76px) / 5), 72px);
    --ancho-billete: calc(var(--ancho-moneda) * 1.65);
    padding: 10px 10px 24px;
    gap: 10px;
  }

  .toldo { height: 26px; }

  .escena {
    flex-wrap: wrap;
    gap: var(--esp-2) var(--esp-3);
    padding: var(--esp-2) var(--esp-3) 0;
  }

  .producto { width: 96px; height: 96px; }
  .info { flex: 1 1 150px; }
  .info h1 { font-size: 1.35rem; }
  .precio { margin: var(--esp-1) 0; padding: 0 0.8rem; font-size: 1.9rem; }
  .orden { font-size: 1.15rem; }

  .mostrador { margin-top: var(--esp-2); padding: 8px; }
  .monedero { padding: 10px 10px 14px; }
  .monedero h2 { margin-bottom: var(--esp-2); }
  .piezas { gap: 7px; }
}
</style>
