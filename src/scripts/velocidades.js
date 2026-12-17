import { crearGrafico } from './grafico.js';
import { leerCSV } from './mediciones.js';

const buscar = selector => document.querySelector(selector);
const botones = selector => [...document.querySelectorAll(selector)];
const api = '/api/velocidades';
const detalle = buscar('#detalle'), panel = buscar('#panel'), formulario = buscar('#formulario');
const cuerpo = buscar('tbody'), pagina = buscar('#pagina'), cantidad = buscar('#cantidad');
const grafico = crearGrafico(abrirDetalle);
const equipos = { Navegador:'navegador', 'Teléfono':'telefono', Tablet:'tablet' };
const escapar = valor => String(valor ?? '—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icono = (tipo, clase = tipo) => '<svg aria-hidden="true" class="' + clase + '"><use href="#i-' + tipo + '"/></svg>';
const boton = (accion, titulo, clase = '') => '<button data-accion="' + accion + '" class="' + clase +
  '" aria-label="' + titulo + '" title="' + titulo + '">' + icono(accion) + '</button>';
const referencia = f => [f.fecha, f.descarga, f.subida].join('/');
const claveNota = f => 'velocidades/' + referencia(f) + '/' + f.servidor + '/' + f.ocurrencia;
const red = f => ({ Wifi:'Wi-Fi', FiveG:'5G', Unknown:'—' })[f.conexion] ?? f.conexion;
const iconoRed = f => ({ Wifi:'wifi', Ethernet:'conexiones', Unknown:'info' })[f.conexion] ?? 'movil';
const tipo = f => icono(equipos[f.equipo]) + icono(iconoRed(f));
let datos = [], visibles = [], paginaActual = [], seleccion, equipo, soloWeb = false;
let orden = 'fecha', direccion = -1, metrica = 'descarga', temporizador;

function nota(fila) {
  try { return localStorage.getItem(claveNota(fila)) || ''; }
  catch { return ''; }
}

function acciones(fila) {
  return '<div class="acciones">' + boton('nota','Editar nota privada',nota(fila) ? 'anotado' : '') +
    boton('compartir','Compartir resultado') + boton('quitar','Quitar del historial') + '</div>';
}

function mostrarTabla(numero = 1) {
  const total = visibles.length;
  const limite = +cantidad.value || total || 1;
  const paginas = Math.ceil(total / limite) || 1;
  const actual = Math.max(1, Math.min(paginas, Math.floor(numero) || 1));
  const inicio = (actual - 1) * limite;
  pagina.max = buscar('#paginas').textContent = paginas;
  pagina.value = actual;
  botones('[data-paso]').forEach((boton, i) => {
    boton.disabled = i < 2 ? actual === 1 : actual === paginas;
    boton.onclick = () => {
      mostrarTabla([1,actual-1,actual+1,paginas][i]);
      enfocarTabla();
    };
  });
  for (const boton of botones('[data-orden]')) {
    boton.parentElement.setAttribute('aria-sort', boton.dataset.orden !== orden ? 'none' :
      direccion > 0 ? 'ascending' : 'descending');
  }
  paginaActual = [...visibles].sort((a,b) => {
    if (a[orden] == null || b[orden] == null) return Number(a[orden] == null) - Number(b[orden] == null);
    return direccion * (typeof a[orden] === 'number' ? a[orden] - b[orden] : a[orden].localeCompare(b[orden], 'es'));
  }).slice(inicio, inicio + limite);
  buscar('#rango').textContent = total ? (inicio+1) + ' – ' + (inicio + paginaActual.length) + ' de ' + total : '0 de 0';
  cuerpo.innerHTML = paginaActual.map((f,i) => `
    <tr data-indice="${i}">
      <td><button class="fecha" title="Ver detalle de la prueba">
        <span class="tipo" title="${f.etiqueta} · ${red(f)}">${tipo(f)}</span>
        <span>${f.dia} <small>${f.hora}${f.curva_descarga || f.curva_subida
          ? '<svg class="onda" role="img" aria-label="Con curvas de velocidad" viewBox="0 0 24 16"><path d="M1 9h4l3-7 5 12 4-9 2 4h4"/></svg>' : ''}</small></span>
      </button></td>
      <td>${f.ping ?? '—'}</td>
      <td>${f.descarga.toFixed(2)}</td>
      <td>${f.subida.toFixed(2)}</td>
      <td>${escapar(f.servidor)}<small>${escapar(f.ciudad_servidor)}</small></td>
      <td>${escapar(f.proveedor)}</td>
      <td>${acciones(f)}</td>
    </tr>`).join('');
}

function enfocarTabla() {
  if (buscar('table').getBoundingClientRect().top < 0) buscar('table').scrollIntoView();
}

function filtrar() {
  visibles = datos.filter(f => (!soloWeb || f.equipo === 'Navegador') && (!equipo || f.equipo === equipo));
  for (const boton of botones('[data-filtro]')) boton.setAttribute('aria-pressed', (boton.dataset.filtro === 'web') === soloWeb);
  for (const boton of botones('[data-equipo]')) {
    const nombre = boton.dataset.equipo;
    const cuenta = datos.filter(f => f.equipo === nombre).length;
    boton.setAttribute('aria-pressed', nombre === equipo);
    boton.disabled = !cuenta;
    boton.title = cuenta + ' mediciones · Incluye estimaciones según el consumo de datos';
  }
  grafico.mostrar(visibles, metrica);
  mostrarTabla();
}

for (const boton of botones('[data-filtro]')) boton.onclick = () => {
  soloWeb = boton.dataset.filtro === 'web';
  equipo = undefined;
  filtrar();
};
for (const boton of botones('[data-equipo]')) boton.onclick = () => {
  soloWeb = false;
  equipo = equipo === boton.dataset.equipo ? undefined : boton.dataset.equipo;
  filtrar();
};
for (const boton of botones('[data-metrica]')) boton.onclick = () => {
  metrica = boton.dataset.metrica;
  for (const opcion of botones('[data-metrica]')) opcion.setAttribute('aria-pressed', opcion === boton);
  grafico.mostrar(visibles, metrica);
};
for (const boton of botones('[data-orden]')) boton.onclick = () => {
  const campo = boton.dataset.orden;
  direccion = orden === campo ? -direccion : ['servidor','proveedor'].includes(campo) ? 1 : -1;
  orden = campo;
  mostrarTabla();
};
cantidad.onchange = () => { mostrarTabla(); enfocarTabla(); };
pagina.onchange = () => { mostrarTabla(+pagina.value); enfocarTabla(); };
pagina.onkeydown = evento => { if (evento.key === 'Enter') pagina.blur(); };

// El eje vertical conserva las posiciones del trazo en la captura, sin atribuirles Mbps instantáneos.
function curva(serie, campo, titulo) {
  if (!Array.isArray(serie) || serie.length < 2 ||
      !serie.every(y => Number.isFinite(y) && y >= 0 && y <= 44)) return '';
  const puntos = serie.map((y,x) => x + ',' + y).join(' ');
  const descripcion = 'Curva de ' + titulo.toLowerCase() + ' reconstruida desde la captura de Speedtest';
  return `<svg role="img" class="curva ${campo}" aria-label="${descripcion}"
    viewBox="0 0 ${serie.length-1} 44" preserveAspectRatio="none">
    <title>${descripcion}</title>
    <polyline points="${puntos}" vector-effect="non-scaling-stroke" />
  </svg>`;
}

function velocidad(f, campo, titulo) {
  const mb = f['mb_' + campo];
  const consumo = mb > 0 ? `<small>Datos usados<b>${mb.toFixed(1)} MB</b></small>` : '';
  return `<div class="velocidad">
    <h3>${icono(campo)} ${titulo} <small>Mbps</small></h3>
    <div><strong>${f[campo].toFixed(2)}</strong>${consumo}</div>
    ${curva(f['curva_' + campo], campo, titulo)}
  </div>`;
}

function latencias(f) {
  const ping = (nombre, clase, valor, min, max, jitter) => {
    if (valor == null && min == null && max == null && jitter == null) return '';
    return `<div><span>${icono(clase)} ${nombre}</span><strong>${valor ?? '—'}</strong>
      ${min == null ? '' : '<small>Mín. ' + min + '</small>'}
      ${max == null ? '' : '<small>Máx. ' + max + '</small>'}
      ${jitter == null ? '' : '<small>Jitter ' + jitter + '</small>'}</div>`;
  };
  const mediciones = [
    ping('Reposo','ping',f.ping,f.ping_min,f.ping_max,f.jitter),
    ping('Descarga','descarga',f.ping_descarga,f.descarga_min,f.descarga_max,f.jitter_descarga),
    ping('Subida','subida',f.ping_subida,f.subida_min,f.subida_max,f.jitter_subida)
  ].filter(Boolean);
  const perdida = f.perdida_paquetes == null ? '' : `
    <div class="perdida"><h3>Pérdida de paquetes <small>%</small></h3>
    <strong>${f.perdida_paquetes.toFixed(2)}</strong></div>`;
  if (!mediciones.length && !perdida) return '';
  return `<section><h2>Latencia</h2>
    ${mediciones.length ? '<h3>Ping <small>ms</small></h3><div class="latencias">' + mediciones.join('') + '</div>' : ''}
    ${perdida}</section>`;
}

function abrirDetalle(f) {
  seleccion = f;
  const latencia = latencias(f);
  const dato = (simbolo, nombre, valor) => `<div>${icono(simbolo)}<div>${escapar(nombre)}<small>${escapar(valor)}</small></div></div>`;
  detalle.innerHTML = `
    <div class="fila"><div class="origen">${tipo(f)} ${f.dia} · ${f.hora}</div>
      ${acciones(f)}${boton('cerrar','Cerrar detalle')}</div>
    <div class="columnas${latencia ? '' : ' sin-latencia'}">
      <section><h2>Velocidad</h2>${velocidad(f,'descarga','Descarga')}${velocidad(f,'subida','Subida')}</section>
      ${latencia}
      <section><h2>Conexiones</h2><div class="conexiones">
        ${dato(iconoRed(f),red(f),f.proveedor)}
        ${dato(equipos[f.equipo],'Dispositivo',f.etiqueta)}
        ${dato('servidor',f.ciudad_servidor || 'Servidor',f.servidor)}
        ${f.conexiones ? dato('conexiones','Conexiones',f.conexiones) : ''}
      </div></section>
    </div>
    <p class="texto-nota" hidden></p><p role="status"></p>`;
  actualizarNota(f);
  detalle.showModal();
}

function actualizarNota(f) {
  const texto = detalle.querySelector('.texto-nota');
  if (texto && seleccion === f) {
    texto.hidden = !nota(f);
    texto.textContent = nota(f);
  }
}

function avisar(texto) {
  if (detalle.open) { detalle.querySelector('[role=status]').textContent = texto; return; }
  const aviso = buscar('#aviso');
  aviso.hidden = false;
  aviso.textContent = texto;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => { aviso.hidden = true; }, 4000);
}

