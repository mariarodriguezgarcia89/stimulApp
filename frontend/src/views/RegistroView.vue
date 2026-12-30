<script setup>
// Vista de registro en 4 pasos: nombre, correo/fecha, contraseña y datos del cuidador
import { ref, computed, watch } from 'vue'
import authService from '@/services/authService'
import { useRouter } from 'vue-router'
import { mensajes, MIN_PASSWORD } from '@/utils/mensajes.js'
import { VERSION_PRIVACIDAD } from '@/utils/privacidad.js'
import { MESES, aniosNacimiento, diasDelMes, fechaNacimientoValida, formatearFecha } from '@/utils/fechas.js'
import { useErroresCampo } from '@/composables/useErroresCampo'
import ErrorCampo from '@/components/ErrorCampo.vue'
import fondoRegistro from '@/assets/fondo-registro.png'

const router = useRouter()
const pasoActual = ref(1)

const nombre = ref('')
const apellidos = ref('')
const email = ref('')
const password = ref('')
const confirmarPassword = ref('')
const nombreCuidador = ref('')
const emailCuidador = ref('')
const autorizaCuidador = ref(false)
const aceptaPrivacidad = ref(false)
const mostrarPassword = ref(false)
const mostrarConfirmar = ref(false)
const errorGeneral = ref('')
const { errores, comprobar, corregir, atributos } = useErroresCampo()
const enviando = ref(false)

const dia = ref('')
const mes = ref('')
const anio = ref('')

const meses = MESES
const anios = aniosNacimiento()
// Solo se ofrecen los días que tiene el mes elegido (no hay 31 de abril ni 30 de febrero)
const dias = computed(() => Array.from({ length: diasDelMes(mes.value, anio.value) }, (_, i) => i + 1))
watch(dias, lista => { if (dia.value > lista.length) dia.value = '' })

const EMAIL_VALIDO = /\S+@\S+\.\S+/

const validarPaso1 = () => comprobar({
  nombre: !nombre.value.trim() && mensajes.nombreObligatorio,
  apellidos: !apellidos.value.trim() && mensajes.apellidosObligatorios
})

const validarPaso2 = () => comprobar({
  email: !email.value.trim() ? mensajes.emailObligatorio : !EMAIL_VALIDO.test(email.value) && mensajes.emailInvalido,
  fecha: !dia.value || !mes.value || !anio.value ? mensajes.fechaNacimientoObligatoria
    : !fechaNacimientoValida(dia.value, mes.value, anio.value) && mensajes.fechaNacimientoInvalida
})

function validarPaso3() {
  if (!password.value) return comprobar({ password: mensajes.passwordObligatoria })
  if (password.value.length < MIN_PASSWORD) return comprobar({ password: mensajes.passwordMinima })
  return comprobar({
    confirmarPassword: !confirmarPassword.value ? mensajes.confirmarPasswordObligatoria
      : password.value !== confirmarPassword.value && mensajes.passwordsNoCoinciden
  })
}

function validarPaso4() {
  const correo = emailCuidador.value.trim()
  return comprobar({
    emailCuidador: correo ? !EMAIL_VALIDO.test(correo) && mensajes.emailCuidadorInvalido
      : nombreCuidador.value.trim() && mensajes.emailCuidadorObligatorio,
    autorizaCuidador: correo && !autorizaCuidador.value && mensajes.permisoCuidador,
    aceptaPrivacidad: !aceptaPrivacidad.value && mensajes.privacidadObligatoria
  })
}

async function siguientePaso() {
  if (enviando.value) return
  errorGeneral.value = ''
  if (pasoActual.value === 1 && !validarPaso1()) return
  if (pasoActual.value === 2) {
    if (!validarPaso2()) return
    enviando.value = true
    try {
      const existe = await authService.checkEmail(email.value)
      if (existe) {
        comprobar({ email: mensajes.emailRegistrado })
        return
      }
    } catch (err) {
      // 429 = demasiadas comprobaciones: se muestra el aviso del servidor
      errorGeneral.value = err.response?.status === 429
        ? (err.response.data?.error || mensajes.demasiadosIntentos)
        : mensajes.errorRegistro
      return
    } finally {
      enviando.value = false
    }
  }
  if (pasoActual.value === 3 && !validarPaso3()) return
  pasoActual.value++
}

function anteriorPaso() {
  comprobar({})
  errorGeneral.value = ''
  pasoActual.value--
}

