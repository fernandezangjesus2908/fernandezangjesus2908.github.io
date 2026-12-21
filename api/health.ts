import type { VercelRequest, VercelResponse } from '@vercel/node';
import { allowOptions, mpToken, notifyEnv } from './_lib/core.js';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (allowOptions(req, res, 'GET')) return;
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, code: 'method_not_allowed' });
    return;
  }
  const notify = notifyEnv();
  res.status(200).json({
    ok: true,
    service: 'maison-dao',
    time: new Date().toISOString(),
    integrations: {
      mercadoPago: Boolean(mpToken()),
      mpWebhookSecret: Boolean((process.env.MP_WEBHOOK_SECRET || '').trim()),
      orderWebhook: Boolean(notify.orderWebhookUrl),
      whatsappCloud: Boolean(notify.waToken && notify.waPhoneId && notify.waOwner),
    },
  });
}
