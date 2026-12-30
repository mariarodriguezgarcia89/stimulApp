<script setup>
// Resultados de una persona para su cuidador: días que ha jugado, cómo va en cada juego y evolución.
// Solo se mira, no se cambia nada. Se le trata de usted
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import es from 'apexcharts/dist/locales/es.json'
import cuidadorService from '@/services/cuidadorService'
import { useSalirCuidador } from '@/composables/useSalirCuidador'
import { useUiStore } from '@/stores/ui'
import { haceCuanto } from '@/utils/fechas.js'
import { NOMBRE_NIVEL } from '@/utils/juegos.js'
import { ICONOS_JUEGOS } from '@/utils/iconosJuegos.js'

const route = useRoute()
const router = useRouter()
const uiStore = useUiStore()
const datos = ref(null)
const elegido = ref(null)
const problema = ref('')
const { salir, problemaSalir } = useSalirCuidador()

const ESTADOS = {
  'por-encima': { texto: 'Mejor que otras veces', clase: 'bien' },
  'habitual': { texto: 'Como siempre', clase: 'igual' },
  'algo-por-debajo': { texto: 'Algo por debajo', clase: 'baja' },
  'bastante-por-debajo': { texto: 'Bastante por debajo', clase: 'baja' },
  'sin-datos': { texto: 'Faltan partidas', clase: 'faltan' },
  'sin-jugar': { texto: 'Aún no ha jugado', clase: 'faltan' }
}

async function cargar() {
  problema.value = ''
  try {
    datos.value = await cuidadorService.obtenerResultados(route.params.id)
    elegido.value = datos.value.destacado
  } catch (err) {
    if (err.response?.status === 401) return router.replace({ name: 'EntrarCuidador' })
    // Le ha quitado el permiso o ha cerrado la cuenta
    if (err.response?.status === 404) return router.replace({ name: 'PersonasCuidador' })
    problema.value = 'No se han podido cargar los resultados. Compruebe su conexión a internet e inténtelo de nuevo.'
  }
}
onMounted(cargar)

// ── Calendario: empieza en lunes, con huecos hasta el primer día ──
const aFecha = dia => new Date(`${dia}T12:00:00`)
const huecos = computed(() => (aFecha(datos.value.calendario[0].dia).getDay() + 6) % 7)
const jugados = computed(() => datos.value.calendario.filter(d => d.jugado))
const diasEnTexto = computed(() => jugados.value
  .map(d => aFecha(d.dia).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })).join(', '))

// ── Gráfica del juego elegido ──
const juego = computed(() => datos.value?.juegos.find(j => j.juego_id === elegido.value) ?? null)
const diaCorto = fecha => new Date(fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
const series = computed(() => [{ name: 'Puntos', data: juego.value.partidas.map(p => p.puntuacion) }])
const opciones = computed(() => ({
  chart: {
    toolbar: { show: false },
    zoom: { enabled: false },
    animations: { enabled: false },
    fontFamily: 'Nunito, sans-serif',
    locales: [es],
    defaultLocale: 'es'
  },
  colors: [uiStore.dark ? '#f5d27a' : '#7b1f2e'],
  stroke: { curve: 'straight', width: 4 },
  markers: { size: 6, strokeWidth: 2 },
  // Una marca por partida: con la fecha real, dos del mismo día quedarían una encima de otra
  xaxis: {
    categories: juego.value.partidas.map(p => diaCorto(p.fecha)),
    // En el móvil no caben cinco fechas
    tickAmount: window.innerWidth < 600 ? 2 : 4,
    tooltip: { enabled: false },
    labels: { rotate: 0, hideOverlappingLabels: true, style: { fontSize: '16px' } }
  },
  yaxis: { min: 0, max: juego.value.maximo ?? undefined, tickAmount: 2, labels: { formatter: v => Math.round(v), style: { fontSize: '16px' } } },
  tooltip: { y: { formatter: v => `${v} puntos`, title: { formatter: () => '' } } },
  grid: { borderColor: '#ccbbaa', strokeDashArray: 4 }
}))
</script>

<template>
  <main class="panel">
    <template v-if="datos">
      <header>
        <p v-if="datos.cuida_a_varias" class="volver"><RouterLink to="/cuidador/personas">← Personas a las que cuida</RouterLink></p>
        <h1>{{ datos.nombre }}</h1>
        <p>{{ datos.ultima_partida ? `Jugó por última vez ${haceCuanto(datos.ultima_partida)}.` : 'Todavía no ha jugado.' }}</p>
      </header>

      <section class="bloque">
        <h2>Ha jugado {{ jugados.length }} de los últimos {{ datos.calendario.length }} días</h2>
        <p v-if="jugados.length" class="solo-lector">Días que jugó: {{ diasEnTexto }}.</p>
        <div class="calendario" aria-hidden="true">
          <span v-for="letra in 'LMXJVSD'" :key="letra" class="letra">{{ letra }}</span>
          <span v-for="n in huecos" :key="`hueco-${n}`"></span>
          <span v-for="d in datos.calendario" :key="d.dia" class="dia" :class="{ jugado: d.jugado }">{{ aFecha(d.dia).getDate() }}</span>
        </div>
      </section>

      <section class="bloque">
        <h2>Cómo va en cada juego</h2>
        <p>Se compara con sus propias partidas, no con otras personas. Pulse un juego para ver su evolución.</p>
        <ul class="juegos">
          <li v-for="j in datos.juegos" :key="j.juego_id">
            <component
              :is="j.partidas ? 'button' : 'div'"
              :type="j.partidas ? 'button' : undefined"
              class="juego"
              :aria-pressed="j.partidas ? j.juego_id === elegido : undefined"
              @click="j.partidas && (elegido = j.juego_id)">
              <img :src="ICONOS_JUEGOS[j.juego_id]" alt="" :data-juego="j.juego_id" />
              <span class="nombre">{{ j.nombre }}</span>
              <span class="estado" :class="ESTADOS[j.estado].clase">{{ ESTADOS[j.estado].texto }}</span>
            </component>
          </li>
        </ul>
      </section>

      <section v-if="juego" class="bloque">
        <h2 aria-live="polite">Evolución en {{ juego.nombre }}</h2>
        <template v-if="juego.partidas.length > 1">
          <p>Sus últimas {{ juego.partidas.length }} partidas en nivel {{ NOMBRE_NIVEL[juego.nivel] }}.<template v-if="juego.maximo"> Lo máximo son {{ juego.maximo }} puntos.</template></p>
          <p class="solo-lector">Puntos, de la más antigua a la última: {{ juego.partidas.map(p => p.puntuacion).join(', ') }}.</p>
          <div aria-hidden="true">
            <apexchart :key="`${juego.juego_id}-${uiStore.dark}`" type="line" height="240" :options="opciones" :series="series" />
          </div>
        </template>
        <p v-else>Solo ha jugado una partida en nivel {{ NOMBRE_NIVEL[juego.nivel] }}: {{ juego.partidas[0].puntuacion }} puntos. La gráfica aparecerá cuando juegue más.</p>
        <p v-if="juego.estado === 'sin-datos'">Todavía faltan partidas para saber cómo va en este juego.</p>
      </section>

      <p class="bloque orientativo">Los resultados orientan, no son un diagnóstico. Unas partidas bajas pueden deberse al cansancio o a un mal día. Si nota otros cambios o algo le preocupa, coméntelo con su médico.</p>
    </template>
    <p v-else-if="!problema" role="status">Cargando…</p>

    <p v-if="problema || problemaSalir" class="error" role="alert">⚠️ {{ problema || problemaSalir }}</p>
    <button v-if="problema" type="button" class="btn-principal" @click="cargar">Volver a intentarlo</button>
    <button v-if="datos" type="button" class="btn-volver" @click="salir">Salir</button>
  </main>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  gap: var(--esp-4);
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  padding: var(--esp-5) var(--esp-4) var(--esp-6);
}

