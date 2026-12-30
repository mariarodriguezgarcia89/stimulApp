![Portada de StimulApp: tres pantallas del móvil con los juegos del refrán, las parejas y el intruso](docs/capturas/portada.webp)

<p align="center">
  <img alt="Vue 3" src="https://img.shields.io/badge/Vue_3-7b1f2e?logo=vuedotjs&logoColor=white">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-7b1f2e?logo=nodedotjs&logoColor=white">
  <img alt="Express" src="https://img.shields.io/badge/Express-7b1f2e?logo=express&logoColor=white">
  <img alt="MariaDB" src="https://img.shields.io/badge/MariaDB-7b1f2e?logo=mariadb&logoColor=white">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-7b1f2e?logo=pwa&logoColor=white">
  <a href="https://github.com/mariarodriguezgarcia89/stimulapp/actions/workflows/comprobaciones.yml"><img alt="Comprobaciones" src="https://github.com/mariarodriguezgarcia89/stimulapp/actions/workflows/comprobaciones.yml/badge.svg?branch=master"></a>
  <img alt="Licencia MIT" src="https://img.shields.io/badge/licencia-MIT-c98a3c">
</p>

# 🧠 StimulApp

**Juegos cortos cada día para mantener la mente activa, pensados para personas mayores.**

StimulApp se dirige a personas mayores sin deterioro cognitivo o con un grado leve-moderado. Cada juego trabaja un área distinta, la app compara a cada persona consigo misma y, si ella lo autoriza, avisa a su cuidador cuando el rendimiento baja. Nació como Trabajo Final de Ciclo de 2º DAM y parte de mi formación en Psicología y Gerontología Clínica.

<details>
<summary>🇬🇧 English summary</summary>

<br>

StimulApp is a cognitive stimulation web app for older adults, built as my final project for the Higher Technician Degree in Multiplatform Application Development (DAM). It offers five cognitive games with two difficulty levels, tracks each user's performance over time, emails the caregiver automatically when performance drops, and sends a monthly PDF report.

**Stack:** Vue 3, Pinia, Node.js, Express, Sequelize, MariaDB, JWT, Puppeteer, Nodemailer, node-cron.

The design draws on my background in Psychology and Clinical Gerontology: accessibility controls are always visible, forms show one field per screen, and caregiver reports break down performance by cognitive area.

</details>

## 👀 Así se ve

| 📖 Acaba el refrán | 🃏 Memory | 🔍 Encuentra el intruso |
|:---:|:---:|:---:|
| <img src="docs/capturas/refran.webp" width="230" alt="Refrán a medias con tres finales para elegir"> | <img src="docs/capturas/memory.webp" width="230" alt="Ocho cartas de animales del mar"> | <img src="docs/capturas/intruso.webp" width="230" alt="Cuatro dibujos, uno de ellos fuera de lugar"> |
| Lenguaje y memoria semántica | Memoria visual | Atención y funciones ejecutivas |

| 🛒 La compra | 📝 Paso a paso |
|:---:|:---:|
| <img src="docs/capturas/compra.webp" width="230" alt="Un cruasán de 2,50 € y el monedero para pagarlo"> | <img src="docs/capturas/pasos.webp" width="230" alt="Los cuatro pasos para plantar una semilla, desordenados"> |
| Cálculo y funciones ejecutivas | Planificación y funciones ejecutivas |

**La sesión de hoy** encadena tres juegos, que van cambiando cada día, y recuerda por dónde ibas:

![Menú con la sesión de hoy a medias: un juego hecho y dos por hacer](docs/capturas/menu-web.webp)

**Las estadísticas** explican cómo va cada juego en lenguaje llano:

![Estadísticas con la tendencia, las cifras principales y la gráfica de puntuaciones](docs/capturas/estadisticas-web.webp)

<details>
<summary>🌙 Modo oscuro</summary>

<br>

![El mismo menú en modo oscuro](docs/capturas/oscuro-web.webp)

</details>

## ✨ Lo nuevo de la versión 2

