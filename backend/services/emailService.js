// Servicio de correo: configura el transporter SMTP y expone las funciones de envío
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');
const { escaparHTML } = require('../utils/escaparHTML.js');

// Transporter con conexión SSL a Gmail, reutilizado en cada envío
const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    },
    // Sin estos límites, un SMTP que no responde deja el envío colgado indefinidamente
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000
});

// Avisa al cuidador de que las últimas partidas de un juego han bajado bastante.
// El tono es tranquilo a propósito: unas pocas partidas bajas pueden deberse a un mal día
async function enviarCorreoAlCuidador({ emailCuidador, nombreCuidador, nombreUsuario, nombreJuego, nivel, mediaUltimas, mediaHabitual, nota }) {
    // Los nombres los escribe el usuario: se escapan antes de meterlos en el HTML
    const usuario  = escaparHTML(nombreUsuario);
    const cuidador = escaparHTML((nombreCuidador || '').trim());

    const pasos = [
        'Pregúntele cómo se encuentra.',
        'Observe estos días si nota algún otro cambio.',
        'Si lo nota o le preocupa, coméntelo con su médico.'
    ];
    const bloqueDestacado = `
        <div style="background-color:#F5F0E8; border-left:4px solid #7B2D3E; border-radius:0 8px 8px 0; padding:20px 24px; margin-bottom:24px;">
            <p style="font-size:18px; color:#5C1E2C; margin:0 0 12px 0; font-weight:600;">Qué puede hacer</p>
            <ol style="margin:0; padding-left:24px; font-size:18px; line-height:1.6; color:#6B5460;">
                ${pasos.map(paso => `<li style="margin-bottom:8px;">${paso}</li>`).join('')}
            </ol>
        </div>`;

    const html = generarHTMLEmail({
        saludo:  cuidador ? `Hola, ${cuidador}:` : 'Hola:',
        icono:   '🧩',
        titulo:  `${usuario} ha bajado en ${nombreJuego}`,
        cuerpo:  `<p>En sus últimas 3 partidas de <strong>${nombreJuego}</strong> (nivel ${nivel}), ${usuario} ha sacado menos puntos de lo habitual: ${mediaUltimas} de media, cuando suele rondar los ${mediaHabitual}.</p>
                  <p>Puede deberse al cansancio, a un mal día o a una distracción. Este aviso es orientativo, no un diagnóstico.</p>`,
        bloqueDestacado,
        boton: nota
    });

    const mailOptions = {
        from:    process.env.EMAIL_USER,
        to:      emailCuidador,
        subject: `${nombreUsuario} ha bajado en ${nombreJuego} — StimulApp`,
        html
    };

    // Los errores se propagan: quien llama decide cómo registrarlos
    const info = await transporter.sendMail(mailOptions);
    console.log('Correo enviado:', info.response);
}

// Envía el enlace para poner una contraseña nueva
async function enviarCorreoRecuperacion({ nombre, email, token }) {
    // Tras la almohadilla: el navegador no manda esa parte al servidor y no queda en sus registros
    const enlace = `${urlWeb()}/restablecer#${token}`;

    const html = generarHTMLEmail({
        saludo: `Hola, ${escaparHTML(nombre)}:`,
        icono:  '🔑',
        titulo: 'Pon una contraseña nueva',
        cuerpo: `<p>Has pedido cambiar tu contraseña de StimulApp. Pulsa el botón y escribe la nueva.</p>
                 <p>El botón funciona durante <strong>1 hora</strong> y solo se puede usar una vez.</p>
                 <p>Si no lo has pedido tú, no tienes que hacer nada: tu contraseña sigue siendo la misma.</p>`,
        boton:  botonEmail(enlace, 'Poner contraseña nueva')
    });

    await transporter.sendMail({
        from:    process.env.EMAIL_USER,
        to:      email,
        subject: 'Pon una contraseña nueva — StimulApp',
        html
    });
}

// Pregunta al cuidador si quiere recibir los correos. No lleva ningún resultado de la persona
async function enviarInvitacionCuidador({ usuario, token }) {
    const persona = escaparHTML(`${usuario.nombre} ${usuario.apellidos}`);
    const cuidador = escaparHTML(usuario.nombre_cuidador || '');

    const html = generarHTMLEmail({
        saludo: cuidador ? `Hola, ${cuidador}:` : 'Hola:',
        icono:  '🤝',
        titulo: `${persona} le ha elegido como cuidador`,
        cuerpo: `<p>${persona} usa StimulApp, una aplicación de juegos para ejercitar la memoria y la atención, y nos ha dado su correo para compartir con usted cómo le va.</p>
                 <p>Si acepta, recibirá un informe al mes y un aviso si sus resultados bajan bastante. Podrá dejar de recibirlos cuando quiera.</p>
                 <p>Si no conoce a esta persona o no le interesa, no tiene que hacer nada: no le enviaremos ningún resultado.</p>`,
        boton:  botonEmail(enlaceCuidador(token), 'Ver y responder')
            + notaEmail(`Puede leer cómo tratamos los datos en la <a href="${urlWeb()}/privacidad" style="color:#7B2D3E;">política de privacidad</a>.`)
    });

    await transporter.sendMail({
        from:    process.env.EMAIL_USER,
        to:      usuario.email_cuidador,
        subject: `${usuario.nombre} le ha elegido como cuidador — StimulApp`,
        html
    });
}

