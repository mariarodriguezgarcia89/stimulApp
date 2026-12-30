<script setup>
// Botón «Escuchar»: lee en alto los textos que recibe y, mientras suena, sirve para parar.
// No aparece si el dispositivo no tiene una voz en español instalada
import { computed, onUnmounted, watch } from 'vue'
import { useLector } from '@/composables/useLector'

const props = defineProps({
  // Lista de textos, o una función que los devuelva en el momento de pulsar
  textos: { type: [Array, Function], required: true }
})

const { disponible, lecturaActual, leer, parar } = useLector()
const id = Symbol('lectura')
const sonando = computed(() => lecturaActual.value === id)

function alternar() {
  if (sonando.value) return parar()
  leer(id, typeof props.textos === 'function' ? props.textos() : props.textos)
}

const pararSiSuena = () => { if (sonando.value) parar() }

// Al cambiar de pregunta o cerrar la ventana, lo que se leía ya no está en pantalla
watch(() => Array.isArray(props.textos) ? props.textos.join('|') : null, pararSiSuena)
onUnmounted(pararSiSuena)
</script>

<template>
  <button v-if="disponible" type="button" class="btn-escuchar" @click="alternar">
    <span aria-hidden="true">{{ sonando ? '⏹' : '🔊' }}</span> {{ sonando ? 'Parar' : 'Escuchar' }}
  </button>
</template>

<style scoped>
.btn-escuchar {
  align-self: center;
  flex-shrink: 0;
  min-width: 150px; /* no cambia de tamaño al pasar a «Parar» */
  min-height: 48px;
  padding: var(--esp-2) var(--esp-5);
  border: 2px solid var(--color-principal);
  border-radius: var(--radio-m);
  background-color: var(--color-caja);
  color: var(--color-principal);
  font-family: inherit;
  font-size: var(--texto-m);
  font-weight: 700;
  cursor: pointer;
}

[data-theme="dark"] .btn-escuchar {
  border-color: var(--color-borde);
  color: var(--color-texto);
}
</style>
