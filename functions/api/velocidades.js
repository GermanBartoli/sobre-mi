import { numerarRepeticiones, validarMedicion } from '../../src/scripts/mediciones.js';

const consulta = `SELECT fecha, descarga, subida, ping, conexion, servidor, mb_descarga, mb_subida,
    proveedor, ciudad_servidor, dispositivo, conexiones, ping_min, ping_max, jitter,
    ping_descarga, descarga_min, descarga_max, ping_subida, subida_min, subida_max,
    jitter_descarga, jitter_subida, perdida_paquetes, curva_descarga, curva_subida
  FROM velocidades_internet WHERE oculta = 0 ORDER BY fecha DESC, rowid ASC`;

// Una sola sentencia atómica para toda la exportación. Reimportar respeta las bajas y los detalles.
const insertar = `INSERT INTO velocidades_internet
    (fecha, descarga, subida, ping, conexion, servidor, mb_descarga, mb_subida, repeticion)
  SELECT value ->> 'fecha', value ->> 'descarga', value ->> 'subida', value ->> 'ping',
    value ->> 'conexion', value ->> 'servidor', value ->> 'mb_descarga', value ->> 'mb_subida',
    value ->> 'repeticion'
  FROM json_each(?) WHERE true ON CONFLICT DO NOTHING`;

export async function onRequestGet({ env }) {
  const { results } = await env.GENERAL.prepare(consulta).all();
  for (const fila of results) {
    for (const campo of ['curva_descarga', 'curva_subida']) {
      if (fila[campo]) fila[campo] = JSON.parse(fila[campo]);
    }
  }
  return Response.json(results, { headers: { 'Cache-Control': 'no-store' } });
}

export async function onRequestPost({ env, request }) {
  if (!env.CLAVE_FAVORITOS || request.headers.get('Authorization') !== 'Bearer ' + env.CLAVE_FAVORITOS) {
    return new Response('La clave de edición es incorrecta.', { status: 401 });
  }
  const cuerpo = await request.json().catch(() => null);
  let sentencia;
  try {
    if (cuerpo.accion === 'importar' && Array.isArray(cuerpo.filas) && cuerpo.filas.length) {
      const datos = numerarRepeticiones(cuerpo.filas);
      sentencia = env.GENERAL.prepare(insertar).bind(JSON.stringify(datos));
    } else if (['quitar', 'restaurar'].includes(cuerpo.accion)) {
      const { fecha, descarga, subida, servidor, conexion } = validarMedicion(cuerpo.fila);
      const ocultar = cuerpo.accion === 'quitar' ? 1 : 0;
      sentencia = env.GENERAL.prepare(`UPDATE velocidades_internet SET oculta = ?
        WHERE rowid = (SELECT rowid FROM velocidades_internet
          WHERE fecha = ? AND descarga = ? AND subida = ? AND servidor = ? AND conexion = ?
          AND oculta <> ? ORDER BY repeticion DESC LIMIT 1)`)
        .bind(ocultar, fecha, descarga, subida, servidor, conexion, ocultar);
    } else throw new Error();
  } catch {
    return new Response('Revisá los datos de las mediciones.', { status: 400 });
  }
  const { meta } = await sentencia.run();
  return Response.json({ cambios: meta.changes });
}
