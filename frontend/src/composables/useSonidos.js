// Sonidos suaves de acierto y fallo. Los genera el navegador (Web Audio): no hay archivos que descargar
import { useUiStore } from '@/stores/ui'

const VOLUMEN = 0.16
// Cada nota: frecuencia (Hz), cuándo empieza y cuánto tarda en apagarse (segundos)
const ACIERTO = [
  { frecuencia: 523.25, inicio: 0, duracion: 0.35 },   // do
  { frecuencia: 783.99, inicio: 0.13, duracion: 0.6 }  // sol
]
const FALLO = [{ frecuencia: 261.63, inicio: 0, duracion: 0.45 }] // do grave

let contexto = null

function tocarNota({ frecuencia, inicio, duracion }) {
  const desde = contexto.currentTime + inicio
  const oscilador = contexto.createOscillator()
  const volumen = contexto.createGain()
  oscilador.type = 'sine'
  oscilador.frequency.value = frecuencia
  // Entra y se apaga poco a poco: un corte brusco suena como un chasquido
  volumen.gain.setValueAtTime(0, desde)
  volumen.gain.linearRampToValueAtTime(VOLUMEN, desde + 0.02)
  volumen.gain.exponentialRampToValueAtTime(0.0001, desde + duracion)
  oscilador.connect(volumen).connect(contexto.destination)
  oscilador.start(desde)
  oscilador.stop(desde + duracion)
}

// Si el dispositivo no puede sonar, el juego sigue igual
async function tocar(notas) {
  if (!useUiStore().sonido) return
  try {
    contexto ??= new AudioContext()
    // El navegador lo deja en pausa hasta que la persona toca la pantalla
    if (contexto.state !== 'running') await contexto.resume()
    notas.forEach(tocarNota)
  } catch { /* sin sonido */ }
}

export function useSonidos() {
  return {
    sonarAcierto: () => tocar(ACIERTO),
    sonarFallo: () => tocar(FALLO)
  }
}
