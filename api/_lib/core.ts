import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  containerById,
  figureById,
  unitsUsed,
  type ContainerId,
  type PresetFigure,
} from '../../src/data/figures.js';
import { productById } from '../../src/data/products.js';
import { decodePattern, describePattern } from '../../src/lib/pattern.js';
import type { Order } from '../../src/lib/orders.js';

export const MP_API = 'https://api.mercadopago.com';

export interface ApiItem {
  title?: string;
  quantity?: number;
  unit_price?: number;
  kind?: 'product' | 'custom';
  id?: string;
  patternCode?: string;
}

export interface PreferencePayload {
  orderId?: string;
  items?: ApiItem[];
  shipping?: number;
  customer?: {
    name?: string;
    email?: string;
    phone?: string;
    delivery?: string;
    address?: string;
    comuna?: string;
    region?: string;
    notes?: string;
  };
  attribution?: Record<string, string | undefined>;
  currency?: string;
}

export function setCors(res: VercelResponse, methods: string) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', `${methods}, OPTIONS`);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

export function allowOptions(req: VercelRequest, res: VercelResponse, methods: string): boolean {
  setCors(res, methods);
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

export function getBody(req: VercelRequest): Record<string, unknown> {
  let body: unknown = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
}

export function getSiteUrl(req: VercelRequest): string {
  const configured = (process.env.PUBLIC_SITE_URL || process.env.VITE_SITE_URL || '').replace(/\/+$/, '');
  if (configured) return configured;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000').split(',')[0].trim();
  const proto = String(req.headers['x-forwarded-proto'] || (host.startsWith('localhost') ? 'http' : 'https')).split(',')[0].trim();
  return `${proto}://${host}`;
}

export function mpToken(): string {
  return (process.env.MP_ACCESS_TOKEN || '').trim();
}

export function currency(): string {
  return (process.env.CURRENCY || process.env.VITE_CURRENCY || 'MXN').toUpperCase();
}

export function shippingConfig() {
  const cost = Number(process.env.SHIPPING_COST || process.env.VITE_SHIPPING_COST || 149);
  const threshold = Number(process.env.FREE_SHIPPING_THRESHOLD || process.env.VITE_FREE_SHIPPING_THRESHOLD || 1299);
  return {
    cost: Number.isFinite(cost) && cost >= 0 ? cost : 149,
    threshold: Number.isFinite(threshold) && threshold >= 0 ? threshold : 1299,
  };
}

export function sanitizeText(value: unknown, max = 160): string {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

export interface PricedLine {
  id: string;
  title: string;
  quantity: number;
  unit_price: number;
  kind: 'product' | 'custom';
}

export type PriceResult =
  | { ok: true; lines: PricedLine[]; subtotal: number; totalUnits: number }
  | { ok: false; error: string };

/**
 * Recalcula los precios en el servidor: nunca se confía en el unit_price que
 * llega desde el navegador. Los arreglos personalizados se valorizan a partir
 * del código de patrón firmado por nuestra propia codificación.
 */
export function priceItems(rawItems: unknown): PriceResult {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { ok: false, error: 'El pedido no tiene productos.' };
  }
  if (rawItems.length > 20) return { ok: false, error: 'Demasiados productos en un solo pedido.' };
  const lines: PricedLine[] = [];
  let totalUnits = 0;
  for (const raw of rawItems) {
    const item = (raw || {}) as ApiItem;
    const kind = item.kind === 'custom' ? 'custom' : 'product';
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      return { ok: false, error: 'Cantidad inválida.' };
    }
    totalUnits += quantity;
    if (totalUnits > 40) return { ok: false, error: 'El pedido supera el máximo de unidades por compra.' };

    if (kind === 'custom') {
      const decoded = decodePattern(item.patternCode);
      if (!decoded || decoded.figures.length === 0) {
        return { ok: false, error: 'El diseño personalizado no es válido.' };
      }
      const base = containerById(decoded.container);
      if (unitsUsed(decoded.figures) > base.capacity) {
        return { ok: false, error: 'El diseño personalizado supera la capacidad del recipiente.' };
      }
      const figuresPrice = decoded.figures.reduce((sum, f) => sum + figureById(f.type).price, 0);
      const unitPrice = base.price + figuresPrice;
      const code = String(item.patternCode || '').slice(0, 24);
      lines.push({
        id: `custom-${code}-${lines.length}`,
        title: sanitizeText(`Arreglo personalizado · ${describePattern(decoded.container, decoded.figures)}`, 250),
        quantity,
        unit_price: unitPrice,
        kind,
      });
      continue;
    }

    const product = productById(String(item.id || ''));
    if (!product) return { ok: false, error: `Producto no encontrado: ${sanitizeText(item.id, 60)}` };
    lines.push({
      id: product.id,
      title: sanitizeText(product.name, 250),
      quantity,
      unit_price: product.price,
      kind,
    });
  }
  const subtotal = lines.reduce((sum, line) => sum + line.unit_price * line.quantity, 0);
  return { ok: true, lines, subtotal, totalUnits };
}

