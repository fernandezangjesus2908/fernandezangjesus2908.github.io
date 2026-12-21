import { createServer } from 'vite';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';

const projectRoot = new URL('..', import.meta.url).pathname;
const vite = await createServer({ root: projectRoot, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });

const preference = (await vite.ssrLoadModule('/api/mp/preference.ts')).default;
const status = (await vite.ssrLoadModule('/api/mp/status.ts')).default;
const webhook = (await vite.ssrLoadModule('/api/mp/webhook.ts')).default;
const orders = (await vite.ssrLoadModule('/api/orders.ts')).default;
const health = (await vite.ssrLoadModule('/api/health.ts')).default;
const { encodePattern } = await vite.ssrLoadModule('/src/lib/pattern.ts');
const core = await vite.ssrLoadModule('/api/_lib/core.ts');

function mockRes() {
  const res = {
    statusCode: 200, headers: {}, body: undefined, ended: false,
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; this.ended = true; return this; },
    end(b) { if (b !== undefined) this.body = b; this.ended = true; return this; },
  };
  return res;
}
function mockReq(method, { body, query = {}, headers = {} } = {}) {
  return { method, body, query, headers };
}

const realFetch = globalThis.fetch;
let fetchCalls = [];
let nextMpResponse = { status: 200, body: {} };
globalThis.fetch = async (url, init = {}) => {
  fetchCalls.push({ url: String(url), init });
  if (String(url).startsWith('https://api.mercadopago.com') || String(url).includes('graph.facebook.com') || String(url).includes('webhook.test')) {
    return { ok: nextMpResponse.status < 400, status: nextMpResponse.status, json: async () => nextMpResponse.body };
  }
  if (String(url).includes('wa.me')) return { ok: true, status: 200, json: async () => ({}) };
  return realFetch(url, init);
};

// 1. OPTIONS
{
  const res = mockRes();
  await preference(mockReq('OPTIONS'), res);
  assert.equal(res.statusCode, 204);
  console.log('1. OPTIONS ok, CORS:', res.headers['access-control-allow-origin']);
}
// 2. no token
delete process.env.MP_ACCESS_TOKEN;
{
  const res = mockRes();
  await preference(mockReq('POST', { body: {} }), res);
  assert.equal(res.statusCode, 503);
  assert.equal(res.body.code, 'mp_not_configured');
  console.log('2. no token 503 OK');
}
process.env.MP_ACCESS_TOKEN = 'TEST-token-123';
process.env.PUBLIC_SITE_URL = 'https://tienda.ejemplo.mx';

