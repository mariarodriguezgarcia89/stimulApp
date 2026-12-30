// Tests de a quién se envía el informe mensual. No se guardan archivos, ni se abre el navegador, ni salen correos
const { test, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'secreto-de-prueba';
// Se sustituyen antes de cargar el servicio, que se queda con ellos
const pagina = {
    setViewport() {}, setContent() {}, emulateMediaType() {}, waitForFunction() {}, close() {},
    evaluate: async () => 1000, pdf: async () => Buffer.from('pdf')
};
require.cache[require.resolve('puppeteer')] = { exports: { launch: async () => ({ newPage: async () => pagina, close() {} }) } };
const almacen = require('../services/almacenInformes');
almacen.guardarInforme = () => 'http://localhost:3000/informes/prueba';
almacen.limpiarInformesAntiguos = () => {};
const { sequelize, Usuario, Partida } = require('../models');
const { transporter } = require('../services/emailService');
const { enviarInformes } = require('../services/informeService');

after(() => sequelize.close());

let correos;
beforeEach(() => {
    mock.restoreAll();
    correos = [];
    mock.method(transporter, 'sendMail', async correo => { correos.push(correo); });
    mock.method(Partida, 'findAll', async () => [{ juego_id: 3, nivel: 'facil', puntuacion: 40, fecha: new Date() }]);
});

async function destinatarios(usuario) {
    mock.method(Usuario, 'findAll', async () => [{ id_usuario: 7, nombre: 'Carmen', apellidos: '', ...usuario }]);
    await enviarInformes();
    return correos.map(c => [c.to, c.attachments[0].filename]);
}

const GESTIONADA = { gestor_email: 'ana@ejemplo.com', email: null };

test('el informe de una persona sin cuenta propia llega a quien le lleva la aplicación', async () => {
    assert.deepEqual(await destinatarios({ ...GESTIONADA, recibe_informe: true }), [['ana@ejemplo.com', 'informe_cuidador.pdf']]);
    assert.ok(correos[0].html.includes('/cuidador/personas/7/datos'));
});

test('si lo ha quitado, no se envía a nadie', async () => {
    assert.deepEqual(await destinatarios({ ...GESTIONADA, recibe_informe: false }), []);
});

test('quien tiene su cuenta recibe el suyo, y su cuidador el otro si aceptó', async () => {
    const usuario = { email: 'carmen@ejemplo.com', recibe_informe: true, email_cuidador: 'luis@ejemplo.com', cuidador_autorizado_en: new Date() };
    assert.deepEqual(await destinatarios(usuario), [['carmen@ejemplo.com', 'informe_usuario.pdf']]);
    correos = [];
    assert.deepEqual(await destinatarios({ ...usuario, cuidador_aceptado_en: new Date() }),
        [['carmen@ejemplo.com', 'informe_usuario.pdf'], ['luis@ejemplo.com', 'informe_cuidador.pdf']]);
});