- **Bienvenida guiada** la primera vez que se entra.
- **Dos juegos nuevos**: La compra (pagar justo y dar el cambio) y Paso a paso (ordenar los pasos de una tarea cotidiana).
- **Sesión de hoy**, con tres juegos que van rotando y los días seguidos que llevas jugando.
- **Contenido que no se repite**: más de 200 refranes, 83 rondas del Intruso y 12 temas de Memory.
- **Juegos accesibles** con teclado y lector de pantalla.
- **Botón «Escuchar»**, que lee en alto los refranes, las explicaciones y las instrucciones.
- **Sonidos suaves** al acertar y al fallar, que se pueden quitar.
- **Entrada para cuidadores**: ven cómo le va a la persona, con su permiso, y pueden llevarle la aplicación si ella no puede.
- **Privacidad de verdad**: consentimientos, permiso del cuidador, descarga de los datos y borrado real de la cuenta a los 30 días.
- **Informes sin terceros**: abrirlos no pide nada a Google ni a otros servidores.
- **Mantener la sesión iniciada**, para no escribir la contraseña cada vez.
- **Contraseña olvidada**: se recupera con un enlace por correo.

---

## 🎮 Funcionalidades principales

### 👤 Autenticación y perfil
- **Registro e inicio de sesión** con correo y contraseña, protegido mediante tokens JWT.
- **Mantener la sesión iniciada** (opcional): el token dura 1 hora y una cookie `httpOnly` permite renovarlo durante 60 días desde el último uso. En la base de datos solo se guarda su huella. Se anula al cerrar sesión, al cambiar la contraseña (en los demás dispositivos) y al eliminar la cuenta.
- **Recuperación de contraseña**: se envía por correo un enlace que caduca en 1 hora y solo sirve una vez. En la base de datos se guarda únicamente su huella (SHA-256).
- **Perfil de usuario** editable: nombre, apellidos, fecha de nacimiento y datos del cuidador.
- **Consentimientos**: para usar la app hay que aceptar la política de privacidad vigente (`/privacidad`); si cambia, se vuelve a pedir al entrar.
- **Permiso del cuidador**: la persona autoriza el envío y el cuidador lo acepta desde un correo. Hasta entonces no recibe ningún resultado, y puede darse de baja desde cualquier mensaje.
- **Entrada para cuidadores** (`/cuidador/entrar`): si la persona le da un permiso aparte, el cuidador entra al aceptar la invitación. En otro dispositivo, con un enlace por correo que caduca a los 15 minutos y sirve una vez. Desde él puede crear una contraseña, si va a entrar a menudo. El dispositivo le recuerda mientras entre al menos una vez cada 30 días. Ve los días que ha jugado la persona en las últimas cuatro semanas, cómo va en cada juego comparada consigo misma y una gráfica de evolución. Solo puede mirar, y deja de ver a la persona en cuanto ella retira el permiso.
- **Personas que no pueden llevar su cuenta** (`/cuidador/registro`): el cuidador se registra con su correo y las añade sin que necesiten correo ni contraseña. Indica quién da el permiso para guardar sus resultados y puede cambiar, descargar o borrar sus datos, con 30 días para recuperarlos. Recibe el informe mensual y los avisos si lo deja marcado. Con «Jugar con…» abre los juegos a nombre de la persona, sin perfil ni ajustes, y «Terminar» vuelve a su lista.
- **Preferencias de correo**: el informe mensual y el recordatorio se activan o desactivan por separado.
- **Descarga de datos**: cada persona puede guardar una copia de todo lo suyo en una página legible o en JSON.
- **Eliminación de cuenta**: se cierra al momento, se puede recuperar durante 30 días al iniciar sesión y después una tarea diaria borra el perfil, las partidas, las estadísticas y los informes.
- **Cierre de sesión**.
- Las rutas privadas están protegidas: si el usuario no está autenticado, se redirige automáticamente al login.

### 🕹️ Juegos cognitivos

