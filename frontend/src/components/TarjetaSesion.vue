<script setup>
// Tarjeta del menú con la sesión de hoy: qué juegos se han hecho y un botón para empezar o seguir
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useSesionStore } from '@/stores/sesion'
import { NOMBRE_NIVEL } from '@/utils/juegos.js'

const router = useRouter()
const sesion = useSesionStore()
const fallo = ref(false)

async function cargar() {
  fallo.value = !(await sesion.cargar())
}

// Si la app se queda abierta de un día para otro, al volver se empieza la sesión nueva
function alVolver() {
  if (document.visibilityState === 'visible') cargar()
}

onMounted(() => {
  cargar()
  document.addEventListener('visibilitychange', alVolver)
})
onUnmounted(() => document.removeEventListener('visibilitychange', alVolver))

const textoBoton = computed(() => {
  if (!sesion.cargada) return 'Cargando...'
  return sesion.hechos === 0 ? 'Empezar la sesión de hoy' : `Seguir con ${sesion.siguiente.nombre}`
})
</script>

<template>
  <!-- Sin conexión no se enseña: los juegos sueltos siguen debajo -->
  <section v-if="sesion.cargada || !fallo" class="sesion" aria-labelledby="titulo-sesion">
    <template v-if="sesion.completada">
      <h2 id="titulo-sesion"><span aria-hidden="true">🎉</span> ¡Sesión de hoy completada!</h2>
      <p>{{ sesion.racha > 1 ? `Llevas ${sesion.racha} días seguidos jugando.` : 'Muy bien hecho.' }} Si te apetece, puedes seguir jugando.</p>
    </template>

    <template v-else>
      <h2 id="titulo-sesion">Tu sesión de hoy</h2>
      <p v-if="sesion.hechos > 0">Llevas {{ sesion.hechos }} de {{ sesion.juegos.length }} juegos.</p>
      <p v-else>Tres juegos cortos, uno detrás de otro. Cada día van cambiando.</p>

      <ul class="pasos">
        <li v-for="juego in sesion.juegos" :key="juego.id" :class="{ hecho: juego.hecho }">
          <span class="marca" aria-hidden="true">{{ juego.hecho ? '✓' : '' }}</span>
          <span>{{ juego.nombre }}<span class="nivel">{{ juego.hecho ? 'Hecho' : NOMBRE_NIVEL[juego.nivel] }}</span></span>
        </li>
      </ul>

      <button class="btn-principal" :disabled="!sesion.cargada" @click="router.push(sesion.rutaDe(sesion.siguiente))">{{ textoBoton }}</button>
    </template>
  </section>
</template>

<style scoped>
.sesion {
  position: relative;
  z-index: 2; /* por encima de la ilustración */
  max-width: 888px; /* lo mismo que las tarjetas de los juegos */
  margin: 0 auto var(--esp-6);
  padding: var(--esp-5);
  background-color: var(--color-caja);
  border-radius: var(--radio-l);
  border-left: 6px solid var(--color-principal);
  box-shadow: var(--sombra-m);
  text-align: center;
}

.sesion h2 {
  color: var(--color-principal);
  font-size: var(--texto-l);
  margin-bottom: var(--esp-1);
}

[data-theme="dark"] .sesion h2 {
  color: var(--color-texto);
}

.sesion p {
  color: var(--color-texto-suave);
  font-size: var(--texto-base);
}

.pasos {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: var(--esp-3) var(--esp-6);
  min-height: 52px; /* la tarjeta no salta cuando llegan los datos */
  margin: var(--esp-4) 0;
  padding: 0;
  list-style: none;
  text-align: left;
}

.pasos li {
  display: flex;
  align-items: center;
  gap: var(--esp-3);
  color: var(--color-texto);
  font-size: var(--texto-base);
  font-weight: 700;
}

.nivel {
  display: block;
  color: var(--color-texto-suave);
  font-weight: 600;
}

.marca {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border: 2px solid var(--color-borde);
  border-radius: 50%;
  font-weight: 900;
}

.hecho .marca {
  border-color: var(--color-exito);
  background-color: var(--color-exito-fondo);
  color: var(--color-exito);
}

.sesion .btn-principal {
  max-width: 420px;
  margin-top: 0;
}

@media (max-width: 768px) {
  .sesion {
    padding: var(--esp-4);
    margin-bottom: var(--esp-5);
  }

  .pasos {
    flex-direction: column;
    min-height: 180px;
  }
}
</style>
