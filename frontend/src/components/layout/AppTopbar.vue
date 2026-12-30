<script setup>
// Cabecera común a todas las pantallas con sesión: MENÚ (panel lateral), logo y botones de accesibilidad.
// En los juegos (modoJuego) no se muestra MENÚ: para salir está el botón "Salir", que pide confirmación.
// Si los juegos los ha abierto un cuidador, en vez de MENÚ está TERMINAR, que vuelve a su lista.
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { cerrarSesion } from '@/services/sesionRecordada'
import { useUiStore } from '@/stores/ui'
import { useSonidos } from '@/composables/useSonidos'
import ModalSalir from '@/components/modals/ModalSalir.vue'
import avatarDefault from '@/assets/avatar-default.jpg'

defineProps({
  modoJuego: { type: Boolean, default: false }
})

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const uiStore = useUiStore()
const { sonarAcierto } = useSonidos()
const menuAbierto = ref(false)
const botonMenu = ref(null)
const primerEnlace = ref(null)

const enlaces = [
  { ruta: '/menu', texto: 'Menú principal', icono: '🏠' },
  { ruta: '/perfil', texto: 'Mi perfil', icono: '👤' },
  { ruta: '/estadisticas', texto: 'Mis estadísticas', icono: '📊' }
]

function ir(ruta) {
  menuAbierto.value = false
  router.push(ruta)
}

// Al activarlos suena uno, para comprobar cómo se oye
function alternarSonido() {
  uiStore.toggleSonido()
  sonarAcierto()
}

function salir() {
  cerrarSesion()
  router.push('/login')
}

const confirmarTerminar = ref(false)

function terminar() {
  authStore.terminarConPersona()
  router.replace({ name: 'PersonasCuidador' })
}

// Al abrir, el foco pasa al panel; al cerrar, vuelve al botón MENÚ
watch(menuAbierto, (abierto) => {
  setTimeout(() => (abierto ? primerEnlace.value : botonMenu.value)?.focus(), 0)
})

function alPulsarTecla(e) {
  if (e.key === 'Escape' && menuAbierto.value) menuAbierto.value = false
}
onMounted(() => document.addEventListener('keydown', alPulsarTecla))
onUnmounted(() => document.removeEventListener('keydown', alPulsarTecla))
</script>

