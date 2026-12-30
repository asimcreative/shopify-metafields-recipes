// Renders snippets with LiquidJS, so their logic is tested and not only their
// syntax. LiquidJS is not Shopify: Shopify-only filters such as `money` are
// stubbed below, and "now" is fixed with the store time zone set to UTC.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Liquid } from 'liquidjs';

const root = new URL('..', import.meta.url);

const engine = new Liquid({ timezoneOffset: 0 });
engine.registerFilter('money', (cents) => `Rs. ${(Number(cents) / 100).toFixed(2)}`);

async function render(snippet, scope, now) {
  const source = await readFile(new URL(`snippets/${snippet}.liquid`, root), 'utf8');
  const realNow = Date.now;
  if (now) Date.now = () => Date.parse(now);
  try {
    return (await engine.parseAndRender(source, scope)).replace(/<style>[\s\S]*<\/style>/, '');
  } finally {
    Date.now = realNow;
  }
}

const text = (html) => html.replace(/<[^>]+>/g, '').replace(/&ndash;/g, '-').replace(/\s+/g, ' ').trim();
const metafield = (value) => ({ value });

const shopWithCutoff = (hour) => ({ metafields: { custom: { dispatch_cutoff_hour: metafield(hour) } } });
const plainProduct = { title: 'Lawn suit', metafields: { custom: {} } };

async function estimate(now, { product = plainProduct, cutoff = 14, ...args } = {}) {
  return text(await render('mfr-delivery-estimate', { product, shop: shopWithCutoff(cutoff), ...args }, now));
}

test('delivery estimate: 2 to 5 working days, Sundays skipped', async () => {
  // Wednesday 16 Dec 2026 before the 14:00 cut-off: Thu, Fri, then Sat, Mon, Tue.
  assert.equal(await estimate('2026-12-16T10:00:00Z'), 'Estimated delivery: Fri, 18 Dec - Tue, 22 Dec');
});

test('delivery estimate: an order after the cut-off counts from the next day', async () => {
  assert.equal(await estimate('2026-12-16T15:00:00Z'), 'Estimated delivery: Sat, 19 Dec - Wed, 23 Dec');
});

test('delivery estimate: a Sunday order before the cut-off counts from Monday, like one after it', async () => {
  const morning = await estimate('2026-12-20T09:00:00Z');
  assert.equal(morning, 'Estimated delivery: Wed, 23 Dec - Sat, 26 Dec');
  assert.equal(await estimate('2026-12-20T18:00:00Z'), morning);
});

test('delivery estimate: Sundays count when skip_sundays is false', async () => {
  assert.equal(await estimate('2026-12-16T10:00:00Z', { skip_sundays: false }), 'Estimated delivery: Fri, 18 Dec - Mon, 21 Dec');
});

test('delivery estimate: product metafields win over the defaults, one date when min equals max', async () => {
  const product = { metafields: { custom: { delivery_min_days: metafield(1), delivery_max_days: metafield(1) } } };
  const html = await render('mfr-delivery-estimate', { product, shop: shopWithCutoff(14) }, '2026-12-16T10:00:00Z');
  assert.equal(text(html), 'Estimated delivery: Thu, 17 Dec');
  assert.match(html, /<time datetime="2026-12-17">/);
});

const codShop = { metafields: { custom: { cod_fee: metafield(100), cod_max_order: metafield(50000) } } };
const product = (title, codAvailable) => ({ title, metafields: { custom: codAvailable === undefined ? {} : { cod_available: metafield(codAvailable) } } });
const cart = (items, total) => ({ items: items.map((p) => ({ product: p })), item_count: items.length, total_price: total });

test('COD note on a product page shows the fee and the order limit', async () => {
  const html = await render('mfr-cod-note', { shop: codShop, product: product('Lawn suit') });
  assert.equal(text(html), 'Cash on delivery availableRs. 100.00 COD fee, orders up to Rs. 50000.00');
});

test('COD note on a prepaid-only product', async () => {
  assert.equal(text(await render('mfr-cod-note', { shop: codShop, product: product('Gift card', false) })), 'Online payment only for this item.');
});

test('COD note in the cart names prepaid-only items once, titles with a pipe kept whole', async () => {
  const kurta = product('Kurta | Navy', false);
  const html = await render('mfr-cod-note', { shop: codShop, context: 'cart', cart: cart([kurta, product('Dupatta'), kurta], 500000) });
  assert.equal(
    text(html),
    'Cash on delivery is not available for: Kurta | Navy. Please pay online for this order, or remove these items to pay on delivery.'
  );
});

test('COD note in the cart warns when the total is over the limit', async () => {
  const html = await render('mfr-cod-note', { shop: codShop, context: 'cart', cart: cart([product('Bridal lehenga')], 6000000) });
  assert.equal(
    text(html),
    'Cash on delivery is available for orders up to Rs. 50000.00. Your total is Rs. 60000.00, so please pay online.'
  );
});

test('COD note says nothing when the store switches COD off', async () => {
  const shop = { metafields: { custom: { cod_enabled: metafield(false) } } };
  assert.equal(text(await render('mfr-cod-note', { shop, product: product('Lawn suit') })), '');
});

// Sections also carry Shopify-only tags, which hold no logic and are removed.
async function renderRelated(picked, { hideSoldOut = true } = {}) {
  const sectionEngine = new Liquid({ root: [fileURLToPath(new URL('snippets/', root))], extname: '.liquid' });
  const source = (await readFile(new URL('sections/mfr-related-products.liquid', root), 'utf8')).replace(
    /\{%-?\s*(style|stylesheet|javascript|schema)\s*-?%\}[\s\S]*?\{%-?\s*end\1\s*-?%\}/g,
    ''
  );
  return sectionEngine.parseAndRender(source, {
    product: { id: 1, metafields: { custom: { related_products: metafield(picked) } } },
    recommendations: { 'performed?': false },
    routes: { product_recommendations_url: '/recommendations/products' },
    section: { id: 's1', settings: { limit: 4, hide_sold_out: hideSoldOut, intent: 'related' } },
  });
}

const soldOut = { id: 2, title: 'Sold out kurta', available: false };
const inStock = { id: 3, title: 'Cotton dupatta', available: true };

test('related products: a pick that can be shown is rendered, with no recommendations request', async () => {
  const html = await renderRelated([soldOut, inStock]);
  assert.match(html, /Cotton dupatta/);
  assert.doesNotMatch(html, /Sold out kurta/);
  assert.doesNotMatch(html, /data-url/);
});

test('related products: falls back to recommendations when no pick can be shown', async () => {
  for (const picked of [[soldOut], [{ id: 1, title: 'This product', available: true }]]) {
    assert.match(await renderRelated(picked), /data-url="\/recommendations\/products\?section_id=s1&product_id=1/);
  }
  assert.match(await renderRelated([soldOut], { hideSoldOut: false }), /Sold out kurta/);
});
