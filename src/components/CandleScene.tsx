import { useId, type CSSProperties, type KeyboardEvent, type PointerEvent, type Ref } from 'react';
import { colorById, figureById, type ContainerId, type DesignFigure, type PresetFigure } from '../data/figures';
import { FigureSvg } from './FigureSvg';

interface Props {
  container: ContainerId;
  figures: Array<DesignFigure | (PresetFigure & { id?: string })>;
  className?: string;
  interactive?: boolean;
  selectedId?: string | null;
  onSelectFigure?: (id: string) => void;
  onFigurePointerDown?: (event: PointerEvent<HTMLDivElement>, id: string) => void;
  onFigureKeyDown?: (event: KeyboardEvent<HTMLDivElement>, id: string) => void;
  onBackgroundPointerDown?: (event: PointerEvent<HTMLDivElement>) => void;
  stageRef?: Ref<HTMLDivElement>;
  ariaLabel?: string;
}

export function presetFigures(figures: PresetFigure[]): DesignFigure[] {
  return figures.map((f, index) => ({ ...f, id: `s${index}` }));
}

export function CandleScene({
  container,
  figures,
  className = '',
  interactive = false,
  selectedId = null,
  onSelectFigure,
  onFigurePointerDown,
  onFigureKeyDown,
  onBackgroundPointerDown,
  stageRef,
  ariaLabel,
}: Props) {
  const rawId = useId();
  const uid = `cs${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const handleBackground = (event: PointerEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onBackgroundPointerDown?.(event);
  };

  return (
    <div
      ref={stageRef}
      className={`candle-scene candle-scene--${container} ${interactive ? 'is-interactive' : ''} ${className}`}
      onPointerDown={handleBackground}
      role={interactive ? 'application' : 'img'}
      aria-label={ariaLabel || 'Arreglo de velas Maison Dao'}
      data-container={container}
      data-testid={interactive ? 'designer-canvas' : 'candle-scene'}
    >
      <svg className="scene-layer scene-base" viewBox="0 0 600 600" aria-hidden="true">
        <defs>
          <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#3a2012" stopOpacity="0.42" />
            <stop offset="62%" stopColor="#3a2012" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#3a2012" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}-wax`} cx="42%" cy="34%" r="78%">
            <stop offset="0%" stopColor="#fdf6e9" />
            <stop offset="52%" stopColor="#f4e7d2" />
            <stop offset="100%" stopColor="#e4cfb0" />
          </radialGradient>
          <radialGradient id={`${uid}-inner`} cx="50%" cy="48%" r="54%">
            <stop offset="62%" stopColor="#5b341c" stopOpacity="0" />
            <stop offset="100%" stopColor="#5b341c" stopOpacity="0.3" />
          </radialGradient>
          <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.5" />
            <stop offset="34%" stopColor="#ffffff" stopOpacity="0.17" />
            <stop offset="100%" stopColor="#b7977a" stopOpacity="0.3" />
          </linearGradient>
          <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#e8d3ba" stopOpacity="0.78" />
          </linearGradient>
        </defs>

        {container === 'redondo' && (
          <>
            <ellipse cx="306" cy="560" rx="220" ry="34" fill={`url(#${uid}-shadow)`} />
            <path
              d="M 30 302 C 34 426 108 544 214 560 C 250 566 350 566 386 560 C 492 544 566 426 570 302 Z"
              fill={`url(#${uid}-glass)`}
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="3"
            />
            <path
              d="M 118 498 C 166 548 240 562 300 562 C 360 562 434 548 482 498"
              fill="none"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <ellipse cx="300" cy="304" rx="279" ry="232" fill={`url(#${uid}-glass)`} stroke="rgba(104,76,56,0.22)" strokeWidth="2" />
            <ellipse cx="300" cy="304" rx="279" ry="232" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="10" />
            <ellipse cx="300" cy="304" rx="263" ry="216" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2.5" />
            <ellipse cx="300" cy="304" rx="257" ry="211" fill={`url(#${uid}-wax)`} />
            <ellipse cx="300" cy="304" rx="257" ry="211" fill={`url(#${uid}-inner)`} />
            <ellipse cx="300" cy="314" rx="222" ry="176" fill="none" stroke="rgba(165,128,92,0.16)" strokeWidth="2" />
          </>
        )}

        {container === 'ovalado' && (
          <>
            <ellipse cx="306" cy="560" rx="276" ry="34" fill={`url(#${uid}-shadow)`} />
            <path
              d="M 16 306 C 28 432 108 542 222 560 C 258 566 342 566 378 560 C 492 542 572 432 584 306 Z"
              fill={`url(#${uid}-glass)`}
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="3"
            />
            <path
              d="M 90 494 C 152 544 230 560 300 560 C 370 560 448 544 510 494"
              fill="none"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <ellipse cx="300" cy="306" rx="289" ry="194" fill={`url(#${uid}-glass)`} stroke="rgba(104,76,56,0.22)" strokeWidth="2" />
            <ellipse cx="300" cy="306" rx="289" ry="194" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="10" />
            <ellipse cx="300" cy="306" rx="273" ry="179" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2.5" />
            <ellipse cx="300" cy="306" rx="267" ry="174" fill={`url(#${uid}-wax)`} />
            <ellipse cx="300" cy="306" rx="267" ry="174" fill={`url(#${uid}-inner)`} />
            <ellipse cx="300" cy="314" rx="228" ry="143" fill="none" stroke="rgba(165,128,92,0.16)" strokeWidth="2" />
          </>
        )}

        {container === 'cuadrado' && (
          <>
            <ellipse cx="306" cy="560" rx="228" ry="32" fill={`url(#${uid}-shadow)`} />
            <path
              d="M 42 302 L 66 512 Q 76 562 140 566 L 460 566 Q 524 562 534 512 L 558 302 Z"
              fill={`url(#${uid}-glass)`}
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="3"
            />
            <path
              d="M 86 494 Q 98 548 156 554 L 444 554 Q 502 548 514 494"
              fill="none"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <rect x="34" y="104" width="532" height="386" rx="68" fill={`url(#${uid}-glass)`} stroke="rgba(104,76,56,0.22)" strokeWidth="2" />
            <rect x="34" y="104" width="532" height="386" rx="68" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="10" />
            <rect x="63" y="133" width="474" height="328" rx="48" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2.5" />
            <rect x="70" y="140" width="460" height="314" rx="43" fill={`url(#${uid}-wax)`} />
            <rect x="70" y="140" width="460" height="314" rx="43" fill={`url(#${uid}-inner)`} />
            <rect x="92" y="160" width="416" height="274" rx="34" fill="none" stroke="rgba(165,128,92,0.16)" strokeWidth="2" />
          </>
        )}
      </svg>

      <div className="scene-figures">
        {figures.map((figure, index) => {
          const def = figureById(figure.type);
          const color = colorById(figure.color);
          const id = 'id' in figure && figure.id ? figure.id : `s${index}`;
          const style: CSSProperties = {
            left: `${figure.x}%`,
            top: `${figure.y}%`,
            width: `${def.width}%`,
            transform: `translate(-50%, -50%) rotate(${figure.rot}deg)`,
            zIndex: 10 + index + (selectedId === id ? 50 : 0),
          };
          if (!interactive) {
            return (
              <div key={id} className="scene-figure" style={style} aria-hidden="true">
                <FigureSvg type={figure.type} color={color.hex} />
              </div>
            );
          }
          return (
            <div
              key={id}
              className={`scene-figure is-draggable ${selectedId === id ? 'is-selected' : ''}`}
              style={style}
              data-figure-id={id}
              data-figure-type={figure.type}
              role="button"
              tabIndex={0}
              aria-pressed={selectedId === id}
              aria-label={`${def.name} color ${color.name}. Arrastra para mover o usa las flechas del teclado.`}
              onPointerDown={(event) => {
                if (event.button !== 0 && event.pointerType === 'mouse') return;
                onSelectFigure?.(id);
                onFigurePointerDown?.(event, id);
              }}
              onKeyDown={(event) => onFigureKeyDown?.(event, id)}
            >
              <FigureSvg type={figure.type} color={color.hex} />
              {selectedId === id && (
                <span className="scene-figure-ring" aria-hidden="true">
                  <span />
                </span>
              )}
            </div>
          );
        })}
      </div>

      <svg className="scene-layer scene-overlay" viewBox="0 0 600 600" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-gloss`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.86" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.25" />
          </linearGradient>
        </defs>
        {container === 'redondo' && (
          <>
            <path d="M 48 372 C 60 478 164 552 300 554 C 436 552 540 478 552 372" fill="none" stroke={`url(#${uid}-gloss)`} strokeWidth="7" strokeLinecap="round" />
            <path d="M 70 296 C 80 218 152 154 236 132" fill="none" stroke={`url(#${uid}-gloss)`} strokeWidth="12" strokeLinecap="round" />
            <path d="M 98 320 C 112 268 152 224 204 200" fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="4" strokeLinecap="round" />
            <path d="M 440 488 C 484 462 520 418 534 370" fill="none" stroke="#ffffff" strokeOpacity="0.42" strokeWidth="6" strokeLinecap="round" />
            <circle cx="486" cy="190" r="3.4" fill="#ffffff" opacity="0.6" />
          </>
        )}
        {container === 'ovalado' && (
          <>
            <path d="M 26 386 C 62 482 166 540 300 544 C 434 540 538 482 574 386" fill="none" stroke={`url(#${uid}-gloss)`} strokeWidth="7" strokeLinecap="round" />
            <path d="M 46 262 C 70 204 136 164 214 146" fill="none" stroke={`url(#${uid}-gloss)`} strokeWidth="12" strokeLinecap="round" />
            <path d="M 74 282 C 100 222 150 184 196 166" fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="4" strokeLinecap="round" />
            <path d="M 438 468 C 498 438 544 386 568 324" fill="none" stroke="#ffffff" strokeOpacity="0.42" strokeWidth="6" strokeLinecap="round" />
            <circle cx="508" cy="182" r="3.4" fill="#ffffff" opacity="0.6" />
          </>
        )}
        {container === 'cuadrado' && (
          <>
            <path d="M 80 452 Q 94 538 166 548 L 436 548 Q 506 538 520 452" fill="none" stroke={`url(#${uid}-gloss)`} strokeWidth="7" strokeLinecap="round" />
            <path d="M 70 178 Q 86 128 150 120" fill="none" stroke={`url(#${uid}-gloss)`} strokeWidth="12" strokeLinecap="round" />
            <path d="M 100 188 Q 112 148 158 138" fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="4" strokeLinecap="round" />
            <path d="M 486 456 Q 506 430 516 392" fill="none" stroke="#ffffff" strokeOpacity="0.42" strokeWidth="6" strokeLinecap="round" />
            <circle cx="516" cy="176" r="3.4" fill="#ffffff" opacity="0.6" />
          </>
        )}
      </svg>
    </div>
  );
}
