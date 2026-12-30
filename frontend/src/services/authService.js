// Servicio de autenticación: login, registro, comprobación de email duplicado y recuperación de contraseña
import api from './api';

// Con reactivar recupera una cuenta eliminada hace menos de 30 días; con recordar mantiene la sesión iniciada
function login(email, password, { reactivar = false, recordar = false } = {}) {
    return api.post('auth/login', { email, password, reactivar, recordar })
        .then(response => {
            const { token, nombre, foto_perfil, falta_consentimiento } = response.data;
            return { token, nombre, foto_perfil, falta_consentimiento };
        })
        .catch(error => {
            console.error('Error en el login:', error);
            throw error;
        });
}

function registro(datos) {
    return api.post('auth/register', datos)
        .catch(error => {
            console.error('Error en el registro:', error);
            throw error;
        });
}

function checkEmail(email) {
    return api.get('auth/check-email', { params: { email } })
        .then(response => response.data.exists)
        .catch(error => {
            console.error('Error al comprobar email:', error);
            throw error;
        });
}

function pedirRecuperacion(email) {
    return api.post('auth/recuperar', { email });
}

function restablecerPassword(token, password) {
    return api.post('auth/restablecer', { token, password });
}

export default { login, registro, checkEmail, pedirRecuperacion, restablecerPassword };
