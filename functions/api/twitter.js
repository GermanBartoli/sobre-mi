const seccion = 'twitter';

export async function onRequestGet({ env }) {
  const { results } = await env.GENERAL.prepare(
    'SELECT titulo, enlace, imagen FROM guardados WHERE seccion = ? ORDER BY id DESC'
  ).bind(seccion).all();
  return Response.json(results, { headers: { 'Cache-Control': 'no-store' } });
}

export async function onRequestPost({ request, env }) {
  if (!env.CLAVE_FAVORITOS || request.headers.get('Authorization') !== 'Bearer ' + env.CLAVE_FAVORITOS) {
    return new Response('La clave es incorrecta.', { status: 401 });
  }
  const datos = await request.json().catch(() => null);
  const titulo = typeof datos?.titulo === 'string' ? datos.titulo.trim() : '';
  let enlace;
  try { enlace = new URL(datos?.enlace); } catch { /* Se valida abajo. */ }
  const partes = enlace?.pathname.match(/^\/([a-z0-9_]{1,15})\/status\/(\d{1,20})(?:\/photo\/1)?\/?$/i);
  if (!titulo || titulo.length > 160 || !partes || enlace.protocol !== 'https:' ||
      !['x.com', 'twitter.com', 'www.x.com', 'www.twitter.com'].includes(enlace.hostname)) {
    return new Response('Revisá el título y el enlace de la publicación.', { status: 400 });
  }
  const [, autor, id] = partes;
  let imagen = null;
  try {
    const respuesta = await fetch('https://api.fxtwitter.com/' + autor + '/status/' + id, { signal: AbortSignal.timeout(5000) });
    const foto = (await respuesta.json()).tweet?.media?.photos?.[0]?.url;
    if (typeof foto === 'string' && foto.startsWith('https://pbs.twimg.com/media/')) imagen = foto;
  } catch { /* El enlace también se puede guardar sin vista previa. */ }
  const resultado = await env.GENERAL.prepare(
    'INSERT INTO guardados (seccion, referencia, titulo, enlace, imagen) VALUES (?, ?, ?, ?, ?) ON CONFLICT(seccion, referencia) DO NOTHING'
  ).bind(seccion, id, titulo, 'https://x.com/' + autor + '/status/' + id, imagen).run();
  return resultado.meta.changes
    ? new Response('Publicación guardada.', { status: 201 })
    : new Response('Esta publicación ya está en tus favoritos.', { status: 409 });
}