export function computeShipping(subtotal: number, delivery: string | undefined): number {
  if (delivery === 'retiro') return 0;
  const { cost, threshold } = shippingConfig();
  return subtotal >= threshold ? 0 : cost;
}

export interface MpPayment {
  id: number;
  status: string;
  status_detail?: string;
  external_reference?: string;
  transaction_amount?: number;
  currency_id?: string;
  payment_method_id?: string;
  date_approved?: string | null;
  metadata?: Record<string, unknown>;
  payer?: { email?: string };
}

export async function mpFetch<T>(path: string, init: RequestInit = {}): Promise<{ ok: boolean; status: number; data: T }> {
  const token = mpToken();
  const response = await fetch(`${MP_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  return { ok: response.ok, status: response.status, data: data as T };
}

/** Verifica la firma x-signature de Mercado Pago (manifest ts + request-id + data.id). */
export function verifyMpSignature(req: VercelRequest, dataId: string): boolean {
  const secret = (process.env.MP_WEBHOOK_SECRET || '').trim();
  if (!secret) return false;
  const signature = String(req.headers['x-signature'] || '');
  const requestId = String(req.headers['x-request-id'] || '');
  if (!signature) return false;
  const parts: Record<string, string> = {};
  for (const chunk of signature.split(',')) {
    const [key, ...rest] = chunk.trim().split('=');
    if (key && rest.length) parts[key] = rest.join('=');
  }
  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1) return false;
  const normalizedId = /^[a-zA-Z0-9]+$/.test(dataId) ? dataId.toLowerCase() : dataId;
  const manifest = `id:${normalizedId};request-id:${requestId};ts:${ts};`;
  const expected = crypto.createHmac('sha256', secret).update(manifest).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(v1, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function formatMoney(value: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: currency(),
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: currency() === 'CLP' ? 0 : 2,
    maximumFractionDigits: currency() === 'CLP' ? 0 : 2,
  }).format(value);
}

export interface NotifyEnv {
  orderWebhookUrl: string;
  waToken: string;
  waPhoneId: string;
  waOwner: string;
}

export function notifyEnv(): NotifyEnv {
  return {
    orderWebhookUrl: (process.env.ORDER_WEBHOOK_URL || '').trim(),
    waToken: (process.env.WHATSAPP_TOKEN || '').trim(),
    waPhoneId: (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim(),
    waOwner: (process.env.WHATSAPP_OWNER_NUMBER || '').trim(),
  };
}

/** Aviso best-effort al dueño por WhatsApp Cloud API (texto libre; requiere ventana de 24 h). */
export async function sendWhatsAppText(text: string): Promise<boolean> {
  const env = notifyEnv();
  if (!env.waToken || !env.waPhoneId || !env.waOwner) return false;
  try {
    const response = await fetch(`https://graph.facebook.com/v21.0/${env.waPhoneId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.waToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: env.waOwner.replace(/\D/g, ''),
        type: 'text',
        text: { preview_url: false, body: text.slice(0, 4000) },
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function forwardOrderWebhook(event: string, payload: Record<string, unknown>): Promise<boolean> {
  const env = notifyEnv();
  if (!env.orderWebhookUrl) return false;
  try {
    const response = await fetch(env.orderWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, sentAt: new Date().toISOString(), ...payload }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** Convierte el cuerpo recibido por /api/orders en un pedido saneado. */
export function sanitizeOrder(raw: Record<string, unknown>): Order | null {
  const order = raw.order && typeof raw.order === 'object' ? (raw.order as Record<string, unknown>) : raw;
  if (!order || typeof order !== 'object') return null;
  const id = sanitizeText(order.id, 30);
  if (!/^MD-[A-Z0-9]{4,12}$/.test(id)) return null;
  const customer = (order.customer || {}) as Record<string, unknown>;
  const items = Array.isArray(order.items) ? order.items : [];
  if (!items.length) return null;
  return {
    ...(order as unknown as Order),
    id,
    customer: {
      name: sanitizeText(customer.name, 120),
      phone: sanitizeText(customer.phone, 40),
      email: sanitizeText(customer.email, 160),
      delivery: customer.delivery === 'retiro' ? 'retiro' : 'despacho',
      region: sanitizeText(customer.region, 100),
      comuna: sanitizeText(customer.comuna, 100),
      address: sanitizeText(customer.address, 240),
      notes: sanitizeText(customer.notes, 500),
    },
  } as Order;
}

export type { ContainerId, PresetFigure };
