import { SITE } from '../config';

const formatter = new Intl.NumberFormat(SITE.locale, {
  style: 'currency',
  currency: SITE.currency,
  currencyDisplay: 'narrowSymbol',
  minimumFractionDigits: SITE.currency === 'CLP' ? 0 : 2,
  maximumFractionDigits: SITE.currency === 'CLP' ? 0 : 2,
});

export function formatPrice(value: number): string {
  return formatter.format(SITE.currency === 'CLP' ? Math.round(value) : value);
}

export function formatDate(iso: string): string {
  const date = new Date(`${iso}T12:00:00`);
  return new Intl.DateTimeFormat(SITE.locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
