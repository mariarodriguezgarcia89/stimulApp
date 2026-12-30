// Sesión de hoy: una partida de tres juegos, que van rotando. Se calcula con las partidas guardadas en el servidor,
// así que se puede empezar en un dispositivo y seguir en otro
import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import partidaService from '@/services/partidaService'
import { juegosPendientes, usuarioDelToken } from '@/services/partidasPendientes'
import { useAuthStore } from '@/stores/auth'
import { JUEGOS } from '@/utils/juegos.js'

export const useSesionStore = defineStore('sesion', () => {
  const juegos = ref([])
  const racha = ref(0)
  const cargada = ref(false)
  const mostrarBienvenida = ref(false)
  let usuario = null

  const hechos = computed(() => juegos.value.filter(j => j.hecho).length)
  const siguiente = computed(() => juegos.value.find(j => !j.hecho) ?? null)
  const completada = computed(() => cargada.value && juegos.value.length > 0 && !siguiente.value)

  // Devuelve false si no se ha podido cargar
  async function cargar() {
    const actual = usuarioDelToken(useAuthStore().token)
    // Si ha entrado otra persona, no se le enseña la sesión de la anterior
    if (actual !== usuario) {
      usuario = actual
      cargada.value = false
      juegos.value = []
      racha.value = 0
      mostrarBienvenida.value = false
    }
    try {
      const datos = await partidaService.obtenerSesionHoy()
      if (actual !== usuario) return false
      // Las partidas que esperan a tener conexión también cuentan como hechas
      const enCola = juegosPendientes()
      juegos.value = datos.juegos.flatMap(dato => {
        const juego = JUEGOS.find(j => j.id === dato.juego_id)
        return juego ? [{ ...juego, nivel: dato.nivel, hecho: dato.hecho || enCola.includes(juego.id) }] : []
      })
      racha.value = datos.racha
      cargada.value = true
      // Solo a quien no ha jugado nunca ni la ha cerrado ya en este dispositivo
      mostrarBienvenida.value = datos.primeraVez && !localStorage.getItem(claveBienvenida())
      return true
    } catch {
      return false
    }
  }

  const claveBienvenida = () => `bienvenidaVista:${usuario}`

  function cerrarBienvenida() {
    localStorage.setItem(claveBienvenida(), 'true')
    mostrarBienvenida.value = false
  }

  function marcarHecho(clave) {
    const juego = juegos.value.find(j => j.clave === clave)
    if (juego) juego.hecho = true
  }

  const rutaDe = juego => ({ path: `/juego/${juego.clave}`, query: { dificultad: juego.nivel, sesion: '1' } })

  return { juegos, racha, cargada, hechos, siguiente, completada, mostrarBienvenida, cargar, cerrarBienvenida, marcarHecho, rutaDe }
})
