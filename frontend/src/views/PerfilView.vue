<script setup>
// Vista de perfil: editar datos personales, contraseña y datos del cuidador
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { cerrarSesion } from '@/services/sesionRecordada'
import usuarioService from '@/services/usuarioService'
import { mensajes, MIN_PASSWORD } from '@/utils/mensajes.js'
import { MESES, aniosNacimiento, diasDelMes, fechaNacimientoValida, formatearFecha } from '@/utils/fechas.js'
import { useErroresCampo } from '@/composables/useErroresCampo'
import ErrorCampo from '@/components/ErrorCampo.vue'
import avatarDefault from '@/assets/avatar-default.jpg'
import fondoPerfil from '@/assets/fondo-perfil.png'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import ModalBienvenida from '@/components/modals/ModalBienvenida.vue'
import ModalEliminarCuenta from '@/components/modals/ModalEliminarCuenta.vue'

const router = useRouter()
const authStore = useAuthStore()

const nombre = ref('')
const apellidos = ref('')
const fotoPerfil = ref('')
const email = ref('')
const nombreCuidador = ref('')
const emailCuidador = ref('')
// Lo último guardado del cuidador, para saber si ha cambiado, y lo que ha respondido
const cuidadorGuardado = ref({ nombre: '', email: '' })
const cuidadorEstado = ref('sin_cuidador')
const puedeReenviar = ref(false)
const autorizaCuidador = ref(false)
// Permiso aparte para que vea los resultados en la aplicación
const permitePanel = ref(false)
const panelGuardado = ref(false)
const recibeInforme = ref(true)
const recibeRecordatorio = ref(true)
const passwordActual = ref('')
const nuevaPassword = ref('')
const confirmarPassword = ref('')
const mostrarActual = ref(false)
const mostrarPassword = ref(false)
const mostrarConfirmar = ref(false)
const errorGeneral = ref('')
const { errores, comprobar, corregir, atributos } = useErroresCampo()
const exito = ref('')
const guardando = ref(false)
const eliminando = ref(false)

const dia = ref('')
const mes = ref('')
const anio = ref('')

const meses = MESES
const anios = aniosNacimiento()
// Solo se ofrecen los días que tiene el mes elegido (no hay 31 de abril ni 30 de febrero)
const dias = computed(() => Array.from({ length: diasDelMes(mes.value, anio.value) }, (_, i) => i + 1))
watch(dias, lista => { if (dia.value > lista.length) dia.value = '' })

const tabActiva = ref('datos')

onMounted(() => {
  if (!authStore.token) { router.push('/login'); return }
  usuarioService.obtenerPerfil()
    .then(datos => {
      nombre.value = datos.nombre
      apellidos.value = datos.apellidos
      fotoPerfil.value = datos.foto_perfil
      email.value = datos.email
      nombreCuidador.value = datos.nombre_cuidador || ''
      emailCuidador.value = datos.email_cuidador || ''
      recibeInforme.value = datos.recibe_informe
      recibeRecordatorio.value = datos.recibe_recordatorio
      actualizarCuidador(datos)
      if (datos.fecha_nacimiento) {
        const fecha = datos.fecha_nacimiento.substring(0, 10).split('-')
        anio.value = parseInt(fecha[0])
        mes.value = parseInt(fecha[1])
        dia.value = parseInt(fecha[2])
      }
    })
    .catch(err => {
      // El 401 ya lo gestiona el interceptor de api.js (cierra sesión y explica el motivo)
      if (err.response?.status === 401) return
      errorGeneral.value = mensajes.errorServidor
    })
})

const ESTADOS_CUIDADOR = {
  sin_autorizar: '⏸️ Tu cuidador no recibe nada todavía: falta tu permiso.',
  pendiente: '⏳ Hemos escrito a tu cuidador. Hasta que acepte, no recibirá ningún resultado.',
  aceptado: '✅ Tu cuidador ha aceptado y recibe tus informes y avisos.',
  rechazado: 'Tu cuidador ha preferido no recibir correos.'
}

