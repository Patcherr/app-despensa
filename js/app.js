// Interfaz de la app: dibuja la lista, maneja toques, gestos y ventanas.

import { CATEGORIAS, normalizar } from './categorias.js';
import * as datos from './datos.js';
import * as voz from './voz.js';
import * as tk from './ticket.js';

const $ = (selector) => document.querySelector(selector);

const campo = $('#campo-agregar');
const listaEl = $('#lista');
const sugerenciasEl = $('#sugerencias');
const frecuentesEl = $('#lista-frecuentes');
const casaEl = $('#lista-casa');

// ---------- Dibujar la lista ----------

const ICONO_CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

function escapar(texto) {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}

function dibujarLista(estado) {
  const { items } = estado;
  const tachados = items.filter((i) => i.tachado).length;

  $('#lista-vacia').hidden = items.length > 0;
  $('#acciones').hidden = items.length === 0;
  $('#progreso').textContent = items.length ? `${tachados} de ${items.length}` : '';
  $('#btn-terminar').disabled = tachados === 0;
  $('#btn-terminar').textContent = tachados
    ? `Terminé la compra (${tachados})`
    : 'Terminé la compra';
  $('#btn-destachar').disabled = tachados === 0;

  // Agrupamos por categoría respetando el orden de CATEGORIAS.
  // Dentro de cada grupo los ítems quedan en el orden en que los agregaste,
  // así tachar no los mueve de lugar.
  const html = CATEGORIAS.map((categoria) => {
    const delGrupo = items.filter((i) => i.categoria === categoria);
    if (!delGrupo.length) return '';
    const filas = delGrupo
      .map(
        (i) => `
        <li class="fila" data-id="${i.id}">
          <span class="fila-borrar" aria-hidden="true">Borrar</span>
          <div class="item ${i.tachado ? 'tachado' : ''}">
            <button type="button" class="item-tocar" aria-pressed="${i.tachado}">
              <span class="check">${ICONO_CHECK}</span>
              <span class="item-nombre">${escapar(i.nombre)}</span>
              ${i.cantidad ? `<span class="cantidad">${escapar(i.cantidad)}</span>` : ''}
            </button>
            <button type="button" class="item-editar" aria-label="Editar ${escapar(i.nombre)}">⋯</button>
          </div>
        </li>`
      )
      .join('');
    return `<div class="grupo"><h2>${categoria}</h2><ul>${filas}</ul></div>`;
  }).join('');

  listaEl.innerHTML = html;
}

// "hace cuánto" en palabras cortas: hoy, ayer, hace 5 días, hace 3 semanas.
function haceCuanto(fecha) {
  const dias = Math.floor((Date.now() - fecha) / 86400000);
  if (dias <= 0) return 'desde hoy';
  if (dias === 1) return 'desde ayer';
  if (dias < 14) return `hace ${dias} días`;
  if (dias < 60) return `hace ${Math.round(dias / 7)} semanas`;
  return `hace ${Math.round(dias / 30)} meses`;
}

function dibujarCasa(estado) {
  const { inventario } = estado;
  $('#casa-vacia').hidden = inventario.length > 0;
  $('#progreso-casa').textContent = inventario.length
    ? `${inventario.length} ${inventario.length === 1 ? 'producto' : 'productos'}`
    : '';

  casaEl.innerHTML = datos.LUGARES.map((lugar) => {
    // Dentro de cada lugar, orden alfabético: es más fácil encontrar las cosas.
    const delLugar = inventario
      .filter((i) => i.lugar === lugar)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    if (!delLugar.length) return '';
    const filas = delLugar
      .map(
        (i) => `
        <li class="fila" data-id="${i.id}">
          <span class="fila-borrar" aria-hidden="true">Sacar</span>
          <div class="item">
            <button type="button" class="item-tocar casa-abrir" aria-label="Editar ${escapar(i.nombre)}">
              <span class="casa-texto">
                <span class="item-nombre">${escapar(i.nombre)}</span>
                <small>${haceCuanto(i.desde)}</small>
              </span>
              ${i.cantidad ? `<span class="cantidad">${escapar(i.cantidad)}</span>` : ''}
            </button>
            <button type="button" class="se-termino">Se terminó</button>
          </div>
        </li>`
      )
      .join('');
    return `<div class="grupo"><h2>${lugar}</h2><ul>${filas}</ul></div>`;
  }).join('');
}

