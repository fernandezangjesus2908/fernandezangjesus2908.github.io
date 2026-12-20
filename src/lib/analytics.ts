import { SITE, STORAGE_KEYS } from '../config';
import type { Attribution, Order } from './orders';

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) & { queue?: unknown[]; loaded?: boolean; version?: string; push?: (...args: unknown[]) => void };
    adsbygoogle?: unknown[];
    __mdPixelLoaded?: boolean;
    __mdGtagLoaded?: boolean;
  }
}

export interface ConsentState {
  analytics: boolean;
  ads: boolean;
  marketing: boolean;
  decidedAt?: string;
}

export type AnalyticsParams = Record<string, unknown>;

export interface AnalyticsItem {
  item_id: string;
  item_name: string;
  item_category?: string;
  item_variant?: string;
  price: number;
  quantity: number;
}

let started = false;

function ensureDataLayer() {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function gtag(...args: unknown[]) {
      window.dataLayer.push(args);
    };
}

export function getConsent(): ConsentState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.consent);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ConsentState;
    return {
      analytics: Boolean(parsed.analytics),
      ads: Boolean(parsed.ads),
      marketing: Boolean(parsed.marketing),
      decidedAt: parsed.decidedAt,
    };
  } catch {
    return null;
  }
}

export function setConsent(state: Omit<ConsentState, 'decidedAt'>): ConsentState {
  const next: ConsentState = { ...state, decidedAt: new Date().toISOString() };
  try {
    localStorage.setItem(STORAGE_KEYS.consent, JSON.stringify(next));
  } catch {
    /* sin almacenamiento: la sesión actual mantiene el consentimiento en memoria */
  }
  activeConsent = next;
  applyConsent(next);
  window.dispatchEvent(new CustomEvent('md:consent', { detail: next }));
  return next;
}

let activeConsent: ConsentState | null = null;

function loadGtag() {
  if (!SITE.ga4Id || window.__mdGtagLoaded) return;
  window.__mdGtagLoaded = true;
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(SITE.ga4Id)}`;
  document.head.appendChild(script);
  window.gtag('js', new Date());
  window.gtag('config', SITE.ga4Id, { send_page_view: false });
}

function loadGtm() {
  if (!SITE.gtmId || document.querySelector('script[data-md-gtm]')) return;
  const script = document.createElement('script');
  script.async = true;
  script.dataset.mdGtm = 'true';
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(SITE.gtmId)}`;
  document.head.appendChild(script);
}

