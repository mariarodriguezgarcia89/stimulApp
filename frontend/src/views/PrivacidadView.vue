<script setup>
// Política de privacidad en lenguaje claro. Es pública: se enlaza desde el registro y los correos
import { useRouter } from 'vue-router'
import { RESPONSABLE, ALOJAMIENTO, ES_BORRADOR, VERSION_PRIVACIDAD } from '@/utils/privacidad.js'

const router = useRouter()
// Abierta en otra pestaña o desde un correo no hay página anterior
const hayAnterior = Boolean(window.history.state?.back)
const fecha = new Date(`${VERSION_PRIVACIDAD}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
</script>

<template>
  <main class="pagina">
    <article class="caja">
      <h1>Política de privacidad</h1>
      <p v-if="ES_BORRADOR" class="borrador"><strong>Borrador.</strong> Faltan los datos del responsable y la revisión de un profesional.</p>
      <p>Última actualización: {{ fecha }}.</p>

      <h2>Lo más importante</h2>
      <ul>
        <li>Guardamos tu perfil y los resultados de tus partidas para mostrarte cómo vas.</li>
        <li>No vendemos tus datos ni los usamos para publicidad.</li>
        <li>Tu cuidador solo recibe o ve tus resultados si tú lo permites y él acepta.</li>
        <li>Puedes descargar o borrar tus datos cuando quieras.</li>
        <li>Los resultados son orientativos. No son un diagnóstico.</li>
      </ul>

      <h2>Quién es el responsable</h2>
      <p>{{ RESPONSABLE.nombre }}, con NIF {{ RESPONSABLE.nif }} y dirección en {{ RESPONSABLE.direccion }}. Puedes escribir a {{ RESPONSABLE.email }}.</p>

      <h2>Qué datos guardamos</h2>
      <ul>
        <li><strong>Tu perfil:</strong> nombre, apellidos, correo, fecha de nacimiento y foto, si la hay. Tu contraseña se guarda de forma que nadie puede leerla.</li>
        <li><strong>Tus partidas:</strong> juego, nivel, puntos, duración y fecha, y las estadísticas que salen de ellas.</li>
        <li><strong>Tu cuidador, si lo añades:</strong> su nombre, su correo y si ha aceptado recibir los correos.</li>
        <li><strong>Tus permisos:</strong> cuándo aceptaste esta política, qué correos quieres recibir y si tu cuidador puede ver tus resultados.</li>
      </ul>
      <p>Los resultados de los juegos pueden dar pistas sobre tu memoria o tu atención. Por eso los tratamos con el cuidado que piden los datos de salud.</p>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Para que puedas entrar, jugar y ver tu evolución.</li>
        <li>Para enviarte un informe al mes y un recordatorio si llevas una semana sin jugar. Puedes quitar los dos en tu perfil.</li>
        <li>Para enviar a tu cuidador un informe al mes y un aviso si tus resultados bajan bastante.</li>
        <li>Para que tu cuidador vea en StimulApp cuándo juegas y cómo te va. Es un permiso aparte: solo si lo marcas en tu perfil.</li>
        <li>Si un cuidador te lleva la aplicación, para que él vea tus resultados, reciba por correo un informe al mes y un aviso si bajan bastante, y cuide de tus datos.</li>
      </ul>
      <p>Lo hacemos porque nos das tu permiso. Puedes retirarlo cuando quieras: quita a tu cuidador, desmarca que vea tus resultados, desactiva los correos o elimina tu cuenta. Lo que se hizo antes de retirarlo sigue siendo válido.</p>

      <h2>Quién más puede verlos</h2>
      <ul>
        <li><strong>Tu cuidador</strong>, solo con tu permiso y si él acepta.</li>
        <li><strong>Google (Gmail)</strong>, que entrega nuestros correos. Puede tratar datos fuera de la Unión Europea.</li>
        <li><strong>{{ ALOJAMIENTO }}</strong>, donde están guardados los datos.</li>
      </ul>

      <h2>Cuánto tiempo los guardamos</h2>
      <ul>
        <li>Mientras tengas tu cuenta.</li>
        <li>Si la eliminas, la cerramos al momento y borramos todo a los 30 días. En ese plazo puedes recuperarla.</li>
        <li>Las sesiones que mantienes iniciadas, 60 días desde la última vez que entras.</li>
        <li>Las sesiones de los cuidadores, 30 días desde la última vez que entran.</li>
        <li>Los informes que se abren desde los correos se borran a los 60 días.</li>
      </ul>

      <h2>Qué se guarda en tu dispositivo</h2>
      <p>No usamos cookies ni herramientas para seguirte o enseñarte publicidad. En tu dispositivo se guardan tu sesión, el tamaño de letra, el modo oscuro, si quieres sonidos y las partidas que aún no se han podido enviar.</p>
      <p>Si marcas «Mantener la sesión iniciada», guardamos además una cookie que solo sirve para no pedirte la contraseña. Deja de valer cuando cierras la sesión o si pasas 60 días sin entrar.</p>
      <p>Si entras como cuidador, guardamos una cookie que solo sirve para no pedirte que entres cada vez. Deja de valer cuando pulsas «Salir» o si pasas 30 días sin entrar.</p>

      <h2>Tus derechos</h2>
      <p>Puedes ver, corregir, descargar y borrar tus datos desde tu perfil. También puedes pedirnos que limitemos su uso u oponerte a él escribiendo a {{ RESPONSABLE.email }}.</p>
      <p>Si crees que no lo hemos hecho bien, puedes reclamar ante la <a href="https://www.aepd.es" target="_blank" rel="noopener">Agencia Española de Protección de Datos</a>.</p>

      <h2>Si otra persona te lleva la aplicación</h2>
      <p>Tu cuidador puede añadirte sin que tengas correo ni contraseña. Entonces guardamos tu nombre, tu año de nacimiento, si él lo escribe, y tus partidas. Antes tiene que explicártelo y contar con tu permiso, o ser tu representante legal si tú no puedes decidirlo. Guardamos cuál de las dos cosas nos ha dicho.</p>
      <p>Él puede ver tus resultados, recibirlos en su correo y cambiar, descargar o borrar tus datos. Si los borra, tiene 30 días para recuperarlos. Tú también puedes pedirnos que los borremos.</p>

      <h2>Si eres cuidador</h2>
      <p>La persona a la que cuidas nos dio tu nombre y tu correo. Los usamos solo para preguntarte si quieres recibir sus informes y, si aceptas, para enviártelos. Si esa persona te deja ver sus resultados, los usamos también para enviarte el enlace con el que entras y, si creas una contraseña, la guardamos de forma que nadie puede leerla. Los informes y los avisos llevan un enlace para dejar de recibirlos. Borramos tus datos cuando esa persona te quita de su perfil o elimina su cuenta, y también puedes pedírnoslo tú.</p>
      <p>Si te registras para llevarle la aplicación a otra persona, guardamos tu correo y cuándo aceptaste esta política. Te enviamos sus informes y avisos, si los dejas marcados en los datos de esa persona. Los borramos cuando ya no llevas a nadie y pasas 30 días sin entrar.</p>

      <h2>Si cambiamos esta política</h2>
      <p>Te lo diremos al entrar en StimulApp y te pediremos que la aceptes de nuevo.</p>

      <button v-if="hayAnterior" class="btn-volver" @click="router.back()">← Volver</button>
    </article>
  </main>
</template>

<style scoped>
.pagina {
  flex: 1;
  display: flex;
  justify-content: center;
  /* Hueco para los botones de modo y zoom */
  padding: 24px 16px;
}

.caja {
  max-width: 760px;
  align-self: flex-start;
}

.caja p {
  margin: 0;
}

.caja h2 {
  margin-top: 12px;
  font-size: var(--texto-l);
  color: var(--color-principal);
}

[data-theme="dark"] .caja h2 {
  color: var(--color-texto);
}

.caja ul {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-left: 1.5rem;
}

.borrador {
  padding: 12px 16px;
  border-radius: var(--radio-s);
  border: 1px solid var(--color-aviso-borde);
  background: var(--color-aviso-fondo);
  color: var(--color-aviso-texto);
}

@media (max-width: 1000px) {
  .pagina {
    padding-top: 210px;
  }
}
</style>
