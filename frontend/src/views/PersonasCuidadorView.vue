<script setup>
// Personas que dejan al cuidador ver sus resultados. Sin sesión, lleva a pedir el enlace; si solo
// hay una, va directamente a sus resultados
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import cuidadorService from '@/services/cuidadorService'
import { useSalirCuidador } from '@/composables/useSalirCuidador'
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
    if (lista.length === 1) return router.replace(resultados(lista[0]))
    personas.value = lista
  } catch (err) {
    if (err.response?.status === 401) return router.replace({ name: 'EntrarCuidador' })
    problema.value = 'No se han podido cargar los datos. Compruebe su conexión a internet e inténtelo de nuevo.'
  }
}
onMounted(cargar)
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
            <p>{{ persona.ultima_partida ? `Jugó por última vez ${haceCuanto(persona.ultima_partida)}.` : 'Todavía no ha jugado.' }}</p>
            <RouterLink :to="resultados(persona)" class="btn-principal enlace-boton">Ver sus resultados<span class="solo-lector"> de {{ persona.nombre }}</span></RouterLink>
          </li>
        </ul>
        <p v-else>Ahora mismo nadie comparte sus resultados con usted. La persona a la que cuida puede darle permiso en su perfil, en la pestaña <strong>Cuidador</strong>.</p>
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

.persona h2 {
  margin: 0 0 4px;
  font-size: 1.25rem;
  overflow-wrap: anywhere;
}
</style>
