export type FigureTypeId = 'peonia' | 'rosa' | 'mini' | 'osito' | 'copo' | 'nacimiento';
export type ColorId = 'marfil' | 'durazno' | 'coral' | 'rosa' | 'malva' | 'mandarina' | 'latte' | 'moka';
export type ContainerId = 'redondo' | 'ovalado' | 'cuadrado';

export interface FigureDef {
  id: FigureTypeId;
  name: string;
  shortName: string;
  price: number;
  units: number;
  /** Ancho de la figura como % del lienzo del diseñador. */
  width: number;
  blurb: string;
  defaultColor: ColorId;
}

export interface ColorDef {
  id: ColorId;
  name: string;
  hex: string;
}

export interface ContainerDef {
  id: ContainerId;
  name: string;
  price: number;
  capacity: number;
  dims: string;
  description: string;
}

export const COLORS: ColorDef[] = [
  { id: 'marfil', name: 'Marfil', hex: '#F2E6CD' },
  { id: 'durazno', name: 'Durazno', hex: '#F1B48A' },
  { id: 'coral', name: 'Coral', hex: '#EC9486' },
  { id: 'rosa', name: 'Rosa', hex: '#E5A4B0' },
  { id: 'malva', name: 'Malva', hex: '#C18797' },
  { id: 'mandarina', name: 'Mandarina', hex: '#EE7A26' },
  { id: 'latte', name: 'Latte', hex: '#B69077' },
  { id: 'moka', name: 'Moka', hex: '#8E6A57' },
];

export const FIGURES: FigureDef[] = [
  {
    id: 'peonia',
    name: 'Peonía',
    shortName: 'Peonía',
    price: 5200,
    units: 3,
    width: 31,
    blurb: 'Nuestra flor protagonista, de pétalos abundantes y volumen generoso.',
    defaultColor: 'durazno',
  },
  {
    id: 'rosa',
    name: 'Rosa',
    shortName: 'Rosa',
    price: 3800,
    units: 2,
    width: 23,
    blurb: 'Rosa clásica de capas suaves, ideal para acompañar o lucir sola.',
    defaultColor: 'rosa',
  },
  {
    id: 'mini',
    name: 'Rosa mini',
    shortName: 'Mini',
    price: 2600,
    units: 1,
    width: 16,
    blurb: 'Un detalle pequeño que rellena y da movimiento al arreglo.',
    defaultColor: 'coral',
  },
  {
    id: 'osito',
    name: 'Osito',
    shortName: 'Osito',
    price: 3900,
    units: 2,
    width: 22,
    blurb: 'Tiernura esculpida en cera, con carita y orejas redondeadas.',
    defaultColor: 'durazno',
  },
  {
    id: 'copo',
    name: 'Copo de nieve',
    shortName: 'Copo',
    price: 3200,
    units: 2,
    width: 22,
    blurb: 'Cristal de seis puntas con relieve, protagonista de la edición navideña.',
    defaultColor: 'marfil',
  },
  {
    id: 'nacimiento',
    name: 'Nacimiento',
    shortName: 'Nacimiento',
    price: 5900,
    units: 4,
    width: 32,
    blurb: 'Pesebre artesanal en cera: gruta tejida, Sagrada Familia, hojas verdes y flores blancas.',
    defaultColor: 'marfil',
  },
];

export const CONTAINERS: ContainerDef[] = [
  {
    id: 'redondo',
    name: 'Vaso Redondo',
    price: 7990,
    capacity: 10,
    dims: 'Ø 11 × 8 cm',
    description: 'El clásico de la casa. Vidrio soplado y base de cera vegetal.',
  },
  {
    id: 'ovalado',
    name: 'Fuente Ovalada',
    price: 10990,
    capacity: 11,
    dims: '19 × 11 × 7 cm',
    description: 'Más espacio para composiciones amplias, como ramos o el nacimiento.',
  },
  {
    id: 'cuadrado',
    name: 'Vaso Cuadrado',
    price: 8990,
    capacity: 8,
    dims: '10 × 10 × 8 cm',
    description: 'Líneas rectas y rincón cálido para piezas de autor.',
  },
];

export const figureById = (id: FigureTypeId): FigureDef => FIGURES.find((f) => f.id === id) ?? FIGURES[0];
export const colorById = (id: ColorId): ColorDef => COLORS.find((c) => c.id === id) ?? COLORS[0];
export const containerById = (id: ContainerId): ContainerDef =>
  CONTAINERS.find((c) => c.id === id) ?? CONTAINERS[0];

export interface DesignFigure {
  id: string;
  type: FigureTypeId;
  color: ColorId;
  /** Coordenadas normalizadas 0–100 dentro del lienzo. */
  x: number;
  y: number;
  rot: number;
}

export type PresetFigure = Omit<DesignFigure, 'id'>;

export interface Design {
  container: ContainerId;
  figures: DesignFigure[];
}

let idCounter = 0;
export function newFigureId(): string {
  idCounter += 1;
  return `f${Date.now().toString(36)}${idCounter.toString(36)}`;
}

export function presetToDesign(container: ContainerId, preset: PresetFigure[]): Design {
  return {
    container,
    figures: preset.map((f, i) => ({ ...f, id: `p${i}_${newFigureId()}` })),
  };
}

export function priceDesign(design: Design): number {
  const base = containerById(design.container).price;
  return base + design.figures.reduce((sum, f) => sum + figureById(f.type).price, 0);
}

export function unitsUsed(figures: Pick<DesignFigure, 'type'>[]): number {
  return figures.reduce((sum, f) => sum + figureById(f.type).units, 0);
}

export type AddCheck = { ok: true } | { ok: false; reason: string };

