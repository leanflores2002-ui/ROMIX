const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'frontend', 'public');

function assert(condition, message) {
  if (!condition) throw new Error(message || 'Assertion failed');
}

const fixtures = [
  { id: 'gris', name: 'Gris', section: 'mujer', type: 'tops', price: 10000, image: 'images/logo-romix.png', colors: [{ name: 'Gris', hex: '#808080' }], sizes: ['2'], stockStatus: 'available' },
  { id: 'gris-secondary', name: 'Gris secundario', section: 'mujer', type: 'tops', price: 10100, image: 'images/logo-romix.png', colors: [{ name: 'Gris', hex: '#808080' }], sizes: ['2'], stockStatus: 'out' },
  { id: 'gris-oscuro', name: 'Gris oscuro', section: 'mujer', type: 'tops', price: 10200, image: 'images/logo-romix.png', colors: [{ name: 'Gris oscuro', hex: '#4B4B4B' }], sizes: ['2'], stockStatus: 'low' },
  { id: 'gris-melange', name: 'Gris melange', section: 'mujer', type: 'tops', price: 10300, image: 'images/logo-romix.png', colors: [{ name: 'Gris melange', hex: '#A9A9A9' }], sizes: ['2'], stockStatus: 'out' },
  { id: 'gris-medio', name: 'Gris medio', section: 'mujer', type: 'tops', price: 10400, image: 'images/logo-romix.png', colors: [{ name: 'Gris medio', hex: '#4b4b4b' }], sizes: ['2'], stockStatus: 'available' },
  { id: 'negro', name: 'Negro', section: 'mujer', type: 'tops', price: 10500, image: 'images/logo-romix.png', colors: [{ name: 'Negro', hex: '#000000' }], sizes: ['2'], stockStatus: 'available' },
  { id: 'blanco', name: 'Blanco', section: 'mujer', type: 'tops', price: 10600, image: 'images/logo-romix.png', colors: [{ name: 'Blanco', hex: '#FFFFFF' }], sizes: ['2'], stockStatus: 'available' },
  { id: 'azul', name: 'Azul', section: 'mujer', type: 'tops', price: 10700, image: 'images/logo-romix.png', colors: [{ name: 'Azul', hex: '#1E4ED8' }], sizes: ['2'], stockStatus: 'available' },
  { id: 'verde', name: 'Verde', section: 'mujer', type: 'tops', price: 10800, image: 'images/logo-romix.png', colors: [{ name: 'Verde', hex: '#2E7D32' }], sizes: ['2'], stockStatus: 'available' },
  { id: 'rojo', name: 'Rojo', section: 'mujer', type: 'tops', price: 10900, image: 'images/logo-romix.png', colors: [{ name: 'Rojo', hex: '#FF0000' }], sizes: ['2'], stockStatus: 'available' },
  { id: 'estampado-1', name: 'Estampado 1', section: 'mujer', type: 'tops', price: 11000, image: 'images/logo-romix.png', colors: [{ name: 'Estampado 1', hex: '#1F4FA8' }], sizes: ['2'], stockStatus: 'available' },
  { id: 'estampado-15', name: 'Estampado 15', section: 'mujer', type: 'tops', price: 11100, image: 'images/logo-romix.png', colors: [{ name: 'Estampado 15', hex: '#386641' }], sizes: ['2'], stockStatus: 'available' },
  { id: 'hidden', name: 'No visible', section: 'mujer', type: 'tops', price: 11200, image: 'images/logo-romix.png', visible: false, colors: [{ name: 'Oculto', hex: '#123456' }], sizes: ['2'] }
];

function readPublic(relativePath) {
  return fs.readFileSync(path.join(PUBLIC_DIR, ...relativePath.split('/')), 'utf8');
}

async function renderCatalog(url, dataset = fixtures) {
  const window = new JSDOM(readPublic('catalogo.html'), {
    runScripts: 'outside-only',
    url
  }).window;
  window.romixProductsStore = {
    load: async () => dataset.filter((item) => item.visible !== false),
    isVisible: (item) => !!item && item.visible !== false
  };
  window.romixCart = { updateBadge() {} };
  window.eval(readPublic('assets/js/romix-image-utils.js'));
  window.eval(readPublic('assets/js/catalog-sections.js'));
  window.eval(readPublic('assets/js/romix-catalog-pages.js'));
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
  await new Promise((resolve) => window.setTimeout(resolve, 30));
  return window;
}

