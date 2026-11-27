# App Despensa — Plan para Claude Code

## Qué es

Una PWA personal para hacer la compra del súper y, más adelante, controlar qué hay en la heladera y la alacena. Es de uso individual (sin lista compartida por ahora) y para comprar siempre en un mismo súper: Ciribé, en Villa Constitución.

El problema que resuelve: en las Notas del iPhone, los ítems tildados se van para abajo y no hay forma simple de destildar todo o de reiniciar la lista.

## Cómo usar este archivo con Claude Code

1. Creá una carpeta para el proyecto (por ejemplo `app-despensa`) y guardá este archivo adentro como `PLAN.md`.
2. Abrí Claude Code en esa carpeta.
3. Primer mensaje: "Leé PLAN.md y hacé la Etapa 1. Antes de escribir código, decime qué archivos vas a crear y esperá mi OK."
4. Cuando termines cada etapa, probala en el iPhone, hacé commit y recién ahí pedile la siguiente.

## Stack

- HTML, CSS y JavaScript sin framework, o Vite con JavaScript si Claude Code lo considera mejor. Nada pesado.
- Los datos se guardan en el teléfono (IndexedDB o localStorage). Sin servidor ni login en las primeras etapas.
- Debe ser una PWA instalable en iPhone con "Agregar a pantalla de inicio": manifest, ícono, service worker y funcionamiento sin internet.
- Diseño mobile-first, pensado para usar con una mano adentro del súper, con botones grandes.
- Toda la interfaz en español rioplatense.
- Deploy gratis en GitHub Pages, Netlify o Vercel.

## Etapa 1 — La lista base (MVP)

Objetivo: reemplazar las Notas del iPhone.

- **Agregar rápido:** un campo arriba; escribís "yerba", das Enter y se agrega. El campo queda listo para el siguiente producto.
- **Tachar sin mover:** al tocar un ítem queda tachado y atenuado en su lugar, sin saltar al final. Si lo tocás de nuevo, se destacha.
- **Categorías automáticas:** cada producto va a una sección (Almacén, Lácteos, Carnes, Verdulería, Panadería, Bebidas, Limpieza, Perfumería, Congelados, Otros) según un diccionario básico de palabras clave. Si no lo reconoce, va a Otros y lo podés mover a mano; la app recuerda tu elección para la próxima.
- **Botón "Terminé la compra":** pide confirmación y después saca todo lo tachado de la lista. Lo que no tachaste queda para la próxima.
- **Productos frecuentes:** todo lo que agregás queda guardado en un historial. Al escribir, te sugiere productos que ya compraste, y hay una sección de frecuentes para volver a agregarlos con un toque.
- **Extras chicos:** borrar un ítem deslizando o con un botón, editar el nombre, poner una cantidad opcional ("2 leches") y un botón "Destachar todo".

Para dar la etapa por terminada: se instala en el iPhone, funciona en modo avión y los datos siguen ahí al cerrar y volver a abrir la app.

## Etapa 2 — Inventario ("Lo que tengo")

- Una segunda pestaña "En casa" con lo que tenés, separado en Heladera, Freezer y Alacena.
- Al tocar "Terminé la compra", lo tachado pasa al inventario.
- En el inventario, el botón "Se terminó" saca el producto de ahí y lo vuelve a poner en la lista de compras.
- Las tres vistas (lista, en casa, frecuentes) usan el mismo catálogo de productos.

## Etapa 3 — Voz

- Un botón de micrófono para dictar, por ejemplo: "se terminó la yerba" o "agregá leche y fideos".
- Primero con el dictado del teclado del iPhone, que no requiere nada extra. Después se puede evaluar la Web Speech API o una IA que interprete frases con varios productos.

## Etapa 4 — Cargar el ticket con foto

- Sacar una o varias fotos del ticket (para tickets largos, por partes) y que una IA con visión extraiga productos, cantidades y precios.
- **Pantalla de revisión:** muestra lo que leyó y marca en amarillo lo dudoso para corregirlo antes de guardar.
- **Diccionario de abreviaturas:** la primera vez asociás, por ejemplo, "LECHE LS DESC 1L" con "Leche", y desde ahí la app lo reconoce sola.
- Investigar si el ticket de Ciribé trae un QR de factura electrónica que permita obtener los datos sin leer la foto.
- A partir de esta etapa hace falta un backend mínimo (por ejemplo, una función serverless) para no exponer la API key de la IA.

## Etapa 5 — Precios e inflación