async function guardar(datos, clave) {
  const respuesta = await fetch(api, {
    method:'POST', headers: { Authorization: 'Bearer ' + clave, 'Content-Type':'application/json' },
    body: JSON.stringify(datos)
  });
  if (!respuesta.ok) throw new Error(respuesta.status === 401 ? 'La clave de edición es incorrecta.' : 'No se pudieron guardar los cambios.');
  return (await respuesta.json()).cambios;
}

function abrirPanel(titulo, contenido, textoBoton, requiereClave, enviar) {
  formulario.reset();
  buscar('#titulo-panel').textContent = titulo;
  buscar('#contenido').innerHTML = contenido;
  buscar('#mensaje').textContent = '';
  const confirmar = formulario.querySelector('[type=submit]');
  confirmar.textContent = textoBoton;
  confirmar.hidden = !enviar;
  buscar('#clave').hidden = !requiereClave;
  formulario.elements.clave.required = !!requiereClave;
  formulario.elements.clave.disabled = !requiereClave;
  formulario.onsubmit = async evento => {
    evento.preventDefault();
    if (!enviar) return;
    confirmar.disabled = true;
    buscar('#mensaje').textContent = 'Guardando…';
    try {
      const mensaje = await enviar(formulario.elements.clave.value);
      panel.close();
      avisar(mensaje);
    } catch (error) {
      buscar('#mensaje').textContent = error.message;
    } finally {
      confirmar.disabled = false;
    }
  };
  if (!panel.open) panel.showModal();
}
panel.querySelector('[data-cerrar]').onclick = () => panel.close();
panel.onclose = () => { formulario.reset(); formulario.onsubmit = null; };

