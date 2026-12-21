const env = import.meta.env;

const cleanUrl = (value: string | undefined, fallback = '') => (value || fallback).replace(/\/+$/, '');
const onlyDigits = (value: string) => value.replace(/\D/g, '');

const rawWhatsApp = onlyDigits(env.VITE_WHATSAPP_NUMBER || '525500000000');
const adsenseClient = (env.VITE_ADSENSE_CLIENT || '').trim();

export const SITE = {
  name: 'Maison Dao',
  tagline: "L'art de la bougie",
  url: cleanUrl(env.VITE_SITE_URL, 'https://maison-dao.vercel.app'),
  email: env.VITE_CONTACT_EMAIL || 'hola@maisondao.mx',
  instagram: cleanUrl(env.VITE_INSTAGRAM_URL),
  currency: (env.VITE_CURRENCY || 'MXN').toUpperCase(),
  locale: env.VITE_LOCALE || 'es-MX',
  shippingCost: Number(env.VITE_SHIPPING_COST || 149),
  freeShippingThreshold: Number(env.VITE_FREE_SHIPPING_THRESHOLD || 1299),
  apiBase: cleanUrl(env.VITE_API_BASE_URL),
  mpEnabled: env.VITE_MP_ENABLED !== 'false',
  ga4Id: (env.VITE_GA4_ID || '').trim(),
  gtmId: (env.VITE_GTM_ID || '').trim(),
  metaPixelId: (env.VITE_META_PIXEL_ID || '').trim(),
  adsenseClient,
  adsenseSlots: {
    home: (env.VITE_ADSENSE_SLOT_HOME || '').trim(),
    shop: (env.VITE_ADSENSE_SLOT_SHOP || '').trim(),
    article: (env.VITE_ADSENSE_SLOT_ARTICLE || '').trim(),
  },
  adsPreview: env.VITE_ADS_PREVIEW === 'true',
} as const;

export const WHATSAPP = {
  number: rawWhatsApp,
  configured: rawWhatsApp.length >= 10 && rawWhatsApp !== '525500000000',
};

/**
 * Modo demo: se muestra una franja discreta mientras no estén configuradas las
 * integraciones reales. Pon VITE_DEMO_MODE=false en tu .env al publicar.
 */
export const IS_DEMO =
  env.VITE_DEMO_MODE !== undefined ? env.VITE_DEMO_MODE === 'true' : true;

export const STORAGE_KEYS = {
  cart: 'md_cart_v1',
  orders: 'md_orders_v1',
  consent: 'md_consent_v1',
  attribution: 'md_attribution_v1',
  pendingCheckout: 'md_pending_checkout_v1',
  builderDraft: 'md_builder_draft_v1',
  newsletter: 'md_newsletter_v1',
} as const;

export const SOCIAL = {
  instagramHandle: '@maisondao',
};
