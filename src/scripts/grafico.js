const colores = { 'Teléfono': '#00baff', Tablet: '#bc7bff', Navegador: '#ff866f' };
const mes = new Intl.DateTimeFormat('es-AR', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const limitar = (valor, min, max) => Math.max(min, Math.min(max, valor));

export function crearGrafico(abrir) {
  const lienzo = document.querySelector('canvas');
  const contexto = lienzo.getContext('2d');
  const pista = document.querySelector('.pista');
  const volver = document.querySelector('#restablecer');
  let filas = [], puntos = [], metrica = 'descarga', zoom, inicio, activo, destacar;
  let arrastre = false;
  let ancho, alto, izquierda, derecha, minimo, maximo, base;
  const instante = x => minimo + (maximo - minimo) * (x - izquierda) / (derecha - izquierda);

  function dibujar() {
    const estilo = getComputedStyle(lienzo);
    const escala = window.devicePixelRatio || 1;
    ancho = lienzo.clientWidth;
    alto = lienzo.clientHeight;
    if (!ancho || !filas.length) { puntos = []; return; }
    izquierda = ancho < 600 ? 46 : 78;
    derecha = ancho - 20;
    base = alto - 36;
    lienzo.width = ancho * escala;
    lienzo.height = alto * escala;
    contexto.scale(escala, escala);
    minimo = zoom?.[0] ?? filas.at(-1).tiempo;
    maximo = zoom?.[1] ?? filas[0].tiempo;
    if (maximo === minimo) { minimo -= 60000; maximo += 60000; }
    const visibles = filas.filter(f => f.tiempo >= minimo && f.tiempo <= maximo);
    const pico = visibles.reduce((n, f) => Math.max(n, f[metrica]), 1);
    const unidad = 10 ** Math.floor(Math.log10(pico / 4));
    const paso = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(n => n * unidad >= pico / 4) * unidad;
    const y = valor => base - (base - 18) * valor / (5 * paso);
    contexto.fillStyle = estilo.color;
    contexto.font = (ancho < 600 ? 11 : 14) + 'px "DM Sans", sans-serif';
    contexto.textAlign = 'right';
    contexto.textBaseline = 'middle';
    for (let n = 0; n <= 25; n++) {
      const altura = y(paso * n / 5);
      contexto.strokeStyle = estilo.getPropertyValue(n % 5 ? '--linea' : '--divisor');
      contexto.beginPath();
      contexto.moveTo(izquierda, Math.round(altura) + .5);
      contexto.lineTo(derecha, Math.round(altura) + .5);
      contexto.stroke();
      if (!(n % 5)) contexto.fillText(n ? String(+(paso * n / 5).toFixed(2)) : 'Mbps', izquierda - 10, altura);
    }
    const formato = maximo - minimo < 32 * 86400000
      ? new Intl.DateTimeFormat('es-AR', { day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'UTC' })
      : mes;
    contexto.fillText(formato.format(maximo), derecha, base + 21);
    contexto.textAlign = 'left';
    contexto.fillText(formato.format(minimo), izquierda - 10, base + 21);
    puntos = visibles.map(fila => ({
      fila, x: izquierda + (fila.tiempo - minimo) * (derecha - izquierda) / (maximo - minimo),
      y: y(fila[metrica])
    }));
    for (const punto of puntos) {
      const color = colores[punto.fila.equipo];
      const elegido = activo === punto.fila;
      contexto.globalAlpha = destacar && punto.fila.equipo !== destacar ? .11 : 1;
      for (const [radio, tono] of [[5.4, color+'55'], [2.1, color]]) {
        contexto.beginPath();
        contexto.arc(punto.x, punto.y, radio, 0, 2 * Math.PI);
        contexto.fillStyle = tono;
        contexto.fill();
      }
      if (elegido) {
        contexto.beginPath();
        contexto.arc(punto.x, punto.y, 8, 0, 2 * Math.PI);
        contexto.strokeStyle = estilo.color;
        contexto.stroke();
      }
    }
    contexto.globalAlpha = 1;
  }

  function señalar(punto) {
    if (activo === punto?.fila) return;
    activo = punto?.fila;
    pista.hidden = !activo;
    if (activo) {
      pista.textContent = activo.dia + ' · ' + activo.hora + ' · ' + activo.etiqueta +
        '\n↓ ' + activo.descarga.toFixed(2) + '   ↑ ' + activo.subida.toFixed(2) + ' Mbps' +
        '\n' + activo.servidor + (activo.ping == null ? '' : ' · ' + activo.ping + ' ms');
      pista.style.left = limitar(punto.x - pista.offsetWidth / 2, 4, ancho - pista.offsetWidth - 4) + 'px';
      pista.style.top = (punto.y < pista.offsetHeight + 16 ? punto.y + 12 : punto.y - pista.offsetHeight - 12) + 'px';
    }
    dibujar();
  }

  function cercano(evento) {
    let mejor, distancia = evento.pointerType === 'touch' ? 25 : 12;
    for (const punto of puntos) {
      const d = Math.hypot(punto.x - evento.offsetX, punto.y - evento.offsetY);
      if (d < distancia) { mejor = punto; distancia = d; }
    }
    return mejor;
  }

  function ampliar(intervalo) {
    zoom = intervalo;
    volver.hidden = !zoom;
    document.querySelector('.indicacion').hidden = !!zoom;
    activo = inicio = undefined;
    pista.hidden = true;
    dibujar();
  }

  lienzo.onpointerdown = evento => {
    if (!evento.isPrimary || evento.button !== 0) return;
    arrastre = false;
    lienzo.setPointerCapture(evento.pointerId);
    inicio = limitar(evento.offsetX, izquierda, derecha);
  };
  lienzo.onpointermove = evento => {
    if (!evento.isPrimary) return;
    if (inicio === undefined) return señalar(cercano(evento));
    señalar();
    dibujar();
    contexto.fillStyle = '#1ea7e03b';
    contexto.fillRect(inicio, 15, limitar(evento.offsetX, izquierda, derecha) - inicio, base - 15);
  };
  lienzo.onpointerup = evento => {
    if (!evento.isPrimary || inicio === undefined) return;
    const fin = limitar(evento.offsetX, izquierda, derecha);
    const desde = instante(Math.min(inicio, fin)), hasta = instante(Math.max(inicio, fin));
    arrastre = Math.abs(fin - inicio) > 6;
    if (arrastre) {
      if (filas.some(f => f.tiempo >= desde && f.tiempo <= hasta)) return ampliar([desde, hasta]);
    }
    inicio = undefined;
    dibujar();
  };
  lienzo.onclick = evento => {
    const punto = cercano(evento);
    if (!arrastre && punto) abrir(punto.fila);
  };
  lienzo.onpointercancel = () => { inicio = undefined; dibujar(); };
  lienzo.onpointerleave = lienzo.onblur = () => señalar();
  lienzo.onkeydown = evento => {
    if (evento.key === 'Escape') return ampliar();
    if (evento.key === 'Enter' && activo) return abrir(activo);
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(evento.key)) return;
    evento.preventDefault();
    const indice = puntos.findIndex(p => p.fila === activo);
    const siguiente = evento.key === 'Home' ? puntos.length - 1 : evento.key === 'End' ? 0 :
      indice + (evento.key === 'ArrowLeft' ? 1 : -1);
    señalar(puntos[limitar(siguiente, 0, puntos.length - 1)]);
  };
  volver.onclick = () => ampliar();
  for (const boton of document.querySelectorAll('[data-equipo]')) {
    boton.onpointerenter = () => { destacar = boton.dataset.equipo; dibujar(); };
    boton.onpointerleave = () => { destacar = undefined; dibujar(); };
  }
  new ResizeObserver(() => { señalar(); dibujar(); }).observe(lienzo);
  document.fonts.ready.then(dibujar);
  return {
    dibujar,
    mostrar(datos, campo) {
      if (datos !== filas) zoom = undefined;
      filas = datos;
      metrica = campo;
      ampliar(zoom);
    }
  };
}