function actualizarCuidador({ cuidador_estado, cuidador_puede_reenviar, cuidador_permite_panel }) {
  cuidadorGuardado.value = { nombre: nombreCuidador.value.trim(), email: emailCuidador.value.trim() }
  cuidadorEstado.value = cuidador_estado
  puedeReenviar.value = cuidador_puede_reenviar
  permitePanel.value = panelGuardado.value = cuidador_permite_panel
  autorizaCuidador.value = false
}

const emailCuidadorCambiado = computed(() =>
  emailCuidador.value.trim().toLowerCase() !== cuidadorGuardado.value.email.toLowerCase())
// El permiso para ver los resultados es de un cuidador concreto: con otro correo hay que darlo de nuevo
watch(emailCuidadorCambiado, cambiado => { permitePanel.value = !cambiado && panelGuardado.value })
// Hace falta permiso para escribir a un cuidador nuevo o a uno anterior a los consentimientos
const pidePermiso = computed(() => Boolean(emailCuidador.value.trim())
  && (emailCuidadorCambiado.value || cuidadorEstado.value === 'sin_autorizar'))

async function reenviarInvitacion() {
  errorGeneral.value = ''
  exito.value = ''
  try {
    actualizarCuidador(await usuarioService.reenviarInvitacion())
    exito.value = '✅ Hemos vuelto a escribir a tu cuidador.'
  } catch (err) {
    errorGeneral.value = err.response?.data?.error || mensajes.errorServidor
  }
}

function quitarCuidador() {
  nombreCuidador.value = ''
  emailCuidador.value = ''
  handleGuardar()
}

// Pestaña en la que está cada campo que puede fallar
const PESTANA = {
  nombre: 'datos', apellidos: 'datos', fecha: 'datos',
  passwordActual: 'password', nuevaPassword: 'password', confirmarPassword: 'password',
  emailCuidador: 'cuidador', autorizaCuidador: 'cuidador'
}
const conErrores = pestana => Object.keys(errores.value).some(campo => PESTANA[campo] === pestana)

// Señala los campos que fallan y abre la pestaña del primero, que podría estar oculta
function senalar(fallos) {
  const primero = Object.keys(fallos).find(campo => fallos[campo])
  if (primero) tabActiva.value = PESTANA[primero]
  return comprobar(fallos)
}

function validar() {
  const cambiaPassword = nuevaPassword.value || confirmarPassword.value
  const correo = emailCuidador.value.trim()
  return senalar({
    nombre: !nombre.value.trim() && mensajes.nombreObligatorio,
    apellidos: !apellidos.value.trim() && mensajes.apellidosObligatorios,
    fecha: !fechaNacimientoValida(dia.value, mes.value, anio.value) && mensajes.fechaNacimientoInvalida,
    passwordActual: cambiaPassword && !passwordActual.value && mensajes.passwordActualObligatoria,
    nuevaPassword: cambiaPassword && nuevaPassword.value.length < MIN_PASSWORD && mensajes.passwordMinima,
    confirmarPassword: nuevaPassword.value.length >= MIN_PASSWORD && nuevaPassword.value !== confirmarPassword.value && mensajes.passwordsNoCoinciden,
    emailCuidador: correo ? !/\S+@\S+\.\S+/.test(correo) && mensajes.emailCuidadorInvalido
      : nombreCuidador.value.trim() && mensajes.emailCuidadorObligatorio,
    // Quien ya tenía cuidador sin permiso puede guardar lo demás; solo se le exige si cambia el correo
    autorizaCuidador: emailCuidadorCambiado.value && pidePermiso.value && !autorizaCuidador.value && mensajes.permisoCuidador
  })
}