function handleRegistro() {
  // Un doble clic en "Crear cuenta" mandaría dos registros
  if (enviando.value) return
  errorGeneral.value = ''
  if (!validarPaso4()) return

  enviando.value = true
  const fechaFormateada = formatearFecha(dia.value, mes.value, anio.value)

  authService.registro({
    nombre: nombre.value,
    apellidos: apellidos.value,
    email: email.value,
    password: password.value,
    fecha_nacimiento: fechaFormateada,
    nombre_cuidador: nombreCuidador.value,
    email_cuidador: emailCuidador.value,
    autoriza_cuidador: autorizaCuidador.value,
    privacidad_version: VERSION_PRIVACIDAD
  })
  .then(() => {
    router.push('/login?registro=exitoso')
  })
  .catch((err) => {
    const errorMsg = err.response?.data?.error || mensajes.errorRegistro
    if (errorMsg.includes('registrado')) {
      pasoActual.value = 2
      comprobar({ email: mensajes.emailRegistrado })
    } else {
      errorGeneral.value = errorMsg
    }
  })
  .finally(() => { enviando.value = false })
}
</script>

<template>
  <div class="registro-page">
    <img src="@/assets/logo.png" alt="Logo StimulApp" class="logo" />

    <div class="ilustracion-wrapper" aria-hidden="true">
      <img :src="fondoRegistro" alt="" class="ilustracion" />
    </div>

    <div class="caja" @input="corregir">

      <!-- Indicador de pasos -->
      <div class="pasos-indicador" aria-label="Progreso del formulario">
        <div v-for="n in 4" :key="n" class="paso-item">
          <div class="paso-circulo" :class="{ activo: pasoActual === n, completado: pasoActual > n }">
            {{ n }}
          </div>
        </div>
      </div>

      <h1>Crear cuenta</h1>

      <!-- ── PASO 1: Nombre y apellidos ── -->
      <template v-if="pasoActual === 1">
        <p class="bienvenida">¿Cómo te llamas?</p>

        <div class="campo">
          <label for="nombre">Nombre</label>
          <input id="nombre" v-bind="atributos('nombre')" v-model="nombre" type="text" autocomplete="given-name"
            placeholder="Tu nombre" @keyup.enter="siguientePaso" />
          <ErrorCampo campo="nombre" :texto="errores.nombre" />
        </div>

        <div class="campo">
          <label for="apellidos">Apellidos</label>
          <input id="apellidos" v-bind="atributos('apellidos')" v-model="apellidos" type="text" autocomplete="family-name"
            placeholder="Tus apellidos" @keyup.enter="siguientePaso" />
          <ErrorCampo campo="apellidos" :texto="errores.apellidos" />
        </div>

        <div v-if="errorGeneral" class="error error-registro" role="alert">
          <span>⚠️ {{ errorGeneral }}</span>
          <button class="error-cerrar" @click="errorGeneral = ''" aria-label="Cerrar mensaje de error">✕</button>
        </div>

        <div class="nav-pasos">
          <span></span>
          <button class="btn-principal" :disabled="enviando" @click="siguientePaso">Siguiente →</button>
        </div>

      </template>

      <!-- ── PASO 2: Correo y fecha ── -->
      <template v-else-if="pasoActual === 2">
        <p class="bienvenida">¿Cuál es tu correo y tu fecha de nacimiento?</p>

        <div class="campo">
          <label for="email">Correo electrónico</label>
          <input id="email" v-bind="atributos('email')" v-model="email" type="email" autocomplete="email"
            inputmode="email" placeholder="ejemplo@correo.com" @keyup.enter="siguientePaso" />
          <ErrorCampo campo="email" :texto="errores.email" />
        </div>

        <div class="campo" role="group" aria-labelledby="etiqueta-fecha" data-campo="fecha">
          <span id="etiqueta-fecha" class="etiqueta-fecha">Fecha de nacimiento</span>
          <div class="fecha-selector-grid">
            <select v-model="dia" v-bind="atributos('fecha')" class="select-grande" aria-label="Día">
              <option value="" disabled>Día</option>
              <option v-for="d in dias" :key="d" :value="d">{{ d }}</option>
            </select>
            <select v-model="mes" v-bind="atributos('fecha')" class="select-grande" aria-label="Mes">
              <option value="" disabled>Mes</option>
              <option v-for="(m, index) in meses" :key="m" :value="index + 1">{{ m }}</option>
            </select>
            <select v-model="anio" v-bind="atributos('fecha')" class="select-grande" aria-label="Año">
              <option value="" disabled>Año</option>
              <option v-for="a in anios" :key="a" :value="a">{{ a }}</option>
            </select>
          </div>
          <ErrorCampo campo="fecha" :texto="errores.fecha" />
        </div>

        <div v-if="errorGeneral" class="error error-registro" role="alert">
          <span>⚠️ {{ errorGeneral }}</span>
          <button class="error-cerrar" @click="errorGeneral = ''" aria-label="Cerrar mensaje de error">✕</button>
        </div>

        <div class="nav-pasos">
          <button class="btn-secundario" @click="anteriorPaso">← Atrás</button>
          <button class="btn-principal" :disabled="enviando" @click="siguientePaso">Siguiente →</button>
        </div>
      </template>

      <!-- ── PASO 3: Contraseña ── -->
      <template v-else-if="pasoActual === 3">
        <p class="bienvenida">Elige una contraseña segura</p>

        <div class="campo">
          <label for="password">Contraseña</label>
          <div class="password-wrapper">
            <input id="password" v-bind="atributos('password')" v-model="password"
              :type="mostrarPassword ? 'text' : 'password'"
              autocomplete="new-password" @keyup.enter="siguientePaso" />
            <button type="button" class="btn-mostrar"
              @click="mostrarPassword = !mostrarPassword"
              :aria-label="mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
              :aria-pressed="mostrarPassword">
              {{ mostrarPassword ? 'Ocultar' : 'Mostrar' }}
            </button>
          </div>
          <ErrorCampo campo="password" :texto="errores.password" />
          <small class="help-text">👆 Pulsa <strong>{{ mostrarPassword ? 'Ocultar' : 'Mostrar' }}</strong> para {{ mostrarPassword ? 'ocultar' : 'ver' }} lo que estás escribiendo</small>
        </div>

        <div class="campo">
          <label for="confirmarPassword">Confirmar contraseña</label>
          <div class="password-wrapper">
            <input id="confirmarPassword" v-bind="atributos('confirmarPassword')" v-model="confirmarPassword"
              :type="mostrarConfirmar ? 'text' : 'password'"
              autocomplete="new-password" @keyup.enter="siguientePaso" />
            <button type="button" class="btn-mostrar"
              @click="mostrarConfirmar = !mostrarConfirmar"
              :aria-label="mostrarConfirmar ? 'Ocultar contraseña' : 'Mostrar contraseña'"
              :aria-pressed="mostrarConfirmar">
              {{ mostrarConfirmar ? 'Ocultar' : 'Mostrar' }}
            </button>
          </div>
          <ErrorCampo campo="confirmarPassword" :texto="errores.confirmarPassword" />
          <small class="help-text">👆 Pulsa <strong>{{ mostrarConfirmar ? 'Ocultar' : 'Mostrar' }}</strong> para {{ mostrarConfirmar ? 'ocultar' : 'ver' }} lo que estás escribiendo</small>
        </div>

        <div v-if="errorGeneral" class="error error-registro" role="alert">
          <span>⚠️ {{ errorGeneral }}</span>
          <button class="error-cerrar" @click="errorGeneral = ''" aria-label="Cerrar mensaje de error">✕</button>
        </div>

        <div class="nav-pasos">
          <button class="btn-secundario" @click="anteriorPaso">← Atrás</button>
          <button class="btn-principal" :disabled="enviando" @click="siguientePaso">Siguiente →</button>
        </div>
      </template>

      <!-- ── PASO 4: Datos del cuidador ── -->
      <template v-else>
        <p class="bienvenida">Datos de tu cuidador <span class="opcional">(opcional)</span></p>

        <div class="campo">
          <label for="nombreCuidador">Nombre del cuidador</label>
          <input id="nombreCuidador" v-model="nombreCuidador" type="text"
            autocomplete="off" placeholder="Nombre de tu cuidador o familiar" />
        </div>

        <div class="campo">
          <label for="emailCuidador">Correo del cuidador</label>
          <input id="emailCuidador" v-bind="atributos('emailCuidador')" v-model="emailCuidador" type="email"
            autocomplete="off" inputmode="email" placeholder="correo@cuidador.com" />
          <ErrorCampo campo="emailCuidador" :texto="errores.emailCuidador" />
        </div>

        <label v-if="emailCuidador.trim()" class="casilla">
          <input id="autorizaCuidador" v-bind="atributos('autorizaCuidador')" v-model="autorizaCuidador" type="checkbox" />
          <span>Permito que StimulApp envíe a mi cuidador un informe mensual y avisos de mis resultados. Antes le preguntaremos si quiere recibirlos.</span>
        </label>
        <ErrorCampo v-if="emailCuidador.trim()" campo="autorizaCuidador" :texto="errores.autorizaCuidador" />

        <label class="casilla casilla-privacidad">
          <input id="aceptaPrivacidad" v-bind="atributos('aceptaPrivacidad')" v-model="aceptaPrivacidad" type="checkbox" />
          <!-- En otra pestaña: aquí se perdería lo que ya ha escrito -->
          <span>He leído la <a href="/privacidad" target="_blank" rel="noopener">política de privacidad</a> y acepto que StimulApp guarde mis datos y los resultados de mis partidas.</span>
        </label>
        <ErrorCampo campo="aceptaPrivacidad" :texto="errores.aceptaPrivacidad" />

        <div v-if="errorGeneral" class="error error-registro" role="alert">
          <span>⚠️ {{ errorGeneral }}</span>
          <button class="error-cerrar" @click="errorGeneral = ''" aria-label="Cerrar mensaje de error">✕</button>
        </div>

        <div class="nav-pasos">
          <button class="btn-secundario" @click="anteriorPaso">← Atrás</button>
          <button class="btn-principal" :disabled="enviando" @click="handleRegistro">
            {{ enviando ? 'Creando cuenta…' : 'Crear cuenta' }}
          </button>
        </div>
      </template>

      <p class="registro-link">
        ¿Ya tienes cuenta?
        <RouterLink to="/login">Inicia sesión aquí</RouterLink>
      </p>

    </div>
  </div>
