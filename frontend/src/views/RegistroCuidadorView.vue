<script setup>
// Registro del cuidador que lleva la aplicación de otra persona. Solo pide el correo, que confirma
// con el enlace que recibe. Se le trata de usted
import { ref, nextTick } from 'vue'
import cuidadorService from '@/services/cuidadorService'
import { VERSION_PRIVACIDAD } from '@/utils/privacidad.js'

const email = ref('')
const acepta = ref(false)
const problema = ref('')
const enviando = ref(false)
const enviado = ref(false)
const tituloEnviado = ref(null)

async function registrar() {
  if (enviando.value) return
  problema.value = ''
  if (!acepta.value) {
    problema.value = 'Para continuar, acepte la política de privacidad.'
    return
  }
  enviando.value = true
  try {
    await cuidadorService.registrar(email.value, VERSION_PRIVACIDAD)
    enviado.value = true
    // La pantalla cambia: el foco pasa al título para que el lector lo anuncie
    await nextTick()
    tituloEnviado.value?.focus()
  } catch (err) {
    problema.value = err.response?.data?.error || 'No se ha podido conectar con StimulApp. Compruebe su conexión a internet e inténtelo de nuevo en unos minutos.'
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <main class="pagina">
    <img src="@/assets/logo.png" alt="Logo StimulApp" class="logo" />

    <div v-if="enviado" class="caja">
      <h1 ref="tituloEnviado" tabindex="-1">Mire su correo</h1>
      <p>Hemos escrito a <strong class="correo">{{ email.trim() }}</strong>. Abra el mensaje de StimulApp y pulse <strong>Confirmar y entrar</strong>. Funciona durante 15 minutos.</p>
      <p>Si no lo ve, espere unos minutos y mire en la carpeta de <strong>spam</strong> o correo no deseado.</p>
      <button type="button" class="btn-volver" @click="enviado = false">Volver a intentarlo</button>
    </div>

    <form v-else class="caja" novalidate @submit.prevent="registrar">
      <h1>Registro para cuidadores</h1>
      <p>Para llevarle la aplicación a otra persona. Ella no necesita correo ni contraseña.</p>
      <div class="campo">
        <label for="email">Su correo electrónico</label>
        <input id="email" v-model="email" type="email" autocomplete="email" inputmode="email" placeholder="ejemplo@correo.com" :aria-invalid="Boolean(problema)" aria-describedby="error-registro" />
      </div>
      <label class="casilla">
        <input v-model="acepta" type="checkbox" />
        <span>He leído la <a href="/privacidad" target="_blank" rel="noopener">política de privacidad</a> y acepto que StimulApp guarde mi correo.</span>
      </label>
      <p v-if="problema" id="error-registro" class="error" role="alert">⚠️ {{ problema }}</p>
      <button type="submit" class="btn-principal" :disabled="enviando">{{ enviando ? 'Un momento…' : 'Continuar' }}</button>
      <p class="registro-link">¿Ya se ha registrado? <RouterLink to="/cuidador/entrar">Entrar</RouterLink></p>
      <p class="registro-link">¿La persona tiene su propia cuenta? No necesita registrarse: ella puede darle permiso en su perfil, en la pestaña Cuidador.</p>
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
h1:focus { outline: none; }
</style>
