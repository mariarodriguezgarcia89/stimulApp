<script setup>
// Vista principal con los juegos disponibles y selector de dificultad
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useSesionStore } from '@/stores/sesion'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import TarjetaSesion from '@/components/TarjetaSesion.vue'
import ModalBienvenida from '@/components/modals/ModalBienvenida.vue'
import ModalDificultad from '@/components/modals/ModalDificultad.vue'
import fondoMenu from '@/assets/fondo-menu.png' 

const juegoSeleccionado = ref(null)

const JUEGOS = {
  refran: {
    icono: '🧩',
    titulo: '¿Cómo quieres jugar?',
    descripcionFacil: 'Elige la continuación correcta del refrán entre tres opciones. ¡Tómate tu tiempo!',
    descripcionDificil: 'Escribe tú mismo cómo termina el refrán. Tienes 30 segundos por pregunta.'
  },
  memory: {
    icono: '🃏',
    titulo: '¿Cómo quieres jugar?',
    descripcionFacil: 'Encuentra las 4 parejas de tarjetas. Las tarjetas se mostrarán unos segundos al inicio.',
    descripcionDificil: 'Encuentra las 8 parejas antes de que se acabe el tiempo. ¡Concentración!'
  },
  intruso: {
    icono: '🔍',
    titulo: '¿Cómo quieres jugar?',
    descripcionFacil: 'Encuentra cuál de las imágenes no pertenece al grupo.',
    descripcionDificil: 'Las categorías son más parecidas entre sí. ¡Necesitarás pensar bien!'
  },
  compra: {
    icono: '🛒',
    titulo: '¿Cómo quieres jugar?',
    descripcionFacil: 'Paga cada compra con el dinero justo. Los precios son sencillos y no hay prisa.',
    descripcionDificil: 'Precios con céntimos y, a veces, dar el cambio. Tienes un minuto por compra.'
  },
  pasos: {
    icono: '📝',
    titulo: '¿Cómo quieres jugar?',
    descripcionFacil: 'Ordena los 4 pasos de cada tarea. No hay prisa.',
    descripcionDificil: 'Tareas más largas, de 6 pasos. Tienes un minuto y medio para cada una.'
  }
}

const router = useRouter()
const authStore = useAuthStore()
const sesion = useSesionStore()

onMounted(() => {
  if (!authStore.token) router.push('/login')
})

function seleccionarDificultad(nivel) {
  const juego = juegoSeleccionado.value
  juegoSeleccionado.value = null
  router.push(`/juego/${juego}?dificultad=${nivel}`)
}
</script>

<template>
  <div class="menu-container">

    <AppTopbar />

    <main class="main-content-menu">
      <div class="saludo-box">
        <h1>¡Hola, {{ authStore.nombre }}! 👋</h1>
        <p>¿Qué quieres hacer hoy?</p>
      </div>

      <TarjetaSesion />

      <h2 class="titulo-juegos">O elige un juego</h2>

      <div class="ilustracion-wrapper">
        <img 
          :src="fondoMenu" 
          alt="" 
          aria-hidden="true"
          class="ilustracion" />
      </div>

      <div class="grid-juegos-principal">
        <div class="tarjeta-juego caja" @click="juegoSeleccionado = 'refran'">
          <img src="@/assets/icono-refran.png" alt="" class="logo-juego icono-oscuro" />
          <div class="juego-detalle">
            <h2>Acaba el refrán</h2>
            <p>Completa el refrán popular. Ejercita tu memoria y tu lenguaje.</p>
            <button class="btn-principal">¡Jugar! <span class="solo-lector">a Acaba el refrán</span></button>
          </div>
        </div>

        <div class="tarjeta-juego caja" @click="juegoSeleccionado = 'memory'">
          <img src="@/assets/icono-memory.png" alt="" class="logo-juego" />
          <div class="juego-detalle">
            <h2>Memory</h2>
            <p>Encuentra las parejas de tarjetas. Ejercita tu memoria visual.</p>
            <button class="btn-principal">¡Jugar! <span class="solo-lector">a Memory</span></button>
          </div>
        </div>

        <div class="tarjeta-juego caja" @click="juegoSeleccionado = 'intruso'">
          <img src="@/assets/icono-intruso.png" alt="" class="logo-juego icono-oscuro" />
          <div class="juego-detalle">
            <h2>Encuentra el intruso</h2>
            <p>¿Cuál no encaja? Ejercita tu atención y concentración.</p>
            <button class="btn-principal">¡Jugar! <span class="solo-lector">a Encuentra el intruso</span></button>
          </div>
        </div>

        <div class="tarjeta-juego caja" @click="juegoSeleccionado = 'compra'">
          <img src="@/assets/icono-compra.svg" alt="" class="logo-juego icono-oscuro" />
          <div class="juego-detalle">
            <h2>La compra</h2>
            <p>Paga con monedas y billetes. Ejercita tu cálculo.</p>
            <button class="btn-principal">¡Jugar! <span class="solo-lector">a La compra</span></button>
          </div>
        </div>

        <div class="tarjeta-juego caja" @click="juegoSeleccionado = 'pasos'">
          <img src="@/assets/icono-pasos.svg" alt="" class="logo-juego icono-oscuro" />
          <div class="juego-detalle">
            <h2>Paso a paso</h2>
            <p>Ordena los pasos de una tarea. Ejercita tu planificación.</p>
            <button class="btn-principal">¡Jugar! <span class="solo-lector">a Paso a paso</span></button>
          </div>
        </div>
      </div>
    </main>

    <ModalBienvenida v-if="sesion.mostrarBienvenida" @cerrar="sesion.cerrarBienvenida()" />

    <ModalDificultad
      v-if="juegoSeleccionado"
      :icono="JUEGOS[juegoSeleccionado].icono"
      :titulo="JUEGOS[juegoSeleccionado].titulo"
      :descripcionFacil="JUEGOS[juegoSeleccionado].descripcionFacil"
      :descripcionDificil="JUEGOS[juegoSeleccionado].descripcionDificil"
      @seleccionar="seleccionarDificultad"
      @cerrar="juegoSeleccionado = null"
    />
  </div>
