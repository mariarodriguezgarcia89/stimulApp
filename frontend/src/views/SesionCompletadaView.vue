<script setup>
// Final de la sesión de hoy: felicita y enseña los días seguidos que lleva jugando
import { ref, nextTick, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import Confeti from '@/components/Confeti.vue'
import { useAuthStore } from '@/stores/auth'
import { useSesionStore } from '@/stores/sesion'

const router = useRouter()
const authStore = useAuthStore()
const sesion = useSesionStore()
const titulo = ref(null)
const lista = ref(false)

// Se vuelve a pedir para contar el día de hoy. Sin conexión se felicita igual, sin los días seguidos
const conRacha = ref(false)
onMounted(async () => {
  conRacha.value = await sesion.cargar()
  if (!sesion.completada) return router.replace('/menu')
  lista.value = true
  await nextTick()
  titulo.value?.focus()
})
</script>

<template>
  <div>
    <AppTopbar />
    <main v-if="lista" class="final">
      <Confeti />
      <div class="caja">
        <p class="icono" aria-hidden="true">🎉</p>
        <h1 ref="titulo" tabindex="-1">¡Sesión completada!</h1>
        <p class="texto">Muy bien, {{ authStore.nombre }}. Hoy has hecho los {{ sesion.juegos.length }} juegos de tu sesión.</p>

        <ul>
          <li v-for="juego in sesion.juegos" :key="juego.id"><span aria-hidden="true">✓</span> {{ juego.nombre }}</li>
        </ul>

        <p v-if="conRacha && sesion.racha > 1" class="racha">Llevas <strong>{{ sesion.racha }} días seguidos</strong> jugando</p>

        <button class="btn-principal" @click="router.push('/menu')">Volver al menú</button>
      </div>
    </main>
  </div>
</template>

<style scoped>
.final {
  display: flex;
  justify-content: center;
  padding: var(--esp-6) var(--esp-4);
}

.caja {
  align-items: center;
  text-align: center;
}

.icono {
  margin: 0;
  font-size: 3.5rem;
  line-height: 1;
  animation: asomar 0.5s ease-out;
}

@keyframes asomar {
  from { transform: scale(0.4); }
  70% { transform: scale(1.12); }
}

h1 {
  color: var(--color-principal);
  font-size: var(--texto-xl);
  outline: none;
}

.texto {
  margin: 0;
  font-size: var(--texto-m);
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
  text-align: left;
  font-size: var(--texto-m);
  font-weight: 700;
  line-height: 1.8;
}

li span {
  color: var(--color-exito);
  font-weight: 900;
}

.racha {
  margin: 0;
  padding: var(--esp-3) var(--esp-5);
  border-radius: var(--radio-m);
  background-color: var(--color-exito-fondo);
  color: var(--color-texto);
  font-size: var(--texto-m);
}
</style>
