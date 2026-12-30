// Lee textos en alto con la voz del dispositivo. Solo usa voces instaladas en él (localService):
// las demás envían el texto a un servicio externo. Si no hay ninguna en español, no se ofrece
import { ref, computed } from 'vue'

const sintesis = window.speechSynthesis
const VELOCIDAD = 0.9

// Es común a toda la app: solo puede sonar una lectura a la vez
const voz = ref(null)
const lecturaActual = ref(null)
let frases = [] // sin guardarlas, algunos navegadores las descartan antes de avisar de que han terminado

function buscarVoz() {
  const voces = sintesis.getVoices().filter(v => v.localService && /^es\b/i.test(v.lang))
  voz.value = voces.find(v => /^es[-_]ES/i.test(v.lang)) ?? voces[0] ?? null
}

// Muchos navegadores cargan las voces un poco después de abrir la página
if (sintesis) {
  buscarVoz()
  sintesis.addEventListener?.('voiceschanged', buscarVoz)
}

// Los emojis se leerían por su nombre («libro abierto»)
const limpiar = texto => texto
  .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
  .replace(/\s+/g, ' ')
  .trim()

function parar() {
  lecturaActual.value = null
  frases = []
  sintesis?.cancel()
}

// `id` identifica quién ha pedido la lectura. Cada texto se lee aparte, con una pausa entre ellos
function leer(id, textos) {
  parar()
  frases = textos.map(limpiar).filter(Boolean).map(texto => {
    const frase = new SpeechSynthesisUtterance(texto)
    frase.voice = voz.value
    frase.lang = voz.value.lang
    frase.rate = VELOCIDAD
    return frase
  })
  if (frases.length === 0) return

  lecturaActual.value = id
  // Al cancelar, el navegador avisa un poco después: ese aviso no debe apagar una lectura nueva
  const estas = frases
  const alTerminar = () => { if (frases === estas) lecturaActual.value = null }
  estas.at(-1).onend = alTerminar
  estas.forEach(frase => {
    frase.onerror = alTerminar
    sintesis.speak(frase)
  })
}

export function useLector() {
  return { disponible: computed(() => voz.value !== null), lecturaActual, leer, parar }
}
