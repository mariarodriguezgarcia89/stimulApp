<script setup>
// Vista de inicio de sesión
import { ref, nextTick } from 'vue'
import authService from '@/services/authService'
import { useAuthStore } from '@/stores/auth'
import { enviarPendientes } from '@/services/partidasPendientes'
import { useRouter, useRoute } from 'vue-router'
import fondoLogin from '@/assets/fondo-login.png'
import { mensajes } from '@/utils/mensajes.js'
import { useErroresCampo } from '@/composables/useErroresCampo'
import ErrorCampo from '@/components/ErrorCampo.vue'

const email = ref('')
const password = ref('')
const mostrarPassword = ref(false)
const recordar = ref(false)
const error = ref('')
const { errores, comprobar, corregir, atributos } = useErroresCampo()

const route = useRoute()
const exito = ref(
  route.query.registro === 'exitoso' ? '✅ ¡Cuenta creada correctamente! Ya puedes iniciar sesión con tu correo y contraseña.'
  : route.query.password === 'cambiada' ? '✅ Contraseña cambiada. Ya puedes entrar con la nueva.'
  : '')
const AVISOS_SESION = {
  caducada: 'Tu sesión ha caducado por seguridad. Vuelve a iniciar sesión: si tenías una partida sin guardar, se guardará automáticamente.',
  eliminada: 'Tu cuenta está cerrada y tus datos se borrarán en 30 días. Si cambias de idea antes, entra con tu correo y tu contraseña.',
  desactivada: 'Esta cuenta está desactivada y se ha cerrado la sesión. Si crees que es un error, contacta con tu cuidador.'
}
const avisoSesion = AVISOS_SESION[route.query.sesion] ?? ''

const authStore = useAuthStore()
const router = useRouter()

const enviando = ref(false)

// Día en que se borrará la cuenta, si la persona pidió eliminarla y aún puede recuperarla
const fechaBorrado = ref('')
const tituloBaja = ref(null)

function handleLogin(reactivar = false) {
  // Enter y clic a la vez, o un doble clic, harían dos peticiones
  if (enviando.value) return
  error.value = ''
  if (!comprobar({
    email: !email.value.trim() && mensajes.emailEntrarObligatorio,
    password: !password.value && mensajes.passwordEntrarObligatoria
  })) return
  enviando.value = true
  authService.login(email.value, password.value, { reactivar, recordar: recordar.value })
    .then(datos => {
      authStore.login(datos.token, datos.nombre, datos.foto_perfil, datos.falta_consentimiento, recordar.value)
      enviarPendientes()
      router.push('/menu')
    })
    .catch(err => {
      const status = err.response?.status
      if (err.response?.data?.codigo === 'CUENTA_EN_BAJA') {
        fechaBorrado.value = new Date(err.response.data.fecha_borrado).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
        nextTick(() => tituloBaja.value?.focus())
      } else if (status === 429) {
        // Demasiados intentos: el servidor explica cuánto esperar
        error.value = err.response.data?.error || mensajes.demasiadosIntentos
      } else if (status === 403) {
        error.value = 'Esta cuenta ha sido desactivada. Contacta con tu cuidador para recuperarla.'
      } else if (status === 400 || status === 401) {
        error.value = 'Correo o contraseña incorrectos. Por favor, inténtalo de nuevo.'
      } else {
        // Sin respuesta o fallo del servidor: no es culpa de la contraseña
        error.value = 'No se ha podido conectar con StimulApp. Comprueba tu conexión a internet e inténtalo de nuevo en unos minutos.'
      }
    })
    .finally(() => { enviando.value = false })
}
</script>

