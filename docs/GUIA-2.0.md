# Guía de trabajo · StimulApp 2.0

Hoja de ruta para llevar StimulApp del TFC a producción. Cada fase termina con la app funcionando y con commits propios.
Marca `[x]` al completar cada tarea.

**Principios que se mantienen**
- Datos ficticios en el repo; credenciales solo en `.env`.
- A la IA solo se envían datos de rendimiento seudonimizados. La IA orienta, no diagnostica.
- Estética: granate `#7b1f2e`, beige `#f5f0e8`, Nunito, tarjetas blancas con borde izquierdo granate.
- Accesibilidad como requisito, no como extra.

---

## Fase 0 · Base
- [x] Sustituir Capacitor por PWA (`vite-plugin-pwa`)
- [x] Arreglar `.gitignore` (`frontend/dist` e informes generados)
- [x] Crear esta guía

## Fase 1 · Bugs críticos
- [x] Guardado de partida fiable: mostrar el error, reintentar y no perder la partida si caduca la sesión
- [x] Estados de error con "Reintentar" al cargar los juegos (Refrán, Intruso)
- [x] Refrán: evitar la doble puntuación con clics rápidos
- [x] Refrán: la ayuda no debe reanudar el temporizador tras responder
- [x] Refrán: barajar las opciones una sola vez por pregunta (Fisher-Yates)
- [x] Memory: no arrancar el reloj ni la vista previa hasta cerrar la ayuda
- [x] Memory: limpiar los `setTimeout` al salir o repetir; bloquear el tablero al acabar el tiempo
- [x] Intruso: tiempo total de partida correcto
- [x] Router: validar `dificultad`, añadir página 404 y redirigir desde login/registro si ya hay sesión
- [x] Backend: validar `puntuacion`, `duracion_segundos` y `completada` (tipo y rango)
- [x] Backend: respuesta correcta en `/register` y validación de campos en `/login`
- [x] Formularios: fechas válidas y botón deshabilitado mientras se envía

## Fase 2 · Backend listo para producción
- [x] Informes privados: fuera de la carpeta pública, nombres no predecibles y escape del HTML
- [x] Quitar `/test-informe` y `/test-inactividad`, o protegerlos solo para desarrollo
- [x] `express-rate-limit` en login, registro y check-email
- [x] CORS restringido al dominio de la app y `helmet`
- [x] Dependencias: subir `nodemailer` a la 10 y `puppeteer` a la 26 (cambios de versión mayor que `npm audit fix` no aplica)
- [ ] Probar el envío real de correos y PDF
- [x] Middleware de auth: rechazar cuentas inactivas
- [x] Contraseña de 8 caracteres o más; pedir la actual para cambiarla
- [x] Transacción de Sequelize al guardar partida y actualizar estadísticas
- [x] Emails fuera de la petición (no bloquear la respuesta)
- [x] Alerta al cuidador: separar por nivel, pausa entre avisos y comprobar que hay email
- [x] Recordatorio de inactividad: un aviso por periodo, solo a cuentas activas, try/catch por usuario
- [x] Migraciones (sustituyen a `database.sql` a mano); leer `DB_PORT`
- [ ] URLs configurables por `.env` (nada de `localhost` fijo); `VITE_API_URL` obligatoria en build
- [x] Separar `app.js` de `server.js` (para poder testear)
- [ ] Juegos y puntuaciones máximas desde la BD, no fijos en el código

## Fase 3 · Refactor de los juegos
- [ ] Composable `useJuego` (temporizador, pausas, modales, fin de partida, jugar otra vez)
- [ ] `ModalBase` (role dialog, Escape, foco atrapado y devuelto)
- [ ] Componentes `TableroJuego`, `FeedbackRespuesta`, `BarraProgreso` y `EstadoCarga`
- [ ] Limpiar código muerto (`App.vue` comentado, `defineEmits` sin usar) y CSS duplicado

## Fase 4 · Rediseño responsive y accesibilidad
- [x] Tokens de diseño en `:root` (espaciado, tipografía en `rem`, radios, sombras)
- [x] Zoom de accesibilidad con `font-size` en `rem` (sustituye a `zoom`)
- [ ] Layouts mobile-first con `dvh`; breakpoints 480 / 768 / 1024 y horizontal
- [x] Topbar única (sin botones flotantes duplicados) y logo en flujo normal
- [ ] Juegos: marcador compacto arriba y acción principal abajo; objetivos táctiles de 48 px o más
- [x] Memory e Intruso jugables con teclado (`<button>` + `aria-label`)
- [x] Imágenes del intruso con nombre para el lector de pantalla
- [x] Lector de pantalla: aciertos, fallos y avisos de tiempo
- [x] Botón «Escuchar» en refranes, intruso, ayudas y bienvenida, solo con voces instaladas en el dispositivo
- [ ] Probar los juegos con un lector real (NVDA y TalkBack) y valorar más tiempo en el nivel Avanzado
- [x] Estados que no dependan solo del color; `prefers-reduced-motion`
- [ ] Formularios: errores asociados al campo (`aria-describedby`, `aria-invalid`)
- [ ] Estadísticas: gráficos adaptables y resumen en lenguaje natural
- [ ] Manifest: `orientation: any`
- [ ] Revisión de contraste (WCAG 2.2 AA)

## Fase 5 · Tests
- [x] Tests del backend con `node --test` y Supertest
- [x] GitHub Actions: pasa los tests y compila el frontend en cada PR (`.github/workflows/comprobaciones.yml`)
- [ ] Tests del backend para las rutas de estadísticas
- [ ] Tests unitarios de composables
- [ ] Playwright: registro, login, partida completa de cada juego y perfil
- [ ] Pruebas en dispositivos reales (Android, iOS Safari, tablet)

