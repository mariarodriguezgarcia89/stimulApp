<script setup>
import { onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { useUiStore } from '@/stores/ui'
import { useAuthStore } from '@/stores/auth'
import { enviarPendientes } from '@/services/partidasPendientes'

const uiStore = useUiStore()
const route = useRoute()
uiStore.init()

// Reenvía las partidas que no se pudieron guardar (al abrir la app y al recuperar la conexión)
const authStore = useAuthStore()
function reenviarPartidas() {
  if (authStore.token) enviarPendientes()
}
onMounted(() => {
  reenviarPartidas()
  window.addEventListener('online', reenviarPartidas)
})
onUnmounted(() => window.removeEventListener('online', reenviarPartidas))
</script>

<template>
  <!-- Las pantallas con cabecera (meta.cabecera) ya llevan estos botones en ella -->
  <div v-if="!route.meta.cabecera" class="accesibilidad-float">
    <div class="control-group">
      <button 
        @click="uiStore.toggleDark()"
        :aria-label="uiStore.dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
        :aria-pressed="uiStore.dark"
        :title="uiStore.dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'">
        {{ uiStore.dark ? '☀️' : '🌙' }}
      </button>
      <span class="etiqueta" aria-hidden="true">MODO</span>
    </div>

    <div class="control-group">
      <button 
        @click="uiStore.toggleLarge()"
        :aria-label="uiStore.large ? 'Reducir tamaño de letra al normal' : 'Aumentar tamaño de letra'"
        :aria-pressed="uiStore.large"
        :title="uiStore.large ? 'Reducir tamaño de letra' : 'Aumentar tamaño de letra'">
        Aa
      </button>
      <span class="etiqueta" aria-hidden="true">ZOOM</span>
    </div>
  </div>
  <!-- La clave vuelve a montar el juego si se cambia de nivel al terminar una partida -->
  <router-view :key="route.query.dificultad"></router-view>
</template>

<style scoped>
.accesibilidad-float {
  position: fixed;
  top: 20px;
  right: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  z-index: 1000;
}

.control-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
}

.control-group button {
  width: 50px; 
  height: 50px; 
  border-radius: 50%;
  border: 3px solid var(--color-principal);
  background: var(--color-caja);
  font-size: 1.25rem;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(0,0,0,0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.etiqueta {
  font-size: var(--texto-s); 
  font-weight: bold;
  text-align: center;
}

@media (max-width: 768px) {
  .accesibilidad-float {
    position: absolute;
  }
}
</style>