Cada juego tiene dos niveles de dificultad: **Normal** y **Avanzado**.

- **Acaba el refrán** — Se muestra la primera parte de un refrán popular y el usuario debe completarlo. En nivel Normal, elige entre tres opciones; en nivel Avanzado, escribe la respuesta libremente. Se perdonan las erratas pequeñas y se enseña cómo se escribe.

- **Memory** — Juego clásico de memoria visual. Cada partida tiene un tema distinto (12 en total: frutas, animales, instrumentos...). En nivel Normal hay 8 cartas con dibujos fáciles de distinguir; en nivel Avanzado, 16 cartas con dibujos más parecidos y 60 segundos.

- **Encuentra el intruso** — Se muestran cuatro imágenes y el usuario debe identificar cuál no pertenece al grupo. En nivel Normal las diferencias son evidentes; en nivel Avanzado son semánticamente más sutiles.

- **La compra** — Aparece un producto con su precio y hay que pagarlo con monedas y billetes. Son cinco compras por partida. En nivel Normal los precios son sencillos, se ve la suma y no hay tiempo; en nivel Avanzado llevan céntimos, a veces hay que dar el cambio y hay un minuto por compra. Cada compra se puede corregir una vez.

- **Paso a paso** — Aparece una tarea cotidiana, como poner la lavadora o ir al médico, con sus pasos desordenados, y hay que tocarlos en orden. Son tres tareas por partida y no se repiten hasta que han salido todas. En nivel Normal tienen cuatro pasos y no hay tiempo; en nivel Avanzado, seis pasos y un minuto y medio por tarea. Al segundo fallo en un paso se señala cuál toca.

La **sesión de hoy** encadena tres de los cinco juegos, una partida de cada uno. Van rotando según los días que ha jugado la persona, así que en cinco sesiones sale tres veces cada juego. Usa el último nivel que se jugó, o el que se haya elegido para la próxima vez. Se puede dejar a medias y seguir más tarde, también en otro dispositivo.

**El nivel se adapta, pero decide la persona.** Tras tres partidas seguidas muy buenas en Normal, la aplicación propone probar Avanzado; si cuestan mucho en Avanzado, propone volver a Normal. Va juego a juego y, si dice que no, no se le vuelve a preguntar hasta cinco partidas después. Los porcentajes que se usan son orientativos, no están validados.

### 📊 Estadísticas y seguimiento
- **Panel de estadísticas** con evolución de puntuaciones mediante gráficas (ApexCharts).
- **Análisis de tendencia**: compara las últimas 5 partidas con las anteriores del mismo nivel y dice si la persona está por encima, en su línea habitual o por debajo.
- **Comparativa entre juegos**: destaca el mejor y señala los que están por debajo de lo habitual, solo si los hay.

### 📧 Comunicación con el cuidador
- **Alertas automáticas**: si la media de las últimas 3 partidas de un juego queda más de 2 desviaciones típicas por debajo de lo habitual en ese mismo nivel, se envía un correo de aviso al cuidador registrado (como mucho uno por juego cada 7 días).
- **Informes mensuales en PDF**: el día 1 de cada mes se genera y envía automáticamente un informe detallado al usuario y al cuidador, con gráficas, análisis por juego y recomendaciones personalizadas. Si no hay partidas suficientes para comparar, lo dice en lugar de valorar.
- **Informes sin terceros**: la letra y los gráficos van dentro de cada informe, así que al abrirlo no se pide nada a otros servidores.
- **Criterio de rendimiento**: informe, alertas y estadísticas comparan a cada persona consigo misma, con sus partidas del mismo juego y nivel. Hasta 1 desviación típica de diferencia es su línea habitual; más de 2 por debajo es una bajada importante. Solo se recomienda consultar con un profesional si se repite dos meses seguidos. Son cortes orientativos, no baremos clínicos validados.
- **Recordatorio de inactividad**: si el usuario lleva 7 días sin jugar, recibe un correo de recordatorio (uno por cada periodo de inactividad y solo en cuentas activas).

