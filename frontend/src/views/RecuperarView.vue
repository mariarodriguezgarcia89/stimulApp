<script setup>
// Vista "¿Has olvidado tu contraseña?": pide el correo y envía un enlace para cambiarla
import { ref, nextTick } from 'vue'
import authService from '@/services/authService'
import { mensajes } from '@/utils/mensajes.js'

const email = ref('')
const error = ref('')
const enviando = ref(false)
const enviado = ref(false)
const tituloEnviado = ref(null)

async function pedirEnlace() {
  if (enviando.value) return
  error.value = ''
  if (!email.value.trim()) {
    error.value = mensajes.emailRecuperarObligatorio
    return
  }

  enviando.value = true
  try {
    await authService.pedirRecuperacion(email.value)
    enviado.value = true
    // La pantalla cambia: el foco pasa al título para que el lector lo anuncie
    await nextTick()
    tituloEnviado.value?.focus()
  } catch (err) {
    const status = err.response?.status
    if (status === 429) error.value = mensajes.demasiadosIntentos
    else if (status === 400) error.value = mensajes.emailInvalido
    else error.value = mensajes.sinConexion
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <main class="pagina">
    <img src="@/assets/logo.png" alt="Logo StimulApp" class="logo" />

    <div v-if="enviado" class="caja">
      <h1 ref="tituloEnviado" tabindex="-1">Mira tu correo</h1>
      <p class="texto">Si hay una cuenta con <strong class="correo">{{ email.trim() }}</strong>, te hemos enviado un mensaje.</p>
      <ol class="pasos">
        <li>Abre tu correo y busca el mensaje de StimulApp.</li>
        <li>Pulsa el botón <strong>Poner contraseña nueva</strong>. Funciona durante 1 hora.</li>
        <li>Si no lo ves, espera unos minutos y mira en la carpeta de <strong>spam</strong> o correo no deseado.</li>
      </ol>
      <button type="button" class="btn-principal" @click="enviado = false">No me ha llegado</button>
      <p class="registro-link"><RouterLink to="/login">Volver a iniciar sesión</RouterLink></p>
    </div>

    <form v-else class="caja" novalidate @submit.prevent="pedirEnlace">
      <h1>¿Has olvidado tu contraseña?</h1>
      <p class="texto">No pasa nada. Escribe tu correo y te enviaremos un enlace para poner una nueva.</p>

      <div class="campo">
        <label for="email">Correo electrónico</label>
        <input
          id="email"
          v-model="email"
          type="email"
          autocomplete="username"
          inputmode="email"
          placeholder="ejemplo@correo.com"
          :aria-invalid="Boolean(error)"
          aria-describedby="error-recuperar" />
      </div>

      <p v-if="error" id="error-recuperar" class="error" role="alert">⚠️ {{ error }}</p>

      <button type="submit" class="btn-principal" :disabled="enviando">
        {{ enviando ? 'Enviando…' : 'Enviar enlace' }}
      </button>
      <p class="registro-link"><RouterLink to="/login">Volver a iniciar sesión</RouterLink></p>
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

.correo {
  overflow-wrap: anywhere;
}

.pasos {
  padding-left: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

h1:focus {
  outline: none;
}
</style>
