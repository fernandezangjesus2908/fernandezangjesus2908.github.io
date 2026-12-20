import { SITE, STORAGE_KEYS } from '../config';
import { formatPrice } from './format';
import { describePattern, decodePattern } from './pattern';
import type { ColorId, ContainerId, FigureTypeId } from '../data/figures';

export type OrderChannel = 'mercadopago' | 'whatsapp';
export type OrderStatus = 'pendiente' | 'pagado' | 'whatsapp' | 'rechazado' | 'cancelado';

export interface CustomerInfo {
  name: string;
  phone: string;
  email: string;
  delivery: 'despacho' | 'retiro';
  region: string;
  comuna: string;
  address: string;
  notes: string;
}

export interface Attribution {
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
  term?: string;
  gclid?: string;
  fbclid?: string;
  landing_page?: string;
  referrer?: string;
  first_seen?: string;
}

export interface PatternSnapshot {
  container: ContainerId;
  figures: Array<{ type: FigureTypeId; color: ColorId; x: number; y: number; rot: number }>;
}

export interface OrderItem {
  kind: 'product' | 'custom';
  id: string;
  name: string;
  price: number;
  qty: number;
  /** Solo para arreglos personalizados. */
  pattern?: PatternSnapshot;
  patternCode?: string;
  summary?: string;
}

export interface Order {
  id: string;
  createdAt: string;
  channel: OrderChannel;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  currency: string;
  customer: CustomerInfo;
  attribution: Attribution;
  paymentId?: string;
}

export function createOrderId(): string {
  const stamp = Date.now().toString(36).toUpperCase().slice(-4);
  const rand = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 2).padEnd(2, 'X');
  return `MD-${stamp}${rand}`;
}

function readOrders(): Order[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.orders);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Order[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getOrders(): Order[] {
  return readOrders();
}

export function saveOrder(order: Order): void {
  const orders = readOrders().filter((o) => o.id !== order.id);
  orders.unshift(order);
  try {
    localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders.slice(0, 40)));
  } catch {
    /* almacenamiento lleno o bloqueado: el pedido sigue funcionando en memoria */
  }
}

export function getOrder(id: string): Order | undefined {
  return readOrders().find((o) => o.id === id);
}

export function updateOrder(id: string, patch: Partial<Order>): Order | undefined {
  const current = getOrder(id);
  if (!current) return undefined;
  const next = { ...current, ...patch };
  saveOrder(next);
  return next;
}

export function patternLinkFor(orderId: string, item: OrderItem): string {
  if (!item.patternCode) return '';
  const origin = typeof window !== 'undefined' ? window.location.origin : SITE.url;
  return `${origin}/patron?d=${item.patternCode}&pedido=${encodeURIComponent(orderId)}`;
}

export function orderItemSummary(item: OrderItem): string {
  if (item.kind === 'custom' && item.pattern) {
    return describePattern(item.pattern.container, item.pattern.figures);
  }
  return item.summary || item.name;
}

/** Mensaje de WhatsApp claro para el taller: incluye ítems, total y enlace al patrón visual. */
export function buildWhatsAppMessage(order: Order): string {
  const lines: string[] = [];
  lines.push(`Hola ${SITE.name}, quiero hacer un pedido:`);
  lines.push(`Pedido: ${order.id}`);
  lines.push('');
  order.items.forEach((item) => {
    lines.push(`• ${item.qty} × ${item.name} — ${formatPrice(item.price * item.qty)}`);
    if (item.kind === 'custom' && item.pattern) {
      lines.push(`  Patrón: ${orderItemSummary(item)}`);
      const link = patternLinkFor(order.id, item);
      if (link) lines.push(`  Ver diseño: ${link}`);
    }
  });
  lines.push('');
  lines.push(`Subtotal: ${formatPrice(order.subtotal)}`);
  lines.push(
    order.shipping === 0
      ? 'Envío: gratis'
      : `Envío: ${order.shipping ? formatPrice(order.shipping) : 'por coordinar'}`,
  );
  lines.push(`Total: ${formatPrice(order.total)}`);
  lines.push('');
  lines.push('Datos de entrega:');
  lines.push(`Nombre: ${order.customer.name}`);
  lines.push(`WhatsApp: ${order.customer.phone}`);
  if (order.customer.email) lines.push(`Email: ${order.customer.email}`);
  if (order.customer.delivery === 'retiro') {
    lines.push('Entrega: retiro coordinado por WhatsApp');
  } else {
    lines.push(`Entrega: despacho a ${order.customer.address}, ${order.customer.comuna}, ${order.customer.region}`);
  }
  if (order.customer.notes) lines.push(`Notas: ${order.customer.notes}`);
  lines.push('');
  lines.push('¿Me confirman disponibilidad y plazo de entrega? ¡Gracias!');
  return lines.join('\n');
}

export function summaryFromCode(code: string | undefined): string {
  const decoded = decodePattern(code);
  if (!decoded) return 'Diseño personalizado';
  return describePattern(decoded.container, decoded.figures);
}

/** Convierte el pedido en el cuerpo esperado por /api/mp/preference. */
export function orderToApiPayload(order: Order) {
  return {
    orderId: order.id,
    items: order.items.map((item) => ({
      title: item.kind === 'custom' ? `${item.name} · ${orderItemSummary(item)}` : item.name,
      quantity: item.qty,
      unit_price: item.price,
      kind: item.kind,
      patternCode: item.patternCode,
    })),
    shipping: order.shipping,
    customer: {
      name: order.customer.name,
      email: order.customer.email || undefined,
      phone: order.customer.phone,
      delivery: order.customer.delivery,
      address: order.customer.delivery === 'despacho' ? order.customer.address : undefined,
      comuna: order.customer.delivery === 'despacho' ? order.customer.comuna : undefined,
      region: order.customer.delivery === 'despacho' ? order.customer.region : undefined,
      notes: order.customer.notes || undefined,
    },
    attribution: order.attribution,
    currency: order.currency,
    total: order.total,
  };
}
