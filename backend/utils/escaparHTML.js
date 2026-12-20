// Escapa los caracteres especiales de HTML para insertar texto del usuario
// (nombres, apellidos...) en informes y correos sin que se interprete como código
const CARACTERES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escaparHTML(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, c => CARACTERES[c]);
}

module.exports = { escaparHTML };