<template>
  <header class="cabecera">
    <div class="cabecera-izquierda">
      <button v-if="!modoJuego && authStore.gestionada" class="btn-menu btn-terminar" @click="confirmarTerminar = true">Terminar</button>
      <button
        v-else-if="!modoJuego"
        ref="botonMenu"
        class="btn-menu"
        aria-controls="panel-lateral"
        :aria-expanded="menuAbierto"
        @click="menuAbierto = !menuAbierto">
        <span class="icono-menu" aria-hidden="true">☰</span>
        <span>Menú</span>
      </button>
      <!-- Solo los juegos tienen sonidos -->
      <button
        v-else
        class="btn-acc"
        @click="alternarSonido"
        :aria-label="uiStore.sonido ? 'Quitar los sonidos' : 'Activar los sonidos'"
        :title="uiStore.sonido ? 'Quitar los sonidos' : 'Activar los sonidos'">
        <span class="circulo-acc" aria-hidden="true">{{ uiStore.sonido ? '🔔' : '🔕' }}</span>
        <span class="label-acc" aria-hidden="true">Sonido</span>
      </button>
    </div>

    <img src="@/assets/logo.png" alt="StimulApp" class="logo logo-cabecera" />

    <div class="cabecera-derecha">
      <button
        class="btn-acc"
        @click="uiStore.toggleDark()"
        :aria-label="uiStore.dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
        :aria-pressed="uiStore.dark"
        :title="uiStore.dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'">
        <span class="circulo-acc" aria-hidden="true">{{ uiStore.dark ? '☀️' : '🌙' }}</span>
        <span class="label-acc" aria-hidden="true">Modo</span>
      </button>
      <button
        class="btn-acc"
        @click="uiStore.toggleLarge()"
        :aria-label="uiStore.large ? 'Reducir tamaño de letra al normal' : 'Aumentar tamaño de letra'"
        :aria-pressed="uiStore.large"
        :title="uiStore.large ? 'Reducir tamaño de letra' : 'Aumentar tamaño de letra'">
        <span class="circulo-acc" aria-hidden="true">Aa</span>
        <span class="label-acc" aria-hidden="true">Zoom</span>
      </button>
    </div>
  </header>

  <ModalSalir
    v-if="confirmarTerminar"
    titulo="¿Terminar de jugar?"
    texto="Volverás a la lista de tu cuidador."
    confirmar="Sí, terminar"
    @confirmar="terminar"
    @cancelar="confirmarTerminar = false" />

  <template v-if="!modoJuego && !authStore.gestionada">
    <aside
      id="panel-lateral"
      class="panel-lateral"
      :class="{ abierto: menuAbierto }"
      aria-label="Menú de navegación">
      <div class="panel-usuario">
        <img
          :src="authStore.foto_perfil || avatarDefault"
          alt=""
          class="panel-avatar"
          @error="(e) => e.target.src = avatarDefault"
        />
        <p class="panel-nombre">{{ authStore.nombre }}</p>
      </div>

      <nav class="panel-enlaces">
        <button
          v-for="(enlace, i) in enlaces"
          :key="enlace.ruta"
          :ref="(el) => { if (i === 0) primerEnlace = el }"
          class="panel-enlace"
          :class="{ actual: route.path === enlace.ruta }"
          :aria-current="route.path === enlace.ruta ? 'page' : undefined"
          @click="ir(enlace.ruta)">
          <span aria-hidden="true">{{ enlace.icono }}</span> {{ enlace.texto }}
        </button>
        <button class="panel-enlace panel-salir" @click="salir">
          <span aria-hidden="true">🚪</span> Cerrar sesión
        </button>
      </nav>

      <button class="btn-volver panel-cerrar" @click="menuAbierto = false">✕ Cerrar</button>
    </aside>

    <div v-if="menuAbierto" class="panel-fondo" @click="menuAbierto = false"></div>
  </template>
</template>

<style scoped>
/* ── Barra: tres columnas, el logo siempre centrado ── */
.cabecera {
  position: sticky;
  top: 0;
  z-index: 50;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  height: 72px;
  padding: 0 var(--esp-5);
  background-color: var(--color-principal);
  box-shadow: var(--sombra-m);
  overflow: hidden;
}

.cabecera-izquierda { display: flex; }

.cabecera-derecha {
  display: flex;
  justify-content: flex-end;
  gap: var(--esp-3);
}

/* El PNG trae mucho margen transparente: se agranda y se recorta con overflow */
.logo-cabecera {
  height: 104px;
  width: auto;
  margin: -16px 0;
  filter: brightness(0) invert(1) !important;
}

/* ── Botón MENÚ ── */
.btn-menu {
  display: inline-flex;
  align-items: center;
  gap: var(--esp-2);
  min-height: var(--tactil-min);
  padding: 0 var(--esp-4);
  margin-left: calc(-1 * var(--esp-4));
  background: transparent;
  border: none;
  border-radius: var(--radio-m);
  color: var(--color-sobre-principal);
  font-family: inherit;
  font-size: var(--texto-m);
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-menu:hover { background-color: rgba(255, 255, 255, 0.12); }

.icono-menu { font-size: var(--texto-l); line-height: 1; }

/* ── Botones de accesibilidad ── */
.btn-acc {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  background: none;
  border: none;
  padding: 0;
  color: var(--color-sobre-principal);
  font-family: inherit;
  cursor: pointer;
}

.circulo-acc {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--color-sobre-principal);   /* blanco también en modo oscuro */
  color: var(--color-principal);
  font-size: 1.05rem;
  font-weight: 800;
  transition: transform 0.2s;
}

