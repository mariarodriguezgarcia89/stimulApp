<script setup>
// Dibujo de una moneda o un billete de euro. El valor llega en céntimos.
// Es decorativo: el nombre lo pone el botón que lo contiene
import { computed } from 'vue'

const props = defineProps({ valor: { type: Number, required: true } })

const BILLETES = {
  1000: { fondo: '#f3d3cf', trazo: '#b5473f', texto: '#7a231d' },
  500: { fondo: '#d5e0de', trazo: '#5f7d76', texto: '#2f4a44' }
}

// `escala` guarda la proporción real entre monedas; `centro` es el segundo metal de las de 1 y 2 €
const MONEDAS = {
  200: { escala: 1, fondo: '#d9dcdf', trazo: '#8f959b', centro: '#e8bd52' },
  100: { escala: 0.93, fondo: '#e8bd52', trazo: '#a87a1c', centro: '#dfe2e4' },
  50: { escala: 0.96, fondo: '#e9b949', trazo: '#a0721a' },
  20: { escala: 0.9, fondo: '#e9b949', trazo: '#a0721a' },
  10: { escala: 0.84, fondo: '#e9b949', trazo: '#a0721a' },
  5: { escala: 0.87, fondo: '#d08a5e', trazo: '#8a4b26' }
}

const billete = computed(() => BILLETES[props.valor])
const moneda = computed(() => MONEDAS[props.valor])
const esCentimos = computed(() => props.valor < 100)
</script>

<template>
  <svg v-if="billete" class="billete" viewBox="0 0 138 78" aria-hidden="true">
    <rect x="1.5" y="1.5" width="135" height="75" rx="7" :fill="billete.fondo" :stroke="billete.trazo" stroke-width="3" />
    <rect x="9" y="9" width="120" height="60" rx="3" fill="none" :stroke="billete.trazo" opacity=".45" />
    <path d="M84 62V34a16 16 0 0 1 32 0v28M78 62h44M92 62V36a8 8 0 0 1 16 0v26" fill="none" :stroke="billete.trazo" stroke-width="3" opacity=".6" />
    <text x="45" y="50" :font-size="valor === 1000 ? 29 : 34" :style="{ fill: billete.texto }">{{ valor / 100 }} €</text>
  </svg>

  <svg v-else class="moneda" viewBox="0 0 84 84" aria-hidden="true">
    <g :transform="`translate(42 42) scale(${moneda.escala}) translate(-42 -42)`">
      <circle cx="42" cy="42" r="40" :fill="moneda.fondo" :stroke="moneda.trazo" stroke-width="3" />
      <circle v-if="moneda.centro" cx="42" cy="42" r="29" :fill="moneda.centro" :stroke="moneda.trazo" stroke-width="1.5" />
      <circle v-else cx="42" cy="42" r="35.5" fill="none" :stroke="moneda.trazo" stroke-dasharray="2 4" stroke-width="2" opacity=".6" />
      <template v-if="esCentimos">
        <text x="42" y="46" font-size="34">{{ valor }}</text>
        <text x="42" y="65" font-size="19">cént</text>
      </template>
      <text v-else x="42" y="54" font-size="33">{{ valor / 100 }}€</text>
    </g>
  </svg>
</template>

<style scoped>
svg {
  display: block;
  height: auto;
  filter: drop-shadow(0 3px 3px rgba(31, 26, 23, 0.25));
}

.moneda { width: var(--ancho-moneda); }
.billete { width: var(--ancho-billete); }

text {
  fill: #1f1a17;
  font-family: Nunito, sans-serif;
  font-weight: 800;
  text-anchor: middle;
}
</style>
