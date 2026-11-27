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

## Estructura

```
index.html              pantalla principal (lista, frecuentes, ventanas)
css/estilos.css         estilos (claro y oscuro, mobile-first)
js/app.js               interfaz: dibujar, tocar, deslizar, ventanas
js/datos.js             guardado en el teléfono y lógica de la lista
js/categorias.js        categorías, lugares y diccionario de palabras clave
js/voz.js               intérprete de frases dictadas (Etapa 3)
pruebas/voz.html        pruebas del intérprete (abrir con el servidor local)
sw.js                   service worker (funciona sin internet)
manifest.webmanifest    datos para instalarla como app
icons/                  íconos (se regeneran con herramientas/generar-iconos.ps1)
```