<template>
  <div class="login-page">
    <img src="@/assets/logo.png" alt="Logo StimulApp" class="logo" />

    <div class="ilustracion-wrapper" aria-hidden="true">
      <img :src="fondoLogin" alt="" class="ilustracion" />
    </div>

    <div v-if="fechaBorrado" class="caja">
      <h1 ref="tituloBaja" class="titulo-baja" tabindex="-1">¿Quieres recuperar tu cuenta?</h1>
      <p>Pediste eliminarla. El <strong>{{ fechaBorrado }}</strong> se borrarán todos tus datos.</p>
      <p>Si la recuperas, seguirás donde lo dejaste, con todas tus partidas.</p>

      <p v-if="error" class="error" role="alert">⚠️ {{ error }}</p>

      <button class="btn-principal" :disabled="enviando" @click="handleLogin(true)">
        {{ enviando ? 'Recuperando…' : 'Recuperar mi cuenta' }}
      </button>
      <button class="btn-volver" :disabled="enviando" @click="fechaBorrado = ''; error = ''">No, volver</button>
    </div>

    <div v-else class="caja" @input="corregir">
      <h1>Iniciar sesión</h1>
      <p class="bienvenida">Bienvenido/a a StimulApp</p>

      <p v-if="exito" class="exito">{{ exito }}</p>
      <p v-if="avisoSesion" class="aviso-sesion" role="status">{{ avisoSesion }}</p>

      <div class="campo">
        <label for="email">Correo electrónico</label>
        <input
          id="email"
          v-bind="atributos('email')"
          v-model="email"
          type="email"
          autocomplete="username"
          inputmode="email"
          placeholder="ejemplo@correo.com" />
        <ErrorCampo campo="email" :texto="errores.email" />
      </div>

      <div class="campo">
        <label for="password">Contraseña</label>
        <div class="password-wrapper">
          <input
            id="password"
            v-bind="atributos('password')"
            v-model="password"
            :type="mostrarPassword ? 'text' : 'password'"
            autocomplete="current-password"
            @keyup.enter="handleLogin()" />
          <button
            type="button"
            class="btn-mostrar"
            @click="mostrarPassword = !mostrarPassword"
            :aria-label="mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
            :aria-pressed="mostrarPassword">
            {{ mostrarPassword ? 'Ocultar' : 'Mostrar' }}
          </button>
        </div>
        <ErrorCampo campo="password" :texto="errores.password" />
        <small class="help-text">
          👆 Pulsa <strong>{{ mostrarPassword ? 'Ocultar' : 'Mostrar' }}</strong>
          para {{ mostrarPassword ? 'ocultar' : 'ver' }} lo que estás escribiendo
        </small>
      </div>

      <label class="casilla">
        <input v-model="recordar" type="checkbox" />
        <span><strong>Mantener la sesión iniciada</strong><br>No la marques si el dispositivo lo usa más gente.</span>
      </label>

      <div v-if="error" class="error" role="alert">
        <span>⚠️ {{ error }}</span>
        <button class="error-cerrar" @click="error = ''" aria-label="Cerrar mensaje de error">✕</button>
      </div>

      <button class="btn-principal" :disabled="enviando" @click="handleLogin()">
        {{ enviando ? 'Entrando…' : 'Iniciar sesión' }}
      </button>

      <p class="registro-link">
        <RouterLink to="/recuperar">¿Has olvidado tu contraseña?</RouterLink>
      </p>

      <p class="registro-link">
        ¿No tienes cuenta?
        <RouterLink to="/registro">Regístrate aquí</RouterLink>
      </p>

      <p class="registro-link"><RouterLink to="/cuidador/personas">Soy cuidador</RouterLink></p>

      <p class="registro-link"><RouterLink to="/privacidad">Política de privacidad</RouterLink></p>
    </div>
  </div>
</template>

<style scoped>
.titulo-baja:focus {
  outline: none;
}

/* ─── GRID PRINCIPAL ─── */
.login-page {
  position: relative;
  display: grid;
  min-height: 100vh; /* si la ventana es baja, la página crece en vez de cortar la caja */
  overflow: hidden;
  /* minmax(0, 1fr): columnas laterales iguales aunque el logo no quepa, para que la caja quede centrada */
  grid-template-columns: minmax(0, 1fr) min(520px, calc(100vw - 320px)) minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  grid-template-areas:
    "logo form ."
    "ilustracion form .";
}

/* ─── LOGO (fila 0, columna 0) ─── */
.logo {
  grid-area: logo;
  width: 180px;
  display: block;
  margin: 8px 0 -30px 8px;
}

/* ─── ILUSTRACIÓN (fila 2, columna izquierda) ─── */
.ilustracion-wrapper {
  grid-area: ilustracion;
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
  /* Crece con el hueco libre junto al contenido */
  --ancho-dibujo: clamp(120px, calc((50vw - 280px) * 1.2), 580px);
  margin-right: calc(var(--ancho-dibujo) * -0.15);
  pointer-events: none;
}

.ilustracion {
  width: var(--ancho-dibujo);
  flex-shrink: 0;
  height: auto;
  display: block;
}

/* ─── FORMULARIO (fila 2, columna central) ─── */
.caja {
  grid-area: form;
  align-self: center;
  justify-self: center;
  width: 100%;
  margin: 0 0 40px;
}

/* ─── MENSAJES ─── */
.exito {
  color: var(--color-exito);
  font-size: 1rem;
  font-weight: bold;
  background-color: var(--color-exito-fondo);
  border: 1px solid var(--color-exito);
  border-radius: 8px;
  padding: 10px;
  width: 100%;
  text-align: center;
}

.error {
  position: relative;
  padding-right: 28px;
}

.error-cerrar {
  position: absolute;
  top: 6px;
  right: 8px;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  color: inherit;
  padding: 0;
  line-height: 1;
}

/* Ventana estrecha y alta (tablet en vertical): el hueco está debajo de la caja, no al lado */
@media (min-width: 769px) and (max-width: 1100px) {
  .ilustracion-wrapper {
    --ancho-dibujo: clamp(120px, max(calc((50vw - 280px) * 1.2), calc((50vh - 19rem) * 1.5)), 420px);
    position: absolute; /* fuera de la rejilla: si no, ensancha su columna y descentra la caja */
    left: 0;
    bottom: 0;
    margin-right: 0;
  }
}

/* ─── MÓVIL ─── */
@media (max-width: 768px) {
  .login-page {
    overflow: visible;
    grid-template-columns: 1fr;
    grid-template-rows: auto auto auto;
    grid-template-areas:
      "logo"
      "ilustracion"
      "form";
  }

  .logo {
    width: 180px;
    margin: 16px auto 8px;
  }

  .ilustracion-wrapper {
    justify-content: flex-start;
    align-items: flex-end;
    margin-right: 0;
    padding: 0 0 0 12px;
    height: 120px;
  }

  .ilustracion {
    width: 200px;
  }

  .caja {
    margin: 0 0 24px;
  }

  .registro-link {
    text-align: center;
  }

  .registro-link a {
    display: block;
  }
}
</style>