### ♿ Accesibilidad
- **Modo oscuro** para reducir la fatiga visual.
- **Ajuste de tamaño de texto** para usuarios con dificultades visuales.
- **Juegos con teclado**: los cinco se juegan sin ratón, y las ventanas mantienen el foco dentro y lo devuelven al cerrarse.
- **Lector de pantalla**: se leen las cartas, las imágenes, los resultados y el aviso de que quedan 10 segundos.
- **Botón «Escuchar»**: usa solo las voces instaladas en el dispositivo, sin enviar los textos fuera. Si no hay ninguna en español, no aparece.
- **Aciertos y fallos con un signo**, no solo con el color, y sin animaciones para quien las tenga reducidas en su dispositivo.
- **Sonidos opcionales**: acompañan al acierto y al fallo, y se quitan con un botón durante el juego.
- Diseño adaptado a dispositivos móviles.

---

## 🧭 Decisiones de diseño

StimulApp parte de mi formación en Psicología y Gerontología Clínica. Por eso muchas decisiones no son solo técnicas: salen de pensar en quién va a usar la app.

### Pensada para personas mayores

- **Un campo por pantalla en los formularios.** El registro va paso a paso, para no saturar a la persona con demasiada información a la vez. Si falta algo, el aviso sale junto al campo que hay que corregir.
- **Mensajes de error en lenguaje llano**, sin tecnicismos.
- **Controles de accesibilidad siempre visibles.** El modo oscuro y el tamaño de texto están a mano, no escondidos en un menú de ajustes.
- **Dos niveles de dificultad por juego**, para cubrir tanto a personas sin deterioro cognitivo como a personas con deterioro leve-moderado.

### Cada juego trabaja un área cognitiva

| Juego | Área que estimula |
|---|---|
| Acaba el refrán | Lenguaje y memoria semántica |
| Encuentra el intruso | Atención y funciones ejecutivas |
| Memory | Memoria visual |
| La compra | Cálculo y funciones ejecutivas |
| Paso a paso | Planificación y funciones ejecutivas |

Gracias a esta separación, el informe del cuidador analiza el rendimiento por área cognitiva y no solo por juego.

### Seguimiento y alertas

- **Cada persona se compara consigo misma.** La tendencia compara sus últimas 5 partidas con su propia media histórica, no con una referencia general.
- **Alerta al cuidador** cuando la media de las últimas 3 partidas de un juego queda más de 2 desviaciones típicas por debajo de lo habitual en el mismo nivel (hacen falta al menos 8 partidas previas y se envía como mucho un aviso por juego cada 7 días). Es un umbral orientativo: en un uso real habría que revisarlo con profesionales de la gerontopsicología y ajustarlo a la evidencia empírica.
- **Dos informes distintos:** uno para el usuario, con lenguaje cercano, y otro para el cuidador, con una valoración orientativa por área.

### Decisiones técnicas

- **Las estadísticas se recalculan en la misma petición que guarda la partida**, en una sola operación. El panel siempre muestra datos coherentes, sin llamadas extra al servidor.
- **La accesibilidad cuelga del elemento raíz.** El modo oscuro y el zoom cambian un atributo en `<html>`, así que cualquier vista nueva hereda estas opciones sin trabajo adicional.
- **Doble protección de rutas:** un guard de Vue Router comprueba el token antes de navegar y un interceptor de Axios cierra la sesión ante cualquier respuesta 401.
- **MariaDB** porque los datos son relacionales (usuarios, partidas, estadísticas) y las estadísticas necesitan JOINs y agregaciones. Además, era el sistema que usé en las prácticas.

### Problemas que resolví por el camino

