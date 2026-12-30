// Utilidades de fechas: selectores de la fecha de nacimiento (registro y perfil) y cuándo se jugó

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

// «hoy», «ayer», «hace 3 días» y, a partir de una semana, «el 3 de diciembre»
export function haceCuanto(fecha, ahora = new Date()) {
  const cuando = new Date(fecha)
  const medianoche = f => Date.UTC(f.getFullYear(), f.getMonth(), f.getDate())
  const dias = Math.round((medianoche(ahora) - medianoche(cuando)) / 86400000)
  if (dias <= 0) return 'hoy'
  if (dias === 1) return 'ayer'
  if (dias < 7) return `hace ${dias} días`
  const otroAnio = cuando.getFullYear() !== ahora.getFullYear()
  return `el ${cuando.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', ...(otroAnio && { year: 'numeric' }) })}`
}
