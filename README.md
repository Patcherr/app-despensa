# Despensa

PWA personal para hacer la compra del súper. Reemplaza la lista de las Notas del iPhone: lo tachado queda en su lugar, se agrupa por categoría y con un botón se reinicia la lista.

El plan completo y el estado de cada etapa están en [PLAN.md](PLAN.md).

## Cómo probarla en la compu

No necesita instalar nada más que Python (que ya viene en Windows si lo instalaste):

```powershell
python -m http.server 5173
```

Después abrí <http://localhost:5173>. En Chrome, con F12 y el ícono del celular, se ve como en el iPhone.

> El service worker guarda los archivos en caché. Si cambiás algo y no lo ves, recargá dos veces, o subí `VERSION` en `sw.js`.

## Cómo publicarla (GitHub Pages)

1. Subí este repo a GitHub (por ejemplo, con GitHub Desktop: *Add existing repository* → *Publish repository*).
2. En GitHub: **Settings → Pages → Branch: `main` / carpeta `/ (root)` → Save**.
3. En un par de minutos queda en `https://<tu-usuario>.github.io/app-despensa/`.

## Cómo instalarla en el iPhone

1. Abrí la dirección de GitHub Pages en **Safari**.
2. Botón compartir → **Agregar a pantalla de inicio**.
3. Abrila una vez con internet; después funciona en modo avión.

## Servidor para leer tickets (Etapa 4)

La app sigue en GitHub Pages; solo la función `api/ticket.js` corre en Vercel, porque necesita guardar la API key de Anthropic.

1. En [Vercel](https://vercel.com), importá este repo (Framework: **Other**).
2. Configurá las variables de entorno `ANTHROPIC_API_KEY` y `CLAVE_APP` (una clave que inventás). Opcional: `ORIGENES`, para permitir otros orígenes además de `https://patcherr.github.io`.
3. En la app: En casa → Cargar ticket → ajustes, con la dirección de Vercel y la clave.

Para probar sin gastar crédito:

```powershell
python herramientas/servidor_simulado.py
```

Después, en la app local, configurá el servidor `http://localhost:5174` con la clave `prueba`.

## Estructura

```
index.html              pantalla principal (lista, frecuentes, ventanas)
css/estilos.css         estilos (claro y oscuro, mobile-first)
js/app.js               interfaz: dibujar, tocar, deslizar, ventanas
js/datos.js             guardado en el teléfono y lógica de la lista
js/categorias.js        categorías, lugares y diccionario de palabras clave
js/voz.js               intérprete de frases dictadas (Etapa 3)
js/ticket.js            fotos del ticket, ajustes del servidor y llamada a la API (Etapa 4)
api/ticket.js           función de Vercel que lee el ticket con Claude (Etapa 4)
package.json            dependencias de la función de Vercel (la app no las usa)
vercel.json             configuración de la función (tiempo máximo)
pruebas/voz.html        pruebas del intérprete (abrir con el servidor local)
herramientas/servidor_simulado.py   servidor de prueba para tickets (sin gastar crédito)
sw.js                   service worker (funciona sin internet)
manifest.webmanifest    datos para instalarla como app
icons/                  íconos (se regeneran con herramientas/generar-iconos.ps1)
```
