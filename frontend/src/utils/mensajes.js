// Textos centralizados de la interfaz: errores de formulario, instrucciones de juego y mensajes de feedback

// Longitud mínima de la contraseña (la misma que exige el backend)
export const MIN_PASSWORD = 8

export const mensajes = {
  // Mensajes de validación y error del registro
  nombreObligatorio: 'Por favor, escribe tu nombre para que sepamos cómo llamarte.',
  apellidosObligatorios: 'Por favor, escribe tus apellidos para completar tu perfil.',
  emailObligatorio: 'Necesitamos tu correo electrónico para crear tu cuenta.',
  emailInvalido: 'El correo no parece estar bien escrito. Asegúrate de que incluye una "@" (arroba) y termina en algo como .com o .es.',
  emailRegistrado: 'Este correo ya tiene una cuenta. Para entrar con él, pulsa «Inicia sesión aquí», más abajo.',
  passwordObligatoria: 'Es necesario que elijas una contraseña para proteger tu cuenta.',
  passwordMinima: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`,
  passwordActualIncorrecta: 'La contraseña actual no es correcta. Revísala y vuelve a escribirla.',
  passwordActualObligatoria: 'Para cambiar la contraseña, escribe primero tu contraseña actual.',
  fechaNacimientoObligatoria: 'Por favor, indica tu día, mes y año de nacimiento en los selectores.',
  fechaNacimientoInvalida: 'La fecha de nacimiento no es correcta. Revisa el día, el mes y el año.',
  confirmarPasswordObligatoria: 'Escribe la contraseña otra vez en la segunda casilla para confirmarla.',
  passwordsNoCoinciden: 'Las contraseñas no son iguales. Asegúrate de escribir exactamente lo mismo en las dos casillas para evitar errores.',
  errorRegistro: 'No hemos podido crear tu cuenta en este momento. Por favor, revisa los datos e inténtalo de nuevo.',

  // Mensajes de error del login
  emailEntrarObligatorio: 'Escribe tu correo electrónico.',
  passwordEntrarObligatoria: 'Escribe tu contraseña.',
  emailOPasswordIncorrectos: 'El correo o la contraseña no son correctos. Por favor, revísalos y vuelve a intentarlo.',
  errorLogin: 'Ha ocurrido un problema al entrar en tu cuenta. Por favor, inténtalo de nuevo en unos instantes.',

  // Mensajes de los consentimientos
  privacidadObligatoria: 'Para continuar, marca la casilla de la política de privacidad.',
  permisoCuidador: 'Para añadir a tu cuidador, marca la casilla que nos permite escribirle. Si prefieres no hacerlo, borra su correo.',
  emailCuidadorInvalido: 'El correo de tu cuidador no parece estar bien escrito. Revisa que tenga una "@" (arroba) y termine en algo como .com o .es.',
  emailCuidadorObligatorio: 'Escribe también el correo de tu cuidador, o borra su nombre.',

  // Mensajes de la recuperación de contraseña
  emailRecuperarObligatorio: 'Escribe el correo con el que creaste tu cuenta.',
  sinConexion: 'No se ha podido conectar con StimulApp. Comprueba tu conexión a internet e inténtalo de nuevo en unos minutos.',

  // Mensajes de éxito y error del perfil
  errorActualizarPerfil: 'No hemos podido guardar los cambios en tu perfil. Por favor, inténtalo de nuevo.',
  exitoActualizarPerfil: '✅ ¡Muy bien! Tus datos se han guardado correctamente.',

  // Límite de intentos del servidor (respuesta 429)
  demasiadosIntentos: 'Se han hecho demasiados intentos seguidos. Por seguridad, espera unos minutos y vuelve a intentarlo.',

  // Mensaje genérico de error de servidor
  errorServidor: 'Parece que hay un problema de conexión con nuestro servidor. No te preocupes, inténtalo más tarde.'
}

// Instrucciones de cada juego por nivel mostradas en el modal de inicio
export const instruccionesRefranFacil = [
  '📖 Verás la primera parte de un refrán popular español. ¡Seguro que lo conoces!',
  '👆 Pulsa la opción que creas que completa el refrán correctamente. Hay tres opciones para elegir.',
  '✅ Si aciertas, ¡genial! Ganas 10 puntos y puedes seguir al siguiente.',
  '❌ Si te equivocas, no te preocupes — te mostraremos cuál era la respuesta correcta.',
  '⏭ Si no recuerdas un refrán, puedes saltarlo sin ninguna penalización. ¡No pasa nada!',
  '🏁 Cuando termines los 10 refranes, verás un resumen con tu puntuación final.'
]

export const instruccionesRefranDificil = [
  '📖 Verás la primera parte de un refrán popular español. ¡A ver si lo recuerdas!',
  '✍️ Escribe en el cuadro de texto cómo termina el refrán. Si te equivocas en alguna letra, no pasa nada.',
  '⏱ Tienes 30 segundos para escribir tu respuesta. ¡Tómate tu tiempo pero no te despistes!',
  '✅ Si aciertas, ¡estupendo! Ganas 10 puntos y sigues adelante.',
  '❌ Si se acaba el tiempo o te equivocas, te mostraremos la respuesta correcta.',
  '⏭ Si no recuerdas un refrán, puedes saltarlo cuando quieras sin penalización.',
  '🏁 Al terminar los 10 refranes, verás un resumen con tu puntuación final.'
]

export const instruccionesMemoryFacil = [
  '🃏 Verás 8 cartas boca arriba durante 3 segundos. ¡Memoriza dónde está cada una!',
  '🔄 Después se voltearán y tendrás que encontrar las 4 parejas iguales.',
  '👆 Pulsa una carta para voltearla, luego pulsa otra para intentar emparejarla.',
  '✅ Si aciertas, ganas 10 puntos y las cartas se quedan visibles.',
  '❌ Si fallas, pierdes 3 puntos y las cartas se vuelven a voltear.',
  '🏁 La partida acaba cuando encuentras todas las parejas.'
]

export const instruccionesMemoryDificil = [
  '🃏 Verás 16 cartas boca arriba durante 3 segundos. ¡Memoriza dónde está cada una!',
  '🔄 Después se voltearán y tendrás que encontrar las 8 parejas iguales.',
  '👆 Pulsa una carta para voltearla, luego pulsa otra para intentar emparejarla.',
  '✅ Si aciertas, ganas 10 puntos y las cartas se quedan visibles.',
  '❌ Si fallas, pierdes 3 puntos y las cartas se vuelven a voltear.',
  '⏱ Tienes 60 segundos para encontrar todas las parejas. ¡Concentración!'
]

export const instruccionesIntrusoFacil = [
  '🖼️ Verás 4 imágenes en pantalla. Tres pertenecen a la misma categoría (por ejemplo, animales) y una no pertenece (el "intruso").',
  '🔍 Tu tarea es encontrar cuál es el intruso, el que no encaja con los demás.',
  '👆 Pulsa la imagen que crees que es el intruso para responder.',
  '✅ Si aciertas, ganas 10 puntos.',
  '💡 Después de cada respuesta, te explicaremos por qué ese era el intruso.',
  '🏁 La partida acaba después de 3 rondas.'
]

export const instruccionesIntrusoDificil = [
  '🖼️ Verás 4 imágenes en pantalla. Tres pertenecen a la misma categoría y una no pertenece (el "intruso").',
  '🤔 En este nivel las categorías son más sutiles, así que tendrás que pensar bien.',
  '⏱ Tienes 30 segundos para responder cada ronda. ¡No te despistes!',
  '👆 Pulsa la imagen que crees que es el intruso para responder.',
  '✅ Si aciertas, ganas 10 puntos.',
  '💡 Después de cada respuesta, te explicaremos por qué ese era el intruso.',
  '🏁 La partida acaba después de 3 rondas.'
]

export const instruccionesCompraFacil = [
  '🛒 Verás un producto con su precio.',
  '👆 Toca las monedas y los billetes de tu monedero para ponerlos en el mostrador.',
  '↩️ Si te equivocas, toca una pieza del mostrador para quitarla.',
  '💶 Cuando tengas el dinero justo, pulsa «Pagar».',
  '✅ Si aciertas a la primera, ganas 10 puntos. Si no, puedes corregirlo una vez.',
  '🏁 La partida acaba después de 5 compras.'
]

export const instruccionesCompraDificil = [
  '🛒 Verás un producto con su precio. Ahora los precios llevan céntimos.',
  '👆 Toca las monedas y los billetes de tu monedero para ponerlos en el mostrador. Tendrás que sumar de cabeza.',
  '💶 Cuando tengas el dinero justo, pulsa «Pagar».',
  '🤝 A veces te pagan a ti: calcula cuánto sobra y pulsa «Dar el cambio».',
  '✅ Si aciertas a la primera, ganas 10 puntos. Si no, puedes corregirlo una vez.',
  '⏱ Tienes un minuto para cada compra.',
  '🏁 La partida acaba después de 5 compras.'
]

export const instruccionesPasosFacil = [
  '📝 Verás una tarea de cada día con sus 4 pasos desordenados.',
  '👆 Toca el paso que se hace primero, luego el siguiente, y así hasta el último.',
  '💡 Si te equivocas, prueba con otro. Al segundo fallo te señalamos cuál es.',
  '✅ Cada tarea sin fallos son 10 puntos; con un solo fallo, 5.',
  '🏁 La partida acaba después de 3 tareas.'
]

export const instruccionesPasosDificil = [
  '📝 Verás una tarea de cada día con sus 6 pasos desordenados.',
  '👆 Toca el paso que se hace primero, luego el siguiente, y así hasta el último.',
  '💡 Si te equivocas, prueba con otro. Al segundo fallo te señalamos cuál es.',
  '✅ Cada tarea sin fallos son 10 puntos; con un solo fallo, 5.',
  '⏱ Tienes un minuto y medio para cada tarea.',
  '🏁 La partida acaba después de 3 tareas.'
]

export const mensajesTendencia = {
  titulos: {
    cargando: 'Calculando tu tendencia...',
    sin_datos: '¡Aún no has empezado!',
    pocas_partidas: 'Aún estamos conociendo tu ritmo 🎯',
    'por-encima': '¡Últimamente te estás superando!',
    'habitual': 'Sigues en tu línea habitual',
    'algo-por-debajo': 'Estos días vas un poco por debajo de lo habitual',
    'bastante-por-debajo': 'Este juego te está costando más estos días'
  },

  subtitulos: {
    sin_datos: 'Cuando juegues tu primera partida, aquí aparecerá tu progreso.',
    pocas_partidas: (partidas) =>
      `Llevas ${partidas} partida${partidas === 1 ? '' : 's'}. Necesitamos unas cuantas más del mismo nivel para ver tu evolución.`,
    ok: 'Comparamos tus 5 últimas partidas con las anteriores del mismo nivel.'
  },

  consejos: {
    sin_datos: 'Empieza por una partida en nivel Normal. ¡Lo importante es disfrutar mientras juegas!',
    pocas_partidas: 'Sigue jugando con tranquilidad. Cuantas más partidas tengamos, mejor podremos acompañarte.',
    positiva: '¡Sigue así! Si las partidas te resultan fáciles, puedes probar el nivel Avanzado para mantener el reto.',
    negativa: 'No te preocupes, las bajadas son normales y forman parte del aprendizaje. Prueba a jugar cuando estés descansado/a, sin prisa, y si lo necesitas vuelve al nivel Normal.',
    neutra: 'Mantenerse estable también es un logro. Si te apetece avanzar, prueba a subir la dificultad poco a poco.'
  }
}

export const mensajesStats = {
  total_partidas: 'Cuántas veces has jugado a este juego en total.',
  mejor_puntuacion: 'La puntuación más alta que has conseguido. ¡Tu marca personal!',
  puntuacion_media: 'El promedio de todas tus partidas. Refleja tu nivel habitual.',
  ultima_partida: 'El día que jugaste por última vez a este juego.'
}

export const mensajesGrafico = {
  titulo: 'Evolución de tus puntuaciones',
  descripcion: 'Cada punto representa una partida. La línea muestra cómo van cambiando tus resultados con el tiempo.',
  unaSolaPartida: 'Solo tienes una partida registrada. Juega al menos una más para ver cómo evoluciona tu rendimiento.'
}

export const mensajesComparar = {
  titulo: 'Comparar mis juegos',
  subtitulo: 'Aquí puedes ver cómo te va en cada juego.',
  todosBien: 'Vas bien en todos tus juegos',
  todosBienConDatos: 'Vas bien en los juegos que ya podemos comparar',
  iconos: { mejor: '🏆', estable: '➖', peor: '📉' },
  etiquetas: {
    mejor: 'Donde más destacas',
    estable: 'Donde te mantienes',
    peor: 'Donde puedes mejorar',
    sin_datos: 'Aún sin datos suficientes'
  },
  consejos: {
    mejor: '¡Sigue jugando aquí, lo estás haciendo genial!',
    estable: 'Mantenerte estable también es un logro. Si quieres avanzar, prueba la dificultad Avanzada.',
    peor: 'Tranquilo/a, las bajadas son normales. Prueba a jugar más relajado/a o vuelve al nivel Normal.',
    sin_datos: 'Juega unas cuantas partidas más y aquí podrás ver tu evolución.'
  }
}

// Elementos del tablero de ayuda de cada juego (iconos y descripciones del HUD)
const elementoSalir = { icono: '✕', nombre: 'Salir', descripcion: 'Abandona la partida y vuelve al menú principal.' }
const elementoAyuda = { icono: '❓', nombre: 'Ayuda', descripcion: 'Vuelve a ver estas instrucciones en cualquier momento.' }
const elementoTiempo = { icono: '⏱', nombre: 'Tiempo', descripcion: 'Los segundos que te quedan para responder.' }

export const elementosTableroRefran = (dificultad) => [
  { icono: '📖', nombre: 'Refrán', descripcion: 'Indica en qué refrán vas de los 10 en total.' },
  { icono: '⭐', nombre: 'Puntos', descripcion: 'Los puntos que llevas acumulados. Ganas 10 por cada acierto.' },
  { icono: '✅', nombre: 'Aciertos', descripcion: 'Cuántos refranes has completado correctamente.' },
  ...(dificultad === 'dificil' ? [elementoTiempo] : []),
  elementoSalir,
  elementoAyuda
]

export const elementosTableroMemory = (dificultad) => [
  { icono: '✅', nombre: 'Aciertos', descripcion: 'Cuántas parejas has encontrado.' },
  { icono: '⭐', nombre: 'Puntos', descripcion: 'Los puntos que llevas. Ganas 10 por cada pareja, pierdes 3 por fallo.' },
  { icono: '❌', nombre: 'Fallos', descripcion: 'Veces que has volteado dos cartas que no formaban pareja.' },
  ...(dificultad === 'dificil' ? [elementoTiempo] : []),
  elementoSalir,
  elementoAyuda
]

export const elementosTableroCompra = (dificultad) => [
  { icono: '🛒', nombre: 'Compra', descripcion: 'Indica en qué compra vas de las 5 en total.' },
  { icono: '⭐', nombre: 'Puntos', descripcion: 'Los puntos que llevas acumulados. Ganas 10 por cada acierto a la primera.' },
  { icono: '✅', nombre: 'Aciertos', descripcion: 'Cuántas compras has resuelto a la primera.' },
  ...(dificultad === 'dificil' ? [elementoTiempo] : []),
  elementoSalir,
  elementoAyuda
]

export const elementosTableroPasos = (dificultad) => [
  { icono: '📝', nombre: 'Tarea', descripcion: 'Indica en qué tarea vas de las 3 en total.' },
  { icono: '⭐', nombre: 'Puntos', descripcion: 'Los puntos que llevas acumulados.' },
  { icono: '✅', nombre: 'Aciertos', descripcion: 'Cuántas tareas has ordenado sin equivocarte.' },
  ...(dificultad === 'dificil' ? [elementoTiempo] : []),
  elementoSalir,
  elementoAyuda
]

export const elementosTableroIntruso = (dificultad) => [
  { icono: '🖼️', nombre: 'Ronda', descripcion: 'Indica en qué ronda vas del total.' },
  { icono: '⭐', nombre: 'Puntos', descripcion: 'Los puntos que llevas acumulados. Ganas 10 por cada acierto.' },
  { icono: '✅', nombre: 'Aciertos', descripcion: 'Cuántos intrusos has encontrado correctamente.' },
  ...(dificultad === 'dificil' ? [elementoTiempo] : []),
  elementoSalir,
  elementoAyuda
]