async function handleGuardar() {
  if (guardando.value) return
  errorGeneral.value = ''
  exito.value = ''
  if (!validar()) return

  const fechaFormateada = formatearFecha(dia.value, mes.value, anio.value)

  const datos = {
    nombre: nombre.value,
    apellidos: apellidos.value,
    fecha_nacimiento: fechaFormateada,
    recibe_informe: recibeInforme.value,
    recibe_recordatorio: recibeRecordatorio.value
  }
  if (nuevaPassword.value) {
    datos.password = nuevaPassword.value
    datos.password_actual = passwordActual.value
  }

  guardando.value = true
  try {
    await usuarioService.actualizarPerfil(datos)
    authStore.nombre = nombre.value
    localStorage.setItem('nombre', nombre.value)
    passwordActual.value = ''
    nuevaPassword.value = ''
    confirmarPassword.value = ''

    const cuidadorCambiado = emailCuidadorCambiado.value || autorizaCuidador.value
      || permitePanel.value !== panelGuardado.value
      || nombreCuidador.value.trim() !== cuidadorGuardado.value.nombre
    if (cuidadorCambiado && !(cuidadorEstado.value === 'sin_autorizar' && pidePermiso.value && !autorizaCuidador.value)) {
      actualizarCuidador(await usuarioService.guardarCuidador({
        nombre: nombreCuidador.value,
        email: emailCuidador.value,
        autoriza: autorizaCuidador.value,
        permite_panel: permitePanel.value
      }))
    }
    exito.value = mensajes.exitoActualizarPerfil
  } catch (err) {
    const mensaje = err.response?.data?.error || mensajes.errorActualizarPerfil
    if (mensaje.includes('contraseña actual')) senalar({ passwordActual: mensajes.passwordActualIncorrecta })
    else errorGeneral.value = mensaje
  } finally {
    guardando.value = false
  }
}

function salir() {
  cerrarSesion()
  router.push('/login')
}

const descargando = ref(false)

async function descargarDatos(formato) {
  if (descargando.value) return
  descargando.value = true
  errorGeneral.value = ''
  exito.value = ''
  try {
    await usuarioService.descargarDatos(formato)
    exito.value = '✅ Tus datos se han descargado. Búscalos en la carpeta de descargas.'
  } catch (err) {
    if (err.response?.status !== 401) errorGeneral.value = 'No se han podido descargar tus datos. Inténtalo de nuevo.'
  } finally {
    descargando.value = false
  }
}

const mostrarModalEliminar = ref(false)
const mostrarBienvenida = ref(false)

function handleEliminarCuenta() {
  if (eliminando.value) return
  eliminando.value = true
  usuarioService.eliminarCuenta()
    .then(() => { authStore.logout(); router.push({ name: 'Login', query: { sesion: 'eliminada' } }) })
    .catch(() => {
      mostrarModalEliminar.value = false
      errorGeneral.value = 'No se ha podido eliminar la cuenta. Inténtalo de nuevo.'
    })
    .finally(() => { eliminando.value = false })
}
</script>

