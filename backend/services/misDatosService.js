// "Descargar mis datos": reúne todo lo que se guarda de una persona y lo escribe en una página legible
const { Usuario, Partida, Estadistica, Juego, SesionRecordada } = require('../models');
const { escaparHTML } = require('../utils/escaparHTML');

const NIVELES = { facil: 'Normal', dificil: 'Avanzado' };

async function reunirDatos(id) {
    const juego = { model: Juego, attributes: ['nombre'] };
    const [usuario, estadisticas, partidas, sesiones] = await Promise.all([
        Usuario.findByPk(id),
        Estadistica.findAll({ where: { usuario_id: id }, include: juego }),
        Partida.findAll({ where: { usuario_id: id }, include: juego, order: [['fecha', 'DESC']] }),
        SesionRecordada.findAll({ where: { usuario_id: id }, order: [['updatedAt', 'DESC']] })
    ]);
    const nombreJuego = fila => fila.juego?.nombre ?? '';

    return {
        fecha_descarga: new Date(),
        perfil: {
            nombre: usuario.nombre,
            apellidos: usuario.apellidos,
            email: usuario.email,
            fecha_nacimiento: usuario.fecha_nacimiento ? new Date(usuario.fecha_nacimiento).toISOString().slice(0, 10) : null,
            anio_nacimiento: usuario.anio_nacimiento,
            foto_perfil: usuario.foto_perfil,
            cuenta_creada: usuario.createdAt
        },
        consentimientos: {
            politica_de_privacidad: usuario.privacidad_version,
            aceptada: usuario.privacidad_aceptada_en,
            recibe_informe_mensual: usuario.recibe_informe,
            recibe_recordatorio: usuario.recibe_recordatorio
        },
        cuidador: {
            nombre: usuario.nombre_cuidador,
            email: usuario.email_cuidador,
            permiso_dado: usuario.cuidador_autorizado_en,
            invitacion_enviada: usuario.cuidador_invitado_en,
            aceptado_por_el_cuidador: usuario.cuidador_aceptado_en,
            rechazado_por_el_cuidador: usuario.cuidador_rechazado_en,
            puede_ver_los_resultados_desde: usuario.cuidador_panel_desde
        },
        // Solo si un cuidador le lleva la aplicación
        gestion: usuario.gestor_email ? {
            email: usuario.gestor_email,
            permiso: usuario.permiso_de === 'representante' ? 'Lo dio su representante' : 'La persona está de acuerdo',
            permiso_dado: usuario.privacidad_aceptada_en
        } : null,
        // Dispositivos en los que mantiene la sesión iniciada
        sesiones_recordadas: sesiones.map(s => ({ desde: s.createdAt, ultimo_uso: s.updatedAt })),
        estadisticas: estadisticas.map(e => ({
            juego: nombreJuego(e),
            total_partidas: e.total_partidas,
            mejor_puntuacion: e.mejor_puntuacion,
            puntuacion_media: Number(e.puntuacion_media),
            ultima_partida: e.ultima_partida,
            nivel_elegido: NIVELES[e.nivel_elegido] ?? null,
            ultimo_aviso_al_cuidador: e.ultima_alerta
        })),
        partidas: partidas.map(p => ({
            fecha: p.fecha,
            juego: nombreJuego(p),
            nivel: NIVELES[p.nivel] ?? p.nivel,
            puntuacion: p.puntuacion,
            duracion_segundos: p.duracion_segundos,
            completada: p.completada
        }))
    };
}

const formatoDia = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'Europe/Madrid' });
const formatoHora = new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Madrid' });
const dia = fecha => (fecha ? formatoDia.format(new Date(fecha)) : '—');
const diaYHora = fecha => (fecha ? formatoHora.format(new Date(fecha)) : '—');
const texto = valor => (valor === null || valor === undefined || valor === '' ? '—' : escaparHTML(String(valor)));

const ficha = filas => `<dl>${filas.map(([nombre, valor]) => `<dt>${nombre}</dt><dd>${texto(valor)}</dd>`).join('')}</dl>`;

function tabla(columnas, filas, vacia) {
    if (!filas.length) return `<p>${vacia}</p>`;
    return `<div class="tabla"><table>
<thead><tr>${columnas.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead>
<tbody>
${filas.map(fila => `<tr>${fila.map((celda, i) => `<td data-columna="${columnas[i]}">${texto(celda)}</td>`).join('')}</tr>`).join('\n')}
</tbody></table></div>`;
}

