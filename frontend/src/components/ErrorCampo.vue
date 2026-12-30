<script setup>
// Aviso debajo de un campo del formulario (ver useErroresCampo)
defineProps({ campo: { type: String, required: true }, texto: { type: String, default: '' } })
</script>

<template>
  <p v-if="texto" :id="`error-${campo}`" class="texto-error-campo">⚠️ {{ texto }}</p>
</template>