<template>
  <div class="perfil-page">
    <AppTopbar />

    <div class="ilustracion-wrapper" aria-hidden="true">
      <img :src="fondoPerfil" alt="" class="ilustracion" />
    </div>

    <div class="perfil-container">
      <div class="perfil-layout caja" @input="corregir">

        <!-- Cabecera: foto + nombre + email -->
        <div class="perfil-header">
          <img :src="fotoPerfil || avatarDefault" alt="Foto de perfil" class="foto-perfil" />
          <div class="perfil-header-texto">
            <h1>{{ nombre }} {{ apellidos }}</h1>
            <p class="email-display">{{ email }}</p>
          </div>
        </div>

        <!-- Pestañas -->
        <div class="tabs-nav" role="tablist">
          <button class="tab-btn" :class="{ activa: tabActiva === 'datos' }"
            @click="tabActiva = 'datos'" role="tab" :aria-selected="tabActiva === 'datos'">
            👤 Mis datos<span v-if="conErrores('datos')"> ⚠️<span class="solo-lector"> con errores</span></span>
          </button>
          <button class="tab-btn" :class="{ activa: tabActiva === 'password' }"
            @click="tabActiva = 'password'" role="tab" :aria-selected="tabActiva === 'password'">
            🔒 Contraseña<span v-if="conErrores('password')"> ⚠️<span class="solo-lector"> con errores</span></span>
          </button>
          <button class="tab-btn" :class="{ activa: tabActiva === 'cuidador' }"
            @click="tabActiva = 'cuidador'" role="tab" :aria-selected="tabActiva === 'cuidador'">
            👨‍👩‍👧 Cuidador<span v-if="conErrores('cuidador')"> ⚠️<span class="solo-lector"> con errores</span></span>
          </button>
          <button class="tab-btn" :class="{ activa: tabActiva === 'correos' }"
            @click="tabActiva = 'correos'" role="tab" :aria-selected="tabActiva === 'correos'">
            📧 Correos
          </button>
        </div>

        <div class="tab-contenido">

          <!-- Tab: Datos personales + fecha -->
          <div v-if="tabActiva === 'datos'" class="tab-panel">
            <div class="campo-fila">
              <div class="campo">
                <label for="nombre">Nombre</label>
                <input id="nombre" v-bind="atributos('nombre')" v-model="nombre" type="text" placeholder="Tu nombre" />
                <ErrorCampo campo="nombre" :texto="errores.nombre" />
              </div>
              <div class="campo">
                <label for="apellidos">Apellidos</label>
                <input id="apellidos" v-bind="atributos('apellidos')" v-model="apellidos" type="text" placeholder="Tus apellidos" />
                <ErrorCampo campo="apellidos" :texto="errores.apellidos" />
              </div>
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
          </div>

          <!-- Tab: Contraseña -->
          <div v-if="tabActiva === 'password'" class="tab-panel">
            <div class="campo">
              <label for="passwordActual">Contraseña actual</label>
              <div class="password-wrapper">
                <input id="passwordActual" v-bind="atributos('passwordActual')" v-model="passwordActual"
                  :type="mostrarActual ? 'text' : 'password'"
                  autocomplete="current-password"
                  placeholder="La que usas ahora para entrar" />
                <button type="button" class="btn-mostrar"
                  @click="mostrarActual = !mostrarActual">
                  {{ mostrarActual ? 'Ocultar' : 'Mostrar' }}
                </button>
              </div>
              <ErrorCampo campo="passwordActual" :texto="errores.passwordActual" />
            </div>
            <div class="campo">
              <label for="nuevaPassword">Nueva contraseña</label>
              <div class="password-wrapper">
                <input id="nuevaPassword" v-bind="atributos('nuevaPassword')" v-model="nuevaPassword"
                  :type="mostrarPassword ? 'text' : 'password'"
                  autocomplete="new-password"
                  :placeholder="`Mínimo ${MIN_PASSWORD} caracteres`" />
                <button type="button" class="btn-mostrar"
                  @click="mostrarPassword = !mostrarPassword">
                  {{ mostrarPassword ? 'Ocultar' : 'Mostrar' }}
                </button>
              </div>
              <ErrorCampo campo="nuevaPassword" :texto="errores.nuevaPassword" />
            </div>
            <div class="campo">
              <label for="confirmarPassword">Confirmar contraseña</label>
              <div class="password-wrapper">
                <input id="confirmarPassword" v-bind="atributos('confirmarPassword')" v-model="confirmarPassword"
                  :type="mostrarConfirmar ? 'text' : 'password'"
                  autocomplete="new-password"
                  placeholder="Repite la nueva contraseña" />
                <button type="button" class="btn-mostrar"
                  @click="mostrarConfirmar = !mostrarConfirmar">
                  {{ mostrarConfirmar ? 'Ocultar' : 'Mostrar' }}
                </button>
              </div>
              <ErrorCampo campo="confirmarPassword" :texto="errores.confirmarPassword" />
            </div>
          </div>

          <!-- Tab: Cuidador -->
          <div v-if="tabActiva === 'cuidador'" class="tab-panel">
            <div class="campo-fila">
              <div class="campo">
                <label for="nombreCuidador">Nombre del cuidador</label>
                <input id="nombreCuidador" v-model="nombreCuidador" type="text"
                  placeholder="Nombre del cuidador" />
              </div>
              <div class="campo">
                <label for="emailCuidador">Correo del cuidador</label>
                <input id="emailCuidador" v-bind="atributos('emailCuidador')" v-model="emailCuidador" type="email"
                  placeholder="correo@cuidador.com" />
                <ErrorCampo campo="emailCuidador" :texto="errores.emailCuidador" />
              </div>
            </div>
            <p v-if="!emailCuidadorCambiado && ESTADOS_CUIDADOR[cuidadorEstado]" class="estado-cuidador" role="status">
              {{ ESTADOS_CUIDADOR[cuidadorEstado] }}
            </p>
            <label v-if="pidePermiso" class="casilla">
              <input id="autorizaCuidador" v-bind="atributos('autorizaCuidador')" v-model="autorizaCuidador" type="checkbox" />
              <span>Permito que StimulApp envíe a mi cuidador un informe mensual y avisos de mis resultados. Antes le preguntaremos si quiere recibirlos.</span>
            </label>
            <ErrorCampo v-if="pidePermiso" campo="autorizaCuidador" :texto="errores.autorizaCuidador" />
            <label v-if="emailCuidador.trim() && (!pidePermiso || autorizaCuidador)" class="casilla">
              <input v-model="permitePanel" type="checkbox" />
              <span>Permito también que mi cuidador vea en StimulApp cómo voy en los juegos, cuando quiera. Podrá verlo cuando acepte los correos, y no podrá cambiar nada. <em>(Opcional)</em></span>
            </label>
            <div v-if="!emailCuidadorCambiado && cuidadorGuardado.email" class="acciones-cuidador">
              <button v-if="puedeReenviar" type="button" class="btn-descargar" @click="reenviarInvitacion">Volver a escribirle</button>
              <button type="button" class="btn-descargar" :disabled="guardando" @click="quitarCuidador">Quitar cuidador</button>
            </div>
          </div>

          <!-- Tab: Correos que recibe la persona -->
          <div v-if="tabActiva === 'correos'" class="tab-panel">
            <p class="mis-datos-texto">Elige qué correos quieres recibir y pulsa <strong>Guardar cambios</strong>.</p>
            <label class="casilla">
              <input v-model="recibeInforme" type="checkbox" />
              <span>Mi informe de cada mes</span>
            </label>
            <label class="casilla">
              <input v-model="recibeRecordatorio" type="checkbox" />
              <span>Un recordatorio si llevo una semana sin jugar</span>
            </label>
          </div>

        </div>

        <!-- Mensajes -->
        <div v-if="errorGeneral" class="error" role="alert">
          <span>⚠️ {{ errorGeneral }}</span>
          <button class="error-cerrar" @click="errorGeneral = ''" aria-label="Cerrar mensaje de error">✕</button>
        </div>
        <p v-if="exito" class="exito" role="status">{{ exito }}</p>

        <!-- Botones -->
        <div class="botones-footer">
          <button class="btn-volver" @click="router.push('/menu')">← Volver</button>
          <button class="btn-principal" :disabled="guardando" @click="handleGuardar">
            {{ guardando ? 'Guardando…' : 'Guardar cambios' }}
          </button>
          <button class="btn-cerrar" @click="salir">🚪 Cerrar sesión</button>
        </div>

        <!-- Descargar mis datos -->
        <div class="mis-datos">
          <p class="mis-datos-texto">Guarda una copia de tu perfil y tus partidas.</p>
          <div class="mis-datos-acciones">
            <button class="btn-descargar" :disabled="descargando" @click="descargarDatos('html')">
              {{ descargando ? 'Preparando…' : 'Descargar mis datos' }}
            </button>
            <button class="btn-json" :disabled="descargando" @click="descargarDatos('json')">Descargar en formato JSON</button>
          </div>
        </div>

        <p class="enlace-privacidad"><button class="btn-json" @click="mostrarBienvenida = true">Volver a ver la bienvenida</button></p>
        <p class="enlace-privacidad"><RouterLink to="/privacidad">Política de privacidad</RouterLink></p>
        <p class="creditos">
          Dibujos de los juegos: <a href="https://openmoji.org" target="_blank" rel="noopener">OpenMoji</a>,
          licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a>
        </p>

        <!-- Zona peligro -->
        <div class="zona-peligro">
          <p class="zona-peligro-titulo">⚠️ Zona de peligro</p>
          <button class="btn-eliminar" @click="mostrarModalEliminar = true">Eliminar cuenta</button>
        </div>

      </div>
    </div>

    <ModalBienvenida v-if="mostrarBienvenida" @cerrar="mostrarBienvenida = false" />

    <ModalEliminarCuenta
      v-if="mostrarModalEliminar"
      @confirmar="handleEliminarCuenta"
      @cancelar="mostrarModalEliminar = false"
    />
  </div>
