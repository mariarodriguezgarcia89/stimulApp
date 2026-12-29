// Comportamiento común de las ventanas: el foco entra al abrir, no sale con el tabulador
// y vuelve a donde estaba al cerrar. Escape es siempre la opción segura: cerrar o cancelar.
// Si no se pasa ninguna acción, Escape no hace nada (la elección es obligatoria)
import { ref, onMounted, onUnmounted } from 'vue'

const ENFOCABLES = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])'

export function useVentana(alEscapar) {
  const ventana = ref(null)
  let focoAnterior = null

  function alPulsarTecla(e) {
    if (e.key === 'Escape') return alEscapar?.()
    if (e.key !== 'Tab' || !ventana.value) return

    const enfocables = [...ventana.value.querySelectorAll(ENFOCABLES)]
    if (enfocables.length === 0) return e.preventDefault()

    const primero = enfocables[0]
    const ultimo = enfocables[enfocables.length - 1]
    const actual = document.activeElement
    const fuera = !ventana.value.contains(actual)

    if (e.shiftKey && (fuera || actual === primero || actual === ventana.value)) {
      e.preventDefault()
      ultimo.focus()
    } else if (!e.shiftKey && (fuera || actual === ultimo)) {
      e.preventDefault()
      primero.focus()
    }
  }

  onMounted(() => {
    focoAnterior = document.activeElement
    // En la ventana y no en un botón: el lector lee el título y un Enter repetido no pulsa nada
    ventana.value?.focus({ preventScroll: true })
    document.addEventListener('keydown', alPulsarTecla)
  })

  onUnmounted(() => {
    document.removeEventListener('keydown', alPulsarTecla)
    if (focoAnterior?.isConnected) focoAnterior.focus({ preventScroll: true })
  })

  return { ventana }
}