function loadAdsense() {
  if (!SITE.adsenseClient) return;
  window.adsbygoogle = window.adsbygoogle || [];
  if (document.querySelector('script[data-md-adsense]')) return;
  const script = document.createElement('script');
  script.async = true;
  script.dataset.mdAdsense = 'true';
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(SITE.adsenseClient)}`;
  document.head.appendChild(script);
}

function loadMetaPixel() {
  if (!SITE.metaPixelId || window.__mdPixelLoaded) return;
  window.__mdPixelLoaded = true;
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const w = window as any;
  const fbq: any = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else (fbq.queue = fbq.queue || []).push(args);
  };
  if (!w.fbq) w.fbq = fbq;
  w.fbq.loaded = true;
  w.fbq.version = '2.0';
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(script);
  w.fbq('init', SITE.metaPixelId);
  w.fbq('track', 'PageView');
}

export function applyConsent(state: ConsentState) {
  if (typeof window === 'undefined') return;
  ensureDataLayer();
  window.gtag('consent', 'update', {
    ad_storage: state.ads ? 'granted' : 'denied',
    ad_user_data: state.ads ? 'granted' : 'denied',
    ad_personalization: state.ads ? 'granted' : 'denied',
    analytics_storage: state.analytics ? 'granted' : 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
  });
  if (state.analytics) {
    loadGtag();
    loadGtm();
  }
  if (state.ads) loadAdsense();
  if (state.marketing) {
    loadMetaPixel();
    if (window.fbq && window.__mdPixelLoaded) window.fbq('consent', 'grant');
  } else if (window.fbq && window.__mdPixelLoaded) {
    window.fbq('consent', 'revoke');
  }
}

const ATTRIBUTION_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'gclid',
  'fbclid',
] as const;

/** Guarda origen de campaña y primera visita para atribuir los pedidos. */
export function captureAttribution(): Attribution {
  if (typeof window === 'undefined') return {};
  let stored: Attribution = {};
  try {
    stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.attribution) || '{}') as Attribution;
  } catch {
    stored = {};
  }
  const params = new URLSearchParams(window.location.search);
  const next: Attribution = { ...stored };
  let changed = false;
  for (const key of ATTRIBUTION_KEYS) {
    const value = params.get(key);
    if (value) {
      const short = key.replace('utm_', '') as keyof Attribution;
      next[short] = value.slice(0, 180);
      changed = true;
    }
  }
  if (!next.landing_page) {
    next.landing_page = `${window.location.pathname}${window.location.search}`.slice(0, 300);
    next.referrer = document.referrer ? document.referrer.slice(0, 300) : 'direct';
    next.first_seen = new Date().toISOString();
    changed = true;
  }
  if (changed) {
    try {
      localStorage.setItem(STORAGE_KEYS.attribution, JSON.stringify(next));
    } catch {
      /* ignorar */
    }
  }
  return next;
}

export function getAttribution(): Attribution {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.attribution) || '{}') as Attribution;
  } catch {
    return {};
  }
}

export function initAnalytics() {
  if (started || typeof window === 'undefined') return;
  started = true;
  ensureDataLayer();
  captureAttribution();
  const stored = getConsent();
  if (stored) {
    activeConsent = stored;
    applyConsent(stored);
  }
}

const META_STANDARD_EVENTS: Record<string, string> = {
  view_item_list: 'ViewContent',
  view_item: 'ViewContent',
  add_to_cart: 'AddToCart',
  begin_checkout: 'InitiateCheckout',
  add_payment_info: 'AddPaymentInfo',
  purchase: 'Purchase',
  whatsapp_click: 'Contact',
  newsletter_signup: 'Lead',
};

function metaParams(params: AnalyticsParams): AnalyticsParams {
  const items = Array.isArray(params.items) ? (params.items as AnalyticsItem[]) : [];
  const out: AnalyticsParams = {};
  if (typeof params.value === 'number') out.value = params.value;
  if (typeof params.currency === 'string') out.currency = params.currency;
  if (items.length) {
    out.content_ids = items.map((i) => i.item_id);
    out.content_type = 'product';
    out.contents = items.map((i) => ({
      id: i.item_id,
      quantity: i.quantity,
      item_price: i.price,
    }));
    if (typeof params.num_items !== 'number') {
      out.num_items = items.reduce((sum, i) => sum + i.quantity, 0);
    }
  }
  if (typeof params.num_items === 'number') out.num_items = params.num_items;
  if (typeof params.transaction_id === 'string') out.order_id = params.transaction_id;
  if (typeof params.content_name === 'string') out.content_name = params.content_name;
  return out;
}

/**
 * Envía un evento a dataLayer (GTM), GA4 y Meta Pixel según el consentimiento activo.
 * Los nombres siguen el esquema recomendado de GA4 para comercio electrónico.
 */
export function track(event: string, params: AnalyticsParams = {}) {
  if (typeof window === 'undefined') return;
  ensureDataLayer();
  const consent = activeConsent ?? getConsent();
  window.dataLayer.push({ event, ...params });
  if (consent?.analytics && SITE.ga4Id && window.__mdGtagLoaded) {
    window.gtag('event', event, params);
  }
  if (consent?.marketing && window.fbq && window.__mdPixelLoaded) {
    const standard = META_STANDARD_EVENTS[event];
    if (standard) window.fbq('track', standard, metaParams(params));
  }
}

export function trackPageView(path: string, title: string) {
  if (typeof window === 'undefined') return;
  ensureDataLayer();
  const payload = {
    page_path: path,
    page_location: window.location.href,
    page_title: title,
  };
  window.dataLayer.push({ event: 'page_view', ...payload });
  const consent = activeConsent ?? getConsent();
  if (consent?.analytics && SITE.ga4Id && window.__mdGtagLoaded) {
    window.gtag('event', 'page_view', payload);
  }
  if (consent?.marketing && window.fbq && window.__mdPixelLoaded) {
    window.fbq('track', 'PageView');
  }
}

export function newEventId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Evita contar dos veces una compra si la persona recarga la página de éxito. */
export function trackPurchaseOnce(order: Order) {
  const key = `md_purchase_tracked_${order.id}`;
  try {
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, new Date().toISOString());
  } catch {
    /* seguimos: es preferible un posible doble conteo a perder la compra */
  }
  const items: AnalyticsItem[] = order.items.map((item) => ({
    item_id: item.kind === 'custom' ? `custom-${item.patternCode || item.id}` : item.id,
    item_name: item.name,
    item_category: item.kind === 'custom' ? 'Diseño personalizado' : 'Colección',
    item_variant: item.summary,
    price: item.price,
    quantity: item.qty,
  }));
  track('purchase', {
    transaction_id: order.id,
    value: order.total,
    currency: order.currency,
    shipping: order.shipping,
    items,
    num_items: items.reduce((sum, i) => sum + i.quantity, 0),
    payment_method: order.channel === 'mercadopago' ? 'mercadopago' : 'whatsapp',
    attribution_source: order.attribution.source || 'direct',
  });
  return true;
}