</template>

<style scoped>
.perfil-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  overflow-x: hidden;
  position: relative;
}

.perfil-container {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--esp-6) var(--esp-5);
  min-height: 0;
}

/* ── ILUSTRACIÓN: solo con sitio a la derecha de la tarjeta ── */
.ilustracion-wrapper {
  position: fixed;
  bottom: 0;
  /* Crece con el hueco libre junto al contenido */
  --ancho-dibujo: clamp(380px, calc((50vw - 306px) * 1.4), 580px);
  right: calc(var(--ancho-dibujo) * -0.105);
  z-index: 1;
  pointer-events: none;
}

.ilustracion {
  width: var(--ancho-dibujo);
  height: auto;
  display: block;
}

@media (max-width: 1200px) {
  .ilustracion-wrapper { display: none; }
}

/* ── TARJETA ── */
.perfil-layout {
  position: relative;   /* sin esto el z-index no se aplica y la ilustración la tapa */
  z-index: 2;
  width: 100%;
  max-width: 580px;
  display: flex;
  flex-direction: column;
  gap: var(--esp-4);
}

/* ── CABECERA ── */
.perfil-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding-bottom: 12px;
  border-bottom: 2px solid var(--color-borde);
}

.foto-perfil {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  object-fit: cover;
  border: 3px solid var(--color-principal);
  flex-shrink: 0;
}