- **Gráficas en blanco en los PDF.** PDFKit no renderizaba las gráficas, así que cambié a Puppeteer. Puppeteer capturaba la página antes de que Chart.js terminara de pintar; lo resolví marcando `window.chartsReady` al acabar y esperando a esa señal con `waitForFunction`.
- **El modo oscuro invertía toda la página.** Un `:global()` dentro de un `<style scoped>` acababa aplicándose al `<html>`. Moví todas las reglas de modo oscuro a `main.css` y los estilos scoped quedaron solo para estructura.
- **Pinia usado antes de existir.** Llamar a `useAuthStore()` en el nivel superior del router rompía el arranque; lo pasé dentro del `beforeEach`.
- **El zoom de accesibilidad desbordaba elementos.** `transform: scale()` agranda visualmente pero no afecta al flujo del documento; lo cambié por `zoom` sobre el elemento raíz.

Todos los detalles están en la [memoria del TFC](docs/).

---

## 🛠️ Tecnologías utilizadas

| Capa | Tecnología |
|------|-----------|
| Frontend | Vue 3 + Vite, Pinia, Vue Router, Axios, ApexCharts |
| Backend | Node.js, Express, Sequelize ORM, JWT, bcryptjs |
| Base de datos | MariaDB |
| Correo | Nodemailer |
| Informes PDF | Puppeteer |
| Tareas automáticas | node-cron |

---

## 🏗️ Arquitectura

![Arquitectura de StimulApp](docs/arquitectura.png)

> El diagrama y la documentación de `docs/` son los de la entrega del TFC. La base de datos actual está en `backend/migrations/`.

En la carpeta [`docs/`](docs/) están también el diagrama entidad-relación, el diagrama UML, el mapa de navegación, ejemplos de los informes PDF y la memoria completa del TFC.

---

## 📁 Estructura del proyecto

```
StimulApp/
├── backend/
│   ├── config/          # Configuración de la conexión a la base de datos
│   ├── jobs/            # Tareas programadas: envío de informes y alertas de inactividad
│   ├── middleware/      # Verificación del token JWT en rutas protegidas
│   ├── migrations/      # Migraciones: crean y cambian las tablas de la base de datos
│   ├── models/          # Modelos de datos: Usuario, Juego, Partida, Estadística, etc.
│   ├── routes/          # Endpoints de la API REST organizados por entidad
│   ├── seeds/           # Script para poblar la base de datos con datos de ejemplo
│   ├── services/        # Lógica de negocio: generación de informes y envío de correos
│   ├── templates/       # Plantilla HTML base para los informes mensuales
│   ├── storage/         # Informes generados, fuera de la carpeta pública y del repositorio
│   ├── tests/           # Tests de la API (npm test)
│   ├── .env.example     # Plantilla de configuración (ver sección de configuración)
│   ├── app.js           # La aplicación Express: middlewares y rutas (la usan los tests)
│   └── server.js        # Punto de entrada: arranca el servidor y programa las tareas
└── frontend/
    ├── public/          # Imágenes estáticas de los juegos
    └── src/
        ├── assets/      # Recursos gráficos: logo, fondos, avatar por defecto
        ├── components/  # Componentes reutilizables: barra de navegación, modales
        ├── composables/ # Lógica compartida entre vistas (ej: gestión de partidas)
        ├── router/      # Definición de rutas y protección de páginas privadas
        ├── services/    # Funciones para comunicarse con la API del backend
        ├── stores/      # Estado global de la aplicación con Pinia
        ├── utils/       # Textos y mensajes centralizados
        └── views/       # Pantallas principales de la aplicación
```

---

## ✅ Requisitos previos

Antes de instalar el proyecto, asegúrate de tener instalado lo siguiente en tu máquina:

