import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  allowOptions,
  formatMoney,
  forwardOrderWebhook,
  getBody,
  notifyEnv,
  sanitizeOrder,
  sendWhatsAppText,
} from './_lib/core.js';

/**
 * Registro opcional de pedidos (especialmente los enviados por WhatsApp).
 * Si ORDER_WEBHOOK_URL está configurado (Make, Zapier, Sheets, n8n...), reenvía
 * el pedido para que quede respaldo fuera del navegador. También puede avisar
 * al dueño por WhatsApp Cloud API si están configuradas sus credenciales.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (allowOptions(req, res, 'POST')) return;
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, code: 'method_not_allowed', message: 'Usa POST.' });
    return;
  }
  const body = getBody(req);
  if (body.website) {
    // honeypot anti-spam
    res.status(200).json({ ok: true, forwarded: false });
    return;
  }
  const order = sanitizeOrder(body);
  if (!order) {
    res.status(400).json({ ok: false, code: 'invalid_order', message: 'Pedido inválido.' });
    return;
  }
  const env = notifyEnv();
  const forwarded = env.orderWebhookUrl ? await forwardOrderWebhook('order.created', { order }) : false;

  if (!forwarded) {
    const lines = [
      '🕯️ Nuevo pedido en Maison Dao',
      `Pedido: ${order.id}`,
      `Canal: ${order.channel === 'whatsapp' ? 'WhatsApp' : 'Mercado Pago'}`,
      `Cliente: ${order.customer.name} · ${order.customer.phone}`,
      ...order.items.map((item) => `• ${item.qty} × ${item.name} — ${formatMoney(item.price * item.qty)}`),
      `Total: ${formatMoney(order.total)}`,
    ];
    await sendWhatsAppText(lines.join('\n'));
  }

  res.status(forwarded ? 200 : 202).json({ ok: true, forwarded, orderId: order.id });
}

export const config = { api: { bodyParser: true } };
