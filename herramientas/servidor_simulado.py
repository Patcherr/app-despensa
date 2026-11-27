"""Servidor simulado de /api/ticket para probar la app sin gastar crédito de la IA.

Uso (desde la carpeta del proyecto):
    python herramientas/servidor_simulado.py

Queda escuchando en http://localhost:5174. En la app (servida en http://localhost:5173),
en "Cargar ticket" → ajustes, poné:
    Dirección del servidor: http://localhost:5174
    Clave de acceso:        prueba

Responde siempre el mismo ticket de ejemplo de Ciribé, pero antes valida el pedido
igual que la función real (clave, cantidad de fotos, formato), así se prueba el
contrato entre la app y el servidor.
"""

import base64
import json
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

PUERTO = 5174
CLAVE = 'prueba'
ORIGEN = 'http://localhost:5173'

TICKET = {
    'es_ticket': True,
    'comercio': 'Ciribé',
    'fecha': '2026-11-27',
    'total': 23180.0,
    'items': [
        {'texto_ticket': 'LECHE LS DESC 1L', 'producto': 'Leche', 'cantidad': 2, 'unidad': 'u',
         'precio_unitario': 1450.0, 'precio_total': 2900.0, 'dudoso': False, 'motivo_duda': ''},
        {'texto_ticket': 'YERBA PLAYADITO 1KG', 'producto': 'Yerba', 'cantidad': 1, 'unidad': 'u',
         'precio_unitario': 4800.0, 'precio_total': 4320.0, 'dudoso': False, 'motivo_duda': ''},
        {'texto_ticket': 'PAPA NEGRA X KG', 'producto': 'Papas', 'cantidad': 1.254, 'unidad': 'kg',
         'precio_unitario': 990.0, 'precio_total': 1241.46, 'dudoso': False, 'motivo_duda': ''},
        {'texto_ticket': 'FID TIRAB MAT 500', 'producto': 'Fideos', 'cantidad': 3, 'unidad': 'u',
         'precio_unitario': 1150.0, 'precio_total': 3450.0, 'dudoso': True,
         'motivo_duda': 'abreviatura poco clara'},
        {'texto_ticket': 'QSO CREM LS 290', 'producto': 'Queso crema', 'cantidad': 1, 'unidad': 'u',
         'precio_unitario': 2380.0, 'precio_total': 2380.0, 'dudoso': False, 'motivo_duda': ''},
        {'texto_ticket': 'LAV AYUD 1L', 'producto': 'Lavandina', 'cantidad': 1, 'unidad': 'u',
         'precio_unitario': 1290.0, 'precio_total': 1290.0, 'dudoso': False, 'motivo_duda': ''},
        {'texto_ticket': 'PAP HIG ELEG 4X30', 'producto': 'Papel higiénico', 'cantidad': 1, 'unidad': 'u',
         'precio_unitario': 3600.0, 'precio_total': 3600.0, 'dudoso': False, 'motivo_duda': ''},
        {'texto_ticket': 'GALL ?ERRY 1?5G', 'producto': 'Galletitas', 'cantidad': 1, 'unidad': 'u',
         'precio_unitario': 0.0, 'precio_total': 1240.0, 'dudoso': True,
         'motivo_duda': 'texto borroso; no se lee el precio unitario'},
        {'texto_ticket': 'BANANA ECUADOR', 'producto': 'Bananas', 'cantidad': 1.06, 'unidad': 'kg',
         'precio_unitario': 2600.0, 'precio_total': 2756.0, 'dudoso': False, 'motivo_duda': ''},
    ],
}


class Manejador(BaseHTTPRequestHandler):
    def cors(self):
        self.send_header('Access-Control-Allow-Origin', ORIGEN)
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, X-Clave-Despensa')

    def responder(self, estado, cuerpo):
        datos = json.dumps(cuerpo, ensure_ascii=False).encode('utf-8')
        self.send_response(estado)
        self.cors()
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(datos)))
        self.end_headers()
        self.wfile.write(datos)

    def do_OPTIONS(self):
        self.send_response(204)
        self.cors()
        self.end_headers()

    def do_POST(self):
        if self.path != '/api/ticket':
            return self.responder(404, {'error': 'No existe.'})
        if self.headers.get('X-Clave-Despensa') != CLAVE:
            return self.responder(401, {'error': 'La clave de acceso no es correcta.'})
        largo = int(self.headers.get('Content-Length', 0))
        try:
            pedido = json.loads(self.rfile.read(largo))
        except ValueError:
            return self.responder(400, {'error': 'Pedido vacío.'})

        fotos = pedido.get('fotos')
        if not isinstance(fotos, list) or not fotos:
            return self.responder(400, {'error': 'Falta al menos una foto.'})
        if len(fotos) > 4:
            return self.responder(400, {'error': 'Máximo 4 fotos por ticket.'})
        for f in fotos:
            if f.get('tipo') not in ('image/jpeg', 'image/png', 'image/webp'):
                return self.responder(400, {'error': 'Formato de foto inválido.'})
            try:
                crudo = base64.b64decode(f.get('datos', ''), validate=True)
            except ValueError:
                return self.responder(400, {'error': 'La foto no es base64 válido.'})
            if f['tipo'] == 'image/jpeg' and not crudo.startswith(b'\xff\xd8'):
                return self.responder(400, {'error': 'La foto no es un JPEG.'})

        kb = largo // 1024
        print(f'Pedido OK: {len(fotos)} foto(s), {kb} KB, catálogo={len(pedido.get("catalogo", []))}, '
              f'abreviaturas={len(pedido.get("abreviaturas", {}))}')
        time.sleep(1.5)  # simula lo que tarda la IA
        return self.responder(200, {'ticket': TICKET, 'uso': {'entrada': 0, 'salida': 0}})


if __name__ == '__main__':
    print(f'Servidor simulado en http://localhost:{PUERTO} (clave: {CLAVE})')
    HTTPServer(('localhost', PUERTO), Manejador).serve_forever()
