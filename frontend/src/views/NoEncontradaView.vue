<!-- Página 404: se muestra cuando la dirección no corresponde a ninguna pantalla de la app -->
<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const destino = computed(() => authStore.token
  ? { ruta: '/menu', texto: 'Volver al menú' }
  : { ruta: '/login', texto: 'Ir a iniciar sesión' })
</script>

<template>
  <main class="no-encontrada">
    <div class="caja">
      <p class="icono" aria-hidden="true">🧭</p>
      <h1>Página no encontrada</h1>
      <p class="texto">Esta dirección no existe. Puede que el enlace esté mal escrito o que la página ya no esté.</p>
      <RouterLink :to="destino.ruta" class="btn-ir">{{ destino.texto }}</RouterLink>
    </div>
  </main>
</template>

<style scoped>
.no-encontrada {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
}

.caja {
  text-align: center;
  align-items: center;
}

.icono {
  font-size: 3.5rem;
  margin: 0;
}

.texto {
  font-size: 1.125rem;
  line-height: 1.5;
  color: var(--color-texto-suave);
  margin: 0;
}

.btn-ir {
  display: inline-block;
  min-height: 48px;
  padding: 12px 28px;
  border-radius: 12px;
  background-color: var(--color-principal);
  color: white;
  font-size: 1.125rem;
}

.btn-ir:hover {
  background-color: var(--color-principal-hover);
  text-decoration: none;
}
</style>
