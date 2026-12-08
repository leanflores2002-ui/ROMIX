const fs = require('fs');
const path = require('path');
const { JSDOM, ResourceLoader } = require('jsdom');
// Load the real storefront assets without requiring a server on privileged port 80.
class StorefrontResources extends ResourceLoader {
  fetch(url) {
    const parsed = new URL(url);
    if (parsed.origin !== 'http://localhost') return null;
    const publicDir = path.resolve(__dirname,'../frontend/public');
    const file = path.resolve(publicDir,'.'+decodeURIComponent(parsed.pathname));
    if (!file.startsWith(publicDir+path.sep) || !fs.existsSync(file)) return null;
    return Promise.resolve(fs.readFileSync(file));
  }
}

async function prepareCartDom(cartItems) {
  const html = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'public', 'cart.html'), 'utf8');
  const events = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    resources: new StorefrontResources(),
    url: 'http://localhost/',
    beforeParse(window) {
      window.localStorage.setItem('cart', JSON.stringify(cartItems));
      window.alert = () => {};
      window.open = (url, target) => {
        const entry = { url, target };
        events.push(entry);
        return { opener: null, location: { set href(value) { entry.url = value; } } };
      };
    }
  });

  await new Promise(resolve => {
    if (dom.window.document.readyState === 'complete') {
      resolve();
    } else {
      dom.window.addEventListener('load', () => resolve(), {once:true});
    }
  });

  await new Promise(resolve => setImmediate(resolve));
  return { dom, events };
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

(async function main() {
  const cart = [
    {
      id: '1',
      name: 'Calza gofrada lycra dama',
      type: 'calzas',
      color: 'Azul Intenso',
      size: '2',
      quantity: 1,
      price: 11500,
      subtotal: 11500
    },
    {
      id: '2',
      name: 'Blusa clásica 50% & niña',
      type: 'remeras',
      color: 'Coral & rosa',
      size: '4',
      quantity: 2,
      price: 7200,
      subtotal: 14400
    }
  ];

  const { dom, events } = await prepareCartDom(cart);
  dom.window.orderCartWhatsApp();
  assert(events.length === 1, 'orderCartWhatsApp should open WhatsApp once');

  const url = new URL(events[0].url);
  const textParam = url.searchParams.get('text') || '';
  const message = textParam;
  assert(url.pathname === '/5491154272065', 'The business WhatsApp number must remain unchanged');
  assert(events[0].url.includes(`?text=${encodeURIComponent(message)}`), 'The Unicode message should be encoded exactly once in the URL');
  assert(message === [
    '¡Hola! Te paso mi pedido de ROMIX.',
    '',
    '*DETALLE DEL PEDIDO*',
    '',
    '*1. Calza gofrada lycra dama*',
    'Color: Azul Intenso',
    'Talle: 2',
    'Cantidad: 1',
    '',
    '*2. Blusa clásica 50% & niña*',
    'Color: Coral & rosa',
    'Talle: 4',
    'Cantidad: 2',
    '',
    '*Total: 3 unidades*',
    '',
    '¡Gracias!'
  ].join('\n'), 'The final WhatsApp query should preserve the exact formatted Unicode message');
  assert(!message.includes('$'), 'WhatsApp orders must not include monetary prices');
  assert(!/\p{Extended_Pictographic}|\uFFFD/u.test(message), 'WhatsApp text must not contain emoji or replacement characters');

  dom.window.close();
  console.log('cartOrderTests: passed');
})().catch(err => {
  console.error('cartOrderTests: failed');
  console.error(err);
  process.exit(1);
});
