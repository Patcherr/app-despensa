// Etapa 4 — Función del servidor (Vercel) que lee un ticket con Claude.
//
// La app (en GitHub Pages) manda las fotos del ticket acá; esta función se las pasa
// a Claude junto con tu catálogo de productos y las abreviaturas que ya conocés,
// y devuelve el ticket ordenado en JSON. La API key de Anthropic vive solo acá,
// como variable de entorno en Vercel: nunca llega al teléfono ni al repo.
//
// Variables de entorno (Vercel → Settings → Environment Variables):
//   ANTHROPIC_API_KEY  la key de console.anthropic.com
//   CLAVE_APP          una clave que inventás vos; la app la manda en cada pedido
//                      para que nadie más pueda usar tu crédito
//   ORIGENES           (opcional) orígenes permitidos separados por coma.
//                      Por defecto: https://patcherr.github.io

import Anthropic from '@anthropic-ai/sdk';
import { timingSafeEqual } from 'node:crypto';

const MODELO = 'claude-opus-5-5';
const MAX_FOTOS = 4;
const TIPOS_DE_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'];

const client = new Anthropic(); // lee ANTHROPIC_API_KEY del entorno

// ---------- Forma de la respuesta ----------
// Claude está obligado a devolver exactamente esta forma (structured outputs).
const ESQUEMA_TICKET = {
  type: 'object',
  properties: {
    es_ticket: {
      type: 'boolean',
      description: 'false si las fotos no son un ticket de compra legible',
    },
    comercio: { type: 'string', description: 'Nombre del comercio, o "" si no se lee' },
    fecha: { type: 'string', description: 'Fecha de compra en formato AAAA-MM-DD, o "" si no se lee' },
    total: { type: 'number', description: 'Total final pagado en pesos, o 0 si no se lee' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          texto_ticket: {
            type: 'string',
            description: 'La descripción tal cual aparece impresa, en mayúsculas como en el ticket',
          },
          producto: {
            type: 'string',
            description: 'Nombre corto y genérico, como se anota en una lista de compras (ej: "Leche")',
          },
          cantidad: { type: 'number', description: 'Unidades o peso comprado' },
          unidad: { type: 'string', enum: ['u', 'kg', 'g', 'l'] },
          precio_unitario: { type: 'number', description: 'Precio por unidad o por kilo, en pesos' },
          precio_total: {
            type: 'number',
            description: 'Lo pagado por esta línea en pesos, ya con su descuento si lo tiene',
          },
          dudoso: { type: 'boolean', description: 'true si algo de esta línea no se lee bien o se adivinó' },
          motivo_duda: { type: 'string', description: 'Qué es dudoso, en pocas palabras; "" si no es dudoso' },
        },
        required: [
          'texto_ticket', 'producto', 'cantidad', 'unidad',
          'precio_unitario', 'precio_total', 'dudoso', 'motivo_duda',
        ],
        additionalProperties: false,
      },
    },
  },
  required: ['es_ticket', 'comercio', 'fecha', 'total', 'items'],
  additionalProperties: false,
};

const INSTRUCCIONES = `Leés tickets de supermercados argentinos (sobre todo de Ciribé, en Villa Constitución) para una app personal de lista de compras e inventario de la casa.

Cómo leer el ticket:
- Puede venir en varias fotos de un mismo ticket largo, sacadas por partes y en orden. Las partes pueden solaparse: una línea que aparece al final de una foto y al principio de la siguiente es UNA sola línea; no la dupliques.
- Cada producto comprado es un ítem. No son ítems: subtotales, total, IVA, medios de pago, vuelto, puntos, encabezados ni pie del ticket.
- Los descuentos y promociones (DESC, DTO, AHORRO, PROMO, 2X1, etc.) que aparecen justo debajo de un producto se restan del precio_total de ese producto. Si un descuento es general y no se sabe a qué producto corresponde, no lo apliques a ninguno.
- Productos por peso (por ejemplo "0,754 KG x 1.234,00"): cantidad 0.754, unidad "kg", precio_unitario 1234 y precio_total lo que figura a la derecha.
- Si un producto aparece con multiplicador ("3 x 850,00"), cantidad 3 y unidad "u".
- Los montos se escriben en formato argentino (1.234,56). Devolvé números normales (1234.56).
- "producto" es el nombre corto y genérico que una persona anotaría en su lista: "LECHE LS DESC 1L" → "Leche"; "YERBA PLAYADITO 1KG" → "Yerba"; "PAP HIG ELEG 4X30" → "Papel higiénico". Sin marca ni tamaño, salvo que la marca sea el nombre común del producto (ej: "Coca Cola").
- Si el catálogo de la persona tiene un nombre que corresponde al producto, usá exactamente ese nombre.
- Si una abreviatura figura en el diccionario de la persona, usá el producto que dice el diccionario.
- Marcá dudoso = true cuando una parte no se lee bien, cuando adivinaste qué producto es una abreviatura poco clara, o cuando el precio no cierra. Explicá el motivo en pocas palabras, en español.
- Si las fotos no son un ticket de compra legible, devolvé es_ticket = false e items vacío.`;

// ---------- Utilidades ----------

