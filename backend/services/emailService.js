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

// Envía un correo al cuidador cuando el rendimiento del usuario cae significativamente
async function enviarCorreoAlCuidador(emailCuidador, nombreUsuario, nombreJuego, puntuacion, media) {
    // El nombre lo escribe el usuario: se escapa antes de meterlo en el HTML
    nombreUsuario = escaparHTML(nombreUsuario);

    const bloqueDestacado = `
        <div style="background-color:#FAEAEA; border-left:4px solid #8B2020; border-radius:0 8px 8px 0; padding:20px 24px; margin-bottom:24px;">
            <p style="font-size:18px; color:#8B2020; margin:0 0 12px 0; font-weight:600;">Detalle del aviso</p>
            <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                    <td style="padding:6px 0; font-size:18px; color:#5C1E2C;"><strong>Usuario:</strong></td>
                    <td style="padding:6px 0; font-size:18px; color:#6B5460;">${nombreUsuario}</td>
                </tr>
                <tr>
                    <td style="padding:6px 0; font-size:18px; color:#5C1E2C;"><strong>Juego:</strong></td>
                    <td style="padding:6px 0; font-size:18px; color:#6B5460;">${nombreJuego}</td>
                </tr>
                <tr>
                    <td style="padding:6px 0; font-size:18px; color:#5C1E2C;"><strong>Media últimas 3 partidas:</strong></td>
                    <td style="padding:6px 0; font-size:18px; color:#8B2020; font-weight:600;">${puntuacion} puntos</td>
                </tr>
                <tr>
                    <td style="padding:6px 0; font-size:18px; color:#5C1E2C;"><strong>Media habitual:</strong></td>
                    <td style="padding:6px 0; font-size:18px; color:#6B5460;">${Math.round(media)} puntos</td>
                </tr>
            </table>
        </div>`;

    const html = generarHTMLEmail({
        saludo:  `Estimado/a cuidador/a,`,
        icono:   '⚠️',
        titulo:  'Aviso de rendimiento',
        cuerpo:  `<p>La media de las <strong>últimas 3 partidas</strong> de ${nombreUsuario} en <strong>${nombreJuego}</strong> ha caído significativamente por debajo de su rendimiento habitual. Le recomendamos que esté atento/a a su evolución en los próximos días.</p>`,
        bloqueDestacado
    });

    const mailOptions = {
        from:    process.env.EMAIL_USER,
        to:      emailCuidador,
        subject: '⚠️ Aviso de rendimiento — StimulApp',
        html
    };

    // Los errores se propagan: quien llama decide cómo registrarlos
    const info = await transporter.sendMail(mailOptions);
    console.log('Correo enviado:', info.response);
}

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

    html = html.replace('{{SALUDO}}',           saludo);
    html = html.replace('{{ICONO}}',            icono);
    html = html.replace('{{TITULO}}',           titulo);
    html = html.replace('{{CUERPO}}',           cuerpo);
    html = html.replace('{{BLOQUE_DESTACADO}}', bloqueDestacado);
    html = html.replace('{{BOTON}}',            boton);
    html = html.replaceAll('{{EMAIL_REMITENTE}}',  process.env.EMAIL_USER || 'stimulapp.alertas@gmail.com');

    return html;
}

module.exports = {
    enviarCorreoAlCuidador,
    transporter,
    generarHTMLEmail,
    botonEmail
};
