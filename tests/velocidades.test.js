import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { leerCSV } from '../src/scripts/mediciones.js';
import { onRequestGet, onRequestPost } from '../functions/api/velocidades.js';

const cabecera =
  'Date,Time,Connection Type,Latitude,Longitude,Download Speed (Megabits per second),Download MB Used,Upload Speed (Megabits per second),Upload MB Used,Latency (Milliseconds),Server Name,External Ip,Internal Ip';
const ejemplo =
  '01/02/2025,9:03,Wifi,-10.111,20.222,77.23,0.0,65.00,0.0,--,"Prueba, local",192.0.2.123,10.0.0.3';
const [fila] = leerCSV('\uFEFF' + cabecera + '\r\n' + ejemplo + '\r\n');

function entorno() {
  const bd = new DatabaseSync(':memory:');
  bd.exec(readFileSync(new URL('../bd/velocidades.sql', import.meta.url), 'utf8'));
  const GENERAL = {
    prepare(sql) {
      const consulta = bd.prepare(sql);
      return {
        all: () => ({ results: consulta.all() }),
        bind: (...args) => ({ run: () => ({ meta: consulta.run(...args) }) }),
      };
    },
  };
  const env = { GENERAL, CLAVE_FAVORITOS: 'prueba' };
  return {
    bd,
    leer: async () => (await onRequestGet({ env })).json(),
    enviar: (datos, clave = 'prueba') =>
      onRequestPost({
        env,
        request: new Request('https://ejemplo.invalid/api/velocidades', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + clave },
          body: JSON.stringify(datos),
        }),
      }),
  };
}

test('lee la hora local, descarta los campos privados y respeta el ping ausente', () => {
  assert.deepEqual(fila, {
    fecha: '2025-02-01T09:03',
    conexion: 'Wifi',
    servidor: 'Prueba, local',
    descarga: 77.23,
    subida: 65,
    ping: null,
    mb_descarga: 0,
    mb_subida: 0,
  });
  assert.throws(() => leerCSV(cabecera + '\n' + ejemplo.replace('01/02', '31/02')));
  assert.throws(() => leerCSV(cabecera + '\n' + ejemplo.replace('Prueba, local', '192.0.2.123')));
});

test('no permite escrituras anónimas ni parciales y solo guarda los datos previstos', async () => {
  const { enviar, leer } = entorno();
  const lote = { accion: 'importar', filas: [{ ...fila, ip: '192.0.2.123', id: 'privado' }] };
  assert.equal((await enviar(lote, 'otra')).status, 401);
  assert.equal((await enviar({ accion: 'importar', filas: [fila, {}] })).status, 400);
  assert.deepEqual(await leer(), []);
  assert.equal((await enviar(lote)).status, 200);
  assert.doesNotMatch(
    JSON.stringify(await leer()),
    /192\.0\.2|privado|repeticion|rowid|latitud|longitud/,
  );
});

test('conserva coincidencias, incorpora novedades, permite quitar y deshacer sin duplicar', async () => {
  const { enviar, leer } = entorno();
  const lote = { accion: 'importar', filas: [fila, fila] };
  const cambios = async (datos) => (await (await enviar(datos)).json()).cambios;
  assert.equal(await cambios(lote), 2);
  assert.equal(await cambios(lote), 0);
  lote.filas.unshift({ ...fila, fecha: '2025-03-01T09:03', ping: 0 });
  assert.equal(await cambios(lote), 1);
  assert.equal((await leer())[0].ping, 0);
  assert.equal(await cambios({ accion: 'quitar', fila }), 1);
  assert.equal(await cambios(lote), 0);
  assert.equal((await leer()).length, 2);
  assert.equal(await cambios({ accion: 'restaurar', fila }), 1);
  assert.equal((await leer()).length, 3);
});

test('preserva curvas, jitter y pérdida cero al volver a importar el historial', async () => {
  const { enviar, leer, bd } = entorno();
  const lote = { accion: 'importar', filas: [fila, { ...fila, fecha: '2025-01-01T08:30' }] };
  await enviar(lote);
  bd.prepare(
    `UPDATE velocidades_internet SET curva_descarga='[31,9.1,5]', curva_subida='[35,7,6]',
    jitter_descarga=18, jitter_subida=17, perdida_paquetes=0 WHERE fecha=?`,
  ).run(fila.fecha);
  await enviar(lote);
  const [completa, parcial] = await leer();
  assert.deepEqual(completa.curva_descarga, [31, 9.1, 5]);
  assert.deepEqual(completa.curva_subida, [35, 7, 6]);
  assert.equal(completa.perdida_paquetes, 0);
  assert.equal(completa.jitter_descarga, 18);
  assert.equal(completa.jitter_subida, 17);
  assert.equal(parcial.curva_descarga, null);
  assert.equal(parcial.perdida_paquetes, null);
});

test('Los valores inválidos y las operaciones desconocidas no alteran una medición guardada', async () => {
  const { enviar, leer } = entorno();
  assert.equal((await enviar({ accion: 'importar', filas: [fila] })).status, 200);
  for (const descarga of ['1.0.1', -1, null, 100000001]) {
    const respuesta = await enviar({ accion: 'importar', filas: [{ ...fila, descarga }] });
    assert.equal(respuesta.status, 400);
  }
  assert.equal((await enviar({ accion: 'borrar', fila })).status, 400);
  assert.equal((await enviar({ accion: 'importar', filas: [] })).status, 400);
  assert.equal((await leer()).length, 1);
});