.perfil-header-texto { min-width: 0; }

.perfil-header-texto h1 {
  margin: 0;
  font-size: 1.3rem;
  color: var(--color-principal);
}

.email-display {
  margin: 2px 0 0;
  overflow-wrap: anywhere;   /* un correo largo no tiene por dónde partirse */
  font-size: 1rem;
  color: var(--color-texto-suave);
}

/* ── PESTAÑAS ── */
.tabs-nav {
  display: flex;
  gap: 6px;
  border-bottom: 2px solid var(--color-borde);
}

.tab-btn {
  flex: 1;
  padding: 11px 6px;
  border: 1px solid var(--color-borde);
  border-bottom: none;
  border-radius: var(--radio-m) var(--radio-m) 0 0;
  background: var(--color-fondo);
  cursor: pointer;
  min-height: var(--tactil-min);
  font-family: inherit;
  font-size: var(--texto-base);
  font-weight: 700;
  color: var(--color-texto-suave);
  transition: background 0.15s, color 0.15s;
  line-height: 1.3;
}

.tab-btn.activa {
  background: var(--color-caja);
  color: var(--color-principal);
  border-color: var(--color-borde);
  border-bottom: 2px solid var(--color-caja);
  margin-bottom: -2px;
}

/* El granate no se lee sobre el fondo oscuro */
[data-theme="dark"] .tab-btn.activa {
  color: var(--color-texto);
}

.tab-btn:hover:not(.activa) {
  background: var(--color-borde);
  color: var(--color-texto);
}

.tab-contenido {
  border: 1px solid var(--color-borde);
  border-top: none;
  border-radius: 0 0 var(--radio-m) var(--radio-m);
  padding: var(--esp-4);
  min-height: 148px;
}

.tab-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* ── CAMPOS ── */
.campo-fila {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.campo {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.campo label,
.etiqueta-fecha {
  font-size: 1rem;
  font-weight: 600;
}

.fecha-selector-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 8px;
}

.password-wrapper {
  display: flex;
  gap: 8px;
}

.password-wrapper input {
  flex: 1;
}

.help-text {
  font-size: 1rem;
  color: var(--color-texto-suave);
}

/* ── MENSAJES ── */
.error {
  position: relative;
  background-color: var(--color-error-fondo);
  color: var(--color-error-texto);
  border: 1px solid var(--color-error);
  border-radius: 8px;
  padding: 10px 36px 10px 12px;
  font-size: 1rem;
  font-weight: bold;
}

.error-cerrar {
  position: absolute;
  top: 8px;
  right: 10px;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  color: inherit;
  padding: 0;
  line-height: 1;
}

.exito {
  color: var(--color-exito);
  background-color: var(--color-exito-fondo);
  border: 1px solid var(--color-exito);
  border-radius: 8px;
  padding: 10px;
  font-size: var(--texto-base);
  font-weight: bold;
  text-align: center;
  margin: 0;
}

/* ── BOTONES ── */
.botones-footer {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--esp-3);
}

