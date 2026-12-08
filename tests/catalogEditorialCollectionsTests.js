const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'frontend', 'public');
const products = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'assets/data/products.json'), 'utf8'));
const homeCollections = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'assets/data/home-style-collections.json'), 'utf8'));
const orderApi = require('../frontend/public/assets/js/catalog-relevance-order.js');

function readPublic(relativePath) {
  return fs.readFileSync(path.join(PUBLIC_DIR, ...relativePath.split('/')), 'utf8');
}

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function sectionRank(product) {
  return ({ mujer: 0, hombre: 1, ninos: 2 })[normalize(product.section)] ?? 3;
}

function categoryFor(product) {
  const key = normalize(product.type || product.category || product.categoryKey);
  if (key.includes('calza')) return 'calzas';
  if (key.includes('pantalon') || key.includes('babucha') || key.includes('jogger')) return 'pantalones';
  if (key.includes('remera') || key.includes('camiseta') || key.includes('musculosa') || key.includes('sudadera')) return 'remeras';
  if (key.includes('campera')) return 'camperas';
  if (key.includes('top')) return 'tops';
  if (key.includes('buzo')) return 'buzos';
  return key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

async function renderCatalog(url, dataset) {
  const window = new JSDOM(readPublic('catalogo.html'), { runScripts: 'outside-only', url }).window;
  window.romixProductsStore = {
    load: async () => dataset.filter((product) => product.visible !== false),
    isVisible: (product) => Boolean(product) && product.visible !== false
  };
  window.romixCart = { updateBadge() {} };
  window.eval(readPublic('assets/js/romix-image-utils.js'));
  window.eval(readPublic('assets/js/catalog-sections.js'));
  window.eval(readPublic('assets/js/catalog-relevance-order.js'));
  window.eval(readPublic('assets/js/romix-catalog-pages.js'));
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
  await new Promise((resolve) => window.setTimeout(resolve, 40));
  return window;
}

function testHomeCardDestinations() {
  const destinations = Object.fromEntries(homeCollections.collections.map((item) => [item.id, item.href]));
  assert.strictEqual(destinations.active, '/catalogo.html?season=verano&material=lycra');
  assert.strictEqual(destinations.everyday, '/catalogo.html?season=media-estacion');
  assert.strictEqual(destinations.elegance, '/catalogo.html?season=media-estacion&collection=elegance');
  assert.deepStrictEqual(homeCollections.collections.map((item) => item.image), [
    '/images/Estilo 1.webp', '/images/Estilo 2.webp', '/images/Estilo 3.webp'
  ]);
}

function testRealEditorialCollections() {
  const visible = products.filter((product) => product && product.visible !== false);
  const active = visible.filter((product) => orderApi.matchesEditorialCollection(product, 'active'));
  assert(active.length > 0, 'ROMIX Active debe encontrar productos publicados reales');
  active.forEach((product) => {
    assert.strictEqual(normalize(product.season), 'verano', `${product.name}: Active solo admite verano`);
    assert(orderApi.productHasLycra(product), `${product.name}: Active solo admite productos con lycra declarada`);
  });
  assert.strictEqual(orderApi.matchesEditorialCollection(visible.find((product) => product.visible === false) || { visible: false, name: 'Lycra', season: 'verano' }, 'active'), false);

  const everyday = visible.filter((product) => orderApi.matchesEditorialCollection(product, 'everyday'));
  assert(everyday.length > 0, 'ROMIX Everyday debe encontrar productos publicados reales');
  everyday.forEach((product) => assert.strictEqual(normalize(product.season), 'media-estacion'));
  assert.deepStrictEqual(new Set(everyday.map((product) => product.section)), new Set(['mujer', 'hombre', 'ninos']));

  const elegance = visible.filter((product) => normalize(product.season) === 'media-estacion'
    && orderApi.matchesEditorialCollection(product, 'elegance'));
  assert(elegance.length > 0, 'ROMIX Elegance debe usar etiquetas Nuevo reales');
  elegance.forEach((product) => {
    assert.strictEqual(normalize(product.season), 'media-estacion');
    assert([product.badge, product.featuredBadge].some((badge) => normalize(badge) === 'nuevo'));
    const type = normalize(product.type);
    assert(type.includes('campera') || type === 'remeras' || type === 'camiseta');
    assert(!normalize(product.name).includes('musculosa') && !type.includes('musculosa'));
  });
  assert.strictEqual(new Set(elegance).size, elegance.length, 'Las variantes anidadas no se convierten en tarjetas adicionales');
  assert.strictEqual(orderApi.matchesEditorialCollection({ name: 'Remera', type: 'remeras', season: 'invierno', featuredBadge: 'Nuevo' }, 'elegance'), true,
    'El predicado editorial debe permitir que la temporada se modifique desde su filtro independiente');
  assert.strictEqual(orderApi.matchesEditorialCollection({ name: 'Musculosa lycra', type: 'remeras', season: 'media-estacion', badge: 'Nuevo' }, 'elegance'), false);
  assert.strictEqual(orderApi.matchesEditorialCollection({ name: 'Remera algodón', type: 'remeras', season: 'media-estacion' }, 'elegance'), false);
}

function testDefaultCatalogSort() {
  const visible = products.filter((product) => product && product.visible !== false);
  const sorted = orderApi.catalogDefaultSort(visible);
  assert.strictEqual(sorted.length, visible.length, 'El orden no debe perder productos');
  assert.strictEqual(new Set(sorted).size, visible.length, 'El orden no debe duplicar productos');

  let previousSectionRank = -1;
  let previousCategoryKey = '';
  let previousSection = '';
  let previousCategoryRank = -1;
  const categoryPriorities = {
    mujer: ['calzas', 'pantalones', 'remeras', 'camperas', 'tops'],
    hombre: ['pantalones', 'remeras', 'camperas'],
    ninos: ['pantalones', 'remeras', 'camperas']
  };
  sorted.forEach((product) => {
    const currentSectionRank = sectionRank(product);
    assert(currentSectionRank >= previousSectionRank, 'El orden predeterminado debe agrupar Mujer, Hombre y Niños en ese orden');
    const currentCategory = categoryFor(product);
    const knownOrder = categoryPriorities[normalize(product.section)] || [];
    const currentCategoryRank = knownOrder.indexOf(currentCategory);
    const normalizedRank = currentCategoryRank < 0 ? knownOrder.length : currentCategoryRank;
    if (previousSection === normalize(product.section)) {
      assert(normalizedRank >= previousCategoryRank, `${product.section}: las categorías conocidas deben seguir el orden explícito`);
      if (normalizedRank === knownOrder.length && previousCategoryRank === knownOrder.length) {
        assert(currentCategory >= previousCategoryKey, 'Las demás categorías deben conservar orden alfabético estable');
      }
    }
    previousSectionRank = currentSectionRank;
    previousSection = normalize(product.section);
    previousCategoryRank = normalizedRank;
    previousCategoryKey = currentCategory;
  });
}

async function testCatalogUrlFiltersAndPrices() {
  const fixtures = [
    { id: 'active-lycra', name: 'Short lycra', section: 'mujer', type: 'shorts', season: 'verano', price: 3000, colors: [{ name: 'Negro' }], sizes: ['2'] },
    { id: 'active-cotton', name: 'Short algodón', section: 'mujer', type: 'shorts', season: 'verano', price: 1000, colors: [{ name: 'Negro' }], sizes: ['2'] },
    { id: 'winter-lycra', name: 'Calza lycra térmica', section: 'mujer', type: 'calzas', season: 'invierno', price: 2000, colors: [{ name: 'Negro' }], sizes: ['2'] },
    { id: 'hidden-lycra', name: 'Short lycra oculto', section: 'mujer', type: 'shorts', season: 'verano', price: 500, visible: false, colors: [{ name: 'Negro' }], sizes: ['2'] },
    { id: 'new-remera', name: 'Remera nueva', section: 'hombre', type: 'remeras', season: 'media-estacion', featuredBadge: 'Nuevo', price: 10000, colors: [{ name: 'Azul' }], sizes: ['2'] },
    { id: 'new-campera', name: 'Campera nueva', section: 'mujer', type: 'camperas', season: 'media-estacion', badge: 'Nuevo', price: 8000, colors: [{ name: 'Negro' }], sizes: ['2'] },
    { id: 'new-musculosa', name: 'Musculosa nueva', section: 'hombre', type: 'remeras', season: 'media-estacion', featuredBadge: 'Nuevo', price: 1500, colors: [{ name: 'Negro' }], sizes: ['2'] },
    { id: 'new-winter-campera', name: 'Campera nueva de invierno', section: 'mujer', type: 'camperas', season: 'invierno', featuredBadge: 'Nuevo', price: 12000, colors: [{ name: 'Negro' }], sizes: ['2'] },
    { id: 'old-remera', name: 'Remera anterior', section: 'ninos', type: 'remeras', season: 'media-estacion', price: 5000, colors: [{ name: 'Blanco' }], sizes: ['8'] }
  ];

  const activeWindow = await renderCatalog('http://localhost/catalogo.html?season=verano&material=lycra', fixtures);
  const activeNames = Array.from(activeWindow.document.querySelectorAll('#product-grid .product-name')).map((item) => item.textContent.trim());
  assert.deepStrictEqual(activeNames, ['Short lycra']);
  const activeParams = new URLSearchParams(activeWindow.location.search);
  assert(activeParams.get('seasons') === 'verano' && activeParams.get('material') === 'lycra', 'Los filtros Active deben permanecer en la URL');
  const activeRemove = activeWindow.document.querySelector('#active-filters-list button[data-group="materials"]');
  assert(activeRemove, 'El filtro Lycra debe poder eliminarse desde los filtros activos');
  activeRemove.click();
  await new Promise((resolve) => activeWindow.setTimeout(resolve, 10));
  assert(!new URLSearchParams(activeWindow.location.search).has('material'), 'Eliminar Lycra debe actualizar la URL');
  assert.deepStrictEqual(Array.from(activeWindow.document.querySelectorAll('#product-grid .product-name')).map((item) => item.textContent.trim()), ['Short lycra', 'Short algodón']);

  const reloadWindow = await renderCatalog('http://localhost/catalogo.html?season=verano&material=lycra', fixtures);
  assert.deepStrictEqual(Array.from(reloadWindow.document.querySelectorAll('#product-grid .product-name')).map((item) => item.textContent.trim()), ['Short lycra'], 'Al recargar debe restablecerse la colección desde la URL');

  const eleganceWindow = await renderCatalog('http://localhost/catalogo.html?season=media-estacion&collection=elegance', fixtures);
  assert.deepStrictEqual(
    Array.from(eleganceWindow.document.querySelectorAll('#product-grid .product-name')).map((item) => item.textContent.trim()),
    ['Campera nueva', 'Remera nueva']
  );
  const seasonRemove = eleganceWindow.document.querySelector('#active-filters-list button[data-group="seasons"]');
  assert(seasonRemove, 'La temporada debe poder modificarse por separado de Elegance');
  seasonRemove.click();
  await new Promise((resolve) => eleganceWindow.setTimeout(resolve, 10));
  assert(new URLSearchParams(eleganceWindow.location.search).get('collection') === 'elegance');
  assert.deepStrictEqual(
    Array.from(eleganceWindow.document.querySelectorAll('#product-grid .product-name')).map((item) => item.textContent.trim()),
    ['Campera nueva', 'Campera nueva de invierno', 'Remera nueva']
  );
  const collectionRemove = eleganceWindow.document.querySelector('#active-filters-list button[data-group="collection"]');
  assert(collectionRemove, 'Elegance debe mostrarse como filtro activo removible');
  collectionRemove.click();
  await new Promise((resolve) => eleganceWindow.setTimeout(resolve, 10));
  assert(new URLSearchParams(eleganceWindow.location.search).get('collection') !== 'elegance', 'Quitar Elegance debe eliminar su predicado especial');
  assert.match(eleganceWindow.document.querySelector('#products-summary').textContent, /8 resultados/);

  const emptyWindow = await renderCatalog('http://localhost/catalogo.html?season=media-estacion&collection=elegance', [
    { id: 'not-new', name: 'Campera anterior', section: 'mujer', type: 'camperas', season: 'media-estacion', price: 1000 }
  ]);
  assert.match(emptyWindow.document.querySelector('#product-grid .empty-state').textContent, /No hay productos para los filtros seleccionados/);

  const defaultWindow = await renderCatalog('http://localhost/catalogo.html', fixtures);
  const sort = defaultWindow.document.getElementById('products-sort');
  sort.value = 'price-asc';
  sort.dispatchEvent(new defaultWindow.Event('change', { bubbles: true }));
  assert.deepStrictEqual(
    Array.from(defaultWindow.document.querySelectorAll('#product-grid .product-name')).map((item) => item.textContent.trim()),
    ['Short algodón', 'Musculosa nueva', 'Calza lycra térmica', 'Short lycra', 'Remera anterior', 'Campera nueva', 'Remera nueva', 'Campera nueva de invierno'],
    'El orden explícito por precio debe ser global, sin agrupar por sección'
  );
  sort.value = 'price-desc';
  sort.dispatchEvent(new defaultWindow.Event('change', { bubbles: true }));
  assert.deepStrictEqual(
    Array.from(defaultWindow.document.querySelectorAll('#product-grid .product-name')).map((item) => item.textContent.trim()),
    ['Campera nueva de invierno', 'Remera nueva', 'Campera nueva', 'Remera anterior', 'Short lycra', 'Calza lycra térmica', 'Musculosa nueva', 'Short algodón'],
    'El orden explícito de mayor a menor precio también debe ser global'
  );
  activeWindow.close();
  reloadWindow.close();
  eleganceWindow.close();
  emptyWindow.close();
  defaultWindow.close();
}

(async function main() {
  testHomeCardDestinations();
  testRealEditorialCollections();
  testDefaultCatalogSort();
  await testCatalogUrlFiltersAndPrices();
  console.log('catalogEditorialCollectionsTests: passed');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