</template>

<style scoped>
.menu-container {
  position: relative;
  min-height: 100vh;
  overflow-x: hidden;
}

.main-content-menu {
  max-width: 960px;
  margin: 0 auto;
  padding: var(--esp-6) var(--esp-5) var(--esp-7);
}

.saludo-box {
  text-align: center;
  margin-bottom: var(--esp-6);
}

.saludo-box h1 {
  color: var(--color-principal);
  font-size: var(--texto-xl);
  margin-bottom: var(--esp-1);
}

.saludo-box p {
  color: var(--color-texto-suave);
  font-size: var(--texto-m);
}

.titulo-juegos {
  margin-bottom: var(--esp-4);
  color: var(--color-texto);
  font-size: var(--texto-m);
  text-align: center;
}

/* Dos por fila, con el icono a la izquierda. Las de una misma fila, a la misma altura (stretch) */
.grid-juegos-principal {
  position: relative;
  z-index: 2;            /* por encima de la ilustración */
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 432px));
  justify-content: center;
  gap: var(--esp-5);
}

.tarjeta-juego {
  max-width: none;
  flex-direction: row;
  align-items: center;
  gap: var(--esp-5);
  padding: var(--esp-5);
  text-align: left;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.tarjeta-juego:hover {
  transform: translateY(-4px);
  box-shadow: var(--sombra-l);
}

/* Si la última se queda sola en su fila, va centrada y del mismo ancho que las demás */
.tarjeta-juego:last-child:nth-child(odd) {
  grid-column: 1 / -1;
  justify-self: center;
  width: calc((100% - var(--esp-5)) / 2);
}

.logo-juego { width: 104px; height: 104px; flex-shrink: 0; object-fit: contain; }

/* El texto ocupa el hueco y el botón queda siempre al pie */
.juego-detalle {
  flex: 1;
  align-self: stretch;
  display: flex;
  flex-direction: column;
}

.juego-detalle h2 {
  color: var(--color-principal);
  margin-bottom: var(--esp-2);
  font-size: var(--texto-l);
}

.juego-detalle p {
  margin-bottom: var(--esp-4);
  font-size: var(--texto-base);
  color: var(--color-texto-suave);
}

.juego-detalle .btn-principal { margin-top: auto; }

.ilustracion-wrapper {
  position: absolute;
  bottom: 0;
  /* Crece con el hueco libre junto al contenido */
  --ancho-dibujo: clamp(320px, calc((50vw - 460px) * 1.38), 560px);
  right: calc(var(--ancho-dibujo) * -0.125);
  z-index: 1;
  pointer-events: none;
}

.ilustracion {
  width: var(--ancho-dibujo);
  height: auto;
  display: block;
}

/* Sin anchura suficiente la ilustración se metería bajo las tarjetas */
@media (max-width: 1100px) {
  .ilustracion-wrapper { display: none; }
}

/* Móvil: una tarjeta por fila */
@media (max-width: 768px) {
  .main-content-menu {
    padding: var(--esp-5) var(--esp-3) var(--esp-6);
  }

  .saludo-box { margin-bottom: var(--esp-4); }

  .grid-juegos-principal {
    grid-template-columns: 1fr;
    gap: var(--esp-3);
  }

  .tarjeta-juego {
    padding: var(--esp-4);
    gap: var(--esp-4);
  }

  .tarjeta-juego:last-child:nth-child(odd) { width: 100%; }

  .logo-juego {
    width: 64px;
    height: 64px;
  }

  .juego-detalle h2 {
    font-size: var(--texto-m);
    margin-bottom: var(--esp-1);
  }

  .juego-detalle p {
    font-size: var(--texto-base);
    margin-bottom: var(--esp-3);
  }

  .juego-detalle .btn-principal { margin-top: 0; }
}

</style>