export function canAddFigure(
  figures: Pick<DesignFigure, 'type'>[],
  container: ContainerId,
  type: FigureTypeId,
): AddCheck {
  const cap = containerById(container).capacity;
  const used = unitsUsed(figures);
  const need = figureById(type).units;
  if (used + need > cap) {
    return {
      ok: false,
      reason: `No queda espacio suficiente en el ${containerById(container).name.toLowerCase()} para ${figureById(type).name}. Prueba con una figura más pequeña o cambia el formato.`,
    };
  }
  return { ok: true };
}

interface Bounds {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  shape: 'ellipse' | 'rect';
}

export const CONTAINER_BOUNDS: Record<ContainerId, Bounds> = {
  redondo: { cx: 50, cy: 52, rx: 30.5, ry: 28.5, shape: 'ellipse' },
  ovalado: { cx: 50, cy: 52, rx: 34.5, ry: 24.5, shape: 'ellipse' },
  cuadrado: { cx: 50, cy: 51, rx: 26.5, ry: 24.5, shape: 'rect' },
};

/** Mantiene el centro de una figura dentro de la cera del recipiente. */
export function clampToContainer(container: ContainerId, x: number, y: number): { x: number; y: number } {
  const b = CONTAINER_BOUNDS[container];
  if (b.shape === 'rect') {
    return {
      x: Math.min(b.cx + b.rx, Math.max(b.cx - b.rx, x)),
      y: Math.min(b.cy + b.ry, Math.max(b.cy - b.ry, y)),
    };
  }
  const dx = (x - b.cx) / b.rx;
  const dy = (y - b.cy) / b.ry;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d <= 1) return { x, y };
  return { x: b.cx + (dx / d) * b.rx, y: b.cy + (dy / d) * b.ry };
}

const AUTO_OFFSETS: Array<[number, number]> = [
  [0, 0],
  [-0.5, 0.42],
  [0.5, 0.42],
  [-0.52, -0.38],
  [0.52, -0.38],
  [0, 0.72],
  [0, -0.7],
  [-0.8, 0.05],
  [0.8, 0.05],
  [-0.35, 0.8],
  [0.35, 0.8],
];

/** Busca una posición libre (o semi libre) para agregar una figura con un toque. */
export function findAutoPosition(
  container: ContainerId,
  figures: Pick<DesignFigure, 'x' | 'y'>[],
  _type: FigureTypeId,
  salt = 0,
): { x: number; y: number } {
  const b = CONTAINER_BOUNDS[container];
  const candidates = AUTO_OFFSETS.map(([ox, oy], index) => {
    const pos = clampToContainer(container, b.cx + ox * b.rx, b.cy + oy * b.ry);
    const nearest = figures.length
      ? Math.min(...figures.map((f) => Math.hypot(f.x - pos.x, f.y - pos.y)))
      : 99;
    return { ...pos, nearest, index };
  });
  // Preferimos el primer hueco realmente libre; si no, el más despejado.
  const offset = salt % AUTO_OFFSETS.length;
  const rotated = [...candidates.slice(offset), ...candidates.slice(0, offset)];
  const free = rotated.find((c) => c.nearest >= 12);
  if (free) return { x: free.x, y: free.y };
  rotated.sort((a, c) => c.nearest - a.nearest);
  return { x: rotated[0].x, y: rotated[0].y };
}

/** Presets curados para empezar a diseñar con un clic. */
export interface BuilderPreset {
  id: string;
  name: string;
  container: ContainerId;
  figures: PresetFigure[];
}

export const BUILDER_PRESETS: BuilderPreset[] = [
  {
    id: 'ramo-mandarina',
    name: 'Ramo Mandarina',
    container: 'redondo',
    figures: [
      { type: 'rosa', color: 'mandarina', x: 50, y: 42, rot: -12 },
      { type: 'mini', color: 'mandarina', x: 36, y: 59, rot: 18 },
      { type: 'osito', color: 'mandarina', x: 62, y: 58, rot: 8 },
    ],
  },
  {
    id: 'duo-rosas',
    name: 'Dúo de Rosas',
    container: 'redondo',
    figures: [
      { type: 'rosa', color: 'marfil', x: 49, y: 37, rot: -6 },
      { type: 'mini', color: 'mandarina', x: 35, y: 53, rot: 22 },
      { type: 'peonia', color: 'durazno', x: 58, y: 61, rot: 12 },
    ],
  },
  {
    id: 'trio-copos',
    name: 'Trío de Copos',
    container: 'redondo',
    figures: [
      { type: 'osito', color: 'marfil', x: 38, y: 44, rot: -8 },
      { type: 'copo', color: 'durazno', x: 64, y: 42, rot: 4 },
      { type: 'copo', color: 'rosa', x: 37, y: 62, rot: 14 },
      { type: 'copo', color: 'marfil', x: 62, y: 62, rot: -6 },
    ],
  },
  {
    id: 'peonia-coral',
    name: 'Peonía Coral',
    container: 'ovalado',
    figures: [
      { type: 'peonia', color: 'coral', x: 50, y: 43, rot: 0 },
      { type: 'mini', color: 'rosa', x: 34, y: 62, rot: -18 },
      { type: 'mini', color: 'coral', x: 65, y: 62, rot: 16 },
    ],
  },
  {
    id: 'rosa-latte',
    name: 'Rosa Latte',
    container: 'redondo',
    figures: [{ type: 'rosa', color: 'latte', x: 50, y: 51, rot: -8 }],
  },
  {
    id: 'nacimiento',
    name: 'Nacimiento Belén',
    container: 'cuadrado',
    figures: [{ type: 'nacimiento', color: 'marfil', x: 50, y: 52, rot: 0 }],
  },
];