const codeCustom = encodePattern('cuadrado', [
  { type: 'nacimiento', color: 'marfil', x: 50, y: 52, rot: 0 },
  { type: 'copo', color: 'marfil', x: 37, y: 61, rot: -7 },
]);
// 3. forged prices are ignored
{
  fetchCalls = [];
  nextMpResponse = { status: 201, body: { id: 'pref-1', init_point: 'https://www.mercadopago.com.mx/checkout/v1/redirect?pref_id=pref-1', sandbox_init_point: 'https://sandbox.mercadopago.com.mx/x' } };
  const res = mockRes();
  await preference(mockReq('POST', { body: {
    orderId: 'MD-ABC123',
    items: [
      { id: 'custom-x', kind: 'custom', patternCode: codeCustom, quantity: 1, unit_price: 1, title: 'hack' },
      { id: 'trio-copos', kind: 'product', quantity: 1, unit_price: 1 },
    ],
    customer: { name: 'Cliente Prueba', email: 'prueba@example.com', phone: '+525500000000', delivery: 'despacho', address: 'Calle de Prueba 000, Col. Ejemplo, C.P. 00000', comuna: 'Alcaldía de Prueba', region: 'Ciudad de México' },
    attribution: { source: 'instagram', campaign: 'navidad' },
  } }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.init_point, 'https://www.mercadopago.com.mx/checkout/v1/redirect?pref_id=pref-1');
  assert.equal(res.body.subtotal, 907 + 1075);
  assert.equal(res.body.shipping, 0);
  assert.equal(res.body.total, 1982);
  const sent = JSON.parse(fetchCalls[0].init.body);
  assert.equal(sent.items.length, 2);
  assert.equal(sent.items[0].unit_price, 907);
  assert.equal(sent.items[1].unit_price, 1075);
  assert.equal(sent.external_reference, 'MD-ABC123');
  assert.equal(sent.notification_url, 'https://tienda.ejemplo.mx/api/mp/webhook');
  assert.equal(sent.back_urls.success, 'https://tienda.ejemplo.mx/pago/exito?pedido=MD-ABC123');
  assert.equal(sent.payer.name, 'Cliente');
  assert.equal(sent.payer.surname, 'Prueba');
  assert.equal(sent.metadata.utm_source, 'instagram');
  assert.equal(fetchCalls[0].init.headers.Authorization, 'Bearer TEST-token-123');
  console.log('3. preference server-side pricing OK: total', res.body.total, '| items:', sent.items.map(i => `${i.title} $${i.unit_price}`));
}
// 4. over-capacity custom design rejected
{
  const badCode = encodePattern('redondo', [
    { type: 'peonia', color: 'coral', x: 40, y: 40, rot: 0 },
    { type: 'peonia', color: 'coral', x: 50, y: 50, rot: 0 },
    { type: 'peonia', color: 'coral', x: 60, y: 60, rot: 0 },
    { type: 'copo', color: 'marfil', x: 50, y: 65, rot: 0 },
  ]);
  const res = mockRes();
  await preference(mockReq('POST', { body: { orderId: 'MD-BAD1', items: [{ kind: 'custom', patternCode: badCode, quantity: 1 }], customer: {} } }), res);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.code, 'invalid_items');
  console.log('4. over-capacity pattern rejected:', res.body.message);
}
// 5. shipping rules
{
  fetchCalls = [];
  nextMpResponse = { status: 201, body: { id: 'pref-2', init_point: 'https://mp.test/2' } };
  const res = mockRes();
  await preference(mockReq('POST', { body: { orderId: 'MD-SHIP1', items: [{ id: 'ramo-mandarina', kind: 'product', quantity: 1 }], customer: { name: 'Cliente Prueba', delivery: 'despacho' } } }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.subtotal, 916);
  assert.equal(res.body.shipping, 149);
  assert.equal(res.body.total, 1065);
  const sent = JSON.parse(fetchCalls[0].init.body);
  assert.equal(sent.items.at(-1).id, 'envio-domicilio');
  assert.equal(sent.items.at(-1).unit_price, 149);
  const res2 = mockRes();
  await preference(mockReq('POST', { body: { orderId: 'MD-RET01', items: [{ id: 'ramo-mandarina', kind: 'product', quantity: 1 }], customer: { name: 'Cliente Prueba', delivery: 'retiro' } } }), res2);
  assert.equal(res2.body.shipping, 0);
  assert.equal(res2.body.total, 916);
  console.log('5. shipping rules OK');
}
// 6. status endpoint
{
  fetchCalls = [];
  nextMpResponse = { status: 200, body: { id: 123456789, status: 'approved', status_detail: 'accredited', external_reference: 'MD-ABC123', transaction_amount: 1982, currency_id: 'MXN', payment_method_id: 'visa', date_approved: '2026-12-20T10:00:00.000-03:00', metadata: { order_id: 'MD-ABC123' }, payer: { email: 'x@y.cl' } } };
  const res = mockRes();
  await status(mockReq('GET', { query: { payment_id: '123456789' } }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.payment.status, 'approved');
  assert.equal(res.body.payment.external_reference, 'MD-ABC123');
  const bad = mockRes();
  await status(mockReq('GET', { query: { payment_id: 'abc' } }), bad);
  assert.equal(bad.statusCode, 400);
  console.log('6. status endpoint OK');
}
// 7. webhook signature and notifications
{
  process.env.MP_WEBHOOK_SECRET = 'secreto-webhook';
  process.env.ORDER_WEBHOOK_URL = 'https://webhook.test/orders';
  process.env.WHATSAPP_TOKEN = 'wa-token';
  process.env.WHATSAPP_PHONE_NUMBER_ID = '99999';
  process.env.WHATSAPP_OWNER_NUMBER = '525500000000';
  fetchCalls = [];
  nextMpResponse = { status: 200, body: { id: 555, status: 'approved', external_reference: 'MD-WH01', transaction_amount: 1065, currency_id: 'MXN', payment_method_id: 'visa' } };
  const dataId = '555';
  const ts = '1766200000';
  const reqId = 'req-abc-123';
  const manifest = `id:${dataId};request-id:${reqId};ts:${ts};`;
  const v1 = crypto.createHmac('sha256', 'secreto-webhook').update(manifest).digest('hex');
  const badRes = mockRes();
  await webhook(mockReq('POST', { query: { type: 'payment', 'data.id': dataId }, body: { type: 'payment', data: { id: dataId } }, headers: { 'x-signature': `ts=${ts},v1=deadbeef`, 'x-request-id': reqId } }), badRes);
  assert.equal(badRes.statusCode, 401);
  const res = mockRes();
  await webhook(mockReq('POST', { query: { type: 'payment', 'data.id': dataId }, body: { type: 'payment', data: { id: dataId } }, headers: { 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': reqId } }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.status, 'approved');
  const urls = fetchCalls.map((c) => c.url);
  assert.ok(urls.some((u) => u.includes('api.mercadopago.com/v1/payments/555')));
  assert.ok(urls.some((u) => u.includes('webhook.test/orders')));
  assert.ok(urls.some((u) => u.includes('graph.facebook.com/v21.0/99999/messages')));
  const waCall = fetchCalls.find((c) => c.url.includes('graph.facebook.com'));
  const waBody = JSON.parse(waCall.init.body);
  assert.equal(waBody.to, '525500000000');
  assert.ok(waBody.text.body.includes('MD-WH01'));
  console.log('7. webhook signature + notifications OK');
}
// 8. orders + health
{
  fetchCalls = [];
  nextMpResponse = { status: 200, body: {} };
  const res = mockRes();
  await orders(mockReq('POST', { body: { order: { id: 'MD-WH01', channel: 'whatsapp', status: 'whatsapp', items: [{ id: 'x', name: 'Diseño', price: 907, qty: 1, kind: 'custom' }], total: 907, customer: { name: 'Cliente Prueba', phone: '+525500000000', delivery: 'retiro' } } } }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.forwarded, true);
  const hres = mockRes();
  await health(mockReq('GET'), hres);
  assert.equal(hres.body.integrations.mercadoPago, true);
  assert.equal(hres.body.integrations.whatsappCloud, true);
  console.log('8. orders + health OK:', JSON.stringify(hres.body.integrations));
}

globalThis.fetch = realFetch;
await vite.close();
console.log('ALL API TESTS PASSED');
