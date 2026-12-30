<script setup>
// Bienvenida en tres pasos cortos: qué es StimulApp, cómo se juega y cómo verlo a gusto.
// Sale sola la primera vez y se puede volver a ver desde el perfil
import { ref, nextTick } from 'vue'
import BotonEscuchar from '@/components/BotonEscuchar.vue'
import { useVentana } from '@/composables/useVentana'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const emit = defineEmits(['cerrar'])

const authStore = useAuthStore()
const uiStore = useUiStore()
const { ventana } = useVentana(() => emit('cerrar'))

const TOTAL_PASOS = 3
const paso = ref(1)
const titulo = ref(null)

// Lee lo que se ve en el paso actual
const textosPaso = () => [...ventana.value.querySelectorAll('h2, .texto, li')].map(e => e.textContent)

// El foco va al título para que el lector de pantalla lea el paso nuevo desde el principio
async function irA(nuevo) {
  paso.value = nuevo
  await nextTick()
  titulo.value?.focus()
}
</script>

<template>
  <div class="modal">
    <div class="modal-content caja" ref="ventana" role="dialog" aria-modal="true" aria-labelledby="titulo-ventana" tabindex="-1">

      <p class="paso">Paso {{ paso }} de {{ TOTAL_PASOS }}</p>

      <template v-if="paso === 1">
        <p class="icono" aria-hidden="true">👋</p>
        <h2 id="titulo-ventana" ref="titulo" tabindex="-1">Te damos la bienvenida, {{ authStore.nombre }}</h2>
        <p class="texto">StimulApp tiene juegos cortos para ejercitar la memoria, la atención, el lenguaje y el cálculo.</p>
        <p class="texto">No es un examen: juega a tu ritmo y disfruta.</p>
      </template>

      <template v-else-if="paso === 2">
        <p class="icono" aria-hidden="true">🧩</p>
        <h2 id="titulo-ventana" ref="titulo" tabindex="-1">Cómo se juega</h2>
        <ul>
          <li>Pulsa <strong>«Empezar la sesión de hoy»</strong> y harás tres juegos, uno detrás de otro.</li>
          <li>También puedes elegir un solo juego. <strong>Normal</strong> es más tranquilo; <strong>Avanzado</strong>, más difícil y con tiempo.</li>
          <li>Antes de cada juego te explicamos qué hay que hacer.</li>
        </ul>
      </template>

      <template v-else>
        <p class="icono" aria-hidden="true">👓</p>
        <h2 id="titulo-ventana" ref="titulo" tabindex="-1">Ponlo a tu gusto</h2>
        <p class="texto">Pruébalo aquí mismo:</p>
        <div class="ajustes">
          <button class="ajuste" :aria-pressed="uiStore.large" @click="uiStore.toggleLarge()">
            <span aria-hidden="true">Aa</span> Letra más grande
          </button>
          <button class="ajuste" :aria-pressed="uiStore.dark" @click="uiStore.toggleDark()">
            <span aria-hidden="true">🌙</span> Fondo oscuro
          </button>
        </div>
        <p class="texto">Puedes cambiarlo cuando quieras con los botones de arriba a la derecha.</p>
      </template>

      <!-- La clave corta la lectura al cambiar de paso -->
      <BotonEscuchar :key="paso" :textos="textosPaso" />

      <div class="acciones">
        <button class="btn-principal" @click="paso < TOTAL_PASOS ? irA(paso + 1) : $emit('cerrar')">
          {{ paso < TOTAL_PASOS ? 'Siguiente' : '¡Entendido!' }}
        </button>
        <button v-if="paso > 1" class="btn-secundario" @click="irA(paso - 1)">Atrás</button>
        <button v-if="paso < TOTAL_PASOS" class="btn-secundario" @click="$emit('cerrar')">Saltar</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.modal-content {
  max-width: 560px;
  gap: var(--esp-4);
  text-align: center;
}

/* Sin esto, con la ventana baja los elementos se encogen en vez de aparecer la barra */
.modal-content > * { flex-shrink: 0; }

.modal-content p,
ul {
  margin: 0;
  color: var(--color-texto);
  font-size: var(--texto-m);
  line-height: 1.5;
}

.modal-content .paso {
  color: var(--color-texto-suave);
  font-size: var(--texto-base);
  font-weight: 700;
}

.modal-content .icono {
  font-size: 3rem;
  line-height: 1;
}

.modal-content h2 { outline: none; }

ul {
  display: flex;
  flex-direction: column;
  gap: var(--esp-3);
  padding-left: 1.4rem;
  text-align: left;
}

.ajustes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-3);
}

.ajuste,
.btn-secundario {
  flex: 1 1 200px;
  min-height: 52px;
  padding: var(--esp-3) var(--esp-4);
  border: 2px solid var(--color-borde);
  border-radius: var(--radio-m);
  background-color: var(--color-caja);
  color: var(--color-texto);
  font-family: inherit;
  font-size: var(--texto-m);
  font-weight: 700;
  cursor: pointer;
}

.ajuste[aria-pressed="true"] {
  border-color: var(--color-exito);
  background-color: var(--color-exito-fondo);
}

.ajuste[aria-pressed="true"]::after {
  content: ' ✓';
}

.acciones {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-3);
}

.acciones .btn-principal {
  flex-basis: 100%;
  margin-top: 0;
}

.btn-secundario { flex-basis: 120px; }
</style>
