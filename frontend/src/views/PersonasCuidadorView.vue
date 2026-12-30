<script setup>
// Personas que dejan al cuidador ver sus resultados y personas a las que lleva la aplicación. Sin sesión,
// lleva a pedir el enlace; si solo mira los de una persona, va directamente a sus resultados
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import cuidadorService from '@/services/cuidadorService'
import { useSalirCuidador } from '@/composables/useSalirCuidador'
import { useAuthStore } from '@/stores/auth'
import { enviarPendientes } from '@/services/partidasPendientes'
import { VERSION_PRIVACIDAD } from '@/utils/privacidad.js'
import { haceCuanto } from '@/utils/fechas.js'

const router = useRouter()
const personas = ref(null)
const problema = ref('')

const { salir, problemaSalir } = useSalirCuidador()

const resultados = persona => ({ name: 'ResultadosCuidador', params: { id: persona.id } })

async function cargar() {
  problema.value = ''
  try {
    const lista = await cuidadorService.obtenerPersonas()
    if (!lista.con_lista && lista.personas.length) return router.replace(resultados(lista.personas[0]))
    personas.value = lista.personas
  } catch (err) {
    if (err.response?.status === 401) return router.replace({ name: 'EntrarCuidador' })
    problema.value = 'No se han podido cargar los datos. Compruebe su conexión a internet e inténtelo de nuevo.'
  }
}
onMounted(cargar)

const recuperando = ref(false)
async function recuperar(persona) {
  if (recuperando.value) return
  recuperando.value = true
  try {
    await cuidadorService.recuperarPersona(persona.id)
    await cargar()
  } catch {
    problema.value = 'No se ha podido recuperar. Compruebe su conexión a internet e inténtelo de nuevo.'
  } finally {
    recuperando.value = false
  }
}

// Abre los juegos a nombre de la persona. Si la política de privacidad ha cambiado, pide aceptarla antes
const authStore = useAuthStore()
const abriendo = ref(false)
const pidePolitica = ref(null)

async function jugar(persona, version) {
  if (abriendo.value) return
  abriendo.value = true
  problema.value = ''
  try {
    authStore.empezarConPersona(persona.id, await cuidadorService.jugar(persona.id, version))
    enviarPendientes()
    // Sin dejar la lista en el historial: con «Atrás» no se vuelve a ella
    await router.replace({ name: 'Menu' })
  } catch (err) {
    const { status, data } = err.response ?? {}
    if (status === 401) return router.replace({ name: 'EntrarCuidador' })
    if (data?.codigo === 'POLITICA_NUEVA') pidePolitica.value = persona.id
    else if (status === 404) await cargar()
    else problema.value = 'No se han podido abrir los juegos. Compruebe su conexión a internet e inténtelo de nuevo.'
  } finally {
    abriendo.value = false
  }
}

const enFecha = fecha => new Date(fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })
</script>

<template>
  <main class="pagina">
    <img src="@/assets/logo.png" alt="Logo StimulApp" class="logo" />

    <div class="caja">
      <h1>Personas a las que cuida</h1>

      <template v-if="personas">
        <ul v-if="personas.length" class="personas">
          <li v-for="persona in personas" :key="persona.id" class="persona">
            <h2>{{ persona.nombre }}</h2>
            <template v-if="persona.borrado_el">
              <p>Se borrará el {{ enFecha(persona.borrado_el) }}.</p>
              <button type="button" class="btn-volver enlace-boton" :disabled="recuperando" @click="recuperar(persona)">Recuperar<span class="solo-lector"> a {{ persona.nombre }}</span></button>
            </template>
            <template v-else>
              <p>{{ persona.ultima_partida ? `Jugó por última vez ${haceCuanto(persona.ultima_partida)}.` : 'Todavía no ha jugado.' }}</p>
              <template v-if="persona.gestionada">
                <template v-if="pidePolitica === persona.id">
                  <p class="aviso-politica" role="status">La <a href="/privacidad" target="_blank" rel="noopener">política de privacidad</a> ha cambiado. Léala y acéptela para seguir jugando con {{ persona.nombre }}.</p>
                  <button type="button" class="btn-principal" :disabled="abriendo" @click="jugar(persona, VERSION_PRIVACIDAD)">Aceptar y jugar</button>
                </template>
                <button v-else type="button" class="btn-principal" :disabled="abriendo" @click="jugar(persona)"><span aria-hidden="true">▶</span> Jugar con {{ persona.nombre }}</button>
              </template>
              <RouterLink :to="resultados(persona)" :class="persona.gestionada ? 'btn-volver' : 'btn-principal'" class="enlace-boton">Ver sus resultados<span class="solo-lector"> de {{ persona.nombre }}</span></RouterLink>
              <RouterLink v-if="persona.gestionada" :to="{ name: 'DatosPersona', params: { id: persona.id } }" class="btn-volver enlace-boton">Sus datos<span class="solo-lector">: {{ persona.nombre }}</span></RouterLink>
            </template>
          </li>
        </ul>
        <template v-else>
          <p>Todavía no hay nadie en su lista.</p>
          <p>Si la persona a la que cuida tiene su propia cuenta, puede darle permiso en su perfil, en la pestaña <strong>Cuidador</strong>. Si no puede llevarla sola, añádala usted.</p>
        </template>
        <RouterLink to="/cuidador/personas/nueva" class="btn-volver enlace-boton">+ Añadir a una persona</RouterLink>
      </template>
      <p v-else-if="!problema" role="status">Cargando…</p>

      <p v-if="problema || problemaSalir" class="error" role="alert">⚠️ {{ problema || problemaSalir }}</p>
      <button v-if="problema && !personas" type="button" class="btn-principal" @click="cargar">Volver a intentarlo</button>
      <button v-if="personas" type="button" class="btn-volver" @click="salir">Salir</button>
    </div>
  </main>
</template>

<style scoped>
.pagina {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 24px 16px;
}

.logo { width: 180px; }

.caja p { margin: 0; }

.personas {
  display: flex;
  flex-direction: column;
  gap: var(--esp-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.enlace-boton {
  display: block;
  margin-top: var(--esp-3);
  text-align: center;
  text-decoration: none;
}

.persona {
  padding: var(--esp-3) var(--esp-4);
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-m);
  background: var(--color-fondo);
}

.aviso-politica { margin-top: var(--esp-3) !important; }
.persona .btn-principal { overflow-wrap: anywhere; }

.persona h2 {
  margin: 0 0 4px;
  font-size: 1.25rem;
  overflow-wrap: anywhere;
}
</style>