// Página suelta, sin nada externo: se abre sin conexión y se puede imprimir
function paginaDatos({ fecha_descarga, perfil, consentimientos, cuidador, gestion, sesiones_recordadas, estadisticas, partidas }) {
    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Mis datos de StimulApp</title>
<style>
  body { margin: 0; padding: 24px 16px; background: #f5f0e8; color: #1f1a17; font: 18px/1.6 Nunito, 'Segoe UI', Arial, sans-serif; }
  main { max-width: 860px; margin: 0 auto; }
  h1, h2 { color: #7b1f2e; line-height: 1.3; }
  section { background: #fff; border-radius: 16px; padding: 8px 24px 24px; margin-top: 24px; }
  dl { display: grid; grid-template-columns: auto 1fr; gap: 8px 24px; margin: 0; }
  dt { font-weight: 700; }
  dd { margin: 0; overflow-wrap: anywhere; }
  .tabla { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #ccbbaa; }
  th { color: #7b1f2e; }
  @media (max-width: 600px) { dl { grid-template-columns: 1fr; gap: 0; } dd { margin-bottom: 12px; }
    /* En el móvil cada fila se lee como una ficha, sin columnas escondidas */
    thead { display: none; }
    tr { display: block; padding: 12px 0; border-bottom: 1px solid #ccbbaa; }
    td { display: flex; justify-content: space-between; gap: 16px; padding: 2px 0; border: 0; text-align: right; }
    td::before { content: attr(data-columna); font-weight: 700; text-align: left; } }
  @media print { body { background: #fff; padding: 0; } section { padding: 0; } }
</style>
</head>
<body>
<main>
<h1>Mis datos de StimulApp</h1>
<p>Estos son los datos que StimulApp guarda sobre ti a día ${dia(fecha_descarga)}. Tu contraseña no aparece porque se guarda de forma que nadie puede leerla. Los informes que se envían por correo se guardan aparte durante 60 días.</p>
<section>
<h2>Tu perfil</h2>
${ficha([
        ['Nombre', perfil.nombre],
        ['Apellidos', perfil.apellidos],
        ['Correo electrónico', perfil.email],
        gestion ? ['Año de nacimiento', perfil.anio_nacimiento] : ['Fecha de nacimiento', dia(perfil.fecha_nacimiento)],
        ['Foto de perfil', perfil.foto_perfil],
        ['Cuenta creada', dia(perfil.cuenta_creada)]
    ])}
</section>
${gestion ? `<section>
<h2>Quién lleva tu aplicación</h2>
${ficha([
        ['Correo electrónico', gestion.email],
        ['Permiso para guardar tus datos', gestion.permiso],
        ['Desde', dia(gestion.permiso_dado)]
    ])}
</section>` : ''}
<section>
<h2>Tu cuidador</h2>
${ficha([
        ['Nombre', cuidador.nombre],
        ['Correo electrónico', cuidador.email],
        ['Le diste permiso', dia(cuidador.permiso_dado)],
        ['Le escribimos', dia(cuidador.invitacion_enviada)],
        ['Aceptó', dia(cuidador.aceptado_por_el_cuidador)],
        ['Lo rechazó', dia(cuidador.rechazado_por_el_cuidador)],
        ['Puede ver tus resultados desde', dia(cuidador.puede_ver_los_resultados_desde)]
    ])}
</section>
<section>
<h2>Privacidad y correos</h2>
${ficha([
        ['Política de privacidad aceptada', dia(consentimientos.aceptada)],
        [gestion ? 'Informe mensual y avisos a tu cuidador' : 'Informe mensual', consentimientos.recibe_informe_mensual ? 'Sí' : 'No'],
        ['Recordatorio si no juegas', consentimientos.recibe_recordatorio ? 'Sí' : 'No']
    ])}
</section>
<section>
<h2>Dispositivos con la sesión iniciada</h2>
${tabla(
        ['Desde', 'Último uso'],
        sesiones_recordadas.map(s => [diaYHora(s.desde), diaYHora(s.ultimo_uso)]),
        'No mantienes la sesión iniciada en ningún dispositivo.'
    )}
</section>
<section>
<h2>Resumen por juego</h2>
${tabla(
        ['Juego', 'Partidas', 'Mejor puntuación', 'Media', 'Última partida', 'Último aviso al cuidador'],
        estadisticas.map(e => [e.juego, e.total_partidas, e.mejor_puntuacion, e.puntuacion_media.toLocaleString('es-ES'), dia(e.ultima_partida), dia(e.ultimo_aviso_al_cuidador)]),
        'Todavía no has jugado ninguna partida.'
    )}
</section>
<section>
<h2>Tus partidas (${partidas.length})</h2>
${tabla(
        ['Fecha', 'Juego', 'Nivel', 'Puntos', 'Segundos', 'Terminada'],
        partidas.map(p => [diaYHora(p.fecha), p.juego, p.nivel, p.puntuacion, p.duracion_segundos, p.completada ? 'Sí' : 'No']),
        'Todavía no has jugado ninguna partida.'
    )}
</section>
</main>
</body>
</html>
`;
}

module.exports = { reunirDatos, paginaDatos };