- Con los tickets cargados, guardar el historial de precios de cada producto.
- Mostrar cuánto subió tu compra típica mes a mes y qué productos subieron más.

## Ideas para más adelante

- Aviso antes de que se termine algo: si comprás yerba cada 10 días, al noveno la agrega sola.
- Presupuesto en vivo: mientras tachás, va sumando el total estimado con los últimos precios.
- Foto de la heladera o la alacena para actualizar el inventario.
- Recetas con lo que tenés en casa.

## Reglas para Claude Code

- Trabajar de a una etapa; no adelantar funciones de etapas siguientes.
- Antes de cambios grandes, explicar el plan y esperar confirmación.
- Código simple y comentado en español.
- Después de cada etapa, actualizar en este archivo una sección "Estado" con lo que quedó hecho y lo pendiente.

## Estado

Última actualización: 27/11/2026. Publicada en <https://patcherr.github.io/app-despensa/>.

- **Etapa 1: programada y probada en la compu.**
  - Hecho: agregar rápido con Enter, tachar sin mover, categorías automáticas que recuerdan lo que moviste a mano, "Terminé la compra" con confirmación, frecuentes con sugerencias al escribir, borrar deslizando (con "Deshacer") o desde el editor, editar nombre, cantidad y categoría, cantidad opcional ("2 leches", "1 kg de papas", "yerba x2") y "Destachar todo".
  - Hecho: PWA con manifest, íconos, service worker y funcionamiento sin internet; los datos quedan guardados en el teléfono (localStorage).
  - Probado en Chrome con la vista de celular: agregar, tachar, editar, categoría recordada, terminar compra, sugerencias, frecuentes, deslizar para borrar con deshacer, datos al recargar y funcionamiento sin servidor.
  - Hecho: subida a GitHub y publicada en GitHub Pages.
  - Hecho: instalada en el iPhone (27/11).
  - Pendiente: confirmar en el iPhone el modo avión y que los datos sigan al cerrar y volver a abrir.
- **Etapa 2: programada, probada en la compu y publicada (27/11).**
  - Hecho: pestaña "En casa" con Heladera, Freezer y Alacena; "Terminé la compra" pasa lo tachado al inventario; "Se terminó" lo devuelve a la lista; lugar automático por categoría que recuerda lo que moviste a mano; agregar a mano lo que ya tenés; sacar deslizando sin pasar a la lista; "Deshacer" en todo; mismo catálogo en las tres vistas (Frecuentes muestra "en casa").
  - Arreglado: "Yerba" y "Yerbas" contaban como productos distintos; ahora se comparan en singular y los datos viejos se convierten solos.
  - Probado en Chrome con los datos de la Etapa 1: la lista vieja se conserva al actualizar.
  - Pendiente: abrir la app dos veces en el iPhone y probarla en una compra real.
- **Etapa 3: programada, probada en la compu y publicada (27/11).**
  - Hecho: botón de micrófono en Lista y En casa que abre el teclado para usar el dictado del iPhone; intérprete de frases (`js/voz.js`) para agregar, "se terminó", "compré/ya tengo", tachar y borrar, con varias acciones en una frase, cantidades dichas con palabras y vista previa antes de aplicar; Deshacer.
  - Probado: `pruebas/voz.html` con 32 frases (todas bien) y el flujo completo en Chrome con la vista de celular.
  - Probado en el iPhone: entiende todo (27/11). Web Speech API e IA quedan para evaluar después, como dice el plan.
- **Etapa 4: programada y probada con un servidor simulado, en la rama `etapa-4-ticket` (todavía no publicada).**
  - Hecho: servidor mínimo en Vercel (`api/ticket.js`) con la API key fuera de la app, clave de acceso propia y CORS; lectura con Claude Opus 5.5 en un esquema JSON fijo; en la app, "Cargar ticket" en En casa con hasta 4 fotos achicadas, pantalla de revisión con lo dudoso en amarillo y control de la suma contra el total; al guardar va a En casa, sale de la lista, entra al catálogo y al diccionario de abreviaturas (la próxima vez sale "ya conocida"); el ticket queda guardado con precios para la Etapa 5.
  - QR: el de la factura electrónica de AFIP trae datos del comprobante y el total, no los productos. Falta confirmarlo con un ticket real.
  - Pendiente: crear la API key en Anthropic y el proyecto en Vercel (pasos en la nota "Etapa 4 — Ticket" del vault), publicar y probar con un ticket real.
- Etapa 5: pendiente.
