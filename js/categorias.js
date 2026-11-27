// Categorías del súper y diccionario de palabras clave.
// El orden de CATEGORIAS es el orden en que se muestran en la lista
// (más o menos el recorrido dentro del súper).

export const CATEGORIAS = [
  'Verdulería',
  'Panadería',
  'Almacén',
  'Lácteos',
  'Carnes',
  'Congelados',
  'Bebidas',
  'Limpieza',
  'Perfumería',
  'Otros',
];

// Palabras clave por categoría. Se escriben en singular y sin tildes;
// el buscador acepta también el plural ("papa" reconoce "papas").
const PALABRAS = {
  'Verdulería': [
    'papa', 'cebolla', 'tomate', 'lechuga', 'zanahoria', 'zapallo', 'zapallito',
    'morron', 'ajo', 'banana', 'manzana', 'naranja', 'mandarina', 'limon', 'pera',
    'frutilla', 'uva', 'palta', 'batata', 'acelga', 'espinaca', 'rucula', 'perejil',
    'choclo', 'pepino', 'berenjena', 'brocoli', 'fruta', 'verdura', 'kiwi',
    'durazno', 'anana', 'sandia', 'melon', 'champinon', 'hongo', 'puerro', 'apio',
    'remolacha', 'repollo', 'coliflor', 'cebolla de verdeo', 'verdeo', 'albahaca',
    'jengibre', 'pomelo', 'ciruela', 'cereza', 'arandano',
  ],
  'Panadería': [
    'pan', 'pan lactal', 'factura', 'medialuna', 'tostada', 'grisin', 'bizcocho',
    'prepizza', 'pre pizza', 'tapa de empanada', 'tapas de empanada', 'tapa de tarta',
    'tapas de tarta', 'budin', 'vainilla', 'pan dulce', 'pan de pancho',
    'pan de hamburguesa', 'pan arabe', 'rosca', 'chipa', 'scon',
  ],
  'Almacén': [
    'yerba', 'azucar', 'arroz', 'fideo', 'harina', 'aceite', 'sal', 'cafe', 'te',
    'mate cocido', 'galletita', 'galleta', 'pure de tomate', 'tomate triturado',
    'salsa', 'mayonesa', 'ketchup', 'mostaza', 'vinagre', 'lenteja', 'poroto',
    'garbanzo', 'atun', 'arveja', 'choclo en lata', 'polenta', 'avena', 'cereal',
    'mermelada', 'cacao', 'nesquik', 'edulcorante', 'caldo', 'sopa', 'condimento',
    'oregano', 'pimienta', 'pimenton', 'comino', 'pan rallado', 'rebozador',
    'levadura', 'aceituna', 'mani', 'snack', 'papas fritas', 'chocolate', 'alfajor',
    'turron', 'caramelo', 'chicle', 'gelatina', 'bizcochuelo', 'premezcla',
    'dulce de membrillo', 'dulce de batata', 'miel', 'sardina', 'caballa',
    'durazno en almibar', 'tallarin', 'spaghetti', 'tirabuzon', 'mostachol',
    'ravioles secos', 'maicena', 'fecula', 'semola', 'quinoa', 'chia', 'pochoclo',
    'palito', 'tutuca', 'cracker', 'tostada de arroz', 'barrita',
  ],
  'Lácteos': [
    'leche', 'yogur', 'yogurt', 'queso', 'manteca', 'crema', 'dulce de leche',
    'ricota', 'muzzarella', 'mozzarella', 'muzza', 'queso crema', 'casancrem',
    'postre', 'flan', 'huevo', 'maple', 'jamon', 'fiambre', 'salame', 'mortadela',
    'paleta', 'salchichon', 'queso rallado', 'margarina', 'tapa de pascualina',
    'ravioles', 'noquis', 'jamon crudo', 'leche chocolatada', 'chocolatada', 'actimel',
  ],
  'Carnes': [
    'carne', 'pollo', 'milanesa', 'picada', 'carne picada', 'asado', 'vacio',
    'bife', 'nalga', 'cuadril', 'peceto', 'chorizo', 'morcilla', 'cerdo', 'bondiola',
    'matambre', 'pechuga', 'suprema', 'salchicha', 'pescado', 'merluza', 'osobuco',
    'roast beef', 'colita de cuadril', 'tapa de asado', 'paleta de cerdo',
    'carre', 'costilla', 'entrana', 'molleja', 'chinchulin', 'higado', 'pata muslo',
    'muslo', 'alita', 'lomo', 'panceta', 'salmon', 'pata', 'tapa de nalga',
  ],
  'Congelados': [
    'helado', 'hamburguesa', 'nugget', 'papas congeladas', 'papa congelada',
    'verdura congelada', 'verduras congeladas', 'patita', 'empanada congelada',
    'empanadas congeladas', 'pizza congelada', 'bocadito', 'medallon', 'hielo',
    'congelado', 'espinaca congelada', 'arvejas congeladas', 'milanesa de soja',
    'bastoncito', 'kani kama',
  ],
  'Bebidas': [
    'agua', 'gaseosa', 'coca', 'coca cola', 'sprite', 'fanta', 'pepsi', 'seven up',
    '7up', 'jugo', 'cerveza', 'vino', 'fernet', 'soda', 'sifon', 'tonica', 'speed',
    'aquarius', 'levite', 'powerade', 'gatorade', 'whisky', 'vodka', 'aperitivo',
    'gancia', 'campari', 'champagne', 'sidra', 'agua saborizada', 'mineral',
    'energizante', 'baggio', 'cepita', 'tang', 'clight', 'birra',
  ],
  'Limpieza': [
    'lavandina', 'detergente', 'jabon en polvo', 'jabon liquido', 'jabon para ropa',
    'suavizante', 'esponja', 'trapo', 'rejilla', 'bolsa de residuo',
    'bolsas de residuo', 'bolsa de basura', 'bolsas de basura', 'limpiador', 'cif',
    'desodorante de ambiente', 'aromatizante', 'insecticida', 'raid', 'fuyi',
    'papel de cocina', 'rollo de cocina', 'servilleta', 'lustramueble', 'escoba',
    'secador', 'guante', 'alcohol', 'virulana', 'mr musculo', 'poett', 'procenex',
    'lysoform', 'desengrasante', 'quitamanchas', 'vivere', 'skip', 'ala',
    'magistral', 'ayudin', 'broche', 'balde', 'pala', 'papel aluminio', 'film',
    'pastilla de inodoro', 'fosforo', 'encendedor', 'vela',
  ],
  'Perfumería': [
    'shampoo', 'champu', 'acondicionador', 'jabon', 'jabon de tocador',
    'pasta dental', 'dentifrico', 'cepillo de dientes', 'desodorante',
    'papel higienico', 'toallita', 'toallitas humedas', 'toalla femenina',
    'toallas femeninas', 'tampon', 'algodon', 'hisopo', 'crema de enjuague',
    'afeitadora', 'maquinita', 'gillette', 'gel', 'protector solar', 'perfume',
    'panal', 'colgate', 'enjuague bucal', 'hilo dental', 'crema de manos',
    'crema corporal', 'repelente', 'off', 'curita', 'preservativo', 'jabon liquido de manos',
    'oral b', 'rexona', 'dove', 'protector diario',
  ],
};