function origenesPermitidos() {
  return (process.env.ORIGENES || 'https://patcherr.github.io')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

function ponerCors(req, res) {
  const origen = req.headers.origin;
  if (origen && origenesPermitidos().includes(origen)) {
    res.setHeader('Access-Control-Allow-Origin', origen);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Clave-Despensa');
  res.setHeader('Access-Control-Max-Age', '86400');
}

// Compara la clave sin filtrar información por el tiempo que tarda.
function claveCorrecta(recibida) {
  const esperada = process.env.CLAVE_APP || '';
  if (!esperada || typeof recibida !== 'string') return false;
  const a = Buffer.from(recibida);
  const b = Buffer.from(esperada);
  return a.length === b.length && timingSafeEqual(a, b);
}

function error(res, estado, mensaje) {
  res.status(estado).json({ error: mensaje });
}

// Valida lo que manda la app. Devuelve un texto de error o null si está todo bien.
function validarPedido(body) {
  if (!body || typeof body !== 'object') return 'Pedido vacío.';
  const { fotos, catalogo, abreviaturas } = body;
  if (!Array.isArray(fotos) || fotos.length === 0) return 'Falta al menos una foto.';
  if (fotos.length > MAX_FOTOS) return `Máximo ${MAX_FOTOS} fotos por ticket.`;
  for (const f of fotos) {
    if (!f || !TIPOS_DE_IMAGEN.includes(f.tipo) || typeof f.datos !== 'string' || !f.datos) {
      return 'Alguna foto vino en un formato que no se puede leer.';
    }
  }
  if (catalogo !== undefined && !Array.isArray(catalogo)) return 'Catálogo inválido.';
  if (abreviaturas !== undefined && (typeof abreviaturas !== 'object' || Array.isArray(abreviaturas))) {
    return 'Diccionario de abreviaturas inválido.';
  }
  return null;
}

// ---------- La función ----------

export default async function handler(req, res) {
  ponerCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return error(res, 405, 'Usá POST.');

  if (!claveCorrecta(req.headers['x-clave-despensa'])) {
    return error(res, 401, 'La clave de acceso no es correcta.');
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return error(res, 500, 'Falta configurar ANTHROPIC_API_KEY en Vercel.');
  }

  const problema = validarPedido(req.body);
  if (problema) return error(res, 400, problema);

  const { fotos } = req.body;
  // Limitamos el tamaño del contexto que manda la app.
  const catalogo = (req.body.catalogo || []).filter((n) => typeof n === 'string').slice(0, 500);
  const abreviaturas = Object.fromEntries(
    Object.entries(req.body.abreviaturas || {})
      .filter(([k, v]) => typeof k === 'string' && typeof v === 'string')
      .slice(0, 500)
  );

  const contexto =
    `Catálogo de productos de la persona (usá estos nombres si corresponden):\n` +
    `${catalogo.length ? catalogo.join(', ') : '(vacío)'}\n\n` +
    `Diccionario de abreviaturas que la persona ya confirmó (texto del ticket → producto):\n` +
    `${Object.keys(abreviaturas).length ? JSON.stringify(abreviaturas) : '(vacío)'}\n\n` +
    `Leé el ticket de ${fotos.length === 1 ? 'la foto' : `las ${fotos.length} fotos (en orden)`}.`;

  try {
    const respuesta = await client.beta.messages.create({
      model: MODELO,
      max_tokens: 16000,
      // Si el modelo rechazara el pedido, el servidor de Anthropic lo reintenta solo
      // con el modelo de respaldo recomendado.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: {
        effort: 'medium',
        format: { type: 'json_schema', schema: ESQUEMA_TICKET },
      },
      system: INSTRUCCIONES,
      messages: [
        {
          role: 'user',
          content: [
            ...fotos.map((f) => ({
              type: 'image',
              source: { type: 'base64', media_type: f.tipo, data: f.datos },
            })),
            { type: 'text', text: contexto },
          ],
        },
      ],
    });

    if (respuesta.stop_reason === 'refusal') {
      return error(res, 422, 'La IA no quiso procesar estas fotos. Probá con otras.');
    }
    if (respuesta.stop_reason === 'max_tokens') {
      return error(res, 422, 'El ticket es demasiado largo para leerlo de una vez. Probá con menos fotos.');
    }

    const bloque = respuesta.content.find((b) => b.type === 'text');
    if (!bloque) return error(res, 502, 'La IA no devolvió el ticket.');
    const ticket = JSON.parse(bloque.text);

    return res.status(200).json({
      ticket,
      uso: {
        entrada: respuesta.usage?.input_tokens ?? 0,
        salida: respuesta.usage?.output_tokens ?? 0,
      },
    });
  } catch (e) {
    // Del error más específico al más general.
    if (e instanceof Anthropic.AuthenticationError) {
      return error(res, 500, 'La API key de Anthropic no es válida. Revisala en Vercel.');
    }
    if (e instanceof Anthropic.PermissionDeniedError) {
      return error(res, 500, 'La API key no tiene permiso. Revisá la cuenta de Anthropic.');
    }
    if (e instanceof Anthropic.RateLimitError) {
      return error(res, 429, 'Demasiados pedidos seguidos. Esperá un minuto y probá de nuevo.');
    }
    if (e instanceof Anthropic.BadRequestError) {
      // Por ejemplo: sin crédito cargado, o una foto que la API no acepta.
      return error(res, 400, `Anthropic rechazó el pedido: ${e.message}`);
    }
    if (e instanceof Anthropic.APIError) {
      return error(res, 502, `Error de Anthropic (${e.status ?? 'sin estado'}). Probá de nuevo.`);
    }
    if (e instanceof SyntaxError) {
      return error(res, 502, 'La respuesta de la IA vino mal formada. Probá de nuevo.');
    }
    console.error(e);
    return error(res, 500, 'Error inesperado en el servidor.');
  }
}
