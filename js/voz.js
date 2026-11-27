// Etapa 3 — Voz.
// Interpreta frases dictadas con el teclado del iPhone, por ejemplo:
//   "agregá leche y fideos"          → suma Leche y Fideos a la lista
//   "se terminó la yerba"            → Yerba sale de En casa y va a la lista
//   "compré 2 paquetes de arroz"     → Arroz (2 paquetes) a En casa
//   "tachá la leche"                 → tacha Leche en la lista
//   "sacá los fideos de la lista"    → borra Fideos de la lista
// Se pueden encadenar: "se acabó el café y anotá pan, manteca y 2 leches".
//
// Funciona en dos pasos:
//   interpretar(frase) → un plan [{ accion, textos }] que NO cambia nada (sirve para mostrar
//                        una vista previa mientras dictás);
//   ejecutar(plan)     → aplica el plan y devuelve un resumen para mostrar en pantalla.

import { claveProducto } from './categorias.js';
import * as datos from './datos.js';

// ---------- Palabras que indican qué querés hacer ----------
// Escritas sin tildes y en minúscula (la frase se normaliza igual antes de buscar).
// Si una frase empieza sin ninguna de estas, se usa la acción por defecto de la pestaña
// en la que estás (en la Lista: agregar; en En casa: "tengo").

const DISPARADORES = {
  termino: [
    'se termino', 'se terminaron', 'se acabo', 'se acabaron', 'no hay mas', 'no hay',
    'no queda', 'no quedan', 'no queda mas', 'no quedan mas', 'nos quedamos sin',
    'me quede sin', 'se nos termino', 'se nos acabo', 'se me termino', 'se me acabo',
  ],
  agregar: [
    'agrega', 'agregame', 'agregar', 'agregale', 'anota', 'anotame', 'anotar', 'suma',
    'sumame', 'sumar', 'pone', 'poneme', 'poner', 'comprar', 'hay que comprar', 'compra',
    'necesito', 'necesitamos', 'falta', 'faltan', 'traer', 'hay que traer', 'quiero',
    'acordate de', 'acordarse de',
  ],
  tengo: [
    'compre', 'compramos', 'ya compre', 'ya tengo', 'tengo', 'tenemos', 'traje', 'trajimos',
    'hay', 'guarde',
  ],
  tachar: [
    'tacha', 'tachame', 'tachar', 'tache', 'ya agarre', 'agarre', 'ya puse', 'ya esta',
    'ya estan', 'marca', 'marcame',
  ],
  borrar: [
    'borra', 'borrame', 'borrar', 'saca', 'sacame', 'sacar', 'elimina', 'eliminar', 'quita',
    'quitame', 'quitar', 'olvidate de', 'no compres', 'no hace falta',
  ],
};

// Lista plana ordenada de la frase más larga a la más corta, así "no hay mas"
// gana sobre "no hay" y "ya tengo" gana sobre "tengo".
const REGLAS = Object.entries(DISPARADORES)
  .flatMap(([accion, frases]) => frases.map((frase) => ({ accion, frase })))
  .sort((a, b) => b.frase.length - a.frase.length);

const RE_DISPARADOR = new RegExp(
  `(^|[\\s,.;])(${REGLAS.map((r) => r.frase.replace(/ /g, '\\s+')).join('|')})(?=$|[\\s,.;])`,
  'g'
);

// ---------- Números dichos con palabras ----------
const NUMEROS = {
  uno: 1, una: 1, un: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8,
  nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, veinte: 20, media: '1/2', medio: '1/2',
};

const UNIDADES =
  'kilo|kilos|kg|gramo|gramos|g|litro|litros|lt|paquete|paquetes|docena|docenas|maple|maples|' +
  'botella|botellas|lata|latas|caja|cajas|bolsa|bolsas|sachet|sachets|unidad|unidades|frasco|frascos';