async function ejecutar(accion, fila) {
  if (accion === 'cerrar') return detalle.close();
  if (accion === 'nota') {
    abrirPanel('Nota privada', '<label>Solo se guarda en este navegador.<textarea maxlength="1000" rows="5"></textarea></label>',
      'Guardar nota', false, () => {
        const texto = buscar('textarea').value.trim();
        if (texto) localStorage.setItem(claveNota(fila), texto);
        else localStorage.removeItem(claveNota(fila));
        actualizarNota(fila);
        mostrarTabla(+pagina.value);
        detalle.querySelector('[data-accion="nota"]')?.classList.toggle('anotado', !!texto);
        return texto ? 'Nota guardada en este navegador.' : 'Nota borrada.';
      });
    buscar('textarea').value = nota(fila);
    buscar('textarea').focus();
  } else if (accion === 'compartir') {
    const url = location.origin + location.pathname + '#' + referencia(fila);
    try {
      await navigator.clipboard.writeText(url);
      avisar('Enlace a la medición copiado.');
    } catch {
      abrirPanel('Compartir resultado', '<label>Copiá el enlace<input readonly/></label>', '');
      buscar('#contenido input').value = url;
      buscar('#contenido input').select();
    }
  } else if (accion === 'quitar') {
    abrirPanel('Quitar del historial',
      '<p>Se ocultará la medición del ' + fila.dia + ' a las ' + fila.hora +
      ' para todos los visitantes. Podés deshacerlo con tu clave de edición.</p>',
      'Quitar resultado', true, async clave => {
        const cambios = await guardar({ accion, fila }, clave);
        detalle.close();
        await cargar();
        if (!cambios) return 'El resultado ya no está disponible.';
        try { sessionStorage.setItem('ultima-baja', JSON.stringify(fila)); }
        catch { return 'Medición oculta. El navegador no permite guardar la opción de deshacer.'; }
        return 'Medición oculta. Podés deshacerlo desde Importar CSV.';
      });
  }
}

