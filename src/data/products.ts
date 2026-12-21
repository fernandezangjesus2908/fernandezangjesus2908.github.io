import { containerById, figureById, type PresetFigure, type ContainerId, type FigureTypeId, type ColorId } from './figures.js';

export type CategoryId = 'flores' | 'navidad';

export const CATEGORIES: Array<{ id: CategoryId | 'todos'; name: string }> = [
  { id: 'todos', name: 'Toda la colección' },
  { id: 'flores', name: 'Flores & ramos' },
  { id: 'navidad', name: 'Edición navideña' },
];

export interface ProductVisual {
  container: ContainerId;
  figures: PresetFigure[];
}

export interface Product {
  id: string;
  name: string;
  category: CategoryId;
  badge?: string;
  featured: boolean;
  price: number;
  shortDescription: string;
  description: string;
  details: string[];
  size: string;
  /** Foto principal (archivo en /public/fotos). */
  image: string;
  /** Galería opcional de fotos reales. */
  gallery: string[];
  visual: ProductVisual;
}

interface ProductSeed extends Omit<Product, 'price' | 'size'> {}

function withPrice(seed: ProductSeed): Product {
  const base = containerById(seed.visual.container);
  const price =
    base.price + seed.visual.figures.reduce((sum, f) => sum + figureById(f.type).price, 0);
  return { ...seed, price, size: `${base.name} · ${base.dims}` };
}

