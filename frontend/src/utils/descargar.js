// Guarda en el dispositivo un archivo recibido de la API (Blob)
export function descargar(datos, nombre) {
  const url = URL.createObjectURL(datos)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  document.body.append(enlace)
  enlace.click()
  enlace.remove()
  // Algunos navegadores leen el archivo un poco después del clic
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