function dibujarFrecuentes() {
  const lista = datos.frecuentes();
  $('#frecuentes-vacio').hidden = lista.length > 0;
  frecuentesEl.innerHTML = lista
    .map((f) => {
      const enLista = datos.estaEnLista(f.nombre);
      const veces = f.veces === 1 ? '1 vez' : `${f.veces} veces`;
      const enCasa = datos.estaEnCasa(f.nombre) ? ' · <b>en casa</b>' : '';
      return `
      <li class="frecuente ${enLista ? 'en-lista' : ''}" data-nombre="${escapar(f.nombre)}">
        <button type="button" class="frecuente-agregar" aria-label="${
          enLista ? `${escapar(f.nombre)}, ya está en la lista` : `Agregar ${escapar(f.nombre)}`
        }">
          <span class="frecuente-mas" aria-hidden="true">${enLista ? '✓' : '+'}</span>
          <span class="frecuente-texto">
            <span>${escapar(f.nombre)}</span>
            <small>${f.categoria} · ${veces}${enCasa}</small>
          </span>
        </button>
        <button type="button" class="frecuente-olvidar" aria-label="Sacar ${escapar(f.nombre)} de frecuentes">×</button>
      </li>`;
    })
    .join('');
}

function dibujarTodo(estado) {
  dibujarLista(estado);
  dibujarCasa(estado);
  dibujarFrecuentes();
}

// ---------- Agregar productos ----------

$('#form-agregar').addEventListener('submit', (evento) => {
  evento.preventDefault();
  agregarDesdeTexto(campo.value);
});

function agregarDesdeTexto(texto) {
  if (!texto.trim()) return;
  const r = datos.agregarItem(texto);
  campo.value = '';
  ocultarSugerencias();
  campo.focus(); // el campo queda listo para el siguiente producto
  if (!r) return;
  if (r.resultado === 'repetido') mostrarAviso(`${r.item.nombre} ya estaba en la lista`);
  if (r.resultado === 'destachado') mostrarAviso(`${r.item.nombre} volvió a la lista`);
}

// Sugerencias del historial mientras escribís.
campo.addEventListener('input', () => {
  const lista = datos.sugerencias(campo.value);
  if (!lista.length) return ocultarSugerencias();
  sugerenciasEl.innerHTML = lista
    .map(
      (s) =>
        `<li><button type="button" data-nombre="${escapar(s.nombre)}">
          <span>${escapar(s.nombre)}</span><small>${s.categoria}</small>
        </button></li>`
    )
    .join('');
  sugerenciasEl.hidden = false;
});

// pointerdown en vez de click: así el teclado no se cierra antes de elegir.
sugerenciasEl.addEventListener('pointerdown', (evento) => {
  const boton = evento.target.closest('button');
  if (!boton) return;
  evento.preventDefault();
  // Si escribiste una cantidad ("2 lec…"), la conservamos.
  const { cantidad } = datos.separarCantidad(campo.value);
  agregarDesdeTexto(cantidad ? `${cantidad} ${boton.dataset.nombre}` : boton.dataset.nombre);
});

campo.addEventListener('blur', () => setTimeout(ocultarSugerencias, 150));

function ocultarSugerencias() {
  sugerenciasEl.hidden = true;
  sugerenciasEl.innerHTML = '';
}

// ---------- Tocar, editar y deslizar ítems ----------

listaEl.addEventListener('click', (evento) => {
  const fila = evento.target.closest('.fila');
  if (!fila) return;
  if (fila.dataset.ignorarClick) {
    delete fila.dataset.ignorarClick;
    return;
  }
  const id = fila.dataset.id;
  if (evento.target.closest('.item-editar')) return abrirEditor(id);
  if (evento.target.closest('.item-tocar')) datos.alternarTachado(id);
});