</template>

<style scoped>
/* ─── CONTENEDOR PRINCIPAL ─── */
.registro-page {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  overflow-x: hidden;
}

/* ─── LOGO (esquina superior izquierda) ─── */
.logo {
  position: absolute;
  top: 8px;
  left: 8px;
  width: 180px;
  display: block;
  z-index: 1;
}

/* ─── ILUSTRACIÓN (pegada al borde izquierdo del formulario) ─── */
.ilustracion-wrapper {
  position: absolute;
  bottom: 0;
  left: 0;
  /* Crece con el hueco libre junto al contenido */
  --ancho-dibujo: clamp(120px, calc((50vw - 270px) * 1.4), 580px);
  right: calc(50% + 246px - var(--ancho-dibujo) * 0.137);
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
  pointer-events: none;
  z-index: 1;
}

.ilustracion {
  width: var(--ancho-dibujo);
  flex-shrink: 0;
  height: auto;
  display: block;
}

/* ─── CAJA (centrada en el viewport) ─── */
.caja {
  position: relative;
  z-index: 2;
  width: 90%;
  max-width: 480px;
  padding: 20px 32px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* Anular márgenes de bloque para que solo mande el gap del flex */
.caja h1 { margin: 0; }
.caja p  { margin: 0; }

input,
select {
  padding: 10px 14px !important;
}

/* ─── INDICADOR DE PASOS ─── */
.pasos-indicador {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  gap: 24px;
  margin-bottom: 10px;
}

.paso-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}

