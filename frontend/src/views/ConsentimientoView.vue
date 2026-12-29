<script setup>
// Pide aceptar la política de privacidad a las cuentas que aún no lo han hecho o si ha cambiado
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import usuarioService from '@/services/usuarioService'
import { enviarPendientes } from '@/services/partidasPendientes'
import { useAuthStore } from '@/stores/auth'
import { mensajes } from '@/utils/mensajes.js'
import { VERSION_PRIVACIDAD } from '@/utils/privacidad.js'

const router = useRouter()
const authStore = useAuthStore()

const acepta = ref(false)
const autorizaCuidador = ref(false)
// Cuidador que se añadió antes de que hubiera que dar permiso
const cuidador = ref('')
const error = ref('')
const guardando = ref(false)

onMounted(async () => {
  try {
    const datos = await usuarioService.obtenerPerfil()
    if (datos.cuidador_estado === 'sin_autorizar') {
      cuidador.value = [datos.nombre_cuidador, `(${datos.email_cuidador})`].filter(Boolean).join(' ')
    }
  } catch {
    // Sin estos datos se puede aceptar igual; el permiso del cuidador queda para el perfil
  }
})

async function aceptar() {
  if (guardando.value) return
  error.value = ''
  if (!acepta.value) {
    error.value = mensajes.privacidadObligatoria
    return
  }
  guardando.value = true
  try {
    await usuarioService.aceptarPrivacidad(VERSION_PRIVACIDAD, autorizaCuidador.value)
    authStore.marcarConsentimiento(false)
    enviarPendientes()
    router.push('/menu')
  } catch (err) {
    error.value = err.response?.status === 400 ? err.response.data.error : mensajes.sinConexion
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <main class="pagina">
    <img src="@/assets/logo.png" alt="Logo StimulApp" class="logo" />

    <form class="caja" novalidate @submit.prevent="aceptar">
      <h1>Tus datos y tu privacidad</h1>
      <p>Antes de seguir, queremos que sepas esto:</p>
      <ul class="resumen">
        <li>Guardamos tu perfil y los resultados de tus partidas para mostrarte cómo vas.</li>
        <li>No los vendemos ni los usamos para publicidad.</li>
        <li>Puedes descargarlos o borrarlos cuando quieras desde tu perfil.</li>
      </ul>

      <label class="casilla">
        <input v-model="acepta" type="checkbox" />
        <span>He leído la <a href="/privacidad" target="_blank" rel="noopener">política de privacidad</a> y acepto que StimulApp guarde mis datos y los resultados de mis partidas.</span>
      </label>

      <label v-if="cuidador" class="casilla">
        <input v-model="autorizaCuidador" type="checkbox" />
        <span>Permito que StimulApp envíe mis informes y avisos a mi cuidador, <strong class="correo">{{ cuidador }}</strong>. Antes le preguntaremos si quiere recibirlos. <em>(Opcional)</em></span>
      </label>

      <p v-if="error" class="error" role="alert">⚠️ {{ error }}</p>

      <button type="submit" class="btn-principal" :disabled="guardando">
        {{ guardando ? 'Guardando…' : 'Aceptar y seguir' }}
      </button>
      <p class="registro-link">
        ¿No quieres aceptar? Puedes descargar tus datos o eliminar tu cuenta
        <RouterLink to="/perfil">en tu perfil</RouterLink>.
      </p>
    </form>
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

.logo {
  width: 180px;
}

.caja p {
  margin: 0;
}

.resumen {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-left: 1.5rem;
}

.correo {
  overflow-wrap: anywhere;
}
</style>
