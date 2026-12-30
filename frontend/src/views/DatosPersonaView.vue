<script setup>
// Datos de una persona a la que el cuidador lleva la aplicación: añadirla (sin id en la ruta), cambiarlos,
// descargarlos o borrarla. Se le trata de usted
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import cuidadorService from '@/services/cuidadorService'
import { VERSION_PRIVACIDAD } from '@/utils/privacidad.js'

const router = useRouter()
const { id } = useRoute().params
const nueva = !id

const listo = ref(false)
const nombreGuardado = ref('')
const nombre = ref('')
const anio = ref('')
const permisoDe = ref('')
const recibeCorreos = ref(true)
const registrado = ref(true)
const acepta = ref(false)
const problema = ref('')
const exito = ref('')
const ocupado = ref(false)
const confirmarBorrado = ref(false)
const tituloBorrado = ref(null)

const titulo = computed(() => (nueva ? 'Añadir a una persona' : `Datos de ${nombreGuardado.value}`))
const irALista = () => router.replace({ name: 'PersonasCuidador' })

async function intentar(accion) {
  if (ocupado.value) return
  ocupado.value = true
  problema.value = ''
  exito.value = ''
  try {
    await accion()
  } catch (err) {
    const { status, data } = err.response ?? {}
    if (status === 401) return router.replace({ name: 'EntrarCuidador' })
    if (status === 404) return irALista()
    problema.value = (status && data?.error) || 'No se ha podido conectar con StimulApp. Compruebe su conexión a internet e inténtelo de nuevo.'
  } finally {
    ocupado.value = false
  }
}

const cargar = () => intentar(async () => {
  const lista = await cuidadorService.obtenerPersonas()
  registrado.value = lista.registrado
  if (!nueva) {
    const persona = lista.personas.find(p => p.id === Number(id) && p.gestionada && !p.borrado_el)
    if (!persona) return irALista()
    nombre.value = nombreGuardado.value = persona.nombre
    recibeCorreos.value = persona.recibe_correos
    anio.value = persona.anio ? String(persona.anio) : ''
  }
  listo.value = true
})
onMounted(cargar)

const guardar = () => intentar(async () => {
  const texto = anio.value.trim()
  // Si no son cifras, el servidor explica cómo escribirlo
  const datos = { nombre: nombre.value, anio: texto === '' ? null : Number(texto) || 0, recibe_correos: recibeCorreos.value }
  if (!nueva) {
    await cuidadorService.cambiarPersona(id, datos)
    nombre.value = nombreGuardado.value = nombre.value.trim()
    exito.value = '✅ Los datos se han guardado.'
    return
  }
  if (nombre.value.trim() && permisoDe.value && !registrado.value && !acepta.value) {
    problema.value = 'Para continuar, acepte la política de privacidad.'
    return
  }
  await cuidadorService.anadirPersona({ ...datos, permiso_de: permisoDe.value, privacidad_version: VERSION_PRIVACIDAD })
  await irALista()
})

const descargar = () => intentar(async () => {
  await cuidadorService.descargarDatos(id)
  exito.value = '✅ Los datos se han descargado. Búsquelos en la carpeta de descargas.'
})

async function preguntarBorrado() {
  confirmarBorrado.value = true
  exito.value = ''
  await nextTick()
  tituloBorrado.value?.focus()
}

const borrar = () => intentar(async () => {
  await cuidadorService.borrarPersona(id)
  await irALista()
})
</script>

