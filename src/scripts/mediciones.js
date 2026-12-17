// El CSV original nunca sale del navegador. La API vuelve a validar esta lista cerrada.
const campos = [
  'Date', 'Time', 'Connection Type', 'Download Speed (Megabits per second)',
  'Upload Speed (Megabits per second)', 'Latency (Milliseconds)', 'Server Name',
  'Download MB Used', 'Upload MB Used'
];

function numero(valor) {
  if ((typeof valor !== 'number' && typeof valor !== 'string') ||
      !/^\d+(\.\d+)?$/.test(String(valor)) || Number(valor) > 1e8) {
    throw new Error('Valor numérico inválido.');
  }
  return Number(valor);
}

export function validarMedicion(fila) {
  const { fecha, conexion, servidor } = fila;
  if (typeof fecha !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(fecha) ||
      new Date(fecha + ':00Z').toISOString().slice(0, 16) !== fecha ||
      !['Wifi', 'LTE', 'FiveG', 'Ethernet', '3G', '4G', '5G', 'Unknown'].includes(conexion) ||
      typeof servidor !== 'string' || !/^[\p{L}][\p{L}\p{M}\d .&(),'’+/-]{0,119}$/u.test(servidor) ||
      /\d+\.\d+\.\d+\.\d+|\d{7}/.test(servidor)) {
    throw new Error('Revisá la fecha, la conexión y el servidor.');
  }
  return {
    fecha, conexion, servidor, descarga: numero(fila.descarga), subida: numero(fila.subida),
    ping: fila.ping === null ? null : numero(fila.ping),
    mb_descarga: numero(fila.mb_descarga), mb_subida: numero(fila.mb_subida)
  };
}

function separar(linea, separador) {
  const valores = [];
  let valor = '', comillas = false;
  for (let i = 0; i < linea.length; i++) {
    if (linea[i] === '"') {
      if (comillas && linea[i + 1] === '"') { valor += '"'; i++; }
      else comillas = !comillas;
    } else if (!comillas && linea[i] === separador) {
      valores.push(valor.trim());
      valor = '';
    } else valor += linea[i];
  }
  if (comillas) throw new Error('Comillas incompletas.');
  return [...valores, valor.trim()];
}

export function leerCSV(texto) {
  const [cabecera, ...lineas] = texto.trim().split(/\r\n?|\n/);
  const separador = cabecera.includes(';') ? ';' : ',';
  const columnas = separar(cabecera, separador);
  const indices = campos.map(campo => columnas.indexOf(campo));
  if (!lineas.length || indices.includes(-1)) throw new Error('Elegí el CSV exportado desde Speedtest.');
  return lineas.map((linea, i) => {
    try {
      const celdas = separar(linea, separador);
      if (celdas.length !== columnas.length) throw new Error();
      const [diaMes, hora, conexion, descarga, subida, ping, servidor, mb_descarga, mb_subida] =
        indices.map(indice => celdas[indice]);
      const [dia, mes, anio] = diaMes.split('/');
      const fecha = anio + '-' + mes.padStart(2, '0') + '-' + dia.padStart(2, '0') + 'T' + hora.padStart(5, '0');
      return validarMedicion({
        fecha, conexion, servidor, descarga, subida, ping: ping === '--' || !ping ? null : ping,
        mb_descarga, mb_subida
      });
    } catch {
      throw new Error('No se pudo interpretar la fila ' + (i + 2) + '. Revisá el CSV original.');
    }
  });
}

// Dos pruebas pueden coincidir hasta el último decimal en el mismo minuto.
// La posición dentro de cada grupo se conserva al volver a exportar el historial.
export function numerarRepeticiones(filas) {
  const cantidades = new Map();
  return filas.map(fila => {
    const datos = validarMedicion(fila);
    const clave = JSON.stringify([datos.fecha, datos.descarga, datos.subida, datos.servidor, datos.conexion]);
    const repeticion = (cantidades.get(clave) ?? 0) + 1;
    cantidades.set(clave, repeticion);
    return { ...datos, repeticion };
  });
}
