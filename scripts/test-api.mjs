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
// 3. Orders API: forged prices are ignored and payload matches POST /v1/orders
{
  fetchCalls = [];
  nextMpResponse = {
    status: 201,
    body: {
      id: 'ORD01TEST0000000000000000000001',
      status: 'created',
      total_amount: '1982.00',
      checkout_url: 'https://www.mercadopago.com.mx/checkout/v1/redirect?order_id=ORD01TEST0000000000000000000001',
    },
  };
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
  assert.equal(res.body.api, 'orders');
  assert.equal(res.body.mp_order_id, 'ORD01TEST0000000000000000000001');
  assert.equal(res.body.checkout_url, 'https://www.mercadopago.com.mx/checkout/v1/redirect?order_id=ORD01TEST0000000000000000000001');
  assert.equal(res.body.init_point, res.body.checkout_url);
  assert.equal(res.body.subtotal, 907 + 1075);
  assert.equal(res.body.shipping, 0);
  assert.equal(res.body.total, 1982);
  assert.equal(fetchCalls[0].url, 'https://api.mercadopago.com/v1/orders');
  assert.equal(fetchCalls[0].init.method, 'POST');
  assert.equal(fetchCalls[0].init.headers.Authorization, 'Bearer TEST-token-123');
  assert.ok(fetchCalls[0].init.headers['X-Idempotency-Key'].startsWith('md-MD-ABC123-'));
  const sent = JSON.parse(fetchCalls[0].init.body);
  assert.equal(sent.type, 'online');
  assert.equal(sent.processing_mode, 'manual');
  assert.equal(sent.capture_mode, 'automatic_async');
  assert.equal(sent.total_amount, '1982.00');
  assert.equal(sent.external_reference, 'MD-ABC123');
  assert.equal(sent.items.length, 2);
  assert.equal(sent.items[0].unit_price, '907.00');
  assert.equal(sent.items[1].unit_price, '1075.00');
  assert.equal(sent.config.online.success_url, 'https://tienda.ejemplo.mx/pago/exito?pedido=MD-ABC123');
  assert.equal(sent.config.online.failure_url, 'https://tienda.ejemplo.mx/pago/error?pedido=MD-ABC123');
  assert.equal(sent.config.online.pending_url, 'https://tienda.ejemplo.mx/pago/pendiente?pedido=MD-ABC123');
  assert.equal(sent.config.online.auto_return, 'approved');
  assert.equal(sent.config.payment_method.max_installments, 6);
  assert.equal(sent.config.statement_descriptor, 'MAISON DAO');
  assert.equal(sent.payer.email, 'prueba@example.com');
  assert.equal(sent.payer.first_name, 'Cliente');
  assert.equal(sent.payer.last_name, 'Prueba');
  assert.equal(sent.notification_url, undefined);
  console.log('3. Orders API create OK: total', res.body.total, '| items:', sent.items.map(i => `${i.title} $${i.unit_price}`));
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
// 5. shipping rules and payer omitted when there is no email
{
  fetchCalls = [];
  nextMpResponse = { status: 201, body: { id: 'ORD01SHIP0000000000000000000001', checkout_url: 'https://mp.test/order-2' } };
  const res = mockRes();
  await preference(mockReq('POST', { body: { orderId: 'MD-SHIP1', items: [{ id: 'ramo-mandarina', kind: 'product', quantity: 1 }], customer: { name: 'Cliente Prueba', delivery: 'despacho' } } }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.subtotal, 916);
  assert.equal(res.body.shipping, 149);
  assert.equal(res.body.total, 1065);
  const sent = JSON.parse(fetchCalls[0].init.body);
  assert.equal(sent.items.at(-1).external_code, 'envio-domicilio');
  assert.equal(sent.items.at(-1).unit_price, '149.00');
  assert.equal(sent.total_amount, '1065.00');
  assert.equal(sent.payer, undefined);
  const res2 = mockRes();
  await preference(mockReq('POST', { body: { orderId: 'MD-RET01', items: [{ id: 'ramo-mandarina', kind: 'product', quantity: 1 }], customer: { name: 'Cliente Prueba', delivery: 'retiro' } } }), res2);
  assert.equal(res2.body.shipping, 0);
  assert.equal(res2.body.total, 916);
  console.log('5. shipping rules + payer opcional OK');
}
// 6. status endpoint: Orders API + legacy Payments API
{
  fetchCalls = [];
  nextMpResponse = {
    status: 200,
    body: {
      id: 'ORD-ABC123',
      status: 'processed',
      status_detail: 'accredited',
      external_reference: 'MD-ABC123',
      total_amount: '1982.00',
      total_paid_amount: '1982.00',
      currency: 'MXN',
      transactions: {
        payments: [
          { id: 'PAY01TEST', status: 'processed', status_detail: 'accredited', amount: '1982.00', paid_amount: '1982.00', payment_method: { id: 'visa', type: 'credit_card', installments: 1 }, reference: { id: '183961436800' } },
        ],
      },
    },
  };
  const res = mockRes();
  await status(mockReq('GET', { query: { order_id: 'ORD-ABC123' } }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.api, 'orders');
  assert.equal(res.body.payment.status, 'approved');
  assert.equal(res.body.payment.external_reference, 'MD-ABC123');
  assert.equal(res.body.payment.transaction_amount, 1982);
  assert.equal(res.body.payment.payment_method_id, 'visa');
  assert.equal(res.body.payment.metadata.transaction_id, '183961436800');
  assert.equal(fetchCalls[0].url, 'https://api.mercadopago.com/v1/orders/ORD-ABC123');

  // Order failed -> rejected
  fetchCalls = [];
  nextMpResponse = { status: 200, body: { id: 'ORD-FAIL1', status: 'failed', status_detail: 'rejected_by_issuer', external_reference: 'MD-FAIL1', total_amount: '916.00', currency: 'MXN' } };
  const failed = mockRes();
  await status(mockReq('GET', { query: { order_id: 'ORD-FAIL1' } }), failed);
  assert.equal(failed.body.payment.status, 'rejected');
  assert.equal(failed.body.payment.status_detail, 'rejected_by_issuer');

  // Pending order
  nextMpResponse = { status: 200, body: { id: 'ORD-PEND1', status: 'processing', status_detail: 'in_process', external_reference: 'MD-PEND1', total_amount: '916.00', currency: 'MXN' } };
  const pending = mockRes();
  await status(mockReq('GET', { query: { order_id: 'ORD-PEND1' } }), pending);
  assert.equal(pending.body.payment.status, 'pending');

  // invalid order id
  const bad = mockRes();
  await status(mockReq('GET', { query: { order_id: 'bad id!' } }), bad);
  assert.equal(bad.statusCode, 400);

  // Legacy numeric payment id still works
  fetchCalls = [];
  nextMpResponse = { status: 200, body: { id: 123456789, status: 'approved', status_detail: 'accredited', external_reference: 'MD-OLD1', transaction_amount: 916, currency_id: 'MXN', payment_method_id: 'visa', date_approved: '2026-12-20T10:00:00.000-06:00', metadata: { order_id: 'MD-OLD1' } } };
  const legacy = mockRes();
  await status(mockReq('GET', { query: { payment_id: '123456789' } }), legacy);
  assert.equal(legacy.statusCode, 200);
  assert.equal(legacy.body.api, 'payments');
  assert.equal(legacy.body.payment.status, 'approved');
  assert.equal(fetchCalls[0].url, 'https://api.mercadopago.com/v1/payments/123456789');
  console.log('6. status endpoint OK (orders + legacy payments)');
}
// 7. webhook signature and notifications (Order event + legacy payment event)
{
  process.env.MP_WEBHOOK_SECRET = 'secreto-webhook';
  process.env.ORDER_WEBHOOK_URL = 'https://webhook.test/orders';
  process.env.WHATSAPP_TOKEN = 'wa-token';
  process.env.WHATSAPP_PHONE_NUMBER_ID = '99999';
  process.env.WHATSAPP_OWNER_NUMBER = '525500000000';
  const ts = '1766200000';
  const reqId = 'req-abc-123';
  const sign = (dataId) => {
    const normalized = /^[a-zA-Z0-9]+$/.test(dataId) ? dataId.toLowerCase() : dataId;
    const manifest = `id:${normalized};request-id:${reqId};ts:${ts};`;
    return `ts=${ts},v1=${crypto.createHmac('sha256', 'secreto-webhook').update(manifest).digest('hex')}`;
  };

  // 7a. Order event (Orders API)
  fetchCalls = [];
  nextMpResponse = {
    status: 200,
    body: {
      id: 'ORD01JYH1Z1YJN4HZ8J3Q0RB3YP6D',
      status: 'processed',
      status_detail: 'accredited',
      external_reference: 'MD-WH02',
      total_amount: '1065.00',
      total_paid_amount: '1065.00',
      currency: 'MXN',
      capture_mode: 'automatic_async',
      transactions: { payments: [{ id: 'PAY01', status: 'processed', status_detail: 'accredited', amount: '1065.00', paid_amount: '1065.00', payment_method: { id: 'master', type: 'credit_card', installments: 1 }, reference: { id: '183961436800' } }] },
    },
  };
  const orderId = 'ORD01JYH1Z1YJN4HZ8J3Q0RB3YP6D';
  const badOrderRes = mockRes();
  await webhook(mockReq('POST', { query: { type: 'order', 'data.id': orderId }, body: { type: 'order', data: { id: orderId } }, headers: { 'x-signature': `ts=${ts},v1=deadbeef`, 'x-request-id': reqId } }), badOrderRes);
  assert.equal(badOrderRes.statusCode, 401);
  const orderRes = mockRes();
  await webhook(mockReq('POST', { query: { type: 'order', 'data.id': orderId }, body: { action: 'order.processed', type: 'order', data: { id: orderId } }, headers: { 'x-signature': sign(orderId), 'x-request-id': reqId } }), orderRes);
  assert.equal(orderRes.statusCode, 200);
  assert.equal(orderRes.body.ok, true);
  assert.equal(orderRes.body.api, 'orders');
  assert.equal(orderRes.body.status, 'approved');
  assert.equal(orderRes.body.order_status, 'processed');
  const orderUrls = fetchCalls.map((c) => c.url);
  assert.ok(orderUrls.some((u) => u.includes(`api.mercadopago.com/v1/orders/${orderId}`)));
  assert.ok(orderUrls.some((u) => u.includes('webhook.test/orders')));
  assert.ok(orderUrls.some((u) => u.includes('graph.facebook.com/v21.0/99999/messages')));
  const forwarded = fetchCalls.filter((c) => c.url.includes('webhook.test/orders')).map((c) => JSON.parse(c.init.body));
  assert.deepEqual(forwarded.map((f) => f.event), ['payment.updated', 'payment.approved']);
  assert.equal(forwarded[1].order.id, orderId);
  assert.equal(forwarded[1].payment.status, 'approved');
  assert.equal(forwarded[1].metadata.order_id, 'MD-WH02');
  const orderWa = JSON.parse(fetchCalls.find((c) => c.url.includes('graph.facebook.com')).init.body);
  assert.equal(orderWa.to, '525500000000');
  assert.ok(orderWa.text.body.includes('MD-WH02'));
  assert.ok(orderWa.text.body.includes('$1,065.00'));

  // 7b. Legacy payment event still supported
  fetchCalls = [];
  nextMpResponse = { status: 200, body: { id: 555, status: 'approved', external_reference: 'MD-WH01', transaction_amount: 1065, currency_id: 'MXN', payment_method_id: 'visa' } };
  const paymentRes = mockRes();
  await webhook(mockReq('POST', { query: { type: 'payment', 'data.id': '555' }, body: { type: 'payment', data: { id: '555' } }, headers: { 'x-signature': sign('555'), 'x-request-id': reqId } }), paymentRes);
  assert.equal(paymentRes.statusCode, 200);
  assert.equal(paymentRes.body.ok, true);
  assert.equal(paymentRes.body.api, 'payments');
  assert.equal(paymentRes.body.status, 'approved');
  assert.ok(fetchCalls.some((c) => c.url.includes('api.mercadopago.com/v1/payments/555')));
  console.log('7. webhook signature + notifications OK (order + legacy payment)');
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