<template>
  <main class="pagina">
    <div class="caja">
      <p class="volver"><RouterLink to="/cuidador/personas">← Personas a las que cuida</RouterLink></p>
      <h1>{{ listo || nueva ? titulo : 'Datos de la persona' }}</h1>

      <form v-if="listo && !confirmarBorrado" class="formulario" novalidate @submit.prevent="guardar">
        <div class="campo">
          <label for="nombre">{{ nueva ? '¿Cómo se llama?' : 'Nombre' }}</label>
          <input id="nombre" v-model="nombre" type="text" autocomplete="off" maxlength="100" aria-describedby="ayuda-nombre error-datos" />
          <small id="ayuda-nombre" class="help-text">Basta con el nombre por el que la llama.</small>
        </div>
        <div class="campo">
          <label for="anio">Año de nacimiento (si quiere)</label>
          <input id="anio" v-model="anio" type="text" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="1944" aria-describedby="error-datos" />
        </div>

        <fieldset v-if="nueva" class="permiso">
          <legend>¿Quién da el permiso para guardar sus resultados?</legend>
          <label class="opcion"><input v-model="permisoDe" type="radio" value="persona" /> <span>Se lo he explicado y está de acuerdo</span></label>
          <label class="opcion"><input v-model="permisoDe" type="radio" value="representante" /> <span>No puede decidirlo y yo la represento legalmente</span></label>
          <p class="help-text">Ser familiar o cuidador no siempre basta para decidir por otra persona.</p>
        </fieldset>
        <label class="casilla">
          <input v-model="recibeCorreos" type="checkbox" />
          <span>Quiero recibir en mi correo un informe al mes y un aviso si sus resultados bajan bastante.</span>
        </label>
        <label v-if="nueva && !registrado" class="casilla">
          <input v-model="acepta" type="checkbox" />
          <span>He leído la <a href="/privacidad" target="_blank" rel="noopener">política de privacidad</a> y acepto que StimulApp guarde mi correo y los datos de esta persona.</span>
        </label>

        <p v-if="problema" id="error-datos" class="error" role="alert">⚠️ {{ problema }}</p>
        <p v-if="exito" class="exito" role="status">{{ exito }}</p>
        <button type="submit" class="btn-principal" :disabled="ocupado">{{ ocupado ? 'Un momento…' : nueva ? 'Añadir' : 'Guardar' }}</button>
        <template v-if="!nueva">
          <button type="button" class="btn-volver" :disabled="ocupado" @click="descargar">Descargar sus datos</button>
          <button type="button" class="btn-borrar" @click="preguntarBorrado">Borrar a {{ nombreGuardado }}</button>
        </template>
      </form>

      <section v-else-if="listo" class="formulario">
        <h2 ref="tituloBorrado" tabindex="-1">¿Borrar a {{ nombreGuardado }}?</h2>
        <p>Se borrarán su nombre y todas sus partidas. Tiene <strong>30 días</strong> para recuperarla desde su lista. Después no se podrá deshacer.</p>
        <p v-if="problema" class="error" role="alert">⚠️ {{ problema }}</p>
        <button type="button" class="btn-principal" @click="confirmarBorrado = false">No, volver</button>
        <button type="button" class="btn-borrar" :disabled="ocupado" @click="borrar">Sí, borrar</button>
      </section>

      <template v-else>
        <p v-if="!problema" role="status">Cargando…</p>
        <template v-else>
          <p class="error" role="alert">⚠️ {{ problema }}</p>
          <button type="button" class="btn-principal" @click="cargar">Volver a intentarlo</button>
        </template>
      </template>
    </div>
  </main>
</template>

<style scoped>
.pagina {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px;
}

/* En pantallas estrechas, los botones de modo y zoom van arriba a la derecha */
@media (max-width: 920px) {
  .pagina { padding-top: max(11.5rem, 190px); }
}

.caja p { margin: 0; }
h1 { overflow-wrap: anywhere; }
h2:focus { outline: none; }
[data-theme='dark'] .volver a { color: var(--color-acento); }

.formulario {
  display: flex;
  flex-direction: column;
  gap: var(--esp-4);
  width: 100%;
}

.permiso {
  display: flex;
  flex-direction: column;
  gap: var(--esp-2);
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.permiso legend {
  padding: 0 0 var(--esp-2);
  font-weight: 700;
}

.opcion {
  display: flex;
  align-items: center;
  gap: var(--esp-3);
  min-height: 60px;
  padding: var(--esp-2) var(--esp-4);
  border: 2px solid var(--color-borde);
  border-radius: var(--radio-m);
  cursor: pointer;
}

.opcion:has(input:checked) {
  border-color: var(--color-principal);
  background: var(--color-principal-suave);
}

[data-theme='dark'] .opcion:has(input:checked) { border-color: var(--color-acento); }

/* !important: hay reglas que dan a todos los input el ancho completo */
.opcion input {
  width: 26px !important;
  height: 26px;
  min-height: 0 !important;
  flex-shrink: 0;
  accent-color: var(--color-principal);
}

.btn-borrar {
  width: 100%;
  min-height: var(--tactil-min);
  padding: 14px;
  border: 2px solid var(--color-error);
  border-radius: var(--radio-m);
  background: transparent;
  color: var(--color-error);
  font: inherit;
  font-weight: bold;
  overflow-wrap: anywhere;
  cursor: pointer;
}

.btn-borrar:hover { background: var(--color-error-fondo); }
</style>
