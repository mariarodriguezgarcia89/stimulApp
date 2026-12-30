// Cierra la sesión del cuidador en este dispositivo
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import cuidadorService from '@/services/cuidadorService'

export function useSalirCuidador() {
  const router = useRouter()
  const problemaSalir = ref('')

  async function salir() {
    problemaSalir.value = ''
    try {
      await cuidadorService.salir()
      router.replace({ name: 'EntrarCuidador' })
    } catch {
      // La cookie solo la puede borrar el servidor: si no contesta, la sesión sigue abierta
      problemaSalir.value = 'No se ha podido salir. Compruebe su conexión a internet e inténtelo de nuevo.'
    }
  }

  return { salir, problemaSalir }
}