// Deslizar a la izquierda para borrar (con opción de deshacer).
// Se usa en la lista de compras y en "En casa"; cada una dice qué hacer al borrar.
function activarDeslizar(contenedor, alBorrar) {
  let gesto = null;

  contenedor.addEventListener('touchstart', (evento) => {
    const item = evento.target.closest('.item');
    if (!item || evento.touches.length > 1) return;
    const t = evento.touches[0];
    gesto = { item, x0: t.clientX, y0: t.clientY, dx: 0, horizontal: null };
  }, { passive: true });

  contenedor.addEventListener('touchmove', (evento) => {
    if (!gesto) return;
    const t = evento.touches[0];
    const dx = t.clientX - gesto.x0;
    const dy = t.clientY - gesto.y0;
    // Decidimos si es un deslizamiento horizontal o un scroll normal.
    if (gesto.horizontal === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      gesto.horizontal = Math.abs(dx) > Math.abs(dy) * 1.2;
    }
    if (!gesto.horizontal) return;
    gesto.dx = Math.min(0, dx);
    gesto.item.classList.add('arrastrando');
    gesto.item.style.transform = `translateX(${gesto.dx}px)`;
  }, { passive: true });

  contenedor.addEventListener('touchend', () => {
    if (!gesto) return;
    const { item, dx, horizontal } = gesto;
    gesto = null;
    if (!horizontal) return;
    const fila = item.closest('.fila');
    fila.dataset.ignorarClick = '1'; // que el gesto no cuente como toque
    setTimeout(() => delete fila.dataset.ignorarClick, 400);
    item.classList.remove('arrastrando');
    if (dx < -item.offsetWidth * 0.35) {
      item.style.transform = 'translateX(-100%)';
      setTimeout(() => alBorrar(fila.dataset.id), 160);
    } else {
      item.style.transform = '';
    }
  });
}

activarDeslizar(listaEl, (id) => borrarConDeshacer(id));
activarDeslizar(casaEl, (id) => sacarDeCasaConDeshacer(id));

function borrarConDeshacer(id) {
  const borrado = datos.borrarItem(id);
  if (!borrado) return;
  mostrarAviso(`Borraste ${borrado.item.nombre}`, 'Deshacer', () => datos.restaurarItem(borrado));
}

// Ventana de edición
const dialogoEditar = $('#dialogo-editar');
let editandoId = null;
let categoriaElegida = null;

function abrirEditor(id) {
  const item = datos.obtenerEstado().items.find((i) => i.id === id);
  if (!item) return;
  editandoId = id;
  categoriaElegida = item.categoria;
  $('#editar-nombre').value = item.nombre;
  $('#editar-cantidad').value = item.cantidad;
  dibujarChipsCategoria();
  dialogoEditar.showModal();
}

function dibujarChipsCategoria() {
  $('#editar-categorias').innerHTML = CATEGORIAS.map(
    (c) =>
      `<button type="button" class="chip" data-categoria="${c}" aria-pressed="${
        c === categoriaElegida
      }">${c}</button>`
  ).join('');
}

$('#editar-categorias').addEventListener('click', (evento) => {
  const chip = evento.target.closest('.chip');
  if (!chip) return;
  categoriaElegida = chip.dataset.categoria;
  dibujarChipsCategoria();
});

$('#form-editar').addEventListener('submit', (evento) => {
  evento.preventDefault();
  datos.editarItem(editandoId, {
    nombre: $('#editar-nombre').value,
    cantidad: $('#editar-cantidad').value,
    categoria: categoriaElegida,
  });
  dialogoEditar.close();
});

$('#editar-cancelar').addEventListener('click', () => dialogoEditar.close());

$('#editar-borrar').addEventListener('click', () => {
  dialogoEditar.close();
  borrarConDeshacer(editandoId);
});

