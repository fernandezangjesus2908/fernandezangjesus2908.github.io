import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  formatMoney,
  forwardOrderWebhook,
  getBody,
  mpFetch,
  mpToken,
  notifyEnv,
  sendWhatsAppText,
  verifyMpSignature,
  type MpPayment,
} from '../_lib/core.js';

/**
 * Webhook de Mercado Pago (notificaciones de pago).
 * 1. Verifica x-signature con MP_WEBHOOK_SECRET.
 * 2. Consulta el pago real en la API de Mercado Pago.
 * 3. Si está aprobado, reenvía el evento a ORDER_WEBHOOK_URL y/o avisa por
 *    WhatsApp Cloud API (si esas variables están configuradas).
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    res.status(200).json({ ok: true, service: 'maison-dao-mp-webhook' });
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

  if (type !== 'payment' || !dataId) {
    res.status(200).json({ ok: true, received: true, ignored: true });
    return;
  }
  if (!verifyMpSignature(req, dataId)) {
    res.status(401).json({ ok: false, code: 'invalid_signature' });
    return;
  }
  if (!/^\d{1,20}$/.test(dataId)) {
    res.status(400).json({ ok: false, code: 'invalid_payment_id' });
    return;
  }

  try {
    const result = await mpFetch<MpPayment & { message?: string }>(`/v1/payments/${dataId}`);
    if (!result.ok || !result.data?.id) {
      res.status(502).json({ ok: false, code: 'mp_lookup_failed', message: result.data?.message });
      return;
    }
    const payment = result.data;
    const env = notifyEnv();
    const orderId = String(payment.external_reference || payment.metadata?.order_id || 'sin referencia');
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
      const message = [
        '💰 Nuevo pago aprobado en Maison Dao',
        `Pedido: ${orderId}`,
        `Monto: ${formatMoney(amount)} ${payment.currency_id || ''}`.trim(),
        `Medio: ${payment.payment_method_id || 'Mercado Pago'}`,
        `Pago: ${payment.id}`,
        '',
        'Revisa el detalle y el patrón del pedido en tu panel o correo.',
      ].join('\n');
      await sendWhatsAppText(message);
      if (env.orderWebhookUrl) {
        await forwardOrderWebhook('payment.approved', { ...basePayload, message });
      }
    }

    res.status(200).json({ ok: true, received: true, status: payment.status });
  } catch (error) {
    res.status(502).json({
      ok: false,
      code: 'mp_unreachable',
      message: error instanceof Error ? error.message : 'Error consultando el pago.',
    });
  }
}