.paso-circulo {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid var(--color-borde);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 0.8125rem;
  color: var(--color-texto);
  background: var(--color-caja);
  transition: all 0.2s ease;
}

.paso-circulo.activo {
  background: var(--color-principal);
  border-color: var(--color-principal);
  color: var(--color-sobre-principal);
}

.paso-circulo.completado {
  background: var(--color-principal);
  border-color: var(--color-principal);
  color: var(--color-sobre-principal);
  opacity: 0.6;
}


/* ─── NAVEGACIÓN ENTRE PASOS ─── */
.nav-pasos {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
  gap: 10px;
}

.nav-pasos .btn-principal {
  margin-top: 0;
  flex: 1;
}

.btn-secundario {
  flex: 1;
  padding: 10px;
  border-radius: 10px;
  border: 2px solid var(--color-principal);
  background: transparent;
  color: var(--color-principal);
  font-size: 1rem;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-secundario:hover {
  background: var(--color-principal);
  color: var(--color-sobre-principal);
}

[data-theme="dark"] .btn-secundario {
  color: var(--color-texto);
  border-color: var(--color-texto);
}

.casilla-privacidad {
  border-top: 1px solid var(--color-borde);
  padding-top: 14px;
}

/* ─── ERRORES ─── */
.error-registro {
  position: relative;
  text-align: left;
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

/* ─── OPCIONAL ─── */
.opcional {
  font-size: 1rem;
  font-weight: 400;
  color: var(--color-texto);
  opacity: 0.7;
}

/* Ventana estrecha y alta (tablet en vertical): el hueco está debajo de la caja, no al lado */
@media (min-width: 769px) and (max-width: 1100px) {
  .ilustracion-wrapper {
    --ancho-dibujo: clamp(120px, max(calc((50vw - 256px) * 1.15), calc((50vh - 19rem) * 1.5)), 420px);
    right: auto;
    justify-content: flex-start;
  }
}

/* ─── MÓVIL ─── */
@media (max-width: 768px) {
  .registro-page {
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    height: auto;
    min-height: 100vh;
    overflow: visible;
    padding: 20px 16px 32px;
  }

  .logo {
    position: relative;
    top: auto;
    left: auto;
    width: 140px;
    margin: 0 auto 2.5rem; /* deja sitio a los botones de modo y zoom */
    display: block;
  }

  .ilustracion-wrapper {
    display: none;
  }

  .caja {
    width: 100%;
    max-width: none;
    padding: 24px 20px;
    margin-bottom: 0;
  }
}
</style>