// Tocar afuera de la hoja la cierra (salvo la del ticket: ahí se perdería la revisión).
for (const dialogo of document.querySelectorAll('dialog:not(#dialogo-ticket)')) {
  dialogo.addEventListener('click', (evento) => {
    if (evento.target === dialogo) dialogo.close('no');
  });
}

// ---------- Botones de abajo ----------

$('#btn-destachar').addEventListener('click', () => datos.destacharTodo());

$('#btn-terminar').addEventListener('click', async () => {
  const tachados = datos.obtenerEstado().items.filter((i) => i.tachado).length;
  const pendientes = datos.obtenerEstado().items.length - tachados;
  const ok = await confirmar(
    '¿Terminaste la compra?',
    `${tachados === 1 ? 'El producto tachado pasa' : `Los ${tachados} productos tachados pasan`} a En casa.` +
      (pendientes
        ? ` ${pendientes === 1 ? 'El que no tachaste queda' : `Los ${pendientes} que no tachaste quedan`} para la próxima.`
        : ''),
    'Sí, terminé'
  );
  if (!ok) return;
  const copia = datos.copiaDelEstado();
  const n = datos.terminarCompra();
  mostrarAviso(
    `¡Listo! ${n} ${n === 1 ? 'producto pasó' : 'productos pasaron'} a En casa`,
    'Deshacer',
    () => datos.volverA(copia)
  );
});

function confirmar(titulo, texto, textoSi = 'Sí') {
  const dialogo = $('#dialogo-confirmar');
  $('#confirmar-titulo').textContent = titulo;
  $('#confirmar-texto').textContent = texto;
  $('#confirmar-si').textContent = textoSi;
  dialogo.returnValue = '';
  dialogo.showModal();
  return new Promise((resolver) => {
    dialogo.addEventListener('close', () => resolver(dialogo.returnValue === 'si'), { once: true });
  });
}

// ---------- En casa (inventario) ----------

const campoCasa = $('#campo-casa');

$('#form-casa').addEventListener('submit', (evento) => {
  evento.preventDefault();
  if (!campoCasa.value.trim()) return;
  const r = datos.agregarAInventario(campoCasa.value);
  campoCasa.value = '';
  campoCasa.focus();
  if (r?.resultado === 'repetido') mostrarAviso(`${r.item.nombre} ya estaba en En casa`);
  else if (r) mostrarAviso(`${r.item.nombre} → ${r.item.lugar}`);
});

casaEl.addEventListener('click', (evento) => {
  const fila = evento.target.closest('.fila');
  if (!fila) return;
  if (fila.dataset.ignorarClick) {
    delete fila.dataset.ignorarClick;
    return;
  }
  const id = fila.dataset.id;
  if (evento.target.closest('.se-termino')) return seTerminoConDeshacer(id);
  if (evento.target.closest('.casa-abrir')) abrirEditorCasa(id);
});

// "Se terminó": sale de En casa y vuelve a la lista de compras.
function seTerminoConDeshacer(id) {
  const copia = datos.copiaDelEstado();
  const r = datos.seTermino(id);
  if (!r) return;
  const texto =
    r.resultado === 'repetido'
      ? `${r.item.nombre} ya estaba en la lista`
      : `${r.item.nombre} pasó a la lista`;
  mostrarAviso(texto, 'Deshacer', () => datos.volverA(copia));
}

// Sacar sin agregar a la lista (se venció, se tiró, etc.).
function sacarDeCasaConDeshacer(id) {
  const copia = datos.copiaDelEstado();
  const item = datos.sacarDeInventario(id);
  if (!item) return;
  mostrarAviso(`Sacaste ${item.nombre} de En casa`, 'Deshacer', () => datos.volverA(copia));
}

const dialogoCasa = $('#dialogo-casa');
let editandoCasaId = null;
let lugarElegido = null;

