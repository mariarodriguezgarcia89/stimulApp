<script setup>
// Modal de confirmación para abandonar la partida en curso o, con otros textos, terminar de jugar
import { useVentana } from '@/composables/useVentana'

defineProps({
    titulo: { type: String, default: '¿Salir de la partida?' },
    texto: { type: String, default: 'Si sales ahora, perderás el progreso de esta partida.' },
    confirmar: { type: String, default: 'Sí, salir' }
})
const emit = defineEmits(['confirmar', 'cancelar'])

const { ventana } = useVentana(() => emit('cancelar'))
</script>

<template>
    <div class="modal">
        <div class="modal-content modal-salir" ref="ventana" role="dialog" aria-modal="true" aria-labelledby="titulo-ventana" tabindex="-1">

            <div class="salir-header">
                <div class="icono-aviso" aria-hidden="true">⚠️</div>
                <h2 id="titulo-ventana">{{ titulo }}</h2>
                <p class="aviso-texto">{{ texto }}</p>
            </div>

            <div class="acciones">
                <button class="btn-continuar" @click="$emit('cancelar')">Seguir jugando</button>
                <button class="btn-salir" @click="$emit('confirmar')">{{ confirmar }}</button>
            </div>

        </div>
    </div>
</template>

<style scoped>
.modal-salir {
    max-width: 420px;
    text-align: center;
}

.salir-header {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
}

.icono-aviso {
    width: 64px;
    height: 64px;
    background: var(--color-aviso-fondo);
    border: 2px solid var(--color-aviso-borde);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.9rem;
}

.aviso-texto {
    font-size: 1rem;
    color: var(--color-texto-suave);
    margin: 0;
    line-height: 1.5;
}

.acciones {
    display: flex;
    gap: 0.75rem;
}

.btn-continuar {
    flex: 1;
    background: var(--color-principal);
    color: white;
    border: none;
    border-radius: 12px;
    padding: 13px 16px;
    font-size: 1rem;
    font-weight: 700;
    font-family: inherit;
    cursor: pointer;
    transition: background-color 0.2s;
}

.btn-continuar:hover {
    background: var(--color-principal-hover);
}

.btn-salir {
    flex: 1;
    background: transparent;
    color: var(--color-error);
    border: 1.5px solid var(--color-error-borde);
    border-radius: 12px;
    padding: 13px 16px;
    font-size: 1rem;
    font-weight: 700;
    font-family: inherit;
    cursor: pointer;
    transition: all 0.2s;
}

.btn-salir:hover {
    background: var(--color-error-fondo);
    border-color: var(--color-error);
}

@media (max-width: 768px) {
    .acciones {
        flex-direction: column-reverse;
    }
}
</style>
