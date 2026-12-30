// Validación de los datos de registro y login: tipos, formatos y longitudes antes de tocar la base de datos

const { VERSION_PRIVACIDAD } = require('../config/privacidad');

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_TEXTO = 100;
const MAX_EMAIL = 254;
const MIN_PASSWORD = 8;
// bcrypt solo tiene en cuenta los primeros 72 bytes: más allá se ignorarían sin avisar
const MAX_PASSWORD = 72;

// Devuelve el texto sin espacios sobrantes, o null si no es texto o queda vacío
const limpiar = valor => (typeof valor === 'string' && valor.trim() !== '' ? valor.trim() : null);

// Comprueba que la fecha AAAA-MM-DD existe de verdad (rechaza el 31 de febrero) y es pasada
function fechaNacimientoValida(valor) {
    const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor ?? '');
    if (!partes) return false;
    const [anio, mes, dia] = partes.slice(1).map(Number);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia));
    return fecha.getUTCFullYear() === anio
        && fecha.getUTCMonth() === mes - 1
        && fecha.getUTCDate() === dia
        && anio >= 1900
        && fecha < new Date();
}

// Devuelve el mensaje de error de una contraseña nueva, o null si es válida
function validarPassword(password) {
    if (typeof password !== 'string' || password.length < MIN_PASSWORD)
        return `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`;
    if (Buffer.byteLength(password) > MAX_PASSWORD)
        return 'La contraseña es demasiado larga.';
    return null;
}

// La persona tiene que haber aceptado la política vigente, no una anterior que tuviera en pantalla
function validarPrivacidad(version) {
    if (version === undefined || version === null || version === '')
        return 'Para continuar, acepte la política de privacidad.';
    if (version !== VERSION_PRIVACIDAD)
        return 'La política de privacidad ha cambiado. Cierre la aplicación, vuelva a abrirla y léala de nuevo.';
    return null;
}

// Datos del cuidador enviados desde el perfil. Sin correo, se quita al cuidador
function validarCuidador(body) {
    const nombre = limpiar(body?.nombre);
    const email = limpiar(body?.email)?.toLowerCase() ?? null;
    if (nombre && nombre.length > MAX_TEXTO) return { error: `El nombre no puede superar los ${MAX_TEXTO} caracteres.` };
    if (email && !validarEmail(email)) return { error: 'El formato del correo del cuidador no es válido.' };
    if (nombre && !email) return { error: 'Escriba también el correo del cuidador.' };
    const permitePanel = body?.permite_panel;
    if (permitePanel !== undefined && typeof permitePanel !== 'boolean') return { error: 'El permiso para ver los resultados no es válido.' };
    return { datos: { nombre, email, autoriza: body?.autoriza === true, permitePanel } };
}

// Persona que añade su cuidador. Con `nueva`, exige decir quién da el permiso para guardar sus datos
function validarPersona(body, { nueva }) {
    const nombre = limpiar(body?.nombre);
    if (!nombre) return { error: 'Escriba el nombre de la persona.' };
    if (nombre.length > MAX_TEXTO) return { error: `El nombre no puede superar los ${MAX_TEXTO} caracteres.` };
    const anio = body.anio ?? null;
    if (anio !== null && !(Number.isInteger(anio) && anio >= 1900 && anio <= new Date().getFullYear()))
        return { error: 'El año de nacimiento no es correcto. Escriba las cuatro cifras, por ejemplo 1944.' };
    if (nueva && !['persona', 'representante'].includes(body.permiso_de))
        return { error: 'Indique quién da el permiso para guardar sus resultados.' };
    if (typeof body.recibe_correos !== 'boolean')
        return { error: 'Indique si quiere recibir el informe y los avisos.' };
    return { datos: { nombre, anio, permisoDe: body.permiso_de, recibeCorreos: body.recibe_correos } };
}

// Devuelve { error } o { datos } con los campos ya limpios y normalizados
function validarRegistro(body) {
    const b = body ?? {};
    const nombre = limpiar(b.nombre);
    const apellidos = limpiar(b.apellidos);
    const email = limpiar(b.email)?.toLowerCase() ?? null;
    const nombre_cuidador = limpiar(b.nombre_cuidador);
    const email_cuidador = limpiar(b.email_cuidador)?.toLowerCase() ?? null;
    const { password, fecha_nacimiento } = b;

    if (!nombre || !apellidos || !email || typeof password !== 'string' || !fecha_nacimiento)
        return { error: 'Por favor, complete todos los campos obligatorios.' };
    if ([nombre, apellidos, nombre_cuidador].some(t => t && t.length > MAX_TEXTO))
        return { error: `Los nombres y apellidos no pueden superar los ${MAX_TEXTO} caracteres.` };
    if (email.length > MAX_EMAIL || !REGEX_EMAIL.test(email))
        return { error: 'El formato del correo electrónico no es válido.' };
    const errorPassword = validarPassword(password);
    if (errorPassword) return { error: errorPassword };
    if (email_cuidador && (email_cuidador.length > MAX_EMAIL || !REGEX_EMAIL.test(email_cuidador)))
        return { error: 'El formato del correo del cuidador no es válido.' };
    if (!fechaNacimientoValida(fecha_nacimiento))
        return { error: 'La fecha de nacimiento no es válida.' };

    const errorPrivacidad = validarPrivacidad(b.privacidad_version);
    if (errorPrivacidad) return { error: errorPrivacidad };
    if (email_cuidador && b.autoriza_cuidador !== true)
        return { error: 'Para añadir a su cuidador, marque la casilla que nos permite escribirle.' };

    return { datos: { nombre, apellidos, email, password, fecha_nacimiento, nombre_cuidador: email_cuidador && nombre_cuidador, email_cuidador } };
}

// Devuelve el correo limpio y en minúsculas, o null si no es válido
function validarEmail(valor) {
    const email = limpiar(valor)?.toLowerCase() ?? null;
    return email && email.length <= MAX_EMAIL && REGEX_EMAIL.test(email) ? email : null;
}

function validarLogin(body) {
    const email = limpiar(body?.email)?.toLowerCase() ?? null;
    const password = body?.password;
    if (!email || typeof password !== 'string' || password === '')
        return { error: 'Introduzca su correo electrónico y su contraseña.' };
    if (email.length > MAX_EMAIL || Buffer.byteLength(password) > MAX_PASSWORD)
        return { error: 'Credenciales inválidas' };
    return { datos: { email, password } };
}

module.exports = { validarPersona, validarPrivacidad, validarCuidador, validarRegistro, validarLogin, validarEmail, validarPassword, fechaNacimientoValida };