function abrirEditorCasa(id) {
  const item = datos.obtenerEstado().inventario.find((i) => i.id === id);
  if (!item) return;
  editandoCasaId = id;
  lugarElegido = item.lugar;
  $('#casa-nombre').value = item.nombre;
  $('#casa-cantidad').value = item.cantidad;
  dibujarChipsLugar();
  dialogoCasa.showModal();
}

function dibujarChipsLugar() {
  $('#casa-lugares').innerHTML = datos.LUGARES.map(
    (l) =>
      `<button type="button" class="chip" data-lugar="${l}" aria-pressed="${l === lugarElegido}">${l}</button>`
  ).join('');
}

$('#casa-lugares').addEventListener('click', (evento) => {
  const chip = evento.target.closest('.chip');
  if (!chip) return;
  lugarElegido = chip.dataset.lugar;
  dibujarChipsLugar();
});

$('#form-editar-casa').addEventListener('submit', (evento) => {
  evento.preventDefault();
  datos.editarInventario(editandoCasaId, {
    nombre: $('#casa-nombre').value,
    cantidad: $('#casa-cantidad').value,
    lugar: lugarElegido,
  });
  dialogoCasa.close();
});

$('#casa-cancelar').addEventListener('click', () => dialogoCasa.close());

$('#casa-sacar').addEventListener('click', () => {
  dialogoCasa.close();
  sacarDeCasaConDeshacer(editandoCasaId);
});

// ---------- Voz (Etapa 3) ----------
// El botón del micrófono abre una ventana con un campo de texto ya enfocado, así
// aparece el teclado del iPhone y se puede tocar su micrófono para dictar.
// Mientras dictás, abajo se ve qué entendió la app; con "Listo" lo aplica.

const dialogoVoz = $('#dialogo-voz');
const textoVoz = $('#voz-texto');
let contextoVoz = 'lista';

for (const boton of document.querySelectorAll('.boton-voz')) {
  boton.addEventListener('click', () => {
    contextoVoz = boton.dataset.contexto;
    textoVoz.value = '';
    mostrarVistaVoz();
    dialogoVoz.showModal();
    textoVoz.focus(); // dentro del toque, para que el iPhone abra el teclado
  });
}

// En la Lista, una frase sin verbo ("leche y fideos") se agrega a la lista;
// en En casa, se toma como algo que ya tenés.
function accionPorDefecto() {
  return contextoVoz === 'casa' ? 'tengo' : 'agregar';
}

function mostrarVistaVoz() {
  const plan = voz.interpretar(textoVoz.value, accionPorDefecto());
  $('#voz-listo').disabled = plan.length === 0;
  $('#voz-vista').innerHTML = voz
    .describir(plan)
    .map(
      (p) =>
        `<div class="voz-grupo"><span class="voz-accion">${p.etiqueta}</span>` +
        `<span>${p.productos.map(escapar).join(', ')}</span></div>`
    )
    .join('');
}

textoVoz.addEventListener('input', mostrarVistaVoz);

// "Listo" del teclado (Enter) aplica en vez de hacer un salto de línea.
textoVoz.addEventListener('keydown', (evento) => {
  if (evento.key === 'Enter') {
    evento.preventDefault();
    $('#form-voz').requestSubmit();
  }
});

$('#form-voz').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const plan = voz.interpretar(textoVoz.value, accionPorDefecto());
  if (!plan.length) return;
  const copia = datos.copiaDelEstado();
  const resumen = voz.ejecutar(plan, contextoVoz);
  dialogoVoz.close();
  textoVoz.blur();
  if (!resumen.length) return;
  const texto = resumen.map((r) => (r.ok ? r.texto : `⚠ ${r.texto}`)).join(' · ');
  mostrarAviso(texto.charAt(0).toUpperCase() + texto.slice(1), 'Deshacer', () => datos.volverA(copia));
});

$('#voz-cancelar').addEventListener('click', () => dialogoVoz.close());

// ---------- Cargar ticket (Etapa 4) ----------

