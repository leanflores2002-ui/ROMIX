const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'frontend', 'public');
const productHtml = fs.readFileSync(path.join(root, 'product.html'), 'utf8');
const productCss = fs.readFileSync(path.join(root, 'assets', 'css', 'romix-product-detail.css'), 'utf8');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const sourceHtml = fs.readFileSync(path.join(__dirname, '../frontend/src/templates/product.html'), 'utf8');
const cssHref = html => html.match(/href="(assets\/css\/romix-product-detail\.css\?v=[^"&]+)"/)?.[1];
assert(cssHref(productHtml), 'El CSS de detalle debe conservar una versión para invalidar caché');
assert(cssHref(sourceHtml) === cssHref(productHtml), 'Fuente y página generada deben usar la misma versión CSS');
assert(fs.existsSync(path.join(root, cssHref(productHtml).split('?')[0])), 'El recurso CSS referenciado debe existir');
assert((productHtml.match(/id="zoom-modal"/g) || []).length === 1, 'Debe existir un solo zoom-modal en el template');
assert((productHtml.match(/id="zoom-image"/g) || []).length === 1, 'Debe existir una sola zoom-image en el template');
assert(productHtml.includes('window.romixIcon("ChevronDown"'), 'La navegación vertical debe usar iconos locales');
assert(!productHtml.includes('setupInlineZoom'), 'No debe quedar zoom inline');
assert(!productHtml.includes('hoverZoomActive'), 'No debe quedar zoom por hover');
assert(!productHtml.includes('--zoom-x') && !productHtml.includes('--zoom-y'), 'No deben quedar variables de zoom inline');
assert(!productHtml.includes("addEventListener('wheel'"), 'No debe quedar wheel zoom');
assert(productHtml.includes('zoomApi.setGallery(gallery)'), 'El cambio de color debe mantener sincronizado el lightbox');
assert(productCss.includes('height: clamp(560px, 64vh, 620px)'), 'Desktop debe dar más presencia a la foto principal');
assert(productCss.includes('height: min(620px, calc(100dvh - 160px))'), 'Las miniaturas deben compartir la altura controlada de la galería');
const desktopGalleryCss = productCss.split('/* Desktop product gallery controls. Mobile gallery styling remains unchanged. */')[1] || '';
assert(desktopGalleryCss.includes('@media (min-width: 1024px)'), 'Los controles nuevos deben limitarse a escritorio');
assert(/\.product-detail-page \.gallery-pager__button\s*\{\s*display: grid;/m.test(desktopGalleryCss), 'Las flechas de escritorio deben mostrarse sobre la imagen');
assert(desktopGalleryCss.includes('.product-detail-page .gallery-pager .mobile-gallery-dots {') && desktopGalleryCss.includes('display: flex;'), 'Los indicadores deben mostrarse bajo la imagen en escritorio');
assert(productCss.includes('.product-detail-page .product-tab-panels {') && productCss.includes('display: block;'), 'El panel de pestañas debe estar visible en escritorio');
assert(productCss.includes('overflow-y: auto; overflow-x: hidden'), 'Las miniaturas desktop deben scrollear internamente');
assert(productCss.includes('flex-direction: row'), 'Las miniaturas mobile deben ser horizontales');
assert(productCss.includes('.zoom-modal') && productCss.includes('background: #eef1f2'), 'El zoom debe usar un fondo claro');
assert(productCss.includes('.zoom-thumbs'), 'El zoom debe incluir una franja de miniaturas');
assert(productHtml.includes('id="zoom-thumbs"'), 'El modal debe renderizar miniaturas para navegar las imágenes');
assert(productHtml.includes('id="gallery-pager"'), 'La galería debe renderizar un paginador inferior');
assert(productHtml.includes('id="gallery-pager-prev"') && productHtml.includes('id="gallery-pager-next"'), 'El paginador debe incluir flechas anterior y siguiente');
assert(productHtml.includes('id="mobile-gallery-dots"'), 'El paginador debe incluir indicadores de imagen');
assert(productHtml.includes('gallery = allColorGallery;') && sourceHtml.includes('gallery = allColorGallery;'), 'En móvil el paginador debe conservar todas las fotos navegables al cambiar el color');
assert(!productHtml.includes('gallery = matchesSelectedColor && selectedGallery.length ? selectedGallery : allColorGallery;'), 'El cambio de color no debe reducir la galería móvil a una sola foto y ocultar los puntos');
assert(productHtml.includes('if (gallery.length < 2)') && productHtml.includes('mobileGalleryDots.hidden = true;'), 'Los indicadores deben ocultarse cuando solo queda una foto navegable');
assert(productCss.includes('bottom: 16px;') && productCss.includes('padding: 8px 12px;') && productCss.includes('gap: 7px;'), 'La cápsula de indicadores debe quedar dentro del borde inferior de la foto con el espaciado de referencia');
assert(productCss.includes('flex: 0 0 7px;') && productCss.includes('background: rgba(255, 255, 255, .82);'), 'Los puntos móviles deben tener el diámetro y la cápsula blanca semitransparente previstos');
assert(productHtml.includes('(activeGalleryIndex - 1 + gallery.length) % gallery.length') && productHtml.includes('(activeGalleryIndex + 1) % gallery.length'), 'Las flechas deben navegar circularmente con el índice compartido de la galería');
assert(productCss.includes('.gallery-pager__button') && productCss.includes('.gallery-pager .mobile-gallery-dot'), 'El paginador debe tener estilos propios responsive');
assert(productCss.includes('position: static; width: auto; height: auto'), 'La imagen del zoom no debe ocupar el stage por absolute 100%');
assert(productCss.includes('max-width: calc(100vw - 140px)'), 'La imagen desktop debe respetar los controles laterales');
assert(productCss.includes('max-height: calc(100dvh - 160px)'), 'La imagen mobile debe respetar el viewport y la tira de miniaturas');
assert(productHtml.includes('Math.min(2, value)'), 'El zoom máximo debe ser 2x');

console.log('productGalleryTests: passed');