const seeds: ProductSeed[] = [
  {
    id: 'ramo-mandarina',
    name: 'Ramo Mandarina',
    category: 'flores',
    badge: 'Más vendido',
    featured: true,
    shortDescription: 'Rosa, rosa mini y osito en un abrazo mandarina.',
    description:
      'Nuestro ramo más querido: una rosa de pétalos suaves, una rosa mini y un osito tallado a mano que descansan sobre cera vegetal color marfil. Una explosión cálida de mandarina para alegrar un escritorio, una mesa de noche o el día de alguien.',
    details: [
      'Rosa + rosa mini + osito, todos en tono mandarina',
      'Vaso redondo de vidrio soplado, reutilizable',
      'Cera vegetal de soya y mecha de algodón',
      'Se entrega en caja de regalo con papel de seda',
    ],
    image: '/fotos/ramo-mandarina.webp',
    gallery: ['/fotos/ramo-mandarina.webp', '/fotos/taller.webp'],
    visual: {
      container: 'redondo',
      figures: [
        { type: 'rosa', color: 'mandarina', x: 50, y: 42, rot: -12 },
        { type: 'mini', color: 'mandarina', x: 36, y: 59, rot: 18 },
        { type: 'osito', color: 'mandarina', x: 62, y: 58, rot: 8 },
      ],
    },
  },
  {
    id: 'duo-rosas',
    name: 'Dúo de Rosas',
    category: 'flores',
    badge: 'Favorito',
    featured: true,
    shortDescription: 'Peonía durazno, rosa marfil y un guiño mandarina.',
    description:
      'Una composición de inspiración romántica: la peonía durazno aporta volumen, la rosa marfil ilumina y la rosa mini mandarina rompe la monotonía. El regalo perfecto para aniversarios, cumpleaños o simplemente para decir “pensé en ti”.',
    details: [
      'Peonía + rosa + rosa mini en paleta durazno, marfil y mandarina',
      'Vaso redondo de vidrio soplado, reutilizable',
      'Cera vegetal de soya y mecha de algodón',
      'Se entrega en caja de regalo con papel de seda',
    ],
    image: '/fotos/duo-rosas.webp',
    gallery: ['/fotos/duo-rosas.webp', '/fotos/peonia-coral.webp'],
    visual: {
      container: 'redondo',
      figures: [
        { type: 'rosa', color: 'marfil', x: 49, y: 37, rot: -6 },
        { type: 'mini', color: 'mandarina', x: 35, y: 53, rot: 22 },
        { type: 'peonia', color: 'durazno', x: 58, y: 61, rot: 12 },
      ],
    },
  },
  {
    id: 'peonia-coral',
    name: 'Peonía Coral',
    category: 'flores',
    featured: true,
    shortDescription: 'Una peonía coral protagonista con dos rosas mini.',
    description:
      'Una pieza de líneas generosas montada en fuente ovalada. La peonía coral ocupa el centro mientras dos rosas mini en rosa y coral enmarcan la composición, como un pequeño jardín de cera para tu mesa de centro. Llega en su caja de regalo con lazo y papel de seda.',
    details: [
      'Peonía coral + dos rosas mini (rosa y coral)',
      'Fuente ovalada de vidrio soplado, reutilizable',
      'Cera vegetal de soya y mecha de algodón',
      'Se entrega en caja de regalo con lazo y papel de seda',
    ],
    image: '/fotos/peonia-coral.webp',
    gallery: ['/fotos/peonia-coral.webp', '/fotos/duo-rosas.webp'],
    visual: {
      container: 'ovalado',
      figures: [
        { type: 'peonia', color: 'coral', x: 50, y: 43, rot: 0 },
        { type: 'mini', color: 'rosa', x: 34, y: 62, rot: -18 },
        { type: 'mini', color: 'coral', x: 65, y: 62, rot: 16 },
      ],
    },
  },
  {
    id: 'rosa-latte',
    name: 'Rosa Latte',
    category: 'flores',
    featured: false,
    shortDescription: 'Una sola rosa en tono latte, serena y envolvente.',
    description:
      'La elegancia de una sola rosa. Su tono latte, entre café suave y arena, combina con cualquier rincón y aporta una calidez discreta. Ideal para quienes prefieren lo simple bien hecho.',
    details: [
      'Rosa grande en tono latte',
      'Vaso redondo de vidrio soplado, reutilizable',
      'Cera vegetal de soya y mecha de algodón',
      'Se entrega en caja de regalo con papel de seda',
    ],
    image: '/fotos/rosa-latte.webp',
    gallery: ['/fotos/rosa-latte.webp', '/fotos/taller.webp'],
    visual: {
      container: 'redondo',
      figures: [{ type: 'rosa', color: 'latte', x: 50, y: 51, rot: -8 }],
    },
  },
  {
    id: 'trio-copos',
    name: 'Trío de Copos',
    category: 'navidad',
    badge: 'Edición navideña',
    featured: true,
    shortDescription: 'Tres copos de nieve y un osito para la mesa navideña.',
    description:
      'Copos de nieve en durazno, rosa y marfil acompañados de un osito marfil. Una escena dulce y luminosa para la temporada navideña, perfecta como centro de mesa o para acompañar la espera de diciembre.',
    details: [
      'Tres copos de nieve (durazno, rosa y marfil) + osito marfil',
      'Vaso redondo de vidrio soplado, reutilizable',
      'Cera vegetal de soya y mecha de algodón',
      'Se entrega en caja de regalo con papel de seda',
    ],
    image: '/fotos/trio-copos.webp',
    gallery: ['/fotos/trio-copos.webp', '/fotos/taller.webp'],
    visual: {
      container: 'redondo',
      figures: [
        { type: 'osito', color: 'marfil', x: 38, y: 44, rot: -8 },
        { type: 'copo', color: 'durazno', x: 64, y: 42, rot: 4 },
        { type: 'copo', color: 'rosa', x: 37, y: 62, rot: 14 },
        { type: 'copo', color: 'marfil', x: 62, y: 62, rot: -6 },
      ],
    },
  },
  {
    id: 'nacimiento-belen',
    name: 'Nacimiento Belén',
    category: 'navidad',
    badge: 'Nuevo',
    featured: false,
    shortDescription: 'Pesebre artesanal en cera con hojas verdes y flores blancas.',
    description:
      'Un nacimiento esculpido en cera marfil: la gruta de relieve tejido, la Sagrada Familia alrededor del pesebre, hojas verdes hechas a mano y un ramito de flores blancas en la cima. Una pieza para renovar la tradición y regalar calma en cada Navidad.',
    details: [
      'Nacimiento artesanal en cera marfil con hojas verdes pintadas a mano',
      'Vaso cuadrado de vidrio soplado, reutilizable',
      'Cera vegetal de soya y mecha de algodón',
      'Se entrega en caja de regalo con papel de seda',
    ],
    image: '/fotos/nacimiento-belen.webp',
    gallery: ['/fotos/nacimiento-belen.webp', '/fotos/nacimiento-belen-2.webp'],
    visual: {
      container: 'cuadrado',
      figures: [{ type: 'nacimiento', color: 'marfil', x: 50, y: 52, rot: 0 }],
    },
  },
];

export const PRODUCTS: Product[] = seeds.map(withPrice);

export const productById = (id: string): Product | undefined => PRODUCTS.find((p) => p.id === id);
export const featuredProducts = (): Product[] => PRODUCTS.filter((p) => p.featured);
export const categoryName = (id: CategoryId): string =>
  CATEGORIES.find((c) => c.id === id)?.name ?? id;

export type { FigureTypeId, ColorId, ContainerId };
