<script setup>
// Modal de confirmación para eliminar la cuenta: se cierra ahora y se borra a los 30 días
import { useVentana } from '@/composables/useVentana'

const emit = defineEmits(['confirmar', 'cancelar'])

const { ventana } = useVentana(() => emit('cancelar'))
</script>

<template>
    <div class="modal">
        <div class="modal-content modal-peligro" ref="ventana" role="dialog" aria-modal="true" aria-labelledby="titulo-ventana" tabindex="-1">

            <div class="peligro-header">
                <div class="icono-peligro" aria-hidden="true">🗑️</div>
                <h2 id="titulo-ventana">Eliminar cuenta</h2>
            </div>

            <div class="aviso-peligro">
                <p>Tu cuenta se cerrará ahora. <strong>Dentro de 30 días se borrarán todos tus datos</strong>: perfil, partidas, estadísticas e informes.</p>
                <p>Si cambias de idea antes, entra con tu correo y tu contraseña y podrás recuperarla.</p>
            </div>

            <div class="acciones">
                <button class="btn-cancelar" @click="$emit('cancelar')">No, volver</button>
                <button class="btn-eliminar" @click="$emit('confirmar')">Sí, eliminar</button>
            </div>

        </div>
    </div>
</template>

<style scoped>
.modal-peligro {
    max-width: 440px;
    text-align: center;
    border-top-color: var(--color-error);
}

.peligro-header {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
}

.icono-peligro {
    width: 64px;
    height: 64px;
    background: var(--color-error-fondo);
    border: 2px solid var(--color-error-borde);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.9rem;
}

.aviso-peligro {
    background: var(--color-error-fondo);
    border: 1.5px solid var(--color-error-borde);
    border-radius: 12px;
    padding: 1rem 1.25rem;
}

.aviso-peligro p {
    font-size: 1rem;
    color: var(--color-error-texto);
    margin: 0;
    line-height: 1.6;
}

.aviso-peligro p + p {
    margin-top: 0.75rem;
}

.aviso-peligro strong {
    color: var(--color-error);
}

.acciones {
    display: flex;
    gap: 0.75rem;
}

.btn-cancelar {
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

.btn-cancelar:hover {
    background: var(--color-principal-hover);
}

.btn-eliminar {
    flex: 1;
    background: var(--color-error);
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

.btn-eliminar:hover {
    background: var(--color-error-hover);
}

@media (max-width: 768px) {
    .acciones {
        flex-direction: column-reverse;
    }
}
</style>
