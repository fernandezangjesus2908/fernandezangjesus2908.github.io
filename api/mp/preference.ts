import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  allowOptions,
  computeShipping,
  currency,
  getBody,
  getSiteUrl,
  mpFetch,
  mpToken,
  priceItems,
  sanitizeText,
  type PreferencePayload,
} from '../_lib/core.js';

interface MpPreferenceResponse {
  id?: string;
  init_point?: string;
  sandbox_init_point?: string;
  message?: string;
  error?: string;
}

function splitName(full: string): { name: string; surname?: string } {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { name: 'Cliente' };
  if (parts.length === 1) return { name: parts[0] };
  return { name: parts.slice(0, -1).join(' '), surname: parts[parts.length - 1] };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (allowOptions(req, res, 'POST')) return;
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, code: 'method_not_allowed', message: 'Usa POST.' });
    return;
  }

  const token = mpToken();
  if (!token) {
    res.status(503).json({
      ok: false,
      code: 'mp_not_configured',
      message: 'Mercado Pago aún no está conectado. Configura MP_ACCESS_TOKEN en Vercel y vuelve a desplegar.',
    });
    return;
  }

  const body = getBody(req) as PreferencePayload;
  const priced = priceItems(body.items);
  if (!priced.ok) {
    res.status(400).json({ ok: false, code: 'invalid_items', message: priced.error });
    return;
  }

  const customer = body.customer || {};
  const delivery = customer.delivery === 'retiro' ? 'retiro' : 'despacho';
  const shipping = computeShipping(priced.subtotal, delivery);
  const total = priced.subtotal + shipping;
  const orderId = /^MD-[A-Z0-9]{4,12}$/.test(String(body.orderId || ''))
    ? String(body.orderId)
    : `MD-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const site = getSiteUrl(req);
  const cur = currency();
  const fullName = sanitizeText(customer.name, 120);
  const email = sanitizeText(customer.email, 160);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const { name, surname } = splitName(fullName);

  const mpItems = priced.lines.map((line) => ({
    id: line.id,
    title: line.title,
    description: line.kind === 'custom' ? 'Diseño personalizado según el patrón elegido en el sitio.' : 'Vela artesanal Maison Dao.',
    category_id: 'home_decor',
    quantity: line.quantity,
    currency_id: cur,
    unit_price: line.unit_price,
  }));
  if (shipping > 0) {
    mpItems.push({
      id: 'envio-domicilio',
      title: 'Envío a domicilio',
      description: 'Despacho protegido a la dirección indicada en el pedido.',
      category_id: 'home_decor',
      quantity: 1,
      currency_id: cur,
      unit_price: shipping,
    });
  }

  const attr = body.attribution || {};
  const metadata: Record<string, string> = {
    order_id: orderId,
    channel: 'web',
    delivery,
    items_summary: priced.lines.map((l) => `${l.quantity}x ${l.title}`).join(' | ').slice(0, 480),
  };
  if (customer.phone) metadata.payer_phone = sanitizeText(customer.phone, 40);
  if (customer.delivery === 'despacho') {
    metadata.shipping_address = sanitizeText(`${customer.address || ''}, ${customer.comuna || ''}, ${customer.region || ''}`, 480);
  }
  if (attr.source) metadata.utm_source = sanitizeText(attr.source, 120);
  if (attr.medium) metadata.utm_medium = sanitizeText(attr.medium, 120);
  if (attr.campaign) metadata.utm_campaign = sanitizeText(attr.campaign, 120);
  if (attr.gclid) metadata.gclid = sanitizeText(attr.gclid, 200);
  if (attr.fbclid) metadata.fbclid = sanitizeText(attr.fbclid, 200);

  const preference: Record<string, unknown> = {
    items: mpItems,
    external_reference: orderId,
    statement_descriptor: 'MAISON DAO',
    metadata,
    back_urls: {
      success: `${site}/pago/exito?pedido=${encodeURIComponent(orderId)}`,
      pending: `${site}/pago/pendiente?pedido=${encodeURIComponent(orderId)}`,
      failure: `${site}/pago/error?pedido=${encodeURIComponent(orderId)}`,
    },
    auto_return: 'approved',
    notification_url: `${site}/api/mp/webhook`,
    payment_methods: {
      installments: 6,
    },
  };

  if (fullName || emailValid) {
    preference.payer = {
      ...(fullName ? { name, ...(surname ? { surname } : {}) } : {}),
      ...(emailValid ? { email } : {}),
    };
  }

  try {
    const result = await mpFetch<MpPreferenceResponse>('/checkout/preferences', {
      method: 'POST',
      headers: {
        'X-Idempotency-Key': `${orderId}-${crypto.createHash('sha1').update(JSON.stringify(mpItems)).digest('hex').slice(0, 12)}`,
      },
      body: JSON.stringify(preference),
    });
    if (!result.ok || !result.data?.init_point) {
      res.status(502).json({
        ok: false,
        code: 'mp_error',
        message: result.data?.message || result.data?.error || 'Mercado Pago no pudo crear la preferencia de pago.',
      });
      return;
    }
    res.status(200).json({
      ok: true,
      preferenceId: result.data.id,
      init_point: result.data.init_point,
      sandbox_init_point: result.data.sandbox_init_point,
      subtotal: priced.subtotal,
      shipping,
      total,
      currency: cur,
      orderId,
    });
  } catch (error) {
    res.status(502).json({
      ok: false,
      code: 'mp_unreachable',
      message: error instanceof Error ? error.message : 'No se pudo contactar a Mercado Pago.',
    });
  }
}
