import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  allowOptions,
  mpErrorMessage,
  mpFetch,
  mpToken,
  normalizeOrder,
  type MpOrder,
  type MpPayment,
} from '../_lib/core.js';

const ORDER_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const PAYMENT_ID_RE = /^\d{1,20}$/;

async function lookupOrder(orderId: string) {
  return mpFetch<MpOrder>(`/v1/orders/${encodeURIComponent(orderId)}`);
}

/**
 * Consulta el estado real de un pago en Mercado Pago.
 * - API de Orders (recomendada): ?order_id=ORD...  (también acepta payment_id alfanumérico por compatibilidad)
 * - API de Payments (legacy): ?payment_id=123456789
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (allowOptions(req, res, 'GET')) return;
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, code: 'method_not_allowed', message: 'Usa GET.' });
    return;
  }
  if (!mpToken()) {
    res.status(503).json({
      ok: false,
      code: 'mp_not_configured',
      message: 'Mercado Pago aún no está conectado.',
    });
    return;
  }

  const orderId = String(req.query.order_id || '').trim();
  const paymentRaw = String(req.query.payment_id || req.query.collection_id || '').trim();

  // Órdenes de la nueva API (orders_v2).
  if (orderId || (paymentRaw && !PAYMENT_ID_RE.test(paymentRaw))) {
    const id = orderId || paymentRaw;
    if (!ORDER_ID_RE.test(id)) {
      res.status(400).json({ ok: false, code: 'invalid_order_id', message: 'El identificador de la orden es inválido.' });
      return;
    }
    try {
      const result = await lookupOrder(id);
      if (!result.ok || !result.data?.id) {
        res.status(result.status === 404 ? 404 : 502).json({
          ok: false,
          code: 'mp_lookup_failed',
          message: mpErrorMessage(result.data, 'No se encontró la orden en Mercado Pago.'),
        });
        return;
      }
      const order = result.data;
      const payment = normalizeOrder(order);
      res.status(200).json({
        ok: true,
        api: 'orders',
        payment,
        order: {
          id: order.id,
          status: order.status,
          status_detail: order.status_detail,
          total_amount: order.total_amount,
          total_paid_amount: order.total_paid_amount,
          currency: order.currency,
        },
      });
    } catch (error) {
      res.status(502).json({
        ok: false,
        code: 'mp_unreachable',
        message: error instanceof Error ? error.message : 'No se pudo consultar la orden.',
      });
    }
    return;
  }

  // API de Payments (legacy), se mantiene por compatibilidad.
  if (!PAYMENT_ID_RE.test(paymentRaw)) {
    res.status(400).json({ ok: false, code: 'invalid_payment_id', message: 'Falta o es inválido el pago a consultar.' });
    return;
  }
  try {
    const result = await mpFetch<MpPayment & { message?: string; error?: string }>(`/v1/payments/${paymentRaw}`);
    if (!result.ok || !result.data?.id) {
      res.status(result.status === 404 ? 404 : 502).json({
        ok: false,
        code: 'mp_lookup_failed',
        message: mpErrorMessage(result.data, 'No se encontró el pago en Mercado Pago.'),
      });
      return;
    }
    const payment = result.data;
    res.status(200).json({
      ok: true,
      api: 'payments',
      payment: {
        id: payment.id,
        status: payment.status,
        status_detail: payment.status_detail,
        external_reference: payment.external_reference,
        transaction_amount: payment.transaction_amount,
        currency_id: payment.currency_id,
        payment_method_id: payment.payment_method_id,
        date_approved: payment.date_approved,
        metadata: payment.metadata,
      },
    });
  } catch (error) {
    res.status(502).json({
      ok: false,
      code: 'mp_unreachable',
      message: error instanceof Error ? error.message : 'No se pudo consultar el pago.',
    });
  }
}
