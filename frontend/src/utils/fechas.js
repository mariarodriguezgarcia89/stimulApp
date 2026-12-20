// Utilidades para los selectores de fecha de nacimiento (registro y perfil)

export const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

// Años desde el actual hasta 1900, el mínimo que acepta el backend
export function aniosNacimiento() {
  const actual = new Date().getFullYear()
  return Array.from({ length: actual - 1900 + 1 }, (_, i) => actual - i)
}

// Días que tiene el mes (con el año, para febrero en bisiesto); sin mes, 31
export function diasDelMes(mes, anio) {
  if (!mes) return 31
  return new Date(anio || 2000, mes, 0).getDate()
}

// La fecha existe y no es futura
export function fechaNacimientoValida(dia, mes, anio) {
  if (!dia || !mes || !anio) return false
  const fecha = new Date(anio, mes - 1, dia)
  return fecha.getMonth() === mes - 1 && fecha.getDate() === dia && fecha <= new Date()
}

// Formato AAAA-MM-DD que espera el backend
export function formatearFecha(dia, mes, anio) {
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}
