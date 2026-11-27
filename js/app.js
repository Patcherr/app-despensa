// Interfaz de la app: dibuja la lista, maneja toques, gestos y ventanas.

import { CATEGORIAS, normalizar } from './categorias.js';
import * as datos from './datos.js';

const $ = (selector) => document.querySelector(selector);

const campo = $('#campo-agregar');
const listaEl = $('#lista');
const sugerenciasEl = $('#sugerencias');
const frecuentesEl = $('#lista-frecuentes');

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

function dibujarFrecuentes() {
  const lista = datos.frecuentes();
  $('#frecuentes-vacio').hidden = lista.length > 0;
  frecuentesEl.innerHTML = lista
    .map((f) => {
      const enLista = datos.estaEnLista(f.nombre);
      const veces = f.veces === 1 ? '1 vez' : `${f.veces} veces`;
      return `
      <li class="frecuente ${enLista ? 'en-lista' : ''}" data-nombre="${escapar(f.nombre)}">
        <button type="button" class="frecuente-agregar" aria-label="${
          enLista ? `${escapar(f.nombre)}, ya está en la lista` : `Agregar ${escapar(f.nombre)}`
        }">
          <span class="frecuente-mas" aria-hidden="true">${enLista ? '✓' : '+'}</span>
          <span class="frecuente-texto">
            <span>${escapar(f.nombre)}</span>
            <small>${f.categoria} · ${veces}</small>
          </span>
        </button>
        <button type="button" class="frecuente-olvidar" aria-label="Sacar ${escapar(f.nombre)} de frecuentes">×</button>
      </li>`;
    })
    .join('');
}

function dibujarTodo(estado) {
  dibujarLista(estado);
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
let gesto = null;

listaEl.addEventListener('touchstart', (evento) => {
  const item = evento.target.closest('.item');
  if (!item || evento.touches.length > 1) return;
  const t = evento.touches[0];
  gesto = { item, x0: t.clientX, y0: t.clientY, dx: 0, horizontal: null };
}, { passive: true });

listaEl.addEventListener('touchmove', (evento) => {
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

listaEl.addEventListener('touchend', () => {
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
    setTimeout(() => borrarConDeshacer(fila.dataset.id), 160);
  } else {
    item.style.transform = '';
  }
});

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

// Tocar afuera de la hoja la cierra.
for (const dialogo of document.querySelectorAll('dialog')) {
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
    `Se van a sacar ${tachados === 1 ? 'el producto tachado' : `los ${tachados} productos tachados`}.` +
      (pendientes
        ? ` ${pendientes === 1 ? 'El que no tachaste queda' : `Los ${pendientes} que no tachaste quedan`} para la próxima.`
        : ''),
    'Sí, terminé'
  );
  if (!ok) return;
  const n = datos.terminarCompra();
  mostrarAviso(`¡Listo! Sacaste ${n} ${n === 1 ? 'producto' : 'productos'}`);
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
window.despensa = { datos, normalizar };
