import {
  COLORS,
  CONTAINERS,
  FIGURES,
  colorById,
  containerById,
  figureById,
  type ColorId,
  type ContainerId,
  type DesignFigure,
  type FigureTypeId,
  type PresetFigure,
} from '../data/figures.js';

/** Datos mínimos para reconstruir un patrón sin base de datos. */
export interface DecodedPattern {
  container: ContainerId;
  figures: PresetFigure[];
}

const isContainer = (v: unknown): v is ContainerId => CONTAINERS.some((c) => c.id === v);
const isFigure = (v: unknown): v is FigureTypeId => FIGURES.some((f) => f.id === v);
const isColor = (v: unknown): v is ColorId => COLORS.some((c) => c.id === v);

export function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function fromBase64Url(code: string): string | null {
  try {
    const padded = code.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((code.length + 3) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Codifica un diseño en la URL para que el taller pueda abrir exactamente el
 * patrón que armó la persona, sin depender de una base de datos.
 */
export function encodePattern(
  container: ContainerId,
  figures: Array<Pick<DesignFigure, 'type' | 'color' | 'x' | 'y' | 'rot'>>,
): string {
  const payload = {
    v: 1,
    c: container,
    f: figures.map((f) => [
      f.type,
      f.color,
      Math.round(f.x * 10) / 10,
      Math.round(f.y * 10) / 10,
      Math.round(f.rot),
    ]),
  };
  return toBase64Url(JSON.stringify(payload));
}

export function decodePattern(code: string | null | undefined): DecodedPattern | null {
  if (!code) return null;
  const raw = fromBase64Url(code);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as { v?: unknown; c?: unknown; f?: unknown };
    if (data.v !== 1 || !isContainer(data.c) || !Array.isArray(data.f)) return null;
    const figures: PresetFigure[] = [];
    for (const entry of data.f) {
      if (!Array.isArray(entry) || entry.length < 5) return null;
      const [type, color, x, y, rot] = entry;
      if (!isFigure(type) || !isColor(color)) return null;
      if (![x, y, rot].every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
      figures.push({
        type,
        color,
        x: Math.min(100, Math.max(0, x)),
        y: Math.min(100, Math.max(0, y)),
        rot: rot % 360,
      });
    }
    if (figures.length > 14) return null;
    return { container: data.c, figures };
  } catch {
    return null;
  }
}

/** Texto legible del patrón, usado en WhatsApp, checkout y correos. */
export function describePattern(container: ContainerId, figures: Array<Pick<DesignFigure, 'type' | 'color'>>): string {
  if (!figures.length) return `${containerById(container).name} (sin figuras)`;
  const grouped = new Map<string, { type: FigureTypeId; color: ColorId; count: number }>();
  for (const f of figures) {
    const key = `${f.type}|${f.color}`;
    const current = grouped.get(key);
    if (current) current.count += 1;
    else grouped.set(key, { type: f.type, color: f.color, count: 1 });
  }
  const parts = Array.from(grouped.values()).map(
    (g) => `${g.count} ${figureById(g.type).name} ${colorById(g.color).name.toLowerCase()}`,
  );
  return `${containerById(container).name}: ${parts.join(', ')}`;
}

export function patternUrlFromCode(code: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/patron?d=${code}`;
}