- **[Node.js](https://nodejs.org/) v22.12 o superior (rama 22)** — entorno de ejecución de JavaScript necesario tanto para el backend como para el frontend. Al instalarlo, se instala también `npm` automáticamente.
- **[npm](https://www.npmjs.com/) v10.x** — gestor de paquetes de Node.js, necesario para instalar las dependencias del proyecto.
- **[MariaDB](https://mariadb.org/) v10.6 o superior** — sistema de base de datos donde se almacenará toda la información de la aplicación.

> 💡 Puedes comprobar las versiones instaladas ejecutando `node -v`, `npm -v` y `mariadb --version` en la terminal.

---

## 📦 Instalación

### 1. Clonar el repositorio

```bash
git clone https://github.com/mariarodriguezgarcia89/stimulapp.git
cd stimulapp
```

### 2. Instalar dependencias del backend

```bash
cd backend
npm install
```

Este comando descarga e instala todas las librerías que necesita el servidor (Express, Sequelize, JWT, etc.).

### 3. Instalar dependencias del frontend

```bash
cd ../frontend
npm install
```

Este comando instala las librerías del cliente (Vue 3, Pinia, Axios, etc.).

---

## ⚙️ Configuración

### Base de datos

Crea la base de datos en MariaDB antes de arrancar el servidor por primera vez. Puedes hacerlo desde **DBeaver** siguiendo estos pasos:

1. Abre DBeaver y conéctate a tu servidor MariaDB
2. En el panel izquierdo, haz click derecho sobre tu conexión → **Create → Database**
3. Escribe `stimulapp` como nombre y pulsa **OK**

O si prefieres ejecutarlo directamente como sentencia SQL, abre un editor SQL en DBeaver (**SQL Editor → New SQL Script**) y ejecuta:

```sql
CREATE DATABASE stimulapp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Tablas (migraciones)

Las tablas se crean con **migraciones**: cada cambio en la estructura de la base de datos es un archivo de `backend/migrations/` que sabe aplicarse (`up`) y deshacerse (`down`). La tabla `SequelizeMeta` guarda cuáles se han aplicado ya, así que solo se ejecutan las nuevas.

Con el `.env` configurado (siguiente apartado), desde la carpeta `backend/`:

```bash
npm run db:migrar     # aplica las migraciones pendientes
npm run db:estado     # muestra cuáles están aplicadas (up) y cuáles no (down)
npm run db:deshacer   # deshace la última migración aplicada
```

> 💡 **Si tu base de datos ya tenía las tablas** (creadas antes de la versión 2.0), la migración inicial no debe ejecutarse. Márcala como hecha y aplica solo las demás:
>
> ```sql
> CREATE TABLE IF NOT EXISTS SequelizeMeta (name VARCHAR(255) NOT NULL PRIMARY KEY);
> INSERT INTO SequelizeMeta (name) VALUES ('20261221000000-esquema-inicial.js');
> ```
>
> Después, `npm run db:migrar`.

### Variables de entorno

El proyecto utiliza variables de entorno para gestionar las credenciales de forma segura, evitando que datos sensibles queden expuestos en el código fuente.

**Pasos:**

1. Entra en la carpeta `backend/`
2. Copia el archivo `.env.example` y renómbralo a `.env`:
   ```bash
   cp .env.example .env
   ```
3. Abre el archivo `.env` y rellena cada valor con tus datos reales:

```env
# Base de datos
DB_HOST=localhost        # Dirección del servidor de base de datos (normalmente localhost)
DB_PORT=3306             # Puerto de MariaDB (3306 por defecto)
DB_NAME=stimulapp        # Nombre de la base de datos que has creado
DB_USER=tu_usuario       # Usuario de MariaDB con acceso a esa base de datos
DB_PASSWORD=tu_contraseña

# Autenticación
JWT_SECRET=una_clave_secreta_larga_y_segura   # Cadena aleatoria usada para firmar los tokens

# Correo (necesario para alertas al cuidador e informes mensuales)
EMAIL_USER=tu_correo@gmail.com
EMAIL_PASS=tu_contraseña_de_aplicacion

# URLs públicas (enlaces de los correos e informes). FRONTEND_URL es también el único
# origen que CORS deja llamar a la API; admite varios separados por comas
BACKEND_URL=http://localhost:3000
FRONTEND_URL=http://localhost:5173

# Producción: número de proxies delante del servidor (normalmente 1). Vacío en local
TRUST_PROXY=
```

> 📧 **¿Cómo obtener la contraseña de aplicación de Gmail?**
> La contraseña de aplicación es un código de 16 caracteres que Google genera específicamente para que aplicaciones externas puedan enviar correos desde tu cuenta, sin usar tu contraseña real.
>
> Pasos:
> 1. Accede a tu cuenta de Google y ve a **Gestionar tu cuenta de Google → Seguridad**
> 2. Activa la **verificación en dos pasos** si no la tienes activada (es obligatorio)
> 3. Una vez activada, busca **Contraseñas de aplicaciones** en el mismo apartado de Seguridad
> 4. Selecciona "Correo" como aplicación y "Otro" como dispositivo (ponle el nombre que quieras, ej: *StimulApp*)
> 5. Google te generará un código de 16 caracteres — cópialo y pégalo como valor de `EMAIL_PASS`

> ⚠️ El archivo `.env` **nunca debe subirse al repositorio**. Ya está incluido en `.gitignore` para evitarlo.

**Frontend** — crea el archivo `frontend/.env`:

```env
VITE_API_URL=http://localhost:3000
```

> 💡 Esta variable indica al frontend la URL base del backend. Vite la inyecta en el bundle en tiempo de compilación, por lo que si la cambias debes volver a ejecutar `npm run dev` o `npm run build`.

---

## 🌱 Carga de datos de ejemplo

Una vez creadas las tablas con `npm run db:migrar`, ejecuta el script de seed desde la carpeta `backend/`:

```bash
node seeds/seed.js
```

Este script insertará de forma automática:

- Los **5 juegos** disponibles en la aplicación
- **3 usuarios de prueba** con los que podrás navegar y probar todas las funcionalidades
- **Más de 200 refranes** para el juego *Acaba el refrán* (están en `backend/data/refranes.js`)
- **83 rondas** para el juego *Encuentra el intruso*: 41 de nivel Normal y 42 de nivel Avanzado (están en `backend/data/intrusos.js`)

> 💡 El script es seguro de ejecutar varias veces: usa `findOrCreate` internamente, por lo que no duplicará datos si ya existen.

Para añadir solo los refranes o las rondas que falten, sin los usuarios de prueba:

```bash
npm run db:refranes
npm run db:intrusos
```

### 👤 Usuarios de prueba

| Nombre | Email | Contraseña |
|--------|-------|-----------|
| Sergio González | sergio.gonzalez@example.com | password123 |
| María Rodríguez | maria.rodriguez@example.com | password123 |
| Juan Pérez | juan.perez@example.com | password123 |

---

## 🚀 Arranque

Es necesario tener **tanto el backend como el frontend en ejecución** para que la aplicación funcione correctamente. Abre dos terminales distintas:

### Terminal 1 — Backend

```bash
cd backend
npm run dev
```

El servidor estará disponible en `http://localhost:3000`. Verás en la consola mensajes de confirmación de conexión a la base de datos y al servidor de correo.

> 📬 Los informes mensuales y los recordatorios de inactividad se envían solos con un cron. Para lanzarlos a mano (desde `backend`):
> `npm run correos:informes` o `npm run correos:inactividad`. **Ojo: envían correos reales** a los usuarios de la base de datos configurada en `.env`.

### Terminal 2 — Frontend

```bash
cd frontend
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`. Ábrela en el navegador para empezar a usarla.

### Tests

Desde la carpeta `backend/`:

```bash
npm test
```

Usan el runner de tests que trae Node (`node:test`) y `supertest`, que hace peticiones a la aplicación sin abrir ningún puerto ni enviar correos.

En cada PR, GitHub Actions pasa estos tests y compila el frontend (`.github/workflows/comprobaciones.yml`).

---

## 👩‍💻 Autora

**María Rodríguez García**
2º DAM — Trabajo Final de Ciclo 2025/2026

---

## 📄 Licencia

Este proyecto se distribuye bajo la licencia MIT. Consulta el archivo [LICENSE](LICENSE).

Los dibujos de `frontend/public/intrusos/dibujos` son de [OpenMoji](https://openmoji.org), con licencia [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es).