// Palabras de relleno que se sacan del principio y del final de cada producto.
// (Aceptan la palabra con o sin tilde, porque el dictado a veces la pone y a veces no.)
const RELLENO =
  /^(?:(?:y|e|tambi[eé]n|adem[aá]s|por favor|porfa|que|de la|del|de los|de las|de|el|la|los|las|lo|unos|unas|algo de|un poco de|m[aá]s)\s+)+/;
const RELLENO_FINAL =
  /\s+(?:por favor|porfa|tambi[eé]n|de la lista|a la lista|de casa|en casa|en la lista|nom[aá]s)$/;

// ---------- Normalización ----------
// Pasa a minúscula y deja solo letras (con tildes), números, comas y puntos.
// Las tildes se conservan para que los productos queden bien escritos ("Café", no "Cafe").
function limpiarFrase(frase) {
  return frase
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúüñ,.;/ ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Saca las tildes letra por letra, sin cambiar el largo del texto: así las posiciones
// donde encontramos las palabras clave valen también para el texto con tildes.
function sinTildes(texto) {
  return texto.replace(/[áéíóúüñ]/g, (letra) => letra.normalize('NFD')[0]);
}

// Convierte el principio de un producto dicho en palabras al formato que entiende la lista:
//   "dos leches"            → "2 leches"
//   "un kilo de papas"      → "1 kilo de papas"
//   "medio kilo de queso"   → "1/2 kilo de queso"
//   "una lechuga"           → "lechuga"   (el "una" es artículo, no cantidad)
function prepararProducto(texto) {
  let t = texto.trim().replace(RELLENO, '').replace(RELLENO_FINAL, '').trim();
  const m = t.match(/^(\S+)\s+(.+)$/);
  if (m && NUMEROS[m[1]] !== undefined) {
    const [, palabra, resto] = m;
    const esUnidad = new RegExp(`^(?:${UNIDADES})\\b`).test(resto);
    // "un"/"una" solos son artículos: solo cuentan como 1 antes de una unidad.
    if (['un', 'una', 'uno'].includes(palabra) && !esUnidad) t = resto;
    else t = `${NUMEROS[palabra]} ${resto}`;
  }
  t = t.replace(RELLENO, '').trim();
  // Lo que quedó tiene que tener al menos una letra para ser un producto.
  return /[a-záéíóúñ]/.test(t) ? t : '';
}

// Separa "leche, fideos y 2 yerbas" en ["leche", "fideos", "2 yerbas"].
function separarProductos(segmento) {
  return segmento
    .split(/\s*(?:,|;|\.|\s+y\s+|\s+e\s+|\s+m[aá]s\s+)\s*/)
    .map(prepararProducto)
    .filter(Boolean);
}

// ---------- Paso 1: interpretar ----------
// porDefecto: acción para el texto que no empieza con ninguna palabra clave.
export function interpretar(frase, porDefecto = 'agregar') {
  const texto = limpiarFrase(frase);
  if (!texto) return [];
  const paraBuscar = sinTildes(texto); // mismo largo que texto

  // Buscamos dónde aparece cada palabra clave (sin tildes: "agregá" = "agrega")
  // y cortamos la frase en tramos.
  const cortes = [];
  RE_DISPARADOR.lastIndex = 0;
  let m;
  while ((m = RE_DISPARADOR.exec(paraBuscar))) {
    const inicio = m.index + m[1].length;
    const frase = m[2].replace(/\s+/g, ' ');
    const regla = REGLAS.find((r) => r.frase === frase);
    cortes.push({ inicio, fin: inicio + m[2].length, accion: regla.accion });
  }

  const tramos = [];
  const primerCorte = cortes.length ? cortes[0].inicio : texto.length;
  if (primerCorte > 0) tramos.push({ accion: porDefecto, texto: texto.slice(0, primerCorte) });
  cortes.forEach((c, i) => {
    const hasta = i + 1 < cortes.length ? cortes[i + 1].inicio : texto.length;
    tramos.push({ accion: c.accion, texto: texto.slice(c.fin, hasta) });
  });

  // Cada tramo se separa en productos; juntamos tramos seguidos con la misma acción.
  const plan = [];
  for (const tramo of tramos) {
    const textos = separarProductos(tramo.texto);
    if (!textos.length) continue;
    const ultimo = plan[plan.length - 1];
    if (ultimo && ultimo.accion === tramo.accion) ultimo.textos.push(...textos);
    else plan.push({ accion: tramo.accion, textos });
  }
  return plan;
}

// ---------- Paso 2: ejecutar ----------

// Busca un producto por nombre: primero exacto (en singular, sin tildes) y, si no,
// por coincidencia parcial ("yerba" encuentra "Yerba mate" y al revés).
function buscar(lista, nombre) {
  const clave = claveProducto(datos.separarCantidad(nombre).nombre);
  return (
    lista.find((i) => claveProducto(i.nombre) === clave) ||
    lista.find((i) => {
      const otra = claveProducto(i.nombre);
      return otra.startsWith(clave + ' ') || clave.startsWith(otra + ' ');
    })
  );
}

function nombreDe(texto) {
  return datos.separarCantidad(texto).nombre;
}

// Aplica el plan. Devuelve líneas de resumen: [{ texto, ok }].
// contexto: 'lista' o 'casa' (para "borrar": de qué pestaña se saca).
export function ejecutar(plan, contexto = 'lista') {
  const resumen = [];
  for (const { accion, textos } of plan) {
    for (const texto of textos) {
      const estado = datos.obtenerEstado();
      if (accion === 'agregar') {
        const r = datos.agregarItem(texto);
        if (r) resumen.push({ ok: true, texto: `${r.item.nombre} a la lista` });
      } else if (accion === 'termino') {
        const enCasa = buscar(estado.inventario, texto);
        if (enCasa) {
          datos.seTermino(enCasa.id);
          resumen.push({ ok: true, texto: `se terminó ${enCasa.nombre} → lista` });
        } else {
          const r = datos.agregarItem(texto);
          if (r) resumen.push({ ok: true, texto: `${r.item.nombre} a la lista` });
        }
      } else if (accion === 'tengo') {
        const r = datos.agregarAInventario(texto);
        if (r) resumen.push({ ok: true, texto: `${r.item.nombre} → ${r.item.lugar}` });
      } else if (accion === 'tachar') {
        const item = buscar(estado.items, texto);
        if (!item) resumen.push({ ok: false, texto: `${nombreDe(texto)} no está en la lista` });
        else {
          if (!item.tachado) datos.alternarTachado(item.id);
          resumen.push({ ok: true, texto: `tachado ${item.nombre}` });
        }
      } else if (accion === 'borrar') {
        const enLista = buscar(estado.items, texto);
        const enCasa = buscar(estado.inventario, texto);
        // En la pestaña En casa, "sacá" saca de casa; en la Lista, de la lista.
        if (contexto === 'casa' && enCasa) {
          datos.sacarDeInventario(enCasa.id);
          resumen.push({ ok: true, texto: `saqué ${enCasa.nombre} de En casa` });
        } else if (enLista) {
          datos.borrarItem(enLista.id);
          resumen.push({ ok: true, texto: `borré ${enLista.nombre} de la lista` });
        } else if (enCasa) {
          datos.sacarDeInventario(enCasa.id);
          resumen.push({ ok: true, texto: `saqué ${enCasa.nombre} de En casa` });
        } else {
          resumen.push({ ok: false, texto: `${nombreDe(texto)} no estaba` });
        }
      }
    }
  }
  return resumen;
}

// Texto corto para la vista previa mientras dictás.
const ETIQUETAS = {
  agregar: 'Agregar a la lista',
  termino: 'Se terminó',
  tengo: 'Ya tengo (En casa)',
  tachar: 'Tachar',
  borrar: 'Borrar',
};

export function describir(plan) {
  return plan.map(({ accion, textos }) => ({
    etiqueta: ETIQUETAS[accion],
    productos: textos.map((t) => {
      const { cantidad, nombre } = datos.separarCantidad(t);
      return cantidad ? `${nombre} (${cantidad})` : nombre;
    }),
  }));
}