.panel p { margin: 0; }

/* Los botones de modo y zoom van fijos arriba a la derecha */
@media (max-width: 920px) {
  header {
    min-height: 10.5rem;
    padding-right: 64px;
  }
}

[data-theme='dark'] .volver a { color: var(--color-acento); }

h1 {
  margin: 0;
  text-align: left;
  overflow-wrap: anywhere;
}

.volver { margin-bottom: var(--esp-2) !important; }

.bloque {
  display: flex;
  flex-direction: column;
  gap: var(--esp-3);
  padding: var(--esp-4) var(--esp-5);
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-l);
  background: var(--color-caja);
}

.bloque h2 {
  margin: 0;
  font-size: 1.35rem;
}

/* ── Calendario ── */
.calendario {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 6px;
  max-width: 460px;
}

.letra,
.dia {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  color: var(--color-texto-suave);
}

.dia {
  height: 40px;
  border-radius: var(--radio-s);
  background: var(--color-neutro-fondo);
}

.dia.jugado {
  background: var(--color-principal);
  color: var(--color-sobre-principal);
  font-weight: 800;
}

/* ── Juegos ── */
.juegos {
  display: flex;
  flex-direction: column;
  gap: var(--esp-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.juego {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--esp-2) var(--esp-3);
  width: 100%;
  min-height: 60px;
  padding: var(--esp-2) var(--esp-4);
  border: 2px solid var(--color-borde);
  border-radius: var(--radio-m);
  background: var(--color-caja);
  color: var(--color-texto);
  font: inherit;
  text-align: left;
}

button.juego { cursor: pointer; }
button.juego:hover { border-color: var(--color-principal-borde); }

.juego[aria-pressed='true'] {
  border-color: var(--color-principal);
  background: var(--color-principal-suave);
}

[data-theme='dark'] .juego[aria-pressed='true'] { border-color: var(--color-acento); }

.juego img {
  width: 40px;
  height: 40px;
  object-fit: contain;
}

[data-theme='dark'] .juego img:not([data-juego='3']) { filter: invert(1); }

.nombre {
  font-size: 1.1rem;
  font-weight: 700;
}

.estado {
  margin-left: auto;
  padding: 4px 14px;
  border: 1px solid;
  border-radius: var(--radio-pildora);
  font-size: 1rem;
  font-weight: 700;
}

/* Naranja y no rojo cuando baja: es un aviso, no una alarma */
.bien { background: var(--color-exito-fondo); color: var(--color-exito-texto); }
.igual { background: var(--color-neutro-fondo); color: var(--color-texto); }
.baja { background: var(--color-aviso-fondo); color: var(--color-aviso-texto); }
.faltan { color: var(--color-texto-suave); }

.orientativo {
  border-color: var(--color-aviso-borde);
  background: var(--color-aviso-fondo);
  color: var(--color-aviso-texto);
}
</style>
