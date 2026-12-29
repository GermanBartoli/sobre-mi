import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { onRequestGet, onRequestPost } from '../functions/api/twitter.js';

test('Los enlaces guardados se normalizan, requieren permiso y admiten una vista previa opcional', async (t) => {
  const bd = new DatabaseSync(':memory:');
  t.after(() => bd.close());
  bd.exec(readFileSync(new URL('../bd/guardados.sql', import.meta.url), 'utf8'));
  const env = {
    CLAVE_FAVORITOS: 'local',
    GENERAL: {
      prepare(sql) {
        const consulta = bd.prepare(sql);
        return {
          bind: (...params) => ({
            all: () => ({ results: consulta.all(...params) }),
            run: () => ({ meta: consulta.run(...params) }),
          }),
        };
      },
    },
  };
  const guardar = (enlace, clave = 'local') =>
    onRequestPost({
      env,
      request: new Request('https://ejemplo.test/api/twitter', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + clave },
        body: JSON.stringify({ titulo: ' Ejemplo ', enlace }),
      }),
    });
  const red = t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.endsWith('/12')) throw Error('Sin conexión');
    return Response.json({
      tweet: { media: { photos: [{ url: 'https://pbs.twimg.com/media/local' }] } },
    });
  });
  const url = 'https://twitter.com/prueba/status/11/photo/1';
  assert.equal((await guardar(url, 'otra')).status, 401);
  for (const dato of ['sin enlace', 'https://ejemplo.test/autor/status/1'])
    assert.equal((await guardar(dato)).status, 400);
  assert.equal(red.mock.callCount(), 0);
  assert.equal((await guardar(url)).status, 201);
  assert.equal((await guardar('https://x.com/prueba/status/11')).status, 409);
  assert.equal((await guardar('https://x.com/prueba/status/12')).status, 201);
  const respuesta = await onRequestGet({ env });
  assert.equal(respuesta.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await respuesta.json(), [
    { titulo: 'Ejemplo', enlace: 'https://x.com/prueba/status/12', imagen: null },
    {
      titulo: 'Ejemplo',
      enlace: 'https://x.com/prueba/status/11',
      imagen: 'https://pbs.twimg.com/media/local',
    },
  ]);
});

test('Las escrituras rechazan JSON truncado antes de consultar la base', async () => {
  const velocidades = await import('../functions/api/velocidades.js');
  for (const atender of [onRequestPost, velocidades.onRequestPost]) {
    const request = new Request('https://ejemplo.test/api', {
      method: 'POST',
      headers: { Authorization: 'Bearer local' },
      body: '{',
    });
    const r = await atender({ request, env: { CLAVE_FAVORITOS: 'local' } });
    assert.equal(r.status, 400);
  }
});
