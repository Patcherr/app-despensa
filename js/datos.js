// Guardado de datos en el teléfono (localStorage).
// Todo vive en un solo objeto que se guarda entero cada vez que cambia algo.
// Es simple y alcanza de sobra para una lista de compras.

import { adivinarCategoria, adivinarLugar, claveProducto, normalizar } from './categorias.js';

// La clave sigue siendo la misma de la Etapa 1: los campos nuevos se agregan
// solos al cargar (ver vacio()), así no se pierde la lista que ya tenías.
const CLAVE = 'despensa-v1';

// Forma de los datos:
// {
//   items: [{ id, nombre, cantidad, categoria, tachado, creado }],      // lista de compras
//   inventario: [{ id, nombre, cantidad, lugar, desde }],                // "En casa" (Etapa 2)
//   historial: { [clave]: { nombre, categoria, veces, ultima } },  // catálogo de productos
//   categoriasElegidas: { [clave]: categoria },  // categorías que moviste a mano
//   lugaresElegidos: { [clave]: lugar },         // lugares que moviste a mano
//   tickets: [{ id, fecha, comercio, total, cargado,                         // Etapa 4
//               items: [{ producto, textoTicket, cantidad, unidad, precioUnitario, precioTotal }] }],
//   abreviaturas: { [texto del ticket normalizado]: producto }               // Etapa 4
// }
// "clave" es claveProducto(nombre): sin tildes, minúsculas y en singular.
function vacio() {
  return {
    items: [],
    inventario: [],
    historial: {},
    categoriasElegidas: {},
    lugaresElegidos: {},
    tickets: [],
    abreviaturas: {},
  };
}

let estado = cargar();
const suscriptores = new Set();

function cargar() {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return vacio();
    return migrarClaves({ ...vacio(), ...JSON.parse(crudo) });
  } catch (error) {
    console.error('No se pudieron leer los datos guardados', error);
    return vacio();
  }
}

// En la Etapa 1 las claves no estaban en singular ("leches" y "leche" eran distintas).
// Las pasamos al formato nuevo, juntando las repetidas y sumando las veces.
function migrarClaves(datos) {
  const historial = {};
  for (const [, h] of Object.entries(datos.historial)) {
    const clave = claveProducto(h.nombre);
    const previo = historial[clave];
    historial[clave] = previo
      ? { ...previo, veces: previo.veces + h.veces, ultima: Math.max(previo.ultima, h.ultima) }
      : h;
  }
  datos.historial = historial;
  for (const campo of ['categoriasElegidas', 'lugaresElegidos']) {
    const nuevo = {};
    for (const [clave, valor] of Object.entries(datos[campo])) nuevo[claveProducto(clave)] = valor;
    datos[campo] = nuevo;
  }
  return datos;
}

function guardar() {
  localStorage.setItem(CLAVE, JSON.stringify(estado));
  suscriptores.forEach((fn) => fn(estado));
}

// La interfaz se suscribe para redibujarse cada vez que cambian los datos.
export function suscribir(fn) {
  suscriptores.add(fn);
  fn(estado);
}

export function obtenerEstado() {
  return estado;
}

// Le pedimos al navegador que no borre los datos si se queda sin espacio.
export function pedirAlmacenamientoPersistente() {
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }
}

function nuevoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function capitalizar(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Separa la cantidad del nombre: "2 leches" → { cantidad: "2", nombre: "Leches" },
// "1 kg de papas" → { cantidad: "1 kg", nombre: "Papas" }, "yerba x2" → { "2", "Yerba" }.
const UNIDADES =
  'kg|kgs|kilo|kilos|g|gr|grs|gramo|gramos|l|lt|lts|litro|litros|ml|cc|u|un|unid|unidad|unidades|paq|paquete|paquetes|docena|docenas|maple|maples|botella|botellas|lata|latas|caja|cajas|bolsa|bolsas|sachet|sachets|frasco|frascos';
// Acepta enteros, decimales y fracciones: "2", "1,5", "1/2".
const RE_CANTIDAD_ADELANTE = new RegExp(
  `^(\\d+(?:[.,/]\\d+)?(?:\\s*(?:${UNIDADES})\\b)?)\\s+(?:de\\s+)?(.+)$`,
  'i'
);
const RE_CANTIDAD_ATRAS = /^(.+?)\s+x\s*(\d+(?:[.,]\d+)?)$/i;

export function separarCantidad(texto) {
  const limpio = texto.trim().replace(/\s+/g, ' ');
  let m = limpio.match(RE_CANTIDAD_ADELANTE);
  if (m) return { cantidad: m[1].replace(/\s+/g, ' '), nombre: capitalizar(m[2]) };
  m = limpio.match(RE_CANTIDAD_ATRAS);
  if (m) return { cantidad: m[2], nombre: capitalizar(m[1]) };
  return { cantidad: '', nombre: capitalizar(limpio) };
}

// Categoría para un producto: primero lo que elegiste a mano, después el diccionario.
export function categoriaPara(nombre) {
  const clave = claveProducto(nombre);
  return estado.categoriasElegidas[clave] || adivinarCategoria(nombre);
}

function anotarEnHistorial(nombre, categoria) {
  const clave = claveProducto(nombre);
  const previo = estado.historial[clave];
  estado.historial[clave] = {
    nombre,
    categoria,
    veces: (previo?.veces || 0) + 1,
    ultima: Date.now(),
  };
}

// Agrega un producto. Si ya estaba en la lista:
//  - y estaba tachado, lo destacha;
//  - si no, solo actualiza la cantidad (si escribiste una).
// Devuelve 'agregado', 'destachado' o 'repetido' para avisar en pantalla.
export function agregarItem(texto) {
  const { cantidad, nombre } = separarCantidad(texto);
  if (!nombre) return null;
  const clave = claveProducto(nombre);
  const existente = estado.items.find((i) => claveProducto(i.nombre) === clave);

  if (existente) {
    if (cantidad) existente.cantidad = cantidad;
    const resultado = existente.tachado ? 'destachado' : 'repetido';
    existente.tachado = false;
    guardar();
    return { resultado, item: existente };
  }

  const item = {
    id: nuevoId(),
    nombre,
    cantidad,
    categoria: categoriaPara(nombre),
    tachado: false,
    creado: Date.now(),
  };
  estado.items.push(item);
  anotarEnHistorial(nombre, item.categoria);
  guardar();
  return { resultado: 'agregado', item };
}

export function alternarTachado(id) {
  const item = estado.items.find((i) => i.id === id);
  if (!item) return;
  item.tachado = !item.tachado;
  guardar();
}

export function editarItem(id, { nombre, cantidad, categoria }) {
  const item = estado.items.find((i) => i.id === id);
  if (!item) return;
  const nombreLimpio = capitalizar((nombre || '').trim()) || item.nombre;
  const clave = claveProducto(nombreLimpio);

  // Si cambiaste la categoría a mano, la recordamos para la próxima vez.
  if (categoria && categoria !== item.categoria) {
    estado.categoriasElegidas[clave] = categoria;
    if (estado.historial[clave]) estado.historial[clave].categoria = categoria;
  }

  // Si cambiaste el nombre, el historial pasa a conocerlo con el nombre nuevo.
  if (nombreLimpio !== item.nombre && !estado.historial[clave]) {
    const viejo = estado.historial[claveProducto(item.nombre)];
    estado.historial[clave] = {
      nombre: nombreLimpio,
      categoria: categoria || item.categoria,
      veces: viejo?.veces || 1,
      ultima: Date.now(),
    };
  }

  item.nombre = nombreLimpio;
  item.cantidad = (cantidad || '').trim();
  item.categoria = categoria || item.categoria;
  guardar();
}

// Borra un ítem y lo devuelve (con su posición) para poder deshacer.
export function borrarItem(id) {
  const indice = estado.items.findIndex((i) => i.id === id);
  if (indice === -1) return null;
  const [item] = estado.items.splice(indice, 1);
  guardar();
  return { item, indice };
}

export function restaurarItem({ item, indice }) {
  estado.items.splice(Math.min(indice, estado.items.length), 0, item);
  guardar();
}

export function destacharTodo() {
  estado.items.forEach((i) => (i.tachado = false));
  guardar();
}

// "Terminé la compra": lo tachado pasa a "En casa" y lo pendiente queda para la próxima.
export function terminarCompra() {
  const comprados = estado.items.filter((i) => i.tachado);
  estado.items = estado.items.filter((i) => !i.tachado);
  comprados.forEach((i) => meterEnInventario(i.nombre, i.cantidad, i.categoria));
  guardar();
  return comprados.length;
}

// ---------- Copia de seguridad para "Deshacer" ----------
// Para acciones que tocan varias cosas a la vez (terminar la compra, "se terminó")
// guardamos una copia completa del estado antes y, si tocás Deshacer, volvemos a ella.

export function copiaDelEstado() {
  return JSON.stringify(estado);
}

export function volverA(copia) {
  estado = { ...vacio(), ...JSON.parse(copia) };
  guardar();
}

// ---------- Inventario ("En casa") ----------

export const LUGARES = ['Heladera', 'Freezer', 'Alacena'];

// Lugar para un producto: primero lo que elegiste a mano, después la regla por categoría.
export function lugarPara(nombre, categoria) {
  const clave = claveProducto(nombre);
  return estado.lugaresElegidos[clave] || adivinarLugar(nombre, categoria || categoriaPara(nombre));
}

// Mete un producto en el inventario. Si ya estaba, no lo duplica:
// actualiza la cantidad (si hay una nueva) y la fecha.
function meterEnInventario(nombre, cantidad, categoria) {
  const clave = claveProducto(nombre);
  const existente = estado.inventario.find((i) => claveProducto(i.nombre) === clave);
  if (existente) {
    if (cantidad) existente.cantidad = cantidad;
    existente.desde = Date.now();
    return existente;
  }
  const item = {
    id: nuevoId(),
    nombre,
    cantidad: cantidad || '',
    lugar: lugarPara(nombre, categoria),
    desde: Date.now(),
  };
  estado.inventario.push(item);
  return item;
}

// Agregar a mano algo que ya tenés en casa (por ejemplo, al empezar a usar la app).
export function agregarAInventario(texto) {
  const { cantidad, nombre } = separarCantidad(texto);
  if (!nombre) return null;
  const yaEstaba = estaEnCasa(nombre);
  const categoria = categoriaPara(nombre);
  const item = meterEnInventario(nombre, cantidad, categoria);
  // El inventario usa el mismo catálogo que la lista y los frecuentes.
  if (!estado.historial[claveProducto(nombre)]) anotarEnHistorial(nombre, categoria);
  guardar();
  return { resultado: yaEstaba ? 'repetido' : 'agregado', item };
}

// "Se terminó": sale de "En casa" y vuelve a la lista de compras.
export function seTermino(id) {
  const item = estado.inventario.find((i) => i.id === id);
  if (!item) return null;
  estado.inventario = estado.inventario.filter((i) => i.id !== id);
  const r = agregarItem(item.nombre); // agregarItem ya guarda
  return { item, resultado: r?.resultado };
}

// Sacar del inventario sin agregarlo a la lista (se venció, lo regalaste, etc.).
export function sacarDeInventario(id) {
  const indice = estado.inventario.findIndex((i) => i.id === id);
  if (indice === -1) return null;
  const [item] = estado.inventario.splice(indice, 1);
  guardar();
  return item;
}

export function editarInventario(id, { nombre, cantidad, lugar }) {
  const item = estado.inventario.find((i) => i.id === id);
  if (!item) return;
  const nombreLimpio = capitalizar((nombre || '').trim()) || item.nombre;
  // Si lo moviste de lugar, lo recordamos para la próxima compra.
  if (lugar && lugar !== item.lugar) {
    estado.lugaresElegidos[claveProducto(nombreLimpio)] = lugar;
  }
  item.nombre = nombreLimpio;
  item.cantidad = (cantidad || '').trim();
  item.lugar = lugar || item.lugar;
  guardar();
}

export function estaEnCasa(nombre) {
  const clave = claveProducto(nombre);
  return estado.inventario.some((i) => claveProducto(i.nombre) === clave);
}

// Productos frecuentes: el historial ordenado por cuántas veces lo agregaste.
export function frecuentes() {
  return Object.values(estado.historial).sort(
    (a, b) => b.veces - a.veces || b.ultima - a.ultima
  );
}

// Sugerencias mientras escribís: productos del historial que coinciden
// y que no estén ya pendientes en la lista.
export function sugerencias(texto, maximo = 5) {
  const { nombre } = separarCantidad(texto);
  // Para buscar comparamos el texto tal cual (sin tildes); para saber si ya
  // está en la lista usamos la clave en singular.
  const buscado = normalizar(nombre);
  if (!buscado) return [];
  const pendientes = new Set(
    estado.items.filter((i) => !i.tachado).map((i) => claveProducto(i.nombre))
  );
  return frecuentes()
    .filter((h) => {
      const texto = normalizar(h.nombre);
      return (
        !pendientes.has(claveProducto(h.nombre)) &&
        texto.includes(buscado) &&
        claveProducto(h.nombre) !== claveProducto(nombre)
      );
    })
    .sort((a, b) => {
      // Primero los que empiezan con lo que escribiste.
      const ea = normalizar(a.nombre).startsWith(buscado) ? 0 : 1;
      const eb = normalizar(b.nombre).startsWith(buscado) ? 0 : 1;
      return ea - eb;
    })
    .slice(0, maximo);
}

export function olvidarFrecuente(nombre) {
  delete estado.historial[claveProducto(nombre)];
  guardar();
}

export function estaEnLista(nombre) {
  const clave = claveProducto(nombre);
  return estado.items.some((i) => !i.tachado && claveProducto(i.nombre) === clave);
}

// ---------- Tickets (Etapa 4) ----------

// Clave para el diccionario de abreviaturas: el texto del ticket sin tildes,
// en minúscula y con los espacios normalizados ("LECHE  LS DESC 1L" = "leche ls desc 1l").
export function claveAbreviatura(textoTicket) {
  return normalizar(textoTicket || '');
}

// Nombres del catálogo, para que la IA use los mismos que usás vos.
export function nombresDelCatalogo() {
  return Object.values(estado.historial).map((h) => h.nombre);
}

export function abreviaturas() {
  return estado.abreviaturas;
}

// Si ya confirmaste esta abreviatura antes, devuelve el producto; si no, null.
export function productoPorAbreviatura(textoTicket) {
  return estado.abreviaturas[claveAbreviatura(textoTicket)] || null;
}

// Cantidad para mostrar en En casa: "0,754 kg", "3", o "" si es 1 unidad.
function cantidadParaMostrar(cantidad, unidad) {
  if (!cantidad || cantidad <= 0) return '';
  const numero = Number(cantidad.toFixed(3)).toLocaleString('es-AR');
  if (unidad === 'u') return cantidad === 1 ? '' : numero;
  return `${numero} ${unidad}`;
}

// Guarda un ticket ya revisado. Cada ítem:
//  - pasa a En casa (si ya estaba, actualiza cantidad y fecha);
//  - sale de la lista de compras si estaba (ya lo compraste);
//  - se suma al catálogo si es nuevo;
//  - su abreviatura queda en el diccionario para reconocerla sola la próxima vez.
// El ticket entero se guarda con sus precios (para el historial de la Etapa 5).
export function guardarTicket({ comercio, fecha, total, items }) {
  const guardados = [];
  for (const it of items) {
    const nombre = capitalizar((it.producto || '').trim());
    if (!nombre) continue;
    const clave = claveProducto(nombre);
    const categoria = categoriaPara(nombre);

    meterEnInventario(nombre, cantidadParaMostrar(it.cantidad, it.unidad), categoria);
    estado.items = estado.items.filter((i) => claveProducto(i.nombre) !== clave);
    if (!estado.historial[clave]) anotarEnHistorial(nombre, categoria);
    if (it.textoTicket) estado.abreviaturas[claveAbreviatura(it.textoTicket)] = nombre;

    guardados.push({
      producto: nombre,
      textoTicket: it.textoTicket || '',
      cantidad: Number(it.cantidad) || 0,
      unidad: it.unidad || 'u',
      precioUnitario: Number(it.precioUnitario) || 0,
      precioTotal: Number(it.precioTotal) || 0,
    });
  }
  estado.tickets.push({
    id: nuevoId(),
    fecha: fecha || new Date().toISOString().slice(0, 10),
    comercio: comercio || '',
    total: Number(total) || 0,
    cargado: Date.now(),
    items: guardados,
  });
  guardar();
  return guardados.length;
}
