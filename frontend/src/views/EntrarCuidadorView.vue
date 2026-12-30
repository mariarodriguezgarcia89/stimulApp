<script setup>
// Entrada del cuidador: pide un enlace con su correo o usa su contraseña, si la ha creado. Desde el enlace
// entra y, si quiere, crea o cambia la contraseña.
// Entrar exige pulsar un botón: un filtro de correo que visite el enlace no lo gasta. Se le trata de usted
import { ref, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import cuidadorService from '@/services/cuidadorService'
import { MIN_PASSWORD } from '@/utils/mensajes.js'

const router = useRouter()
const token = ref(useRoute().hash.slice(1))
const email = ref('')
const password = ref('')
const mostrar = ref(false)
// Entra con contraseña (sin enlace) o quiere ponerla (con enlace)
const conPassword = ref(false)
const problema = ref('')
const enviando = ref(false)
const enviado = ref(false)
const tituloEnviado = ref(null)

const SIN_CONEXION = 'No se ha podido conectar con StimulApp. Compruebe su conexión a internet e inténtelo de nuevo en unos minutos.'

async function intentar(accion) {
  if (enviando.value) return
  enviando.value = true
  problema.value = ''
  try {
    await accion()
  } catch (err) {
    problema.value = err.response?.data?.error || SIN_CONEXION
    // Con el enlace gastado o caducado, pasa a pedir otro
    if (err.response?.data?.codigo === 'ENLACE_NO_VALIDO') {
      token.value = ''
      cambiarModo(false)
      problema.value += ' Escriba su correo y le enviaremos otro.'
    }
  } finally {
    enviando.value = false
  }
}

function cambiarModo(valor) {
  conPassword.value = valor
  password.value = ''
  mostrar.value = false
}

const entrar = () => intentar(async () => {
  if (token.value) await cuidadorService.entrar(token.value, conPassword.value ? password.value : undefined)
  else await cuidadorService.entrarConPassword(email.value, password.value)
  await router.replace({ name: 'PersonasCuidador' })
})

const pedirEnlace = () => intentar(async () => {
  await cuidadorService.pedirEnlace(email.value)
  enviado.value = true
  // La pantalla cambia: el foco pasa al título para que el lector lo anuncie
  await nextTick()
  tituloEnviado.value?.focus()
})
</script>

<template>
  <main class="pagina">
    <img src="@/assets/logo.png" alt="Logo StimulApp" class="logo" />

    <form v-if="token" class="caja" novalidate @submit.prevent="entrar">
      <h1>Entrada para cuidadores</h1>
      <p>Este dispositivo le recordará mientras entre al menos una vez cada 30 días. Si lo usa más gente, pulse <strong>Salir</strong> cuando termine.</p>

      <template v-if="conPassword">
        <div class="campo">
          <label for="password">Su contraseña nueva</label>
          <input
            id="password"
            v-model="password"
            :type="mostrar ? 'text' : 'password'"
            autocomplete="new-password"
            :aria-invalid="Boolean(problema)"
            aria-describedby="ayuda-password error-entrar" />
          <small id="ayuda-password" class="help-text">Al menos {{ MIN_PASSWORD }} caracteres. Si la olvida, podrá pedir otro enlace.</small>
        </div>
        <label class="casilla"><input v-model="mostrar" type="checkbox" /> Ver lo que escribo</label>
      </template>

      <p v-if="problema" id="error-entrar" class="error" role="alert">⚠️ {{ problema }}</p>
      <button type="submit" class="btn-principal" :disabled="enviando">
        {{ enviando ? 'Entrando…' : conPassword ? 'Guardar y entrar' : 'Entrar' }}
      </button>

      <template v-if="!conPassword">
        <p>¿Va a entrar a menudo o desde varios dispositivos? Con una contraseña no tendrá que esperar al correo.</p>
        <button type="button" class="btn-volver" @click="cambiarModo(true)">Crear o cambiar mi contraseña</button>
      </template>
      <button v-else type="button" class="btn-volver" @click="cambiarModo(false)">Ahora no</button>
    </form>

    <div v-else-if="enviado" class="caja">
      <h1 ref="tituloEnviado" tabindex="-1">Mire su correo</h1>
      <p>Si alguien comparte sus resultados con <strong class="correo">{{ email.trim() }}</strong>, le hemos enviado un mensaje.</p>
      <ol class="pasos">
        <li>Abra su correo y busque el mensaje de StimulApp.</li>
        <li>Pulse el botón <strong>Entrar</strong>. Funciona durante 15 minutos.</li>
        <li>Si no lo ve, espere unos minutos y mire en la carpeta de <strong>spam</strong> o correo no deseado.</li>
      </ol>
      <p>¿No llega nada? La persona a la que cuida tiene que darle permiso en su perfil, y usted tiene que haber aceptado sus correos.</p>
      <button type="button" class="btn-volver" @click="enviado = false">Volver a intentarlo</button>
    </div>

    <form v-else class="caja" novalidate @submit.prevent="conPassword ? entrar() : pedirEnlace()">
      <h1>Entrada para cuidadores</h1>
      <p v-if="conPassword">Escriba su correo y su contraseña.</p>
      <p v-else>Vea cómo le va a la persona a la que cuida. Escriba su correo y le enviaremos un enlace para entrar. Solo tendrá que hacerlo la primera vez en este dispositivo.</p>
      <div class="campo">
        <label for="email">Su correo electrónico</label>
        <input
          id="email"
          v-model="email"
          type="email"
          autocomplete="username"
          inputmode="email"
          placeholder="ejemplo@correo.com"
          :aria-invalid="Boolean(problema)"
          aria-describedby="error-entrar" />
      </div>
      <template v-if="conPassword">
        <div class="campo">
          <label for="password">Su contraseña</label>
          <input
            id="password"
            v-model="password"
            :type="mostrar ? 'text' : 'password'"
            autocomplete="current-password"
            :aria-invalid="Boolean(problema)"
            aria-describedby="error-entrar" />
        </div>
        <label class="casilla"><input v-model="mostrar" type="checkbox" /> Ver lo que escribo</label>
      </template>
      <p v-if="problema" id="error-entrar" class="error" role="alert">⚠️ {{ problema }}</p>
      <button type="submit" class="btn-principal" :disabled="enviando">
        {{ enviando ? 'Un momento…' : conPassword ? 'Entrar' : 'Enviar enlace' }}
      </button>
      <button type="button" class="btn-volver" @click="problema = ''; cambiarModo(!conPassword)">
        {{ conPassword ? 'No tengo contraseña o la he olvidado' : 'Entrar con contraseña' }}
      </button>
      <p class="registro-link">¿Quiere llevarle la aplicación a otra persona? <RouterLink to="/cuidador/registro">Regístrese</RouterLink></p>
      <p class="registro-link"><RouterLink to="/login">Volver a iniciar sesión</RouterLink></p>
      <p class="registro-link"><RouterLink to="/privacidad">Política de privacidad</RouterLink></p>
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

.logo { width: 180px; }

.caja p { margin: 0; }

.correo { overflow-wrap: anywhere; }

.pasos {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-left: 1.5rem;
}

h1:focus { outline: none; }
</style>