const dialogoTicket = $('#dialogo-ticket');
const dialogoAjustes = $('#dialogo-ajustes');
let fotosTicket = []; // [{ tipo, datos, vista, bytes }]
let ticketLeido = null; // lo que devolvió el servidor, ya con el diccionario aplicado
let lectura = null; // AbortController de la lectura en curso
let abrirTicketDespuesDeAjustes = false;

function mostrarPasoTicket(paso) {
  for (const p of ['fotos', 'leyendo', 'revision']) {
    $(`#ticket-paso-${p}`).hidden = p !== paso;
  }
  dialogoTicket.scrollTop = 0;
}

$('#btn-ticket').addEventListener('click', () => {
  if (!tk.estaConfigurado()) {
    abrirTicketDespuesDeAjustes = true;
    return abrirAjustes();
  }
  abrirTicket();
});

function abrirTicket() {
  fotosTicket = [];
  ticketLeido = null;
  dibujarFotos();
  mostrarPasoTicket('fotos');
  dialogoTicket.showModal();
}

function cerrarTicket() {
  lectura?.abort();
  dialogoTicket.close();
}

for (const boton of document.querySelectorAll('[data-cerrar-ticket]')) {
  boton.addEventListener('click', cerrarTicket);
}

// Si la hoja se cierra de cualquier forma (por ejemplo, con Escape), se corta la lectura.
dialogoTicket.addEventListener('close', () => lectura?.abort());

// Paso 1: fotos
function dibujarFotos() {
  $('#ticket-fotos').innerHTML = fotosTicket
    .map(
      (f, i) => `
      <figure class="foto">
        <img src="${f.vista}" alt="Foto ${i + 1} del ticket" />
        <figcaption>${i + 1}</figcaption>
        <button type="button" class="foto-quitar" data-indice="${i}" aria-label="Quitar foto ${i + 1}">×</button>
      </figure>`
    )
    .join('');
  $('#ticket-leer').disabled = fotosTicket.length === 0;
  const aviso = $('#ticket-aviso-fotos');
  aviso.hidden = tk.entraEnUnPedido(fotosTicket);
  aviso.textContent = 'Las fotos pesan demasiado juntas. Quitá alguna.';
  if (!aviso.hidden) $('#ticket-leer').disabled = true;
}

$('#ticket-archivo').addEventListener('change', async (evento) => {
  const archivos = [...evento.target.files];
  evento.target.value = ''; // para poder elegir la misma foto de nuevo
  for (const archivo of archivos) {
    if (fotosTicket.length >= 4) {
      mostrarAviso('Máximo 4 fotos por ticket');
      break;
    }
    try {
      fotosTicket.push(await tk.prepararFoto(archivo));
    } catch {
      mostrarAviso('No se pudo abrir una de las fotos');
    }
  }
  dibujarFotos();
});

$('#ticket-fotos').addEventListener('click', (evento) => {
  const boton = evento.target.closest('.foto-quitar');
  if (!boton) return;
  fotosTicket.splice(Number(boton.dataset.indice), 1);
  dibujarFotos();
});

// Paso 2: leer
$('#ticket-leer').addEventListener('click', async () => {
  mostrarPasoTicket('leyendo');
  lectura = new AbortController();
  try {
    ticketLeido = await tk.leerTicket(fotosTicket, { senal: lectura.signal });
    if (!ticketLeido.esTicket || ticketLeido.items.length === 0) {
      mostrarPasoTicket('fotos');
      mostrarAvisoFotos('No encontré productos en las fotos. ¿Se ve bien el ticket?');
      return;
    }
    dibujarRevision();
    mostrarPasoTicket('revision');
  } catch (e) {
    if (e.name === 'AbortError') return mostrarPasoTicket('fotos');
    mostrarPasoTicket('fotos');
    mostrarAvisoFotos(e instanceof tk.ErrorTicket ? e.message : 'Algo falló al leer el ticket.');
  } finally {
    lectura = null;
  }
});

$('#ticket-cancelar-lectura').addEventListener('click', () => lectura?.abort());

