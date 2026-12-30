// Errores de un formulario, cada uno junto a su campo. La clave es el id del campo o su data-campo
import { ref, nextTick } from 'vue'

export function useErroresCampo() {
  const errores = ref({})

  // Recibe { campo: mensaje o vacío }, lleva el foco al primero que falla y dice si está todo bien
  function comprobar(mensajes) {
    errores.value = Object.fromEntries(Object.entries(mensajes).filter(([, mensaje]) => mensaje))
    const [primero] = Object.keys(errores.value)
    if (primero) nextTick(() => enfocar(primero))
    return !primero
  }

  function enfocar(campo) {
    const grupo = document.querySelector(`[data-campo="${campo}"]`)
    // En la fecha, al primer selector sin elegir
    const elemento = grupo
      ? [...grupo.querySelectorAll('select')].find(s => !s.value) ?? grupo.querySelector('select')
      : document.getElementById(campo)
    elemento?.focus()
  }

  // Para @input en el formulario: al corregir un campo, su aviso desaparece
  function corregir({ target }) {
    delete errores.value[target.closest('[data-campo]')?.dataset.campo ?? target.id]
  }

  // Para v-bind en el campo: el borde rojo y lo que lee el lector de pantalla
  const atributos = campo => (errores.value[campo]
    ? { class: 'campo-error', 'aria-invalid': true, 'aria-describedby': `error-${campo}` }
    : {})

  return { errores, comprobar, corregir, atributos }
}