.btn-acc:hover .circulo-acc { transform: scale(1.08); }

.btn-acc[aria-pressed="true"] .circulo-acc {
  box-shadow: 0 0 0 3px var(--color-acento);
}

.label-acc {
  font-size: var(--texto-s);
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

/* Foco visible sobre el granate */
.btn-menu:focus-visible,
.btn-acc:focus-visible {
  outline: 3px solid var(--color-acento);
  outline-offset: 2px;
  border-radius: var(--radio-m);
}

/* ── Panel lateral ── */
.panel-lateral {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 100;
  display: flex;
  flex-direction: column;
  width: min(300px, 85vw);
  height: 100%;
  padding: var(--esp-6) var(--esp-5);
  background-color: var(--color-caja);
  border-right: 6px solid var(--color-principal);
  box-shadow: var(--sombra-l);
  transform: translateX(-105%);
  visibility: hidden;   /* cerrado no se puede tabular */
  transition: transform 0.3s ease, visibility 0s 0.3s;
  overflow-y: auto;
}

.panel-lateral.abierto {
  transform: translateX(0);
  visibility: visible;
  transition: transform 0.3s ease;
}

.panel-usuario {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--esp-3);
  margin-bottom: var(--esp-5);
}

.panel-avatar {
  width: 96px;
  height: 96px;
  border-radius: 50%;
  border: 4px solid var(--color-principal);
  object-fit: cover;
}

.panel-nombre {
  color: var(--color-texto);
  font-size: var(--texto-l);
  font-weight: 800;
  text-align: center;
}

.panel-enlaces {
  display: flex;
  flex-direction: column;
  gap: var(--esp-2);
}

.panel-enlace {
  display: flex;
  align-items: center;
  gap: var(--esp-3);
  width: 100%;
  min-height: var(--tactil-min);
  padding: var(--esp-3) var(--esp-4);
  background: var(--color-caja-hundida);
  border: 1px solid var(--color-borde);
  border-left: 4px solid transparent;
  border-radius: var(--radio-m);
  color: var(--color-texto);
  font-family: inherit;
  font-size: var(--texto-base);
  font-weight: 700;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.2s, border-color 0.2s;
}

.panel-enlace:hover {
  background-color: var(--color-principal-suave);
  border-left-color: var(--color-principal);
}

.panel-enlace.actual {
  border-left-color: var(--color-principal);
  color: var(--color-principal);
}

[data-theme="dark"] .panel-enlace.actual { color: var(--color-texto); }

.panel-salir {
  margin-top: var(--esp-3);
  color: var(--color-error);
  border-color: var(--color-error-borde);
}

.panel-salir:hover {
  background-color: var(--color-error-fondo);
  border-left-color: var(--color-error);
}

.panel-cerrar { margin-top: auto; }

.panel-fondo {
  position: fixed;
  inset: 0;
  z-index: 90;
  background: rgba(31, 26, 23, 0.5);
  backdrop-filter: blur(3px);
}

/* ── Móvil: la misma fila, más compacta ── */
@media (max-width: 768px) {
  .cabecera {
    height: 64px;
    padding: 0 var(--esp-3);
  }

  .logo-cabecera {
    height: 92px;
    margin: -14px 0;
  }

  .btn-menu {
    padding: 0 var(--esp-3);
    margin-left: calc(-1 * var(--esp-2));
    font-size: var(--texto-base);
  }

  .cabecera-derecha { gap: var(--esp-2); }

  .circulo-acc { width: 36px; height: 36px; font-size: 0.95rem; }
}

/* Pantallas muy estrechas: MENÚ se queda en el icono (el lector lo sigue anunciando) */
@media (max-width: 360px) {
  /* «Terminar» no tiene icono: letra de tamaño fijo para que quepan los demás botones */
  .btn-terminar {
    padding: 0 var(--esp-2);
    font-size: 0.85rem;
    letter-spacing: 0;
  }

  .btn-menu span:not(.icono-menu) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}
</style>