cuerpo.onclick = evento => {
  const tr = evento.target.closest('tr');
  if (!tr) return;
  const fila = paginaActual[tr.dataset.indice];
  const accion = evento.target.closest('[data-accion]')?.dataset.accion;
  if (accion) ejecutar(accion, fila);
  else abrirDetalle(fila);
};
detalle.onclick = evento => {
  const accion = evento.target.closest('[data-accion]')?.dataset.accion;
  if (accion) ejecutar(accion, seleccion);
};

buscar('#tema').onclick = evento => {
  const claro = document.body.classList.toggle('claro');
  evento.currentTarget.setAttribute('aria-pressed',claro);
  grafico.dibujar();
};
buscar('#ayuda').onclick = () => abrirPanel('Acerca de las mediciones', `
  <p>Los valores provienen de mis pruebas de Speedtest. La ciudad corresponde al servidor. El detalle muestra las métricas disponibles para cada prueba. Las curvas reproducen la forma de los gráficos de las capturas de Speedtest.</p>
  <p>El CSV no identifica el dispositivo. Cuando falta ese dato, el gráfico y el filtro web estiman navegador si ambos consumos son cero y teléfono si hay tráfico registrado. El detalle señala las estimaciones.</p>
  <p>Arrastrá sobre el gráfico para ampliar un período. Con el teclado, usá las flechas para recorrer pruebas, Enter para abrirlas y Escape para volver.</p>`, '');

