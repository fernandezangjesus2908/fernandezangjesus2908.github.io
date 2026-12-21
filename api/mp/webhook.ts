import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  formatMoney,
  forwardOrderWebhook,
  getBody,
  mpErrorMessage,
  mpFetch,
  mpToken,
  normalizeOrder,
  notifyEnv,
  sendWhatsAppText,
  verifyMpSignature,
  type MpOrder,
  type MpPayment,
} from '../_lib/core.js';

const ORDER_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

function buildApprovedMessage(orderRef: string, amount: number, currencyId: string, method: string, transactionId: string): string {
  return [
    '💰 Nuevo pago aprobado en Maison Dao',
    `Pedido: ${orderRef}`,
    `Monto: ${formatMoney(amount)} ${currencyId}`.trim(),
    `Medio: ${method || 'Mercado Pago'}`,
    `Operación: ${transactionId}`,
    '',
    'Revisa el detalle y el patrón del pedido en tu panel o correo.',
  ].join('\n');
}

/**
 * Webhook de Mercado Pago.
 * - API de Orders (recomendada): evento "Order (Mercado Pago)" / topic "order".
 *   1. Verifica x-signature (HMAC SHA-256).
 *   2. Consulta la orden real en GET /v1/orders/{id}.
 *   3. Si está aprobada (status processed), avisa por ORDER_WEBHOOK_URL y/o WhatsApp Cloud API.
 * - API de Payments (legacy): evento "Pagos" / topic "payment". Se mantiene compatibilidad.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    res.status(200).json({ ok: true, service: 'maison-dao-mp-webhook', api: 'orders' });
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, code: 'method_not_allowed' });
    return;
  }
  if (!mpToken()) {
    res.status(503).json({ ok: false, code: 'mp_not_configured' });
    return;
  }
  if (!(process.env.MP_WEBHOOK_SECRET || '').trim()) {
    res.status(503).json({ ok: false, code: 'webhook_secret_not_configured', message: 'Configura MP_WEBHOOK_SECRET.' });
    return;
  }

  const body = getBody(req);
  const query = req.query || {};
  const type = String(query.type || query.topic || body.type || '').toLowerCase();
  const dataObj = (body.data && typeof body.data === 'object' ? body.data : {}) as Record<string, unknown>;
  const dataId = String((query['data.id'] as string) || dataObj.id || '').trim();

  const isOrderEvent = type === 'order' || type === 'orders' || type === 'orders_v2';
  const isPaymentEvent = type === 'payment';

  if ((!isOrderEvent && !isPaymentEvent) || !dataId) {
    res.status(200).json({ ok: true, received: true, ignored: true });
    return;
  }
  if (!verifyMpSignature(req, dataId)) {
    res.status(401).json({ ok: false, code: 'invalid_signature' });
    return;
  }

  /* ---------- API de Orders (orders_v2) ---------- */
  if (isOrderEvent) {
    if (!ORDER_ID_RE.test(dataId)) {
      res.status(400).json({ ok: false, code: 'invalid_order_id' });
      return;
    }
    try {
      const result = await mpFetch<MpOrder>(`/v1/orders/${encodeURIComponent(dataId)}`);
      if (!result.ok || !result.data?.id) {
        res.status(502).json({
          ok: false,
          code: 'mp_lookup_failed',
          message: mpErrorMessage(result.data, 'No se pudo consultar la orden en Mercado Pago.'),
        });
        return;
      }
      const order = result.data;
      const payment = normalizeOrder(order);
      const env = notifyEnv();
      const orderRef = String(order.external_reference || payment.metadata?.order_id || 'sin referencia');
      const amount = Number(payment.transaction_amount || 0);
      const method = String(payment.payment_method_id || 'mercadopago');
      const transactionId = String(payment.metadata?.transaction_id || order.id);

      const basePayload = {
        payment,
        order: {
          id: order.id,
          status: order.status,
          status_detail: order.status_detail,
          external_reference: order.external_reference,
          total_amount: order.total_amount,
          total_paid_amount: order.total_paid_amount,
          currency: order.currency,
          capture_mode: order.capture_mode,
          payment_method_id: method,
        },
        metadata: payment.metadata || {},
      };

      if (env.orderWebhookUrl) {
        await forwardOrderWebhook('payment.updated', basePayload);
      }

      if (payment.status === 'approved') {
        const message = buildApprovedMessage(orderRef, amount, String(order.currency || payment.currency_id || ''), method, transactionId);
        await sendWhatsAppText(message);
        if (env.orderWebhookUrl) {
          await forwardOrderWebhook('payment.approved', { ...basePayload, message });
        }
      }

      res.status(200).json({
        ok: true,
        received: true,
        api: 'orders',
        status: payment.status,
        order_status: order.status,
      });
    } catch (error) {
      res.status(502).json({
        ok: false,
        code: 'mp_unreachable',
        message: error instanceof Error ? error.message : 'Error consultando la orden.',
      });
    }
    return;
  }

  /* ---------- API de Payments (legacy) ---------- */
  if (!/^\d{1,20}$/.test(dataId)) {
    res.status(400).json({ ok: false, code: 'invalid_payment_id' });
    return;
  }
  try {
    const result = await mpFetch<MpPayment & { message?: string; error?: string }>(`/v1/payments/${dataId}`);
    if (!result.ok || !result.data?.id) {
      res.status(502).json({ ok: false, code: 'mp_lookup_failed', message: result.data?.message });
      return;
    }
    const payment = result.data;
    const env = notifyEnv();
    const orderRef = String(payment.external_reference || payment.metadata?.order_id || 'sin referencia');
    const amount = Number(payment.transaction_amount || 0);

    const basePayload = {
      payment: {
        id: payment.id,
        status: payment.status,
        status_detail: payment.status_detail,
        external_reference: payment.external_reference,
        transaction_amount: payment.transaction_amount,
        currency_id: payment.currency_id,
        payment_method_id: payment.payment_method_id,
        date_approved: payment.date_approved,
      },
      metadata: payment.metadata || {},
    };

    if (env.orderWebhookUrl) {
      await forwardOrderWebhook('payment.updated', basePayload);
    }

    if (payment.status === 'approved') {
      const message = buildApprovedMessage(
        orderRef,
        amount,
        String(payment.currency_id || ''),
        String(payment.payment_method_id || 'Mercado Pago'),
        String(payment.id),
      );
      await sendWhatsAppText(message);
      if (env.orderWebhookUrl) {
        await forwardOrderWebhook('payment.approved', { ...basePayload, message });
      }
    }

    res.status(200).json({ ok: true, received: true, api: 'payments', status: payment.status });
  } catch (error) {
    res.status(502).json({
      ok: false,
      code: 'mp_unreachable',
      message: error instanceof Error ? error.message : 'Error consultando el pago.',
    });
  }
}
