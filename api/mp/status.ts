import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowOptions, mpFetch, mpToken, type MpPayment } from '../_lib/core.js';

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
  const rawId = String(req.query.payment_id || req.query.collection_id || '').trim();
  if (!/^\d{1,20}$/.test(rawId)) {
    res.status(400).json({ ok: false, code: 'invalid_payment_id', message: 'Falta o es inválido el pago a consultar.' });
    return;
  }
  try {
    const result = await mpFetch<MpPayment & { message?: string }>(`/v1/payments/${rawId}`);
    if (!result.ok || !result.data?.id) {
      res.status(result.status === 404 ? 404 : 502).json({
        ok: false,
        code: 'mp_lookup_failed',
        message: result.data?.message || 'No se encontró el pago en Mercado Pago.',
      });
      return;
    }
    const payment = result.data;
    res.status(200).json({
      ok: true,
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
