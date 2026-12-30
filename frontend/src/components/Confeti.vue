<script setup>
// Confeti que cae una sola vez, despacio y sin tapar ni bloquear nada. Es solo decorativo.
// Con «reducir movimiento» no aparece
const PIEZAS = 28
const COLORES = ['#7b1f2e', '#c98a2b', '#2e7d32', '#d9a5ad', '#4a7fa5']

const entre = (min, max) => min + Math.random() * (max - min)

// Repartidas a lo ancho, con un poco de azar para que no caigan en fila
const piezas = Array.from({ length: PIEZAS }, (_, i) => ({
  left: `${(i + entre(0.1, 0.9)) * 100 / PIEZAS}%`,
  backgroundColor: COLORES[i % COLORES.length],
  animationDuration: `${entre(2.4, 3.4)}s`,
  animationDelay: `${entre(0, 0.6)}s`,
  '--deriva': `${entre(-50, 50)}px`,
  '--vuelta': `${entre(-360, 360)}deg`
}))
</script>

<template>
  <div class="confeti" aria-hidden="true">
    <span v-for="(estilo, i) in piezas" :key="i" :style="estilo"></span>
  </div>
</template>

<style scoped>
.confeti {
  position: fixed;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 5;
}

span {
  position: absolute;
  top: 0;
  width: 10px;
  height: 16px;
  border-radius: 3px;
  opacity: 0;
  animation: caer ease-in both;
}

@keyframes caer {
  from { transform: translateY(-20px); opacity: 1; }
  70% { opacity: 1; }
  to { transform: translate(var(--deriva), 100vh) rotate(var(--vuelta)); opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .confeti { display: none; }
}
</style>