// Cuenta al cuidador que la persona le deja ver sus resultados en la aplicación
async function enviarAvisoPanel({ usuario }) {
    const persona = escaparHTML(`${usuario.nombre} ${usuario.apellidos}`);
    const cuidador = escaparHTML(usuario.nombre_cuidador || '');

    const html = generarHTMLEmail({
        saludo: cuidador ? `Hola, ${cuidador}:` : 'Hola:',
        icono:  '👀',
        titulo: `Ya puede ver cómo le va a ${persona}`,
        cuerpo: `<p>${persona} le da permiso para ver sus resultados en StimulApp cuando quiera.</p>
                 <p>No tiene que registrarse: escriba este mismo correo y le enviaremos un enlace para entrar.</p>`,
        boton:  botonEmail(`${urlWeb()}/cuidador/personas`, 'Ver sus resultados')
    });

    await transporter.sendMail({
        from:    process.env.EMAIL_USER,
        to:      usuario.email_cuidador,
        subject: `Ya puede ver los resultados de ${usuario.nombre} — StimulApp`,
        html
    });
}

// Envía al cuidador el enlace con el que entra o pone su contraseña
async function enviarEnlaceCuidador({ email, token }) {
    const html = generarHTMLEmail({
        saludo: 'Hola:',
        icono:  '🔑',
        titulo: 'Entre en StimulApp',
        cuerpo: `<p>Pulse el botón para ver los resultados de las personas a las que cuida.</p>
                 <p>Si va a entrar a menudo, también puede crear una contraseña.</p>
                 <p>El enlace funciona durante <strong>15 minutos</strong> y solo se puede usar una vez.</p>
                 <p>No reenvíe este correo: quien abra el enlace podría entrar por usted. Si no lo ha pedido, no tiene que hacer nada.</p>`,
        boton:  botonEmail(`${urlWeb()}/cuidador/entrar#${token}`, 'Entrar')
    });

    await transporter.sendMail({
        from:    process.env.EMAIL_USER,
        to:      email,
        subject: 'Su enlace para entrar — StimulApp',
        html
    });
}

// Confirma el correo de quien se registra como cuidador
async function enviarRegistroCuidador({ email, token }) {
    const html = generarHTMLEmail({
        saludo: 'Hola:',
        icono:  '🤝',
        titulo: 'Confirme su correo',
        cuerpo: `<p>Pulse el botón para terminar su registro como cuidador en StimulApp. Después podrá añadir a la persona a la que cuida.</p>
                 <p>El enlace funciona durante <strong>15 minutos</strong> y solo se puede usar una vez.</p>
                 <p>No reenvíe este correo. Si no lo ha pedido, no tiene que hacer nada: no guardaremos su correo.</p>`,
        boton:  botonEmail(`${urlWeb()}/cuidador/entrar#${token}`, 'Confirmar y entrar')
    });

    await transporter.sendMail({
        from:    process.env.EMAIL_USER,
        to:      email,
        subject: 'Confirme su correo — StimulApp',
        html
    });
}

// Dirección de la aplicación (la primera de FRONTEND_URL)
const urlWeb = () => (process.env.FRONTEND_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/$/, '');

// Tras la almohadilla, como en la recuperación de contraseña: no queda en los registros del servidor
const enlaceCuidador = token => `${urlWeb()}/cuidador#${token}`;

// Texto pequeño bajo el botón
const notaEmail = html => `<p style="font-size:16px; line-height:1.6; color:#6B5460; text-align:center; margin:24px 0 0;">${html}</p>`;

const notaBajaCuidador = token => notaEmail(`Recibe este correo porque aceptó ser su cuidador. Si ya no quiere recibirlos, <a href="${enlaceCuidador(token)}" style="color:#7B2D3E;">dese de baja aquí</a>.`);

// Para quien lleva la aplicación de la persona: los quita en los datos de ella, con su sesión
const notaCorreosGestor = ({ id_usuario, nombre }) => notaEmail(`Recibe este correo porque le lleva la aplicación a ${escaparHTML(nombre)}. Si ya no quiere recibirlos, <a href="${urlWeb()}/cuidador/personas/${id_usuario}/datos" style="color:#7B2D3E;">desmárquelo en los datos de esa persona</a>.`);

const NOTA_PREFERENCIAS = notaEmail('Si no quieres recibir estos correos, puedes quitarlos en la aplicación: Perfil → Correos.');

// Botón de los correos, grande para que sea fácil de pulsar en el móvil
function botonEmail(enlace, texto) {
    return `
        <div style="text-align:center; margin-top:8px;">
            <a class="email-boton" href="${enlace}" style="display:inline-block; background-color:#7B2D3E; color:#ffffff; font-size:20px; font-weight:600; padding:16px 36px; border-radius:8px; text-decoration:none;">${texto}</a>
        </div>`;
}

// Carga la plantilla HTML del email y sustituye los marcadores por los valores recibidos
function generarHTMLEmail({ saludo, icono, titulo, cuerpo, bloqueDestacado = '', boton = '' }) {
    let html = fs.readFileSync(
        path.join(__dirname, '../templates/email.html'),
        'utf8'
    );

    html = html.replace('{{SALUDO}}',           () => saludo);
    html = html.replace('{{ICONO}}',            () => icono);
    html = html.replace('{{TITULO}}',           () => titulo);
    html = html.replace('{{CUERPO}}',           () => cuerpo);
    html = html.replace('{{BLOQUE_DESTACADO}}', () => bloqueDestacado);
    html = html.replace('{{BOTON}}',            () => boton);
    html = html.replaceAll('{{EMAIL_REMITENTE}}',  process.env.EMAIL_USER || 'stimulapp.alertas@gmail.com');

    return html;
}

module.exports = {
    enviarCorreoAlCuidador,
    enviarCorreoRecuperacion,
    enviarInvitacionCuidador,
    enviarAvisoPanel,
    enviarEnlaceCuidador,
    enviarRegistroCuidador,
    notaBajaCuidador,
    notaCorreosGestor,
    NOTA_PREFERENCIAS,
    urlWeb,
    transporter,
    generarHTMLEmail,
    botonEmail
};
