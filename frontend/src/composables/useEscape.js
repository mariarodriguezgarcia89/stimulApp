// Ejecuta una acción al pulsar Escape mientras el componente está en pantalla.
// En las ventanas siempre es la opción segura: cerrar o cancelar, nunca confirmar
import { onMounted, onUnmounted } from 'vue'

export function useEscape(accion) {
  const alPulsarTecla = (e) => { if (e.key === 'Escape') accion() }
  onMounted(() => document.addEventListener('keydown', alPulsarTecla))
  onUnmounted(() => document.removeEventListener('keydown', alPulsarTecla))
}
