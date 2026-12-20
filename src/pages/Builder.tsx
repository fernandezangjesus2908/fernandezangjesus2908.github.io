import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Layers,
  Link2,
  Move,
  Palette,
  Plus,
  Printer,
  RotateCcw,
  RotateCw,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CandleScene } from '../components/CandleScene';
import { FigureSvg } from '../components/FigureSvg';
import { Seo } from '../components/Seo';
import { SITE, STORAGE_KEYS } from '../config';
import { useStore } from '../context/StoreContext';
import {
  BUILDER_PRESETS,
  COLORS,
  CONTAINERS,
  FIGURES,
  canAddFigure,
  clampToContainer,
  colorById,
  containerById,
  figureById,
  findAutoPosition,
  newFigureId,
  presetToDesign,
  priceDesign,
  unitsUsed,
  type ColorId,
  type ContainerId,
  type Design,
  type DesignFigure,
  type FigureTypeId,
} from '../data/figures';
import { track } from '../lib/analytics';
import { formatPrice } from '../lib/format';
import { decodePattern, describePattern, encodePattern, patternUrlFromCode } from '../lib/pattern';
import { notify, openWhatsApp } from '../lib/whatsapp';

const ALLOWED_CONTAINERS = CONTAINERS.map((c) => c.id);
const ALLOWED_FIGURES = FIGURES.map((f) => f.id);
const ALLOWED_COLORS = COLORS.map((c) => c.id);

interface BuilderDraft {
  container: ContainerId;
  figures: DesignFigure[];
}

function isContainerId(value: unknown): value is ContainerId {
  return typeof value === 'string' && (ALLOWED_CONTAINERS as string[]).includes(value);
}

function isFigureType(value: unknown): value is FigureTypeId {
  return typeof value === 'string' && (ALLOWED_FIGURES as string[]).includes(value);
}

function isColorId(value: unknown): value is ColorId {
  return typeof value === 'string' && (ALLOWED_COLORS as string[]).includes(value);
}

function sanitizeDraft(raw: unknown): BuilderDraft | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as { container?: unknown; figures?: unknown };
  if (!isContainerId(data.container) || !Array.isArray(data.figures)) return null;
  const figures: DesignFigure[] = [];
  for (const item of data.figures.slice(0, 14)) {
    if (!item || typeof item !== 'object') continue;
    const f = item as Partial<DesignFigure>;
    if (!isFigureType(f.type) || !isColorId(f.color)) continue;
    if (typeof f.x !== 'number' || typeof f.y !== 'number' || !Number.isFinite(f.x) || !Number.isFinite(f.y)) continue;
    const pos = clampToContainer(data.container, f.x, f.y);
    figures.push({
      id: typeof f.id === 'string' && f.id ? f.id : newFigureId(),
      type: f.type,
      color: f.color,
      x: pos.x,
      y: pos.y,
      rot: typeof f.rot === 'number' && Number.isFinite(f.rot) ? f.rot : 0,
    });
  }
  return { container: data.container, figures };
}

function loadInitialDesign(): { design: Design; source: 'link' | 'preset' | 'draft' | 'default' } {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('d');
    if (code) {
      const decoded = decodePattern(code);
      if (decoded) {
        return { design: presetToDesign(decoded.container, decoded.figures), source: 'link' };
      }
    }
    const presetId = params.get('preset');
    if (presetId) {
      const preset = BUILDER_PRESETS.find((p) => p.id === presetId);
      if (preset) return { design: presetToDesign(preset.container, preset.figures), source: 'preset' };
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.builderDraft);
      if (raw) {
        const draft = sanitizeDraft(JSON.parse(raw));
        if (draft && draft.figures.length) return { design: draft, source: 'draft' };
      }
    } catch {
      /* borrador corrupto o almacenamiento bloqueado */
    }
  }
  const fallback = BUILDER_PRESETS.find((p) => p.id === 'duo-rosas') ?? BUILDER_PRESETS[0];
  return { design: presetToDesign(fallback.container, fallback.figures), source: 'default' };
}

