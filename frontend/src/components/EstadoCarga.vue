<script setup>
// Estado de carga de un juego: muestra "Cargando…" o, si falla, un error con botón para reintentar
defineProps({
    error: { type: Boolean, default: false },
    texto: { type: String, default: 'Cargando...' }
})
defineEmits(['reintentar'])
</script>

<template>
  <div class="estado-carga" role="status" aria-live="polite">
    <template v-if="error">
      <p class="estado-carga-error">⚠️ No se ha podido cargar el juego.</p>
      <p>Compruebe su conexión a internet e inténtelo de nuevo.</p>
      <div class="estado-carga-botones">
        <button class="estado-carga-btn estado-carga-btn--principal" @click="$emit('reintentar')">🔄 Reintentar</button>
        <RouterLink to="/menu" class="estado-carga-btn">← Volver al menú</RouterLink>
      </div>
    </template>
    <p v-else>{{ texto }}</p>
  </div>
</template>

<style scoped>
.estado-carga {
  text-align: center;
  padding: 60px 20px;
  font-size: 1.2rem;
  color: var(--color-texto-suave);
}

.estado-carga-error {
  font-weight: 700;
  color: var(--color-texto);
  margin-bottom: 8px;
}

.estado-carga-botones {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
  margin-top: 24px;
}

.estado-carga-btn {
  min-height: 48px;
  padding: 10px 22px;
  border-radius: 10px;
  font-family: inherit;
  font-size: 1.05rem;
  font-weight: 700;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  background: transparent;
  color: var(--color-texto);
  border: 2px solid var(--color-principal);
}

.estado-carga-btn--principal {
  background: var(--color-principal);
  color: var(--color-sobre-principal);
}

.estado-carga-btn:focus-visible {
  outline: 3px solid var(--color-acento);
  outline-offset: 2px;
}
:global([data-theme="dark"] .estado-carga-btn) {
  border-color: var(--color-principal-borde);
}
</style>
