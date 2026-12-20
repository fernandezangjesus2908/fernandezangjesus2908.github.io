import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy, Palette, Pencil, Printer, Scissors } from 'lucide-react';
import { CandleScene, presetFigures } from '../components/CandleScene';
import { FigureSvg } from '../components/FigureSvg';
import { Seo } from '../components/Seo';
import {
  colorById,
  containerById,
  figureById,
  unitsUsed,
  type ColorId,
  type FigureTypeId,
} from '../data/figures';
import { formatPrice } from '../lib/format';
import { decodePattern, describePattern, patternUrlFromCode } from '../lib/pattern';

function zoneLabel(x: number, y: number): string {
  const vertical = y < 42 ? 'arriba' : y > 63 ? 'abajo' : 'al centro';
  const horizontal = x < 40 ? 'a la izquierda' : x > 60 ? 'a la derecha' : '';
  if (vertical === 'al centro' && !horizontal) return 'en el centro';
  if (vertical === 'al centro') return `en el centro, ${horizontal}`;
  return horizontal ? `${vertical} ${horizontal}` : vertical;
}

export function Pattern() {
  const [searchParams] = useSearchParams();
  const code = searchParams.get('d') || '';
  const orderId = searchParams.get('pedido') || '';
  const decoded = useMemo(() => decodePattern(code), [code]);
  const [copied, setCopied] = useState(false);

  if (!decoded) {
    return (
      <>
        <Seo title="Patrón no encontrado" description="Hoja de taller Maison Dao." path="/patron" noindex />
        <section className="section">
          <div className="container empty-state">
            <span className="empty-state__icon">
              <Scissors size={24} />
            </span>
            <h1>No encontramos este patrón</h1>
            <p>El enlace puede estar incompleto o el diseño ya no existe. Puedes crear uno nuevo en el diseñador.</p>
            <Link to="/diseno" className="btn btn--primary">
              <Palette size={17} /> Abrir el diseñador
            </Link>
          </div>
        </section>
      </>
    );
  }

  const container = containerById(decoded.container);
  const summary = describePattern(decoded.container, decoded.figures);
  const used = unitsUsed(decoded.figures);
  const total =
    container.price + decoded.figures.reduce((sum, f) => sum + figureById(f.type).price, 0);
  const figures = presetFigures(decoded.figures);

  const groups = new Map<string, { type: FigureTypeId; color: ColorId; count: number; price: number }>();
  for (const f of decoded.figures) {
    const key = `${f.type}|${f.color}`;
    const def = figureById(f.type);
    const current = groups.get(key);
    if (current) {
      current.count += 1;
      current.price += def.price;
    } else {
      groups.set(key, { type: f.type, color: f.color, count: 1, price: def.price });
    }
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* el enlace ya está en la barra del navegador */
    }
  };

  return (
    <>
      <Seo
        title={orderId ? `Patrón de armado · Pedido ${orderId}` : 'Patrón de armado'}
        description={`Hoja de taller Maison Dao: ${summary}.`}
        path={`/patron?d=${code}${orderId ? `&pedido=${orderId}` : ''}`}
        noindex
      />

      <section className="pattern-page">
        <div className="container">
          <div className="pattern-topbar no-print">
            <Link to={`/diseno?d=${code}`} className="text-link">
              <ArrowLeft size={16} /> Volver al diseñador
            </Link>
            <div className="pattern-topbar__actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={copyLink}>
                {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Enlace copiado' : 'Copiar enlace'}
              </button>
              <button type="button" className="btn btn--primary btn--sm" onClick={() => window.print()}>
                <Printer size={15} /> Imprimir patrón
              </button>
            </div>
          </div>

          <header className="pattern-head">
            <span className="eyebrow">
              <span className="eyebrow__line" aria-hidden="true" /> Hoja de taller · Maison Dao
            </span>
            <h1>
              Patrón de <em>armado</em>
            </h1>
            <p>
              Esta es la guía visual para replicar el diseño elegido por la persona. Respeta el recipiente, el tipo de
              figura, el color y la posición de cada pieza.
            </p>
            {orderId && (
              <div className="pattern-order">
                <span>Pedido</span>
                <strong>{orderId}</strong>
              </div>
            )}
          </header>

          <div className="pattern-grid">
            <div className="pattern-stage-card">
              <div className="pattern-stage-card__head">
                <span className="eyebrow">Vista del arreglo</span>
                <span>{figures.length} {figures.length === 1 ? 'pieza' : 'piezas'}</span>
              </div>
              <CandleScene
                container={decoded.container}
                figures={figures}
                ariaLabel={`Patrón de armado: ${summary}`}
              />
              <p className="pattern-stage-card__note">Vista cenital referencial. La cera de base es marfil.</p>
            </div>

            <div className="pattern-sheet">
              <div className="pattern-sheet__block">
                <h2>
                  <span className="step-dot">1</span> Recipiente
                </h2>
                <div className="pattern-recipient">
                  <span className={`container-option__shape container-option__shape--${decoded.container}`} aria-hidden="true" />
                  <div>
                    <strong>{container.name}</strong>
                    <small>{container.dims}</small>
                  </div>
                  <span>{formatPrice(container.price)}</span>
                </div>
                <p className="pattern-sheet__muted">{container.description}</p>
              </div>

              <div className="pattern-sheet__block">
                <h2>
                  <span className="step-dot">2</span> Piezas y colores
                </h2>
                <ul className="pattern-pieces">
                  {Array.from(groups.values()).map((group) => {
                    const def = figureById(group.type);
                    const color = colorById(group.color);
                    return (
                      <li key={`${group.type}-${group.color}`}>
                        <span className="pattern-pieces__art">
                          <FigureSvg type={group.type} color={color.hex} />
                        </span>
                        <div>
                          <strong>
                            {group.count} × {def.name}
                          </strong>
                          <small>
                            Color {color.name.toLowerCase()} · {def.units * group.count}{' '}
                            {def.units * group.count === 1 ? 'espacio' : 'espacios'}
                          </small>
                        </div>
                        <span>{formatPrice(group.price)}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="pattern-sheet__block">
                <h2>
                  <span className="step-dot">3</span> Orden de montaje
                </h2>
                <ol className="pattern-steps">
                  {decoded.figures.map((figure, index) => {
                    const def = figureById(figure.type);
                    const color = colorById(figure.color);
                    return (
                      <li key={`${figure.type}-${index}`}>
                        <span className="pattern-steps__num">{index + 1}</span>
                        <div>
                          <strong>
                            <i style={{ background: color.hex }} aria-hidden="true" /> {def.name}{' '}
                            <em>{color.name.toLowerCase()}</em>
                          </strong>
                          <small>
                            {zoneLabel(figure.x, figure.y)} · rotación {Math.round(figure.rot)}° · x {Math.round(figure.x)}%, y{' '}
                            {Math.round(figure.y)}%
                          </small>
                        </div>
                      </li>
                    );
                  })}
                </ol>
                <p className="pattern-sheet__muted pattern-sheet__muted--right">
                  Las piezas se listan de atrás hacia adelante: las últimas van arriba de las anteriores.
                </p>
              </div>

              <div className="pattern-sheet__block pattern-sheet__check">
                <h2>
                  <span className="step-dot">4</span> Antes de entregar
                </h2>
                <ul className="pattern-checks">
                  <li>
                    <Check size={15} /> El recipiente es {container.name} ({container.dims}) y la base de cera está pareja.
                  </li>
                  <li>
                    <Check size={15} /> Cada figura coincide en forma y color con la lista de piezas.
                  </li>
                  <li>
                    <Check size={15} /> Posiciones y giros coinciden con la vista del arreglo.
                  </li>
                  <li>
                    <Check size={15} /> Espacio utilizado: {used} de {container.capacity}. Valor referencial: {formatPrice(total)}.
                  </li>
                </ul>
                <p className="pattern-sheet__code">Código del patrón: {code}</p>
              </div>
            </div>
          </div>

          <div className="pattern-foot no-print">
            <Pencil size={16} />
            <p>
              ¿Necesitas ajustar algo? Vuelve al diseñador, modifica el arreglo y genera un patrón nuevo antes de
              producir.
            </p>
            <Link to={`/diseno?d=${code}`} className="btn btn--ghost btn--sm">
              Editar este diseño
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
