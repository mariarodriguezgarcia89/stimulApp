// Tests de la corrección de lo que se escribe en Acaba el refrán (el frontend no tiene tests propios)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { REFRANES } = require('../data/refranes');

const correccion = import('../../frontend/src/utils/respuestaRefran.js');
const refran = final => REFRANES.find(r => r.opcion_correcta === final);

test('cada final correcto vale, también sin tildes y en mayúsculas, y los falsos no', async () => {
    const { corregirRefran, normalizarTexto } = await correccion;
    for (const r of REFRANES) {
        assert.equal(corregirRefran(r.opcion_correcta, r), 'exacta', r.opcion_correcta);
        assert.equal(corregirRefran(` ${normalizarTexto(r.opcion_correcta).toUpperCase()}. `, r), 'exacta', r.opcion_correcta);
        assert.equal(corregirRefran(r.opcion_uno, r), 'incorrecta', r.opcion_uno);
        assert.equal(corregirRefran(r.opcion_dos, r), 'incorrecta', r.opcion_dos);
    }
});

test('perdona las erratas: letras que faltan, sobran, se cambian o bailan', async () => {
    const { corregirRefran } = await correccion;
    for (const [texto, final] of [
        ['cuchilo de palo', 'cuchillo de palo'],
        ['cuchillo de plao', 'cuchillo de palo'],
        ['cuchillo depalo', 'cuchillo de palo'],
        ['corason que no siente', 'corazón que no siente'],
        ['y te dire kien eres', 'y te diré quién eres'],
        ['que nuncaa', 'que nunca'],
        ['no benga', 'no venga']
    ]) assert.equal(corregirRefran(texto, refran(final)), 'errata', texto);
});

test('no da por bueno lo que significa otra cosa ni lo que se queda a medias', async () => {
    const { corregirRefran } = await correccion;
    for (const [texto, final] of [
        ['techo', 'pecho'],
        ['calla', 'halla'],
        ['o dormir', 'o morir'],
        ['si se le mira el diente', 'no se le mira el diente'],
        ['corazón que siente', 'corazón que no siente'],
        ['cuchillo', 'cuchillo de palo'],
        ['no lo sé', 'que nunca'],
        ['???', 'que nunca']
    ]) assert.equal(corregirRefran(texto, refran(final)), 'incorrecta', texto);
});
