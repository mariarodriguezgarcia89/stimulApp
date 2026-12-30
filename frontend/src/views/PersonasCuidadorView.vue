<script setup>
// Personas que dejan al cuidador ver sus resultados. Sin sesión, lleva a pedir el enlace
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import cuidadorService from '@/services/cuidadorService'
import { haceCuanto } from '@/utils/fechas.js'

const router = useRouter()
const personas = ref(null)
const problema = ref('')

const irAEntrar = () => router.replace({ name: 'EntrarCuidador' })

async function cargar() {
  problema.value = ''
  try {
    personas.value = await cuidadorService.obtenerPersonas()
  } catch (err) {
    if (err.response?.status === 401) return irAEntrar()
    problema.value = 'No se han podido cargar los datos. Compruebe su conexión a internet e inténtelo de nuevo.'
  }
}
onMounted(cargar)

async function salir() {
  problema.value = ''
  try {
    await cuidadorService.salir()
    irAEntrar()
  } catch {
    // La cookie solo la puede borrar el servidor: si no contesta, la sesión sigue abierta
    problema.value = 'No se ha podido salir. Compruebe su conexión a internet e inténtelo de nuevo.'
  }
}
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
          </li>
        </ul>
        <p v-else>Ahora mismo nadie comparte sus resultados con usted. La persona a la que cuida puede darle permiso en su perfil, en la pestaña <strong>Cuidador</strong>.</p>
      </template>
      <p v-else-if="!problema" role="status">Cargando…</p>

      <p v-if="problema" class="error" role="alert">⚠️ {{ problema }}</p>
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
