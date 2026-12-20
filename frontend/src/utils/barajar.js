// Devuelve una copia del array barajada con Fisher-Yates (todas las ordenaciones igual de probables).
// sort(() => Math.random() - 0.5) no sirve: sesga el resultado según el motor del navegador.
export function barajar(lista) {
    const copia = [...lista]
    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[copia[i], copia[j]] = [copia[j], copia[i]]
    }
    return copia
}
