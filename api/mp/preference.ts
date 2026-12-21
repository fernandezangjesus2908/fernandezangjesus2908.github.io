import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  allowOptions,
  computeShipping,
  currency,
  getBody,
  getSiteUrl,
  mpErrorMessage,
  mpFetch,
  mpToken,
  priceItems,
  sanitizeText,
  type MpOrder,
  type PreferencePayload,
} from '../_lib/core.js';

/**
 * Crea el pago de Checkout Pro usando la nueva API de Orders de Mercado Pago
 * (POST /v1/orders). La API de Preferences quedó como legacy y será descontinuada.
 * Se conserva la ruta /api/mp/preference para no romper el frontend ni integraciones existentes.
 */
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
  const orderId = /^MD-[A-Z0-9]{4,12}$/.test(String(body.orderId || ''))
    ? String(body.orderId)
    : `MD-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const site = getSiteUrl(req);
  const cur = currency();
  const fullName = sanitizeText(customer.name, 120);
  const email = sanitizeText(customer.email, 160);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  // La API de Orders exige strings con dos decimales y que la suma de ítems = total_amount.
  const orderItems: Array<Record<string, unknown>> = priced.lines.map((line) => ({
    external_code: line.id.slice(0, 64),
    title: line.title,
    description: line.kind === 'custom' ? 'Diseño personalizado según el patrón elegido en el sitio.' : 'Vela artesanal Maison Dao.',
    category_id: 'home_decor',
    quantity: line.quantity,
    unit_price: line.unit_price.toFixed(2),
  }));
  if (shipping > 0) {
    orderItems.push({
      external_code: 'envio-domicilio',
      title: 'Envío a domicilio',
      description: 'Despacho protegido a la dirección indicada en el pedido.',
      category_id: 'home_decor',
      quantity: 1,
      unit_price: shipping.toFixed(2),
    });
  }
  const total = priced.subtotal + shipping;
  const totalAmount = orderItems
    .reduce((sum, item) => sum + Number(item.unit_price) * Number(item.quantity), 0)
    .toFixed(2);

  const orderPayload: Record<string, unknown> = {
    type: 'online',
    processing_mode: 'manual',
    capture_mode: 'automatic_async',
    total_amount: totalAmount,
    external_reference: orderId,
    description: `Pedido Maison Dao ${orderId}`,
    items: orderItems,
    config: {
      statement_descriptor: 'MAISON DAO',
      online: {
        success_url: `${site}/pago/exito?pedido=${encodeURIComponent(orderId)}`,
        failure_url: `${site}/pago/error?pedido=${encodeURIComponent(orderId)}`,
        pending_url: `${site}/pago/pendiente?pedido=${encodeURIComponent(orderId)}`,
        auto_return: 'approved',
      },
      payment_method: {
        max_installments: 6,
      },
    },
  };

  // En Orders API, si se envía "payer" el email es obligatorio. Solo lo incluimos si la persona lo dio.
  if (emailValid) {
    const { name, surname } = splitName(fullName);
    orderPayload.payer = {
      email,
      ...(fullName ? { first_name: name, ...(surname ? { last_name: surname } : {}) } : {}),
    };
  }

  const idempotencyKey = `md-${orderId}-${crypto
    .createHash('sha1')
    .update(JSON.stringify(orderItems))
    .digest('hex')
    .slice(0, 16)}`;

  try {
    const result = await mpFetch<MpOrder>('/v1/orders', {
      method: 'POST',
      headers: {
        'X-Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(orderPayload),
    });

    const checkoutUrl = result.data?.checkout_url;
    if (!result.ok || !result.data?.id || !checkoutUrl) {
      res.status(502).json({
        ok: false,
        code: 'mp_error',
        message: mpErrorMessage(result.data, 'Mercado Pago no pudo crear la orden de pago.'),
      });
      return;
    }

    res.status(200).json({
      ok: true,
      api: 'orders',
      orderId,
      mp_order_id: result.data.id,
      checkout_url: checkoutUrl,
      // "init_point" se mantiene por compatibilidad con el frontend actual.
      init_point: checkoutUrl,
      subtotal: priced.subtotal,
      shipping,
      total,
      currency: cur,
    });
  } catch (error) {
    res.status(502).json({
      ok: false,
      code: 'mp_unreachable',
      message: error instanceof Error ? error.message : 'No se pudo contactar a Mercado Pago.',
    });
  }
}