function mostrarAvisoFotos(texto) {
  const aviso = $('#ticket-aviso-fotos');
  aviso.textContent = texto;
  aviso.hidden = false;
}

// Paso 3: revisión
// Números escritos a la argentina: "1.234,56" → 1234.56; también acepta "1234.56".
function leerNumero(texto) {
  const t = String(texto).trim().replace(/\$/g, '').replace(/\s/g, '');
  if (!t) return 0;
  const normal = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
  const n = Number(normal);
  return Number.isFinite(n) ? n : 0;
}

function numeroParaCampo(n) {
  return (Number(n) || 0).toLocaleString('es-AR', { maximumFractionDigits: 3, useGrouping: false });
}

const UNIDADES_TICKET = { u: 'u.', kg: 'kg', g: 'g', l: 'l' };

function dibujarRevision() {
  const t = ticketLeido;
  const partes = [t.comercio, t.fecha && t.fecha.split('-').reverse().join('/')].filter(Boolean);
  const dudosos = t.items.filter((i) => i.dudoso).length;
  $('#ticket-resumen').textContent =
    `${partes.join(' · ') || 'Ticket'} — ${t.items.length} productos` +
    (dudosos ? `, ${dudosos} para revisar` : '');

  $('#ticket-items').innerHTML = t.items
    .map(
      (it, i) => `
      <li class="ticket-item ${it.dudoso ? 'dudoso' : ''} ${it.incluir ? '' : 'excluido'}" data-indice="${i}">
        <label class="ticket-incluir">
          <input type="checkbox" data-campo="incluir" ${it.incluir ? 'checked' : ''} aria-label="Incluir ${escapar(it.producto)}" />
        </label>
        <div class="ticket-datos">
          <input class="ticket-producto" data-campo="producto" value="${escapar(it.producto)}" aria-label="Producto" />
          <small class="ticket-original">${escapar(it.textoTicket)}${it.reconocida ? ' · ya conocida' : ''}</small>
          ${it.dudoso && it.motivo ? `<small class="ticket-motivo">⚠ ${escapar(it.motivo)}</small>` : ''}
          <div class="ticket-numeros">
            <label>Cant. <input data-campo="cantidad" inputmode="decimal" value="${numeroParaCampo(it.cantidad)}" /></label>
            <span>${UNIDADES_TICKET[it.unidad] || it.unidad}</span>
            <label>$ <input data-campo="precioTotal" inputmode="decimal" value="${numeroParaCampo(it.precioTotal)}" /></label>
          </div>
        </div>
      </li>`
    )
    .join('');
  actualizarCuadre();
}

// Cada cambio en la revisión se guarda en ticketLeido.
$('#ticket-items').addEventListener('input', (evento) => {
  const campo = evento.target.dataset.campo;
  const li = evento.target.closest('.ticket-item');
  if (!campo || !li) return;
  const it = ticketLeido.items[Number(li.dataset.indice)];
  if (campo === 'incluir') {
    it.incluir = evento.target.checked;
    li.classList.toggle('excluido', !it.incluir);
  } else if (campo === 'producto') {
    it.producto = evento.target.value;
  } else {
    it[campo] = leerNumero(evento.target.value);
  }
  actualizarCuadre();
});

// Muestra si la suma de lo incluido coincide con el total del ticket.
function actualizarCuadre() {
  const suma = ticketLeido.items.filter((i) => i.incluir).reduce((s, i) => s + i.precioTotal, 0);
  const total = ticketLeido.total;
  const el = $('#ticket-cuadre');
  if (!total) {
    el.textContent = `Suma de productos: ${tk.pesos(suma)}`;
    el.classList.remove('no-cuadra');
    return;
  }
  const diferencia = Math.abs(suma - total);
  el.textContent =
    `Suma de productos: ${tk.pesos(suma)} · Total del ticket: ${tk.pesos(total)}` +
    (diferencia > 1 ? ` · difieren en ${tk.pesos(diferencia)}` : ' ✓');
  el.classList.toggle('no-cuadra', diferencia > 1);
}

