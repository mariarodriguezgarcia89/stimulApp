<script setup>
// Vista a la que lleva el enlace del correo: permite escribir la contraseña nueva
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import authService from '@/services/authService'
import { useAuthStore } from '@/stores/auth'
import { mensajes, MIN_PASSWORD } from '@/utils/mensajes.js'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

// El token va tras la almohadilla de la dirección: /restablecer#abc123
const token = route.hash.slice(1)
const enlaceValido = ref(Boolean(token))

const password = ref('')
const confirmarPassword = ref('')
const mostrar = ref(false)
const error = ref('')
const guardando = ref(false)

function validar() {
  if (!password.value) return mensajes.passwordObligatoria
  if (password.value.length < MIN_PASSWORD) return mensajes.passwordMinima
  if (!confirmarPassword.value) return mensajes.confirmarPasswordObligatoria
  if (password.value !== confirmarPassword.value) return mensajes.passwordsNoCoinciden
  return ''
}

async function guardar() {
  if (guardando.value) return
  error.value = validar()
  if (error.value) return

  guardando.value = true
  try {
    await authService.restablecerPassword(token, password.value)
    // Si había una sesión abierta en este dispositivo, se entra de nuevo con la contraseña nueva
    authStore.logout()
    router.replace({ name: 'Login', query: { password: 'cambiada' } })
  } catch (err) {
    const { status, data } = err.response ?? {}
    if (data?.codigo === 'ENLACE_NO_VALIDO') enlaceValido.value = false
    else if (status === 429) error.value = mensajes.demasiadosIntentos
    else if (status === 400) error.value = data?.error || mensajes.errorServidor
    else error.value = mensajes.sinConexion
  } finally {
    guardando.value = false
  }
}

// La vista de recuperar es solo para quien no tiene la sesión iniciada
function pedirOtro() {
  authStore.logout()
  router.push({ name: 'Recuperar' })
}
</script>

<template>
  <main class="pagina">
    <img src="@/assets/logo.png" alt="Logo StimulApp" class="logo" />

    <div v-if="!enlaceValido" class="caja" role="alert">
      <h1>Este enlace ya no sirve</h1>
      <p class="texto">Los enlaces funcionan durante 1 hora y solo se pueden usar una vez. Pide otro y te llegará un correo nuevo.</p>
      <button type="button" class="btn-principal" @click="pedirOtro">Pedir otro enlace</button>
    </div>

    <form v-else class="caja" novalidate @submit.prevent="guardar">
      <h1>Pon una contraseña nueva</h1>
      <p class="texto">Debe tener al menos {{ MIN_PASSWORD }} caracteres.</p>

      <div class="campo">
        <label for="password">Contraseña nueva</label>
        <input
          id="password"
          v-model="password"
          :type="mostrar ? 'text' : 'password'"
          autocomplete="new-password"
          :aria-invalid="Boolean(error)"
          aria-describedby="error-restablecer" />
      </div>

      <div class="campo">
        <label for="confirmarPassword">Escríbela otra vez</label>
        <input
          id="confirmarPassword"
          v-model="confirmarPassword"
          :type="mostrar ? 'text' : 'password'"
          autocomplete="new-password"
          :aria-invalid="Boolean(error)"
          aria-describedby="error-restablecer" />
      </div>

      <label class="ver">
        <input v-model="mostrar" type="checkbox" />
        Ver lo que escribo
      </label>

      <p v-if="error" id="error-restablecer" class="error" role="alert">⚠️ {{ error }}</p>

      <button type="submit" class="btn-principal" :disabled="guardando">
        {{ guardando ? 'Guardando…' : 'Guardar contraseña' }}
      </button>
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

.texto {
  margin: 0;
  text-align: center;
}

.ver {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: var(--tactil-min);
  cursor: pointer;
}

.ver input {
  /* !important: la letra grande en móvil da a todos los input el ancho completo */
  width: 28px !important;
  height: 28px;
  min-height: 0 !important;
  flex-shrink: 0;
  accent-color: var(--color-principal);
}
</style>