function normalizeAngle(angle: number): number {
  let next = angle % 360;
  if (next > 180) next -= 360;
  if (next < -180) next += 360;
  return Math.round(next);
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* probamos el método clásico */
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

interface PaletteGhost {
  type: FigureTypeId;
  color: ColorId;
  x: number;
  y: number;
  overCanvas: boolean;
}

export function Builder() {
  const { addItem } = useStore();
  const [initial] = useState(loadInitialDesign);
  const [container, setContainer] = useState<ContainerId>(initial.design.container);
  const [figures, setFigures] = useState<DesignFigure[]>(initial.design.figures);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeColor, setActiveColor] = useState<ColorId>(
    initial.design.figures[0]?.color ?? 'durazno',
  );
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [ghost, setGhost] = useState<PaletteGhost | null>(null);
  const [copied, setCopied] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    id: string;
    pointerId: number;
    offsetX: number;
    offsetY: number;
    moved: boolean;
    type: FigureTypeId;
  } | null>(null);
  const paletteDragRef = useRef<{
    type: FigureTypeId;
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
    target: HTMLElement;
  } | null>(null);
  const saltRef = useRef(0);
  const copiedTimer = useRef<number | null>(null);

  const selected = figures.find((f) => f.id === selectedId) ?? null;
  const selectedDef = selected ? figureById(selected.type) : null;
  const used = unitsUsed(figures);
  const capacity = containerById(container).capacity;
  const total = priceDesign({ container, figures });
  const code = useMemo(() => encodePattern(container, figures), [container, figures]);
  const summary = useMemo(() => describePattern(container, figures), [container, figures]);

  const grouped = useMemo(() => {
    const map = new Map<string, { type: FigureTypeId; color: ColorId; count: number }>();
    for (const f of figures) {
      const key = `${f.type}|${f.color}`;
      const current = map.get(key);
      if (current) current.count += 1;
      else map.set(key, { type: f.type, color: f.color, count: 1 });
    }
    return Array.from(map.values());
  }, [figures]);

  /* Apertura del diseñador (una sola vez) */
  useEffect(() => {
    track('builder_open', {
      source: initial.source,
      container: initial.design.container,
      figures_count: initial.design.figures.length,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Borrador + URL compartible */
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.builderDraft, JSON.stringify({ container, figures }));
    } catch {
      /* sin almacenamiento: el diseño sigue vivo en memoria */
    }
    const url = figures.length ? `/diseno?d=${code}` : '/diseno';
    try {
      window.history.replaceState(window.history.state, '', url);
    } catch {
      /* algunos navegadores restringen history en file:// */
    }
    setJustSaved(true);
    const timer = window.setTimeout(() => setJustSaved(false), 1400);
    return () => window.clearTimeout(timer);
  }, [container, figures, code]);

  useEffect(() => {
    return () => {
      if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
    };
  }, []);

  const addFigure = useCallback(
    (type: FigureTypeId, at?: { x: number; y: number }, placement: 'drag' | 'auto' = 'auto'): boolean => {
      const check = canAddFigure(figures, container, type);
      if (!check.ok) {
        notify('Casi sin espacio', check.reason);
        return false;
      }
      const pos = at
        ? clampToContainer(container, at.x, at.y)
        : findAutoPosition(container, figures, type, saltRef.current++);
      const figure: DesignFigure = {
        id: newFigureId(),
        type,
        color: activeColor,
        x: Math.round(pos.x * 10) / 10,
        y: Math.round(pos.y * 10) / 10,
        rot: type === 'nacimiento' ? 0 : Math.round((Math.random() * 18 - 9) * 10) / 10,
      };
      setFigures((prev) => [...prev, figure]);
      setSelectedId(figure.id);
      track('builder_figure_add', {
        figure_type: type,
        figure_color: activeColor,
        container,
        placement,
      });
      return true;
    },
    [figures, container, activeColor],
  );

  const updateFigure = useCallback((id: string, patch: Partial<DesignFigure>) => {
    setFigures((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  }, []);

  const removeFigure = useCallback((id: string) => {
    setFigures((prev) => prev.filter((f) => f.id !== id));
    setSelectedId((current) => (current === id ? null : current));
  }, []);

  const selectFigure = useCallback(
    (id: string) => {
      setSelectedId(id);
      const fig = figures.find((f) => f.id === id);
      if (fig) setActiveColor(fig.color);
    },
    [figures],
  );

  const applyPreset = (presetId: string) => {
    const preset = BUILDER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const next = presetToDesign(preset.container, preset.figures);
    setContainer(next.container);
    setFigures(next.figures);
    setSelectedId(null);
    setActiveColor(next.figures[0]?.color ?? 'durazno');
    track('builder_preset_apply', { preset: preset.id });
  };

  const clearDesign = () => {
    setFigures([]);
    setSelectedId(null);
    track('builder_clear', { container });
  };

  const switchContainer = (id: ContainerId) => {
    if (id === container) return;
    const nextCap = containerById(id).capacity;
    if (used > nextCap) {
      notify(
        'Este recipiente es más pequeño',
        `Tu diseño ocupa ${used} espacios y ${containerById(id).name} tiene capacidad para ${nextCap}. Quita alguna figura o elige otro recipiente.`,
      );
      return;
    }
    setContainer(id);
    setFigures((prev) =>
      prev.map((f) => {
        const pos = clampToContainer(id, f.x, f.y);
        return { ...f, x: Math.round(pos.x * 10) / 10, y: Math.round(pos.y * 10) / 10 };
      }),
    );
    track('builder_container_change', { container: id });
  };

  const changeColor = (color: ColorId) => {
    setActiveColor(color);
    if (selected) {
      setFigures((prev) => prev.map((f) => (f.id === selected.id ? { ...f, color } : f)));
      track('builder_figure_recolor', { figure_type: selected.type, figure_color: color });
    }
  };

  const rotateSelected = (delta: number) => {
    if (!selected) return;
    updateFigure(selected.id, { rot: normalizeAngle(selected.rot + delta) });
  };

  const bringToFront = () => {
    if (!selected) return;
    setFigures((prev) => [...prev.filter((f) => f.id !== selected.id), selected]);
  };

  const duplicateSelected = (): boolean => {
    if (!selected) return false;
    const check = canAddFigure(figures, container, selected.type);
    if (!check.ok) {
      notify('Casi sin espacio', check.reason);
      return false;
    }
    const pos = clampToContainer(container, selected.x + 7, selected.y + 5);
    const clone: DesignFigure = {
      ...selected,
      id: newFigureId(),
      x: Math.round(pos.x * 10) / 10,
      y: Math.round(pos.y * 10) / 10,
      rot: normalizeAngle(selected.rot + 14),
    };
    setFigures((prev) => [...prev, clone]);
    setSelectedId(clone.id);
    track('builder_figure_duplicate', { figure_type: selected.type });
    return true;
  };

  /* --- Arrastrar figuras ya colocadas --- */
  const onFigurePointerDown = (event: ReactPointerEvent<HTMLDivElement>, id: string) => {
    const stage = stageRef.current;
    const figure = figures.find((f) => f.id === id);
    if (!stage || !figure) return;
    const rect = stage.getBoundingClientRect();
    const centerX = rect.left + (figure.x / 100) * rect.width;
    const centerY = rect.top + (figure.y / 100) * rect.height;
    dragRef.current = {
      id,
      pointerId: event.pointerId,
      offsetX: event.clientX - centerX,
      offsetY: event.clientY - centerY,
      moved: false,
      type: figure.type,
    };
    try {
      stage.setPointerCapture(event.pointerId);
    } catch {
      /* punteros sintéticos pueden no soportar captura */
    }
    setDraggingId(id);
  };

  const onStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const stage = stageRef.current;
    if (!drag || !stage || drag.pointerId !== event.pointerId) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const rawX = ((event.clientX - drag.offsetX - rect.left) / rect.width) * 100;
    const rawY = ((event.clientY - drag.offsetY - rect.top) / rect.height) * 100;
    const pos = clampToContainer(container, rawX, rawY);
    drag.moved = true;
    updateFigure(drag.id, { x: Math.round(pos.x * 10) / 10, y: Math.round(pos.y * 10) / 10 });
  };

  const endStageDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const stage = stageRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    try {
      if (stage?.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    } catch {
      /* ignorar */
    }
    if (drag.moved) track('builder_figure_move', { figure_type: drag.type, container });
    dragRef.current = null;
    setDraggingId(null);
  };

  const onFigureKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>, id: string) => {
    const figure = figures.find((f) => f.id === id);
    if (!figure) return;
    const key = event.key;
    if (key === 'Delete' || key === 'Backspace') {
      event.preventDefault();
      removeFigure(id);
      return;
    }
    if (key === 'Escape') {
      setSelectedId(null);
      return;
    }
    if (key === 'r' || key === 'R') {
      event.preventDefault();
      updateFigure(id, { rot: normalizeAngle(figure.rot + (event.shiftKey ? -15 : 15)) });
      return;
    }
    if (key === '[' || key === ']') {
      event.preventDefault();
      updateFigure(id, { rot: normalizeAngle(figure.rot + (key === ']' ? 15 : -15)) });
      return;
    }
    const delta = event.shiftKey ? 5 : 2;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-delta, 0],
      ArrowRight: [delta, 0],
      ArrowUp: [0, -delta],
      ArrowDown: [0, delta],
    };
    const move = moves[key];
    if (!move) return;
    event.preventDefault();
    const pos = clampToContainer(container, figure.x + move[0], figure.y + move[1]);
    updateFigure(id, { x: Math.round(pos.x * 10) / 10, y: Math.round(pos.y * 10) / 10 });
  };

  /* --- Arrastrar desde la paleta --- */
  const onPalettePointerDown = (event: ReactPointerEvent<HTMLDivElement>, type: FigureTypeId) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const target = event.currentTarget;
    try {
      target.setPointerCapture(event.pointerId);
    } catch {
      /* ignorar */
    }
    paletteDragRef.current = {
      type,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      target,
    };
  };

  const onPalettePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = paletteDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
    if (!drag.moved && distance < 7) return;
    drag.moved = true;
    const rect = stageRef.current?.getBoundingClientRect();
    const overCanvas = Boolean(
      rect &&
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom,
    );
    setGhost({ type: drag.type, color: activeColor, x: event.clientX, y: event.clientY, overCanvas });
  };

  const onPalettePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = paletteDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    paletteDragRef.current = null;
    setGhost(null);
    try {
      if (drag.target.hasPointerCapture(event.pointerId)) drag.target.releasePointerCapture(event.pointerId);
    } catch {
      /* ignorar */
    }
    if (!drag.moved) {
      addFigure(drag.type);
      return;
    }
    const rect = stageRef.current?.getBoundingClientRect();
    if (
      rect &&
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom
    ) {
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      addFigure(drag.type, { x, y }, 'drag');
    }
  };

  const onPalettePointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = paletteDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    paletteDragRef.current = null;
    setGhost(null);
  };

  /* --- Compra y compartir --- */
  const handleAddToCart = () => {
    if (!figures.length) {
      notify('Tu velar está vacío', 'Arrastra al menos una figura al recipiente para agregarlo a tu bolsa.');
      return;
    }
    const itemId = `custom-${code}`;
    const pattern = {
      container,
      figures: figures.map((f) => ({ type: f.type, color: f.color, x: f.x, y: f.y, rot: f.rot })),
    };
    addItem({
      id: itemId,
      kind: 'custom',
      name: 'Diseño personalizado',
      price: total,
      category: 'Diseño personalizado',
      summary,
      pattern,
      patternCode: code,
    });
    track('add_to_cart', {
      currency: SITE.currency,
      value: total,
      items: [
        {
          item_id: itemId,
          item_name: 'Diseño personalizado',
          item_category: 'Diseño personalizado',
          item_variant: summary,
          price: total,
          quantity: 1,
        },
      ],
      location: 'builder',
    });
  };

  const handleWhatsAppDesign = () => {
    if (!figures.length) {
      notify('Tu velar está vacío', 'Agrega al menos una figura antes de enviar tu diseño por WhatsApp.');
      return;
    }
    const link = patternUrlFromCode(code);
    const message = [
      'Hola Maison Dao, diseñé mi propio velar y quiero pedirlo:',
      '',
      `Patrón: ${summary}`,
      `Total: ${formatPrice(total)}`,
      `Ver mi diseño: ${link}`,
      '',
      '¿Me confirman disponibilidad y plazo de entrega? ¡Gracias!',
    ].join('\n');
    track('whatsapp_click', { location: 'builder', value: total, currency: SITE.currency });
    openWhatsApp(message);
  };

  const handleCopyLink = async () => {
    const link = patternUrlFromCode(code);
    const ok = await copyToClipboard(link);
    track('share_pattern', { method: 'copy_link', container, figures_count: figures.length });
    if (ok) {
      setCopied(true);
      if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 2200);
      notify('Enlace copiado', 'Compártelo o guárdalo para volver a abrir exactamente este diseño.');
    } else {
      notify('Copia este enlace', `Abre este enlace para ver tu diseño: ${link}`);
    }
  };

  const activeColorDef = colorById(activeColor);

  return (
    <>
      <Seo
        title="Diseña tu velar figura por figura"
        description="Arrastra peonías, rosas, ositos, copos de nieve o un nacimiento dentro del recipiente, elige colores y compra tu diseño. Nosotros seguimos tu patrón exacto."
        path="/diseno"
        noindex
      />

      <section className="builder-page">
        <div className="container">
          <header className="builder-head">
            <div>
              <span className="eyebrow">
                <span className="eyebrow__line" aria-hidden="true" /> El diseñador Maison Dao
              </span>
              <h1>
                Arma tu velar, <em>a tu manera</em>
              </h1>
            </div>
            <div className="builder-head__side">
              <p>
                Arrastra las figuras al recipiente, mueve y gira cada pieza, y juega con los colores. Guardamos tu
                patrón para replicarlo tal cual en el taller.
              </p>
              <div className="builder-head__badges">
                <span>
                  <Check size={14} /> Se guarda automáticamente
                </span>
                <span>
                  <Sparkles size={14} /> Sin registro
                </span>
              </div>
            </div>
          </header>

          <div className="builder-layout">
            {/* Panel izquierdo */}
            <aside className="builder-panel builder-panel--left" aria-label="Herramientas de diseño">
              <div className="panel-block">
                <div className="panel-block__title">
                  <span className="step-dot">1</span>
                  <h2>Elige el recipiente</h2>
                </div>
                <div className="container-options">
                  {CONTAINERS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`container-option ${container === c.id ? 'is-active' : ''}`}
                      onClick={() => switchContainer(c.id)}
                      aria-pressed={container === c.id}
                    >
                      <span className={`container-option__shape container-option__shape--${c.id}`} aria-hidden="true" />
                      <span className="container-option__text">
                        <strong>{c.name}</strong>
                        <small>
                          {c.dims} · {c.capacity} espacios
                        </small>
                      </span>
                      <span className="container-option__price">{formatPrice(c.price)}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="panel-block">
                <div className="panel-block__title">
                  <span className="step-dot">2</span>
                  <h2>Arrastra tus figuras</h2>
                </div>
                <p className="panel-hint">
                  <Move size={14} /> Arrastra al recipiente o toca una figura para agregarla.
                </p>
                <div className="palette-grid">
                  {FIGURES.map((def) => (
                    <div
                      key={def.id}
                      className="palette-card"
                      role="button"
                      tabIndex={0}
                      aria-label={`${def.name}, ${formatPrice(def.price)}. Arrastra al recipiente o presiona Enter para agregar.`}
                      data-figure-palette={def.id}
                      onPointerDown={(e) => onPalettePointerDown(e, def.id)}
                      onPointerMove={onPalettePointerMove}
                      onPointerUp={onPalettePointerUp}
                      onPointerCancel={onPalettePointerCancel}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          addFigure(def.id);
                        }
                      }}
                    >
                      <span className="palette-card__art">
                        <FigureSvg type={def.id} color={def.id === 'nacimiento' ? colorById('marfil').hex : activeColorDef.hex} />
                      </span>
                      <span className="palette-card__info">
                        <strong>{def.name}</strong>
                        <small>
                          {formatPrice(def.price)} · {def.units} {def.units === 1 ? 'espacio' : 'espacios'}
                        </small>
                      </span>
                      <span className="palette-card__plus" aria-hidden="true">
                        <Plus size={14} />
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="panel-block">
                <div className="panel-block__title">
                  <span className="step-dot">3</span>
                  <h2>{selected ? 'Color de tu figura' : 'Elige el color'}</h2>
                </div>
                <p className="panel-hint">
                  <Palette size={14} />{' '}
                  {selected
                    ? `Aplicando a ${selectedDef?.name.toLowerCase()}. Toca otro tono para cambiarlo.`
                    : 'Se usará en las próximas figuras que agregues.'}
                </p>
                <div className="color-grid" role="radiogroup" aria-label="Color de la cera">
                  {COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={activeColor === c.id}
                      className={`color-chip ${activeColor === c.id ? 'is-active' : ''}`}
                      onClick={() => changeColor(c.id)}
                      title={c.name}
                    >
                      <span className="color-chip__swatch" style={{ background: c.hex }}>
                        {activeColor === c.id && <Check size={13} />}
                      </span>
                      <small>{c.name}</small>
                    </button>
                  ))}
                </div>
              </div>
            </aside>

            {/* Centro: lienzo */}
            <div className="builder-center">
              <div className="designer-toolbar" aria-live="polite">
                {selected && selectedDef ? (
                  <>
                    <span className="designer-toolbar__selected">
                      <i style={{ background: colorById(selected.color).hex }} aria-hidden="true" />
                      <strong>{selectedDef.name}</strong>
                      <small>{colorById(selected.color).name}</small>
                    </span>
                    <div className="designer-toolbar__tools">
                      <button type="button" className="tool-btn" onClick={() => rotateSelected(-15)} aria-label="Girar 15 grados a la izquierda" title="Girar a la izquierda">
                        <RotateCcw size={17} />
                      </button>
                      <button type="button" className="tool-btn" onClick={() => rotateSelected(15)} aria-label="Girar 15 grados a la derecha" title="Girar a la derecha">
                        <RotateCw size={17} />
                      </button>
                      <button type="button" className="tool-btn" onClick={bringToFront} aria-label="Traer al frente" title="Traer al frente">
                        <Layers size={17} />
                      </button>
                      <button type="button" className="tool-btn" onClick={() => duplicateSelected()} aria-label="Duplicar figura" title="Duplicar">
                        <Copy size={17} />
                      </button>
                      <span className="tool-divider" aria-hidden="true" />
                      <button
                        type="button"
                        className="tool-btn tool-btn--danger"
                        onClick={() => selected && removeFigure(selected.id)}
                        aria-label="Eliminar figura seleccionada"
                        title="Eliminar"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </>
                ) : (
                  <span className="designer-toolbar__hint">
                    <Move size={15} /> Toca una figura del recipiente para moverla, girarla o cambiar su color.
                  </span>
                )}
              </div>

              <div
                className={`designer-stage ${draggingId ? 'is-dragging' : ''} ${ghost?.overCanvas ? 'is-drop-target' : ''}`}
                onPointerMove={onStagePointerMove}
                onPointerUp={endStageDrag}
                onPointerCancel={endStageDrag}
              >
                <div className="designer-stage__top">
                  <span className="eyebrow">Lienzo · {containerById(container).name}</span>
                  <span className="designer-stage__dims">{containerById(container).dims}</span>
                </div>
                <CandleScene
                  container={container}
                  figures={figures}
                  interactive
                  selectedId={selectedId}
                  stageRef={stageRef}
                  onSelectFigure={selectFigure}
                  onFigurePointerDown={onFigurePointerDown}
                  onFigureKeyDown={onFigureKeyDown}
                  onBackgroundPointerDown={() => setSelectedId(null)}
                  className="designer-canvas"
                  ariaLabel="Lienzo de diseño: arrastra las figuras dentro del recipiente"
                />
                {figures.length === 0 && (
                  <div className="designer-empty" aria-hidden="true">
                    <span>
                      <Plus size={20} />
                    </span>
                    <strong>Tu velar está vacío</strong>
                    <p>Arrastra una figura desde la paleta o toca una para empezar.</p>
                  </div>
                )}
                {ghost?.overCanvas && (
                  <div className="designer-drop-hint" aria-hidden="true">
                    Suelta para colocar tu {figureById(ghost.type).name.toLowerCase()}
                  </div>
                )}
              </div>

              <div className="designer-meter">
                <div className="designer-meter__label">
                  <span>Espacio utilizado</span>
                  <strong>
                    {used} / {capacity}
                  </strong>
                </div>
                <div className="meter-bar" role="progressbar" aria-valuemin={0} aria-valuemax={capacity} aria-valuenow={used} aria-label="Espacio utilizado en el recipiente">
                  <span style={{ width: `${Math.min(100, (used / capacity) * 100)}%` }} />
                </div>
                <p className="designer-meter__tip">Consejo: usa las flechas del teclado para mover la figura seleccionada y «R» para girarla.</p>
              </div>

              <div className="preset-row">
                <span className="preset-row__label">O parte de una inspiración:</span>
                <div className="preset-row__chips">
                  {BUILDER_PRESETS.map((preset) => (
                    <button key={preset.id} type="button" className="preset-chip" onClick={() => applyPreset(preset.id)}>
                      {preset.name}
                    </button>
                  ))}
                  {figures.length > 0 && (
                    <button type="button" className="preset-chip preset-chip--clear" onClick={clearDesign}>
                      <X size={13} /> Vaciar
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Panel derecho: resumen */}
            <aside className="builder-panel builder-panel--right" aria-label="Resumen de tu diseño">
              <div className="summary-card">
                <div className="summary-card__head">
                  <div>
                    <span className="eyebrow">Resumen</span>
                    <h2>Tu velar</h2>
                  </div>
                  <span className={`autosave ${justSaved ? 'is-visible' : ''}`}>
                    <Check size={13} /> Guardado
                  </span>
                </div>

                <div className="summary-base">
                  <span className={`container-option__shape container-option__shape--${container}`} aria-hidden="true" />
                  <div>
                    <strong>{containerById(container).name}</strong>
                    <small>{containerById(container).dims}</small>
                  </div>
                  <span>{formatPrice(containerById(container).price)}</span>
                </div>

                {grouped.length > 0 ? (
                  <ul className="summary-items">
                    {grouped.map((group) => {
                      const def = figureById(group.type);
                      const color = colorById(group.color);
                      return (
                        <li key={`${group.type}-${group.color}`}>
                          <span className="summary-items__dot" style={{ background: color.hex }} aria-hidden="true" />
                          <div>
                            <strong>
                              {group.count > 1 ? `${group.count} × ` : ''}
                              {def.name}
                            </strong>
                            <small>{color.name}</small>
                          </div>
                          <span>{formatPrice(def.price * group.count)}</span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="summary-empty">Aún no has agregado figuras. Arrastra las que quieras desde la paleta.</p>
                )}

                <div className="summary-totals">
                  <div>
                    <span>Recipiente</span>
                    <span>{formatPrice(containerById(container).price)}</span>
                  </div>
                  <div>
                    <span>Figuras ({figures.length})</span>
                    <span>{formatPrice(total - containerById(container).price)}</span>
                  </div>
                  <div className="summary-total">
                    <span>Total</span>
                    <strong>{formatPrice(total)}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn--primary btn--block btn--lg"
                  onClick={handleAddToCart}
                  disabled={!figures.length}
                >
                  <ShoppingBag size={18} /> Agregar a la bolsa
                </button>
                <button type="button" className="btn btn--whatsapp btn--block" onClick={handleWhatsAppDesign}>
                  <Sparkles size={16} /> Pedir este diseño por WhatsApp
                </button>

                <div className="summary-share">
                  <button type="button" className="text-btn" onClick={handleCopyLink}>
                    {copied ? <Check size={15} /> : <Link2 size={15} />} {copied ? 'Enlace copiado' : 'Copiar enlace del diseño'}
                  </button>
                  <Link to={`/patron?d=${code}`} className="text-btn" target="_blank" rel="noopener noreferrer">
                    <Printer size={15} /> Ver hoja de taller
                  </Link>
                </div>

                <p className="summary-note">
                  Al comprar recibirás una hoja de patrón con tu diseño para que el taller lo replique exactamente
                  como lo armaste.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Barra de compra móvil */}
      <div className="builder-mobile-bar">
        <div>
          <small>Total</small>
          <strong>{formatPrice(total)}</strong>
        </div>
        <button type="button" className="btn btn--primary" onClick={handleAddToCart} disabled={!figures.length}>
          <ShoppingBag size={17} /> Agregar a la bolsa
        </button>
      </div>

      {/* Fantasma al arrastrar desde la paleta */}
      {ghost && (
        <div
          className={`drag-ghost ${ghost.overCanvas ? 'is-over' : ''}`}
          style={{ left: ghost.x, top: ghost.y, width: `${figureById(ghost.type).width * 2.6}px` }}
          aria-hidden="true"
        >
          <FigureSvg type={ghost.type} color={colorById(ghost.color).hex} />
        </div>
      )}
    </>
  );
}