$('#ticket-guardar').addEventListener('click', () => {
  const items = ticketLeido.items.filter((i) => i.incluir && i.producto.trim());
  if (!items.length) return mostrarAviso('No hay productos para guardar');
  const copia = datos.copiaDelEstado();
  const n = datos.guardarTicket({
    comercio: ticketLeido.comercio,
    fecha: ticketLeido.fecha,
    total: ticketLeido.total,
    items,
  });
  dialogoTicket.close();
  mostrarVista('casa');
  mostrarAviso(
    `Guardé ${n} ${n === 1 ? 'producto' : 'productos'} en En casa`,
    'Deshacer',
    () => datos.volverA(copia)
  );
});

// Ajustes del servidor
function abrirAjustes() {
  const { servidor, clave } = tk.leerAjustes();
  $('#ajustes-servidor').value = servidor;
  $('#ajustes-clave').value = clave;
  dialogoAjustes.showModal();
}

$('#ticket-ajustes').addEventListener('click', () => {
  abrirTicketDespuesDeAjustes = false;
  abrirAjustes();
});

$('#form-ajustes').addEventListener('submit', (evento) => {
  evento.preventDefault();
  tk.guardarAjustes({ servidor: $('#ajustes-servidor').value, clave: $('#ajustes-clave').value });
  dialogoAjustes.close();
  if (abrirTicketDespuesDeAjustes && tk.estaConfigurado()) abrirTicket();
  abrirTicketDespuesDeAjustes = false;
});

$('#ajustes-cancelar').addEventListener('click', () => {
  abrirTicketDespuesDeAjustes = false;
  dialogoAjustes.close();
});

// ---------- Frecuentes ----------

frecuentesEl.addEventListener('click', (evento) => {
  const fila = evento.target.closest('.frecuente');
  if (!fila) return;
  const nombre = fila.dataset.nombre;
  if (evento.target.closest('.frecuente-olvidar')) {
    datos.olvidarFrecuente(nombre);
    mostrarAviso(`Sacaste ${nombre} de frecuentes`);
    return;
  }
  if (datos.estaEnLista(nombre)) {
    mostrarAviso(`${nombre} ya está en la lista`);
    return;
  }
  datos.agregarItem(nombre);
  mostrarAviso(`Agregaste ${nombre}`);
});

// ---------- Pestañas ----------

for (const pestana of document.querySelectorAll('.pestana')) {
  pestana.addEventListener('click', () => mostrarVista(pestana.dataset.vista));
}

function mostrarVista(nombre) {
  $('#vista-lista').hidden = nombre !== 'lista';
  $('#vista-casa').hidden = nombre !== 'casa';
  $('#vista-frecuentes').hidden = nombre !== 'frecuentes';
  for (const p of document.querySelectorAll('.pestana')) {
    const activa = p.dataset.vista === nombre;
    p.classList.toggle('activa', activa);
    if (activa) p.setAttribute('aria-current', 'page');
    else p.removeAttribute('aria-current');
  }
  window.scrollTo(0, 0);
}

// ---------- Aviso de abajo ----------

let temporizadorAviso = null;

function mostrarAviso(texto, textoAccion, accion) {
  const aviso = $('#aviso');
  const boton = $('#aviso-accion');
  $('#aviso-texto').textContent = texto;
  boton.hidden = !textoAccion;
  boton.textContent = textoAccion || '';
  boton.onclick = () => {
    accion?.();
    aviso.hidden = true;
  };
  aviso.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => (aviso.hidden = true), textoAccion ? 5000 : 2200);
}

// ---------- Arranque ----------

datos.suscribir(dibujarTodo);
datos.pedirAlmacenamientoPersistente();

// Service worker: permite instalar la app y usarla sin internet.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((error) => {
      console.warn('No se pudo registrar el service worker', error);
    });
  });
}

// Para poder probar desde la consola si hace falta.
window.despensa = { datos, voz, tk, normalizar };
