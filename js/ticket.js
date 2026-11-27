// Etapa 4 — Cargar el ticket con foto (lado del teléfono).
//
// 1. Achica las fotos (un ticket sacado con el iPhone pesa varios MB; el servidor
//    acepta hasta ~4,5 MB por pedido y además así sube más rápido con datos móviles).
// 2. Las manda al servidor de Vercel junto con tu catálogo y tu diccionario de abreviaturas.
// 3. Aplica el diccionario a lo que devolvió la IA: si una abreviatura ya la confirmaste,
//    gana tu elección y deja de estar marcada como dudosa.

import * as datos from './datos.js';

// ---------- Ajustes del servidor ----------
// Se guardan aparte de los datos de la lista (no entran en "Deshacer" ni en copias).

const CLAVE_AJUSTES = 'despensa-ajustes';

export function leerAjustes() {
  try {
    return { servidor: '', clave: '', ...JSON.parse(localStorage.getItem(CLAVE_AJUSTES) || '{}') };
  } catch {
    return { servidor: '', clave: '' };
  }
}

export function guardarAjustes({ servidor, clave }) {
  const limpio = (servidor || '').trim().replace(/\/+$/, '');
  localStorage.setItem(CLAVE_AJUSTES, JSON.stringify({ servidor: limpio, clave: (clave || '').trim() }));
}

export function estaConfigurado() {
  const { servidor, clave } = leerAjustes();
  return Boolean(servidor && clave);
}

// ---------- Fotos ----------

const LADO_MAXIMO = 2000; // px del lado más largo: alcanza para leer letra chica de ticket
const MAX_BYTES_TOTAL = 3.8 * 1024 * 1024; // margen bajo el límite de 4,5 MB de Vercel

function cargarImagen(archivo) {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => resolver({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rechazar(new Error('No se pudo abrir la foto.'));
    };
    img.src = url;
  });
}

// Achica una foto y la pasa a JPEG en base64. Devuelve { tipo, datos, vista, bytes }.
export async function prepararFoto(archivo, calidad = 0.78) {
  const { img, url } = await cargarImagen(archivo);
  try {
    const escala = Math.min(1, LADO_MAXIMO / Math.max(img.naturalWidth, img.naturalHeight));
    const ancho = Math.round(img.naturalWidth * escala);
    const alto = Math.round(img.naturalHeight * escala);
    const lienzo = document.createElement('canvas');
    lienzo.width = ancho;
    lienzo.height = alto;
    const ctx = lienzo.getContext('2d');
    ctx.fillStyle = '#fff'; // por si es PNG con transparencia
    ctx.fillRect(0, 0, ancho, alto);
    ctx.drawImage(img, 0, 0, ancho, alto);
    const dataUrl = lienzo.toDataURL('image/jpeg', calidad);
    const datosBase64 = dataUrl.split(',')[1];
    return { tipo: 'image/jpeg', datos: datosBase64, vista: dataUrl, bytes: datosBase64.length };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function pesoTotal(fotos) {
  return fotos.reduce((suma, f) => suma + f.bytes, 0);
}

export function entraEnUnPedido(fotos) {
  return pesoTotal(fotos) <= MAX_BYTES_TOTAL;
}

// ---------- Leer el ticket ----------

// Error con un mensaje pensado para mostrarle a la persona.
export class ErrorTicket extends Error {}

export async function leerTicket(fotos, { senal } = {}) {
  const { servidor, clave } = leerAjustes();
  if (!servidor || !clave) throw new ErrorTicket('Falta configurar el servidor y la clave.');
  if (!navigator.onLine) throw new ErrorTicket('Necesitás internet para leer el ticket.');

  let respuesta;
  try {
    respuesta = await fetch(`${servidor}/api/ticket`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Clave-Despensa': clave },
      body: JSON.stringify({
        fotos: fotos.map(({ tipo, datos: d }) => ({ tipo, datos: d })),
        catalogo: datos.nombresDelCatalogo(),
        abreviaturas: datos.abreviaturas(),
      }),
      signal: senal,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ErrorTicket('No se pudo conectar con el servidor. Revisá la dirección y tu conexión.');
  }

  let cuerpo = null;
  try {
    cuerpo = await respuesta.json();
  } catch {
    // respuesta sin JSON (por ejemplo, la foto era demasiado grande para Vercel)
  }
  if (!respuesta.ok) {
    if (respuesta.status === 413) throw new ErrorTicket('Las fotos pesan demasiado. Probá con menos fotos.');
    throw new ErrorTicket(cuerpo?.error || `El servidor respondió con un error (${respuesta.status}).`);
  }
  if (!cuerpo?.ticket) throw new ErrorTicket('El servidor no devolvió el ticket.');
  return aplicarDiccionario(cuerpo.ticket);
}

// Pasa la respuesta de la IA al formato de la pantalla de revisión, usando tus abreviaturas.
export function aplicarDiccionario(ticket) {
  const items = (ticket.items || []).map((it) => {
    const conocido = datos.productoPorAbreviatura(it.texto_ticket);
    return {
      incluir: true,
      textoTicket: it.texto_ticket || '',
      producto: conocido || it.producto || '',
      cantidad: Number(it.cantidad) || 1,
      unidad: it.unidad || 'u',
      precioUnitario: Number(it.precio_unitario) || 0,
      precioTotal: Number(it.precio_total) || 0,
      // Si ya la confirmaste antes, no hace falta revisarla de nuevo.
      dudoso: conocido ? false : Boolean(it.dudoso),
      motivo: conocido ? '' : it.motivo_duda || '',
      reconocida: Boolean(conocido),
    };
  });
  return {
    esTicket: ticket.es_ticket !== false,
    comercio: ticket.comercio || '',
    fecha: ticket.fecha || '',
    total: Number(ticket.total) || 0,
    items,
  };
}

// Formato de pesos argentino: 1234.5 → "$ 1.234,50"
export function pesos(numero) {
  return (Number(numero) || 0).toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
}
