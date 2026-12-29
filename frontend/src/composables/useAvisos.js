// Avisos para el lector de pantalla: lo que se ve en el tablero pero no se oye.
// La vista pinta `aviso` en un <p class="solo-lector" aria-live="polite">
import { ref, watch, onUnmounted } from 'vue'
import { UMBRAL_TIEMPO_URGENTE } from '@/utils/constantes.js'

export function useAvisos(tiempoRestante) {
  const aviso = ref('')
  let espera = null

  // Se vacía antes de escribir: si el texto no cambia, el lector no lo repite
  function avisar(texto) {
    clearTimeout(espera)
    aviso.value = ''
    espera = setTimeout(() => { aviso.value = texto }, 50)
  }

  watch(tiempoRestante, (segundos) => {
    if (segundos === UMBRAL_TIEMPO_URGENTE) avisar(`Quedan ${segundos} segundos.`)
  })

  onUnmounted(() => clearTimeout(espera))

  return { aviso, avisar }
}