// Pasa un texto a minúsculas y le saca tildes y signos raros,
// para comparar "Azúcar", "azucar" y "AZUCAR" como lo mismo.
export function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // saca tildes
    .replace(/ñ/g, 'n')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Pasa una palabra a singular, lo justo para comparar productos:
// "yerbas" → "yerba", "limones" → "limon", "panes" → "pan", "fideos" → "fideo".
function singular(palabra) {
  if (palabra.length <= 3) return palabra;
  // "-es" solo si antes hay vocal + consonante: limones → limon, pero postres → postre.
  if (/[aeiou][lnrdzj]es$/.test(palabra)) return palabra.slice(0, -2);
  if (palabra.endsWith('s')) return palabra.slice(0, -1);
  return palabra;
}

// Clave para saber si dos nombres son el mismo producto:
// sin tildes, sin mayúsculas y en singular ("Yerbas" y "yerba" son lo mismo).
export function claveProducto(nombre) {
  return normalizar(nombre).split(' ').map(singular).join(' ');
}

// Armamos una lista plana [{palabra, categoria, regex}] ordenada de la palabra
// más larga a la más corta, así "jabon en polvo" gana sobre "jabon"
// y "dulce de leche" gana sobre "leche".
const REGLAS = Object.entries(PALABRAS)
  .flatMap(([categoria, palabras]) =>
    palabras.map((palabra) => {
      const p = normalizar(palabra);
      // Acepta la palabra sola o con plural (s / es) en cada término.
      const patron = p
        .split(' ')
        .map((parte) => `${parte}(?:es|s)?`)
        .join(' ');
      return { palabra: p, categoria, regex: new RegExp(`(?:^| )${patron}(?: |$)`) };
    })
  )
  .sort((a, b) => b.palabra.length - a.palabra.length);

// ---------- Lugar en casa (Etapa 2) ----------
// Regla general por categoría: lo fresco a la heladera, lo congelado al freezer
// y todo lo demás a la alacena.
const LUGAR_POR_CATEGORIA = {
  'Lácteos': 'Heladera',
  'Carnes': 'Heladera',
  'Verdulería': 'Heladera',
  'Congelados': 'Freezer',
};

// Excepciones: verduras y frutas que se guardan afuera de la heladera.
const VAN_A_LA_ALACENA = ['papa', 'cebolla', 'ajo', 'batata', 'banana', 'zapallo', 'calabaza'];

export function adivinarLugar(nombre, categoria) {
  const palabras = normalizar(nombre).split(' ');
  const esExcepcion = palabras.some((p) =>
    VAN_A_LA_ALACENA.some((ex) => p === ex || p === ex + 's' || p === ex + 'es')
  );
  if (esExcepcion) return 'Alacena';
  return LUGAR_POR_CATEGORIA[categoria] || 'Alacena';
}

// Devuelve la categoría sugerida para un producto, o 'Otros' si no la reconoce.
export function adivinarCategoria(nombre) {
  const texto = normalizar(nombre);
  if (!texto) return 'Otros';
  for (const regla of REGLAS) {
    if (regla.regex.test(texto)) return regla.categoria;
  }
  return 'Otros';
}
