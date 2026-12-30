<script setup>
// Página del cuidador: acepta recibir los correos o se da de baja. Se le trata de usted, como en sus correos
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import cuidadorService from '@/services/cuidadorService'

const router = useRouter()
const token = useRoute().hash.slice(1)
const datos = ref(null)
const problema = ref('')
const enviando = ref(false)
const respondido = ref(false)
const enlaceEnviado = ref(false)

const ENLACE_NO_VALIDO = 'Este enlace ya no sirve. Puede que la persona haya cambiado de cuidador o haya cerrado su cuenta.'
const SIN_CONEXION = 'No se ha podido conectar con StimulApp. Compruebe su conexión a internet e inténtelo de nuevo en unos minutos.'
const explicar = err => (err.response?.status === 404 ? ENLACE_NO_VALIDO : err.response?.data?.error || SIN_CONEXION)

const aceptado = computed(() => datos.value?.estado === 'aceptado')

onMounted(async () => {
  try {
    datos.value = await cuidadorService.consultar(token)
  } catch (err) {
    problema.value = explicar(err)
  }
})

async function intentar(accion) {
  if (enviando.value) return
  enviando.value = true
  problema.value = ''
  try {
    await accion()
  } catch (err) {
    problema.value = explicar(err)
  } finally {
    enviando.value = false
  }
}

const responder = acepta => intentar(async () => {
  datos.value.estado = (await cuidadorService.responder(token, acepta)).estado
  respondido.value = true
})

// Si este dispositivo no le recuerda, le envía el enlace para entrar sin que escriba su correo
const verResultados = () => intentar(async () => {
  try {
    await cuidadorService.obtenerPersonas()
  } catch (err) {
    if (err.response?.status !== 401) throw err
    await cuidadorService.pedirEnlaceConToken(token)
    enlaceEnviado.value = true
    return
  }
  await router.push({ name: 'PersonasCuidador' })
})
</script>

<template>
  <main class="pagina">
    <img src="@/assets/logo.png" alt="Logo StimulApp" class="logo" />

    <div class="caja">
      <h1>Correos para el cuidador</h1>

      <template v-if="datos">
        <p v-if="respondido" class="exito" role="status">
          {{ aceptado ? `✅ Gracias. Recibirá los informes de ${datos.persona}.` : `✅ Hecho. No le enviaremos correos sobre ${datos.persona}.` }}
        </p>

        <template v-if="aceptado">
          <p>Usted recibe un informe al mes de <strong>{{ datos.persona }}</strong>, y un aviso si sus resultados bajan bastante.</p>
          <template v-if="datos.panel">
            <p>También le deja ver sus resultados cuando quiera.</p>
            <p v-if="enlaceEnviado" class="exito" role="status">📩 Le acabamos de enviar un correo. Ábralo y pulse <strong>Entrar</strong> para ver los resultados. Funciona durante 15 minutos.</p>
            <button v-else class="btn-principal" :disabled="enviando" @click="verResultados">Ver sus resultados</button>
            <p>Si deja de recibir los correos, tampoco podrá verlos.</p>
          </template>
          <button class="btn-volver" :disabled="enviando" @click="responder(false)">Dejar de recibirlos</button>
        </template>

        <template v-else>
          <p v-if="!respondido"><strong>{{ datos.persona }}</strong> usa StimulApp, una aplicación de juegos para ejercitar la memoria y la atención, y quiere compartir con usted cómo le va.</p>
          <p>Si acepta, recibirá un informe al mes y un aviso si sus resultados bajan bastante.<template v-if="datos.panel"> También podrá verlos en StimulApp cuando quiera.</template> Los datos son orientativos, no un diagnóstico.</p>
          <button class="btn-principal" :disabled="enviando" @click="responder(true)">Sí, quiero recibirlos</button>
          <button v-if="!respondido && datos.estado !== 'rechazado'" class="btn-volver" :disabled="enviando" @click="responder(false)">No, gracias</button>
        </template>
      </template>

      <p v-else-if="!problema" role="status">Cargando…</p>
      <p v-if="problema" class="error" role="alert">⚠️ {{ problema }}</p>

      <p class="registro-link"><RouterLink to="/privacidad">Política de privacidad</RouterLink></p>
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

.logo {
  width: 180px;
}

.caja p {
  margin: 0;
}

.caja .exito {
  padding: 12px 16px;
  border: 1px solid var(--color-exito-borde);
  border-radius: var(--radio-s);
  background: var(--color-exito-fondo);
  color: var(--color-exito-texto);
  font-weight: 700;
}
</style>