## Fase 6 · Cuenta y privacidad
- [x] "Olvidé mi contraseña" (tabla `tokens` + email con enlace de un solo uso)
- [x] "Mantener la sesión iniciada" (`backend/services/sesionRecordadaService.js` y `frontend/src/services/sesionRecordada.js`)
- [ ] Foto de perfil desde PerfilView
- [x] Sesión de hoy: los tres juegos seguidos desde el menú, con el último nivel usado y los días seguidos
- [x] La sesión de hoy rota entre los cinco juegos (`backend/services/sesionService.js`)
- [x] Celebración breve al completar la sesión de hoy (sin animación con «reducir movimiento»)
- [x] Bienvenida en tres pasos en el primer uso, que se puede volver a ver desde el perfil
- [x] RGPD: consentimiento en el registro y al entrar, permiso y respuesta del cuidador, preferencias de correo
- [ ] RGPD: completar la política de privacidad (datos en `frontend/src/utils/privacidad.js`), revisarla con un profesional y poner `ES_BORRADOR` a `false`
- [x] RGPD: los informes llevan dentro la fuente y Chart.js, sin peticiones a Google ni a Cloudflare
- [x] RGPD: exportar mis datos y borrado real de la cuenta a los 30 días
- [ ] RGPD: plazo de conservación de datos (cuentas sin uso y las desactivadas antes de tener fecha de baja)

## Fase 7 · Panel del cuidador y roles
- [x] Permiso aparte para que el cuidador vea los resultados, desactivado por defecto (Perfil → Cuidador)
- [x] Entrada del cuidador con un enlace por correo de un solo uso y, si la crea, con contraseña (`backend/services/accesoCuidadorService.js`). Necesita `npm run db:migrar`
- [x] Panel de solo lectura: días jugados en cuatro semanas, cómo va en cada juego y evolución (`backend/services/panelCuidadorService.js`)
- [x] Registro del cuidador y personas a las que lleva la aplicación, sin correo ni contraseña: añadirlas, cambiar sus datos, descargarlos y borrarlos (`backend/services/personasGestionadasService.js`). Necesita `npm run db:migrar`
- [x] «Jugar con…»: el cuidador abre los juegos a nombre de la persona, sin perfil ni ajustes, y vuelve a su lista al terminar
- [x] El informe mensual y los avisos llegan también al cuidador que lleva la aplicación de otra persona, y los puede quitar en los datos de ella
- [ ] Antes de publicar, consultar con un profesional quién puede dar el consentimiento por otra persona y si hace falta el año de nacimiento
- [ ] Más adelante, residencias

Si la persona lleva su propia cuenta, el cuidador solo mira: no reactiva la cuenta ni cambia el perfil.

## Fase 8 · Contenido
- [x] Banco de más de 200 refranes, sin repetir por usuario hasta recorrerlo entero (`npm run db:refranes`)
- [ ] Seguir ampliando el banco de refranes
- [x] Encuentra el intruso: 83 rondas con dibujos de OpenMoji, sin repetir por usuario hasta recorrerlas (`npm run db:intrusos`)
- [x] Refranes en Avanzado: aceptar pequeñas erratas, sin dar por buenos los finales falsos (`frontend/src/utils/respuestaRefran.js`)
- [x] Entrada, registro y perfil: señalar cada error junto a su campo
- [ ] Refranes en Avanzado: aceptar versiones equivalentes del mismo refrán
- [x] Memory: las cartas giran al descubrirse y al taparse (sin animación con «reducir movimiento»)
- [x] Memory: 12 temas con dibujos de OpenMoji, sin repetir hasta que han salido todos (`frontend/src/utils/temasMemory.js`)
- [ ] Assets en SVG
- [ ] Nuevos juegos
- [x] Sonidos suaves al acertar y al fallar en los juegos, con un botón para quitarlos (`frontend/src/composables/useSonidos.js`)
- [x] Juego nuevo, La compra: pagar justo y dar el cambio (`frontend/src/views/CompraView.vue` y `frontend/src/utils/compra.js`). En una base de datos que ya existe, el juego se añade con `npm run db:migrar`
- [x] Juego nuevo, Paso a paso: ordenar los pasos de una tarea cotidiana (`frontend/src/views/PasosView.vue`; las tareas, en `frontend/src/utils/pasos.js`). También se añade con `npm run db:migrar`
- [x] Dificultad adaptativa: se sugiere cambiar de nivel tras tres partidas seguidas muy buenas o muy flojas (`backend/services/nivelService.js`). Necesita `npm run db:migrar`
- [ ] Revisar con profesionales los cortes de la sugerencia de nivel
- [ ] Revisar el umbral de alerta con profesionales

## Fase 9 · IA en los informes
- [ ] Comentario cualitativo en el informe mensual (solo datos seudonimizados; orienta, no diagnostica)

## Fase 10 · Despliegue
- [ ] Web y API en el mismo dominio (por ejemplo, `app.` y `api.`) y `BACKEND_URL` con `https://`: sin eso no funciona «Mantener la sesión iniciada»
- [ ] VPS con HTTPS, proxy inverso y proceso gestionado (pm2/systemd)
- [ ] Entorno de staging (se puede adelantar después de la fase 5)
- [ ] Backups de la BD, logs y monitorización
- [ ] README actualizado
