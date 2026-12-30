// Tests del correo de aviso al cuidador. No envían nada: sustituyen el transporter
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { transporter, enviarCorreoAlCuidador, notaBajaCuidador } = require('../services/emailService');

async function correo(cambios = {}) {
    let enviado;
    transporter.sendMail = async opciones => { enviado = opciones; return { response: 'simulado' }; };
    await enviarCorreoAlCuidador({
        emailCuidador: 'ana@example.com', nombreCuidador: 'Ana', nombreUsuario: 'Carmen',
        nombreJuego: 'Memory', nivel: 'Normal', mediaUltimas: 15, mediaHabitual: 40, nota: notaBajaCuidador('7.firma'), ...cambios
    });
    return enviado;
}

test('explica qué ha pasado y qué hacer, sin alarmar', async () => {
    const { subject, html } = await correo();
    assert.equal(subject, 'Carmen ha bajado en Memory — StimulApp');
    assert.ok(html.includes('Hola, Ana:'));
    assert.ok(html.includes('15 de media, cuando suele rondar los 40'));
    assert.ok(html.includes('Qué puede hacer'));
    assert.ok(html.includes('/cuidador#7.firma'));
    assert.doesNotMatch(html, /⚠|significativamente|\{\{|undefined/);
});

test('escapa los nombres y funciona sin nombre de cuidador', async () => {
    const { html } = await correo({ nombreCuidador: null, nombreUsuario: '<img src=x>' });
    assert.ok(html.includes('Hola:'));
    assert.ok(!html.includes('<img src=x>'));
});
