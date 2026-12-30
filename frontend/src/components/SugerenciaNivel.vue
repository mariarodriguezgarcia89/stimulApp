<script setup>
// Propone cambiar de nivel al terminar una partida. Si la persona acepta, el juego sale en ese nivel
// en la sesión de hoy y en «Jugar otra vez»
import { nextTick, ref } from 'vue'
import partidaService from '@/services/partidaService'
import { NOMBRE_NIVEL } from '@/utils/juegos.js'

const props = defineProps({
  juegoId: { type: Number, required: true },
  nivel: { type: String, required: true } // el que se propone
})
const emit = defineEmits(['aceptado'])

const TEXTOS = {
  dificil: { pregunta: 'Este nivel se te da muy bien. ¿Quieres probar Avanzado la próxima vez?', si: 'Sí, probar Avanzado', no: 'Seguir en Normal' },
  facil: { pregunta: '¿Te apetece algo más tranquilo? La próxima vez puedes jugar en Normal.', si: 'Sí, jugar en Normal', no: 'Seguir en Avanzado' }
}

const textos = TEXTOS[props.nivel]
const estado = ref('pregunta') // 'pregunta' | 'guardando' | 'error' | 'aceptado' | 'rechazado'
const respuesta = ref(null)

// Los botones desaparecen: el foco pasa a la confirmación
function responder(nuevo) {
  estado.value = nuevo
  nextTick(() => respuesta.value?.focus())
}

async function aceptar() {
  if (estado.value === 'guardando') return
  estado.value = 'guardando'
  try {
    await partidaService.elegirNivel(props.juegoId, props.nivel)
    emit('aceptado')
    responder('aceptado')
  } catch {
    estado.value = 'error'
  }
}
</script>

<template>
  <div class="sugerencia">
    <p v-if="estado === 'aceptado'" ref="respuesta" tabindex="-1">✅ Hecho. La próxima vez, en {{ NOMBRE_NIVEL[nivel] }}.</p>
    <p v-else-if="estado === 'rechazado'" ref="respuesta" tabindex="-1">De acuerdo, sigues en el mismo nivel.</p>
    <template v-else>
      <p>{{ textos.pregunta }}</p>
      <div class="opciones">
        <button type="button" class="opcion opcion-si" @click="aceptar">{{ textos.si }}</button>
        <button type="button" class="opcion" @click="responder('rechazado')">{{ textos.no }}</button>
      </div>
      <p v-if="estado === 'error'" role="alert">No se ha podido guardar. Inténtalo otra vez.</p>
    </template>
  </div>
</template>

<style scoped>
.sugerencia {
  padding: var(--esp-3) var(--esp-4);
  border: 2px solid var(--color-aviso-borde);
  border-radius: var(--radio-m);
  background-color: var(--color-aviso-fondo);
}

.sugerencia p {
  margin: 0;
  color: var(--color-aviso-texto);
  font-size: 1.15rem;
  font-weight: 700;
  line-height: 1.35;
  text-align: center;
}

.opciones {
  display: flex;
  flex-wrap: wrap;
  gap: var(--esp-2);
  margin-top: var(--esp-3);
}

.opcion {
  flex: 1 1 170px;
  min-height: 48px;
  padding: var(--esp-2) var(--esp-3);
  border: 2px solid var(--color-principal);
  border-radius: var(--radio-m);
  background-color: var(--color-caja);
  color: var(--color-principal);
  font-family: inherit;
  font-size: 1.05rem;
  font-weight: 700;
  cursor: pointer;
}

.opcion-si {
  background-color: var(--color-principal);
  color: var(--color-sobre-principal);
}

.opciones + p { margin-top: var(--esp-2); }

[data-theme="dark"] .opcion:not(.opcion-si) {
  border-color: var(--color-texto-suave);
  color: var(--color-texto);
}
</style>