buscar('#importar').onclick = () => {
  let baja;
  try { baja = sessionStorage.getItem('ultima-baja'); } catch { /* Se puede importar sin almacenamiento local. */ }
  abrirPanel('Importar resultados', `
    <label>Archivo CSV de Speedtest<input type="file" required accept=".csv,text/csv"/></label>
    <p>Podés elegir el historial completo. Solo se agregan las pruebas nuevas. La IP y las coordenadas se descartan antes de enviar los datos.</p>
    ${baja ? '<button type="button" id="deshacer">Deshacer la última baja de esta sesión</button>' : ''}`,
    'Importar CSV', true, async clave => {
      const archivo = buscar('[type=file]').files[0];
      const filas = leerCSV(await archivo.text());
      const cambios = await guardar({ accion:'importar', filas }, clave);
      await cargar();
      return `Se agregaron ${cambios} de ${filas.length} mediciones. ${filas.length - cambios} ya estaban registradas.`;
    });
  if (baja) buscar('#deshacer').onclick = () => {
    abrirPanel('Restaurar resultado', '<p>La última prueba que quitaste volverá a aparecer en el historial.</p>',
      'Restaurar', true, async clave => {
        await guardar({ accion:'restaurar', fila: JSON.parse(baja) }, clave);
        sessionStorage.removeItem('ultima-baja');
        await cargar();
        return 'Resultado restaurado.';
      });
  };
};

buscar('#exportar').onclick = () => {
  const campos = ['Fecha','Hora','Ping (ms)','Descarga (Mbps)','Subida (Mbps)','Servidor','Ciudad del servidor','Proveedor','Conexión','Dispositivo','MB descargados','MB subidos','Ping en descarga (ms)','Ping en subida (ms)','Jitter en reposo (ms)',
    'Mín. en reposo (ms)','Máx. en reposo (ms)','Mín. en descarga (ms)','Máx. en descarga (ms)',
    'Jitter en descarga (ms)','Mín. en subida (ms)','Máx. en subida (ms)','Jitter en subida (ms)','Pérdida de paquetes (%)'];
  const filas = visibles.map(f => [f.dia,f.hora,f.ping,f.descarga,f.subida,f.servidor,f.ciudad_servidor,
    f.proveedor,red(f),f.etiqueta,f.mb_descarga,f.mb_subida,f.ping_descarga,f.ping_subida,f.jitter,
    f.ping_min,f.ping_max,f.descarga_min,f.descarga_max,f.jitter_descarga,f.subida_min,f.subida_max,f.jitter_subida,f.perdida_paquetes]);
  const csv = [campos,...filas].map(fila => fila.map(valor =>
    '"' + String(valor ?? '').replaceAll('"','""') + '"').join(';')).join('\r\n');
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(new Blob(['\uFEFF',csv], {type:'text/csv;charset=utf-8'}));
  enlace.download = 'velocidades-de-internet.csv';
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
};

async function cargar() {
  const estado = buscar('#estado');
  try {
    const respuesta = await fetch(api);
    if (!respuesta.ok) throw new Error();
    const repeticiones = new Map();
    datos = (await respuesta.json()).map(f => {
      const dia = f.fecha.slice(0,10).split('-').reverse().join('/');
      const equipo = f.dispositivo || (f.mb_descarga || f.mb_subida ? 'Teléfono' : 'Navegador');
      const etiqueta = equipo + (f.dispositivo ? '' : ' (estimado)');
      const ocurrencia = (repeticiones.get(referencia(f)) || 0) + 1;
      repeticiones.set(referencia(f), ocurrencia);
      return { ...f, equipo, etiqueta, ocurrencia, dia, hora:f.fecha.slice(11), tiempo:Date.parse(f.fecha + ':00Z') };
    });
    estado.hidden = !!datos.length;
    estado.textContent = 'Todavía no hay mediciones.';
    buscar('#historial').hidden = !datos.length;
    if (equipo && !datos.some(f => f.equipo === equipo)) equipo = undefined;
    if (soloWeb && !datos.some(f => f.equipo === 'Navegador')) soloWeb = false;
    filtrar();
  } catch {
    estado.hidden = false;
    estado.textContent = 'No se pudo cargar el historial. ';
    const reintentar = document.createElement('button');
    reintentar.textContent = 'Volver a intentar';
    reintentar.onclick = cargar;
    estado.append(reintentar);
  }
}

function abrirEnlace() {
  const fila = datos.find(f => referencia(f) === location.hash.slice(1));
  if (fila && !panel.open) abrirDetalle(fila);
}
window.addEventListener('hashchange', abrirEnlace);
cargar().then(abrirEnlace);