.botones-footer .btn-principal {
  grid-column: 1 / -1;
  grid-row: 1;
  margin-top: 0;
}

.botones-footer button {
  padding: var(--esp-3);
  font-size: var(--texto-base);
}

.estado-cuidador {
  margin: 0;
  font-size: var(--texto-base);
}

.acciones-cuidador {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-3);
}

/* ── MIS DATOS ── */
.mis-datos {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--esp-3);
  border-top: 1px solid var(--color-borde);
  padding-top: var(--esp-3);
}

.mis-datos-texto {
  font-size: 1rem;
  margin: 0;
}

@media (max-width: 768px) {
  .mis-datos-texto {
    text-align: center;
  }
}

.mis-datos-acciones {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
}

.btn-descargar,
.btn-json {
  min-height: 44px;
  padding: var(--esp-2) var(--esp-4);
  background: transparent;
  border: none;
  color: var(--color-texto);
  font-family: inherit;
  font-size: var(--texto-base);
  cursor: pointer;
}

.btn-descargar {
  border: 1px solid var(--color-principal-borde);
  border-radius: var(--radio-s);
  font-weight: 700;
}

.btn-descargar:hover {
  background-color: var(--color-principal-suave);
}

.btn-json {
  text-decoration: underline;
}

.enlace-privacidad {
  margin: 0;
  font-size: var(--texto-base);
  text-align: center;
}

.creditos {
  margin: 0;
  font-size: var(--texto-s);
  color: var(--color-texto-suave);
  text-align: center;
}

/* ── ZONA PELIGRO ── */
.zona-peligro {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-top: 1px solid var(--color-error-borde);
  padding-top: var(--esp-3);
}

.zona-peligro-titulo {
  font-size: 1rem;
  color: var(--color-error);
  font-weight: 600;
  margin: 0;
}

.btn-eliminar {
  background: transparent;
  color: var(--color-error);
  border: 1px solid var(--color-error);
  border-radius: var(--radio-s);
  min-height: 44px;
  padding: var(--esp-2) var(--esp-5);
  font-size: var(--texto-base);
  font-family: inherit;
  cursor: pointer;
}

.btn-eliminar:hover {
  background-color: var(--color-error-fondo);
}

/* ── MÓVIL ── */
@media (max-width: 768px) {
  .perfil-container {
    align-items: flex-start;
    padding: 16px 12px 30px;
  }

  /* Anula el padding grande que hereda de .caja (40px 36px por defecto) */
  .perfil-layout {
    padding: 20px 16px;
  }

  .ilustracion-wrapper {
    display: none;
  }

  /* Cuatro pestañas no caben en una fila con esta letra: dos y dos */
  .tabs-nav {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }

  .tab-btn {
    font-size: 1rem;
    padding: 10px 4px;
    border-radius: var(--radio-s);
    border-bottom: 1px solid var(--color-borde);
  }

  .tab-btn.activa {
    border: 2px solid var(--color-principal);
    margin-bottom: 0;
  }

  .tab-contenido {
    min-height: auto;
  }

  .campo-fila {
    grid-template-columns: 1fr;
  }

  .fecha-selector-grid {
    grid-template-columns: 3fr 5fr 4fr;
  }

  /* Con letra grande el año no cabe en la misma fila y se cortaba */
  html[data-size="large"] .fecha-selector-grid {
    grid-template-columns: 3fr 5fr;
  }

  .fecha-selector-grid .select-grande {
    padding: 8px 4px;
    font-size: 1rem;
  }

  .mis-datos,
  .zona-peligro {
    flex-direction: column;
    gap: 10px;
    align-items: center;
  }
}

</style>