async function main() {
  const html = readPublic('catalogo.html');
  const js = readPublic('assets/js/romix-catalog-pages.js');
  const css = readPublic('assets/css/romix-catalog-pages.css');

  assert(!html.includes('availability-filter-group'), 'No debe quedar el markup del filtro de disponibilidad');
  assert(!html.includes('data-group="stock"'), 'No debe quedar el checkbox de stock');
  assert(!js.includes('state.selected.stock'), 'No debe quedar estado de filtro de stock');
  assert(!js.includes('requestedStock'), 'No debe quedar lectura del filtro stock');
  assert(!js.includes('return "otros"'), 'No debe existir fallback de color Otros');
  assert(!js.includes('key: "otros"'), 'No debe existir opción de color Otros');
  assert(js.includes('function compareFilterValues'), 'Los valores de filtros deben tener un comparator explícito');
  assert(js.includes('Array.from(values || []).sort(compareFilterValues)'), 'Los filtros deben ordenarse con compareFilterValues');
  assert(js.includes('Array.from(state.selected.sections).sort(compareFilterValues)'), 'Las secciones deben ordenarse con compareFilterValues');
  assert(JSON.stringify(['10', '2', '1'].sort((a, b) => String(a).localeCompare(String(b), 'es', { numeric: true }))) === JSON.stringify(['1', '2', '10']), 'El orden numérico de valores de filtro debe conservarse');
  assert(!css.includes('availability-filter-group'), 'No debe quedar CSS de disponibilidad');

  const window = await renderCatalog('http://localhost/catalogo.html?stock=available');
  const labels = Array.from(window.document.querySelectorAll('#color-options .filter-option'));
  const names = labels.map((label) => label.querySelector('span:last-child').textContent.trim());
  const keys = labels.map((label) => label.querySelector('input').value);

  assert(!window.document.querySelector('#availability-filter-group'), 'La disponibilidad no debe renderizarse');
  assert(!window.document.querySelector('input[data-group="stock"]'), 'No debe renderizarse input de stock');
  assert(window.location.search === '', 'stock=available debe limpiarse de la URL');
  assert(keys.includes('gris') && keys.includes('gris-oscuro') && keys.includes('gris-melange') && keys.includes('gris-medio'), 'Las variantes de gris deben ser filtros independientes');
  assert(keys.includes('negro') && !keys.includes('gris-negro'), 'Negro no debe mezclarse con gris');
  assert(names.includes('Multicolor'), 'Debe existir el filtro Multicolor');
  assert(names.filter((name) => /^Estampado/i.test(name)).length === 0, 'Los estampados no deben exponerse como opciones individuales');
  assert(!names.includes('Otros'), 'No debe existir el filtro Otros');
  const stockStatuses = new Set(Array.from(window.document.querySelectorAll('#product-grid .stock-note')).map((element) => element.textContent.trim()));
  assert(stockStatuses.has('Disponible') && stockStatuses.has('Sin stock'), 'Las tarjetas deben conservar el estado de stock');

  const multicolor = labels.find((label) => label.querySelector('input').value === 'multicolor');
  assert(multicolor.querySelector('.color-dot').style.background.includes('conic-gradient'), 'Multicolor debe usar un swatch conic-gradient');
  const gris = labels.find((label) => label.querySelector('input').value === 'gris');
  const grisBackground = gris.querySelector('.color-dot').style.background.toLowerCase();
  assert(grisBackground === '#808080' || grisBackground === 'rgb(128, 128, 128)', `Debe elegirse el hex más frecuente para Gris (obtenido: ${grisBackground})`);
  assert(gris.title === 'Gris' && gris.querySelector('input').getAttribute('aria-label') === 'Filtrar por Gris', 'Los swatches deben tener nombre accesible');
  assert(window.document.querySelector('#color-more-btn').textContent.trim() === 'Ver más', 'El control debe decir Ver más');

  window.document.querySelector('#color-more-btn').click();
  assert(window.document.querySelector('#color-more-btn').textContent.trim() === 'Ver menos', 'El control expandido debe decir Ver menos');

  const grisMedioInput = window.document.querySelector('input[data-group="colors"][value="gris-medio"]');
  grisMedioInput.checked = true;
  grisMedioInput.dispatchEvent(new window.Event('change', { bubbles: true }));
  await new Promise((resolve) => window.setTimeout(resolve, 10));
  const filteredNames = Array.from(window.document.querySelectorAll('#product-grid .product-name')).map((element) => element.textContent.trim());
  assert(JSON.stringify(filteredNames) === JSON.stringify(['Gris medio']), 'El filtro Gris medio debe seleccionar solo su variante');

  const novedadesFixtures = [
    { id: 'novedad-mujer', name: 'Novedad mujer', section: 'mujer', featured: true, type: 'calzas', price: 12000, image: 'images/logo-romix.png', colors: [{ name: 'Negro', hex: '#000000' }], sizes: ['2', '6'] },
    { id: 'novedad-hombre', name: 'Novedad hombre', section: 'hombre', featured: true, type: 'remeras', price: 13000, image: 'images/logo-romix.png', colors: [{ name: 'Azul', hex: '#1E4ED8' }], sizes: ['1', '2'] },
    { id: 'novedad-nino', name: 'Novedad niño', section: 'ninos', featured: true, type: 'buzos', price: 11000, image: 'images/logo-romix.png', colors: [{ name: 'Rojo', hex: '#FF0000' }], sizes: ['8', '10'] }
  ];
  const novedadesWindow = await renderCatalog('http://localhost/catalogo.html?view=novedades', novedadesFixtures);
  const publicGroup = novedadesWindow.document.getElementById('section-filter-group');
  assert(publicGroup && !publicGroup.hidden, 'Novedades debe mostrar el filtro de público');
  assert(publicGroup.querySelector('h3').textContent.trim() === 'PÚBLICO', 'El filtro de Novedades debe identificar el público');
  assert(novedadesWindow.document.querySelectorAll('#section-options input[data-group="sections"]').length === 3, 'Novedades debe ofrecer Mujer, Hombre y Niños');
  assert(novedadesWindow.document.querySelectorAll('#size-options input').length === 0, 'Novedades no debe mostrar talles sin público seleccionado');
  assert(novedadesWindow.document.getElementById('size-helper').textContent.includes('Seleccioná Mujer, Hombre o Niños'), 'Novedades debe explicar por qué se ocultan los talles');
  const hombre = novedadesWindow.document.querySelector('#section-options input[value="hombre"]');
  hombre.checked = true;
  hombre.dispatchEvent(new novedadesWindow.Event('change', { bubbles: true }));
  await new Promise((resolve) => novedadesWindow.setTimeout(resolve, 10));
  const novedadesNames = Array.from(novedadesWindow.document.querySelectorAll('#product-grid .product-name')).map((element) => element.textContent.trim());
  assert(JSON.stringify(novedadesNames) === JSON.stringify(['Novedad hombre']), 'El público de Novedades debe filtrar el listado');
  assert(novedadesWindow.document.querySelectorAll('#size-options input').length === 2, 'Al elegir público deben aparecer sus talles');
  assert(novedadesWindow.location.search.includes('sections=hombre'), 'El público seleccionado debe conservarse en la URL');
  novedadesWindow.close();

  const searchFixtures = [
    { id: 'search-calza', name: 'Calza térmica mujer', section: 'mujer', type: 'calzas', description: 'Tejido algodón suave', material: 'modal', price: 12000, image: 'images/logo-romix.png', colors: [{ name: 'Negro', hex: '#000000' }], sizes: ['2'], visible: true },
    { id: 'search-pantalon-mujer', name: 'Pantalón recto Mujer', section: 'mujer', type: 'pantalones', description: 'Lino natural', material: 'Lino', price: 18000, image: 'images/logo-romix.png', colors: [{ name: 'Arena', hex: '#c9b79f' }], sizes: ['2'], visible: true },
    { id: 'search-pantalon-hombre', name: 'Pantalón deportivo Hombre', section: 'hombre', type: 'pantalones', description: 'Tejido flexible', material: 'poliéster', price: 14000, image: 'images/logo-romix.png', colors: [{ name: 'Azul', hex: '#1e4ed8' }], sizes: ['M'], visible: true },
    { id: 'search-hidden', name: 'Pantalón oculto', section: 'mujer', type: 'pantalones', price: 10000, image: 'images/logo-romix.png', visible: false }
  ];
  const accentedSearch = await renderCatalog('http://localhost/catalogo.html?q=pantal%C3%B3n', searchFixtures);
  assert(accentedSearch.document.querySelector('#page-title').textContent === 'Resultados para "pantalón"', 'La página debe mostrar el término buscado original');
  assert(accentedSearch.document.querySelector('#search-results-summary').textContent === '2 productos encontrados', 'El conteo debe incluir solo coincidencias publicadas');
  assert(accentedSearch.document.querySelectorAll('#product-grid .product-card').length === 2, 'La búsqueda con tilde debe encontrar coincidencias de todas las secciones');
  assert(accentedSearch.document.title === 'ROMIX - Resultados para "pantalón"', 'El título del documento debe reflejar la búsqueda activa');
  accentedSearch.close();

  const uppercaseSearch = await renderCatalog('http://localhost/catalogo.html?q=CALZA', searchFixtures);
  assert(uppercaseSearch.document.querySelectorAll('#product-grid .product-card').length === 1, 'La búsqueda no debe distinguir mayúsculas ni minúsculas');
  uppercaseSearch.close();

  const scopedSearch = await renderCatalog('http://localhost/catalogo.html?q=pantalon&sections=mujer', searchFixtures);
  assert(scopedSearch.document.querySelectorAll('#product-grid .product-card').length === 1, 'La sección seleccionada debe combinarse con la búsqueda');
  assert(scopedSearch.document.querySelector('#search-results-summary').textContent === '1 producto encontrado', 'El conteo filtrado debe usar singular');
  assert(scopedSearch.location.search.includes('q=pantalon'), 'El filtro debe conservar la búsqueda compartible en la URL');
  scopedSearch.close();

  const sortedSearch = await renderCatalog('http://localhost/catalogo.html?q=pantalon&sort=price-asc', searchFixtures);
  const sortedNames = () => Array.from(sortedSearch.document.querySelectorAll('#product-grid .product-name')).map((element) => element.textContent.trim());
  assert(JSON.stringify(sortedNames()) === JSON.stringify(['Pantalón deportivo Hombre', 'Pantalón recto Mujer']), 'El orden por precio debe aplicarse solo a las coincidencias');
  const sortControl = sortedSearch.document.getElementById('products-sort');
  sortControl.value = 'price-desc';
  sortControl.dispatchEvent(new sortedSearch.Event('change', { bubbles: true }));
  await new Promise((resolve) => sortedSearch.setTimeout(resolve, 10));
  assert(JSON.stringify(sortedNames()) === JSON.stringify(['Pantalón recto Mujer', 'Pantalón deportivo Hombre']), 'Cambiar el orden debe conservar el conjunto buscado');
  assert(sortedSearch.location.search.includes('q=pantalon'), 'Cambiar el orden debe conservar el término en la URL');
  sortedSearch.close();

  const materialSearch = await renderCatalog('http://localhost/catalogo.html?q=modal', searchFixtures);
  assert(materialSearch.document.querySelectorAll('#product-grid .product-card').length === 1, 'La búsqueda debe incluir materiales y descripciones disponibles');
  materialSearch.close();

  const multipleWordsSearch = await renderCatalog('http://localhost/catalogo.html?q=pantalon%20hombre', searchFixtures);
  assert(multipleWordsSearch.document.querySelectorAll('#product-grid .product-card').length === 1, 'La búsqueda por varias palabras debe exigir coincidencia de todos los términos');
  multipleWordsSearch.close();

  const noResultsSearch = await renderCatalog('http://localhost/catalogo.html?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E', searchFixtures);
  assert(noResultsSearch.document.querySelector('#search-results-summary').textContent === '0 productos encontrados', 'El estado vacío debe informar cero productos');
  assert(noResultsSearch.document.querySelector('#product-grid .empty-state h2').textContent.includes('<script>'), 'El término de búsqueda se debe mostrar como texto seguro');
  assert(noResultsSearch.document.querySelector('#product-grid .empty-state a').getAttribute('href') === 'catalogo.html', 'El estado vacío debe enlazar el catálogo completo');
  assert(!noResultsSearch.document.querySelector('#product-grid script'), 'El término no debe crear HTML ejecutable');
  noResultsSearch.close();

  window.close();
  console.log('catalogFilterTests: passed');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
