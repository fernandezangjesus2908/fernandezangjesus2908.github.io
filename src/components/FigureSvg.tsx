import { useId, type ReactNode } from 'react';
import type { FigureTypeId } from '../data/figures';
import { shade } from '../lib/color';

interface Props {
  type: FigureTypeId;
  color: string;
  className?: string;
  title?: string;
}

interface Ring {
  n: number;
  scale: number;
  offset: number;
  fill: string;
}

const PEONY_PETAL =
  'M 100 102 C 69 95 48 70 54 45 C 58 31 72 24 84 31 C 90 16 110 16 116 31 C 128 24 142 31 146 45 C 152 70 131 95 100 102 Z';
const PEONY_HIGHLIGHT = 'M 100 93 C 82 80 76 58 86 39 M 100 93 C 120 81 128 62 120 42';
const ROSE_PETAL =
  'M 100 103 C 62 101 46 70 58 44 C 67 24 87 20 100 31 C 113 20 133 24 142 44 C 154 70 138 101 100 103 Z';
const ROSE_HIGHLIGHT = 'M 100 95 C 78 88 68 66 78 46 M 100 95 C 122 88 134 68 124 46';

function Transform({ angle, scale, children }: { angle: number; scale: number; children: ReactNode }) {
  return (
    <g transform={`rotate(${angle} 100 100) translate(100 100) scale(${scale}) translate(-100 -100)`}>
      {children}
    </g>
  );
}

function Flower({
  kind,
  color,
  uid,
}: {
  kind: 'peonia' | 'rosa';
  color: string;
  uid: string;
}) {
  const isPeony = kind === 'peonia';
  const config: Ring[] = isPeony
    ? [
        { n: 8, scale: 1, offset: 0, fill: shade(color, 0.12) },
        { n: 7, scale: 0.8, offset: 22, fill: shade(color, -0.06) },
        { n: 6, scale: 0.62, offset: 8, fill: shade(color, 0.15) },
        { n: 5, scale: 0.45, offset: 30, fill: shade(color, -0.1) },
        { n: 5, scale: 0.3, offset: 0, fill: shade(color, 0.16) },
      ]
    : [
        { n: 6, scale: 0.98, offset: 0, fill: shade(color, 0.14) },
        { n: 6, scale: 0.8, offset: 30, fill: shade(color, -0.05) },
        { n: 5, scale: 0.62, offset: 8, fill: shade(color, 0.17) },
        { n: 5, scale: 0.46, offset: 36, fill: shade(color, -0.09) },
        { n: 4, scale: 0.31, offset: 12, fill: shade(color, 0.15) },
        { n: 3, scale: 0.19, offset: 45, fill: shade(color, -0.12) },
      ];
  const petal = isPeony ? PEONY_PETAL : ROSE_PETAL;
  const highlight = isPeony ? PEONY_HIGHLIGHT : ROSE_HIGHLIGHT;
  const edge = shade(color, -0.4);
  return (
    <g>
      <defs>
        <radialGradient id={`${uid}-sep`} cx="50%" cy="50%" r="52%">
          <stop offset="72%" stopColor={shade(color, -0.32)} stopOpacity="0" />
          <stop offset="100%" stopColor={shade(color, -0.4)} stopOpacity="0.42" />
        </radialGradient>
        <radialGradient id={`${uid}-glow`} cx="38%" cy="30%" r="62%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="46%" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#3a1f10" stopOpacity="0.14" />
        </radialGradient>
      </defs>
      <ellipse cx="104" cy="108" rx="88" ry="82" fill={shade(color, -0.45)} opacity="0.18" />
      {config.map((ring, ringIndex) => (
        <g key={ringIndex}>
          {Array.from({ length: ring.n }).map((_, i) => {
            const angle = ring.offset + (360 / ring.n) * i;
            return (
              <Transform key={i} angle={angle} scale={ring.scale}>
                <path
                  d={petal}
                  fill={ring.fill}
                  stroke={edge}
                  strokeOpacity="0.34"
                  strokeWidth={isPeony ? 1.5 : 1.8}
                  strokeLinejoin="round"
                />
                <path
                  d={highlight}
                  fill="none"
                  stroke="#fff8ec"
                  strokeOpacity={ringIndex < 3 ? 0.32 : 0.22}
                  strokeWidth={isPeony ? 2.4 : 2.6}
                  strokeLinecap="round"
                />
              </Transform>
            );
          })}
        </g>
      ))}
      {/* Espiral central */}
      <circle cx="100" cy="100" r={isPeony ? 17 : 15} fill={shade(color, -0.2)} />
      <circle cx="100" cy="100" r={isPeony ? 12.5 : 11} fill={shade(color, 0.06)} stroke={edge} strokeOpacity="0.3" strokeWidth="1.4" />
      <path
        d="M 100 108 C 88 108 84 92 94 84 C 106 76 118 86 113 98 C 109 106 99 106 96 98 C 94 92 100 88 104 92"
        fill="none"
        stroke={edge}
        strokeOpacity="0.55"
        strokeWidth={isPeony ? 3.2 : 3.8}
        strokeLinecap="round"
      />
      <path
        d="M 94 84 C 101 79 110 81 114 88"
        fill="none"
        stroke="#fff8ec"
        strokeOpacity="0.5"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="100" cy="100" r="93" fill={`url(#${uid}-sep)`} pointerEvents="none" />
      <circle cx="100" cy="100" r="93" fill={`url(#${uid}-glow)`} pointerEvents="none" />
    </g>
  );
}

function Osito({ color, uid }: { color: string; uid: string }) {
  const dark = '#553427';
  const light = shade(color, 0.42);
  const edge = shade(color, -0.34);
  return (
    <g>
      <defs>
        <radialGradient id={`${uid}-head`} cx="38%" cy="30%" r="75%">
          <stop offset="0%" stopColor={shade(color, 0.28)} />
          <stop offset="62%" stopColor={color} />
          <stop offset="100%" stopColor={shade(color, -0.16)} />
        </radialGradient>
        <radialGradient id={`${uid}-body`} cx="38%" cy="25%" r="82%">
          <stop offset="0%" stopColor={shade(color, 0.22)} />
          <stop offset="65%" stopColor={color} />
          <stop offset="100%" stopColor={shade(color, -0.2)} />
        </radialGradient>
      </defs>
      <ellipse cx="102" cy="180" rx="58" ry="10" fill={shade(color, -0.5)} opacity="0.2" />
      {/* mecha */}
      <path d="M 101 46 Q 100 34 106 27" fill="none" stroke="#f8efe0" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M 106 27 L 107.5 23" stroke="#6b4b37" strokeWidth="2.4" strokeLinecap="round" />
      {/* orejas */}
      <circle cx="59" cy="57" r="20" fill={edge} opacity="0.9" />
      <circle cx="59" cy="57" r="18.5" fill={`url(#${uid}-head)`} stroke={edge} strokeWidth="1.2" />
      <circle cx="59" cy="57" r="9.5" fill={shade(color, -0.14)} />
      <circle cx="141" cy="57" r="20" fill={edge} opacity="0.9" />
      <circle cx="141" cy="57" r="18.5" fill={`url(#${uid}-head)`} stroke={edge} strokeWidth="1.2" />
      <circle cx="141" cy="57" r="9.5" fill={shade(color, -0.14)} />
      {/* brazos */}
      <ellipse cx="45" cy="125" rx="16" ry="25" transform="rotate(28 45 125)" fill={`url(#${uid}-body)`} stroke={edge} strokeOpacity="0.5" strokeWidth="1.2" />
      <ellipse cx="155" cy="125" rx="16" ry="25" transform="rotate(-28 155 125)" fill={`url(#${uid}-body)`} stroke={edge} strokeOpacity="0.5" strokeWidth="1.2" />
      {/* cuerpo */}
      <path
        d="M 100 91 C 125 91 142 115 141 142 C 140 167 124 177 100 177 C 76 177 60 167 59 142 C 58 115 75 91 100 91 Z"
        fill={`url(#${uid}-body)`}
        stroke={edge}
        strokeOpacity="0.55"
        strokeWidth="1.4"
      />
      {/* patas */}
      <ellipse cx="72" cy="164" rx="22" ry="18" fill={`url(#${uid}-body)`} stroke={edge} strokeOpacity="0.55" strokeWidth="1.3" />
      <ellipse cx="128" cy="164" rx="22" ry="18" fill={`url(#${uid}-body)`} stroke={edge} strokeOpacity="0.55" strokeWidth="1.3" />
      <ellipse cx="70" cy="168" rx="11" ry="8" fill={shade(color, 0.28)} opacity="0.75" />
      <ellipse cx="130" cy="168" rx="11" ry="8" fill={shade(color, 0.28)} opacity="0.75" />
      {/* barriga */}
      <ellipse cx="100" cy="137" rx="24" ry="28" fill={shade(color, 0.25)} opacity="0.45" />
      {/* cabeza */}
      <ellipse cx="100" cy="83" rx="47" ry="42" fill={`url(#${uid}-head)`} stroke={edge} strokeOpacity="0.6" strokeWidth="1.5" />
      <ellipse cx="77" cy="62" rx="15" ry="7" transform="rotate(-28 77 62)" fill="#ffffff" opacity="0.22" />
      {/* mejillas */}
      <ellipse cx="70" cy="95" rx="8" ry="5" fill="#e88474" opacity="0.28" />
      <ellipse cx="130" cy="95" rx="8" ry="5" fill="#e88474" opacity="0.28" />
      {/* hocico */}
      <ellipse cx="100" cy="96" rx="21" ry="15.5" fill={light} stroke={edge} strokeOpacity="0.28" strokeWidth="1" />
      <ellipse cx="100" cy="90" rx="7.5" ry="5.2" fill={dark} />
      <ellipse cx="97.5" cy="88.4" rx="2.2" ry="1.3" fill="#ffffff" opacity="0.35" />
      <path d="M 100 95 Q 100 103 92 102 M 100 95 Q 100 103 108 102" fill="none" stroke={dark} strokeWidth="2.6" strokeLinecap="round" />
      {/* ojos */}
      <circle cx="81" cy="79" r="4.4" fill={dark} />
      <circle cx="119" cy="79" r="4.4" fill={dark} />
      <circle cx="79.6" cy="77.6" r="1.4" fill="#ffffff" opacity="0.8" />
      <circle cx="117.6" cy="77.6" r="1.4" fill="#ffffff" opacity="0.8" />
    </g>
  );
}

function Copo({ color }: { color: string }) {
  const edge = shade(color, -0.3);
  const light = shade(color, 0.45);
  const base = color;
  return (
    <g>
      <ellipse cx="105" cy="108" rx="78" ry="76" fill={shade(color, -0.5)} opacity="0.13" />
      {Array.from({ length: 6 }).map((_, i) => (
        <g key={i} transform={`rotate(${i * 60} 100 100)`}>
          {/* borde / volumen */}
          <line x1="100" y1="100" x2="100" y2="25" stroke={edge} strokeWidth="21" strokeLinecap="round" />
          <line x1="100" y1="55" x2="78" y2="33" stroke={edge} strokeWidth="17" strokeLinecap="round" />
          <line x1="100" y1="55" x2="122" y2="33" stroke={edge} strokeWidth="17" strokeLinecap="round" />
          <line x1="100" y1="77" x2="84" y2="61" stroke={edge} strokeWidth="14.5" strokeLinecap="round" />
          <line x1="100" y1="77" x2="116" y2="61" stroke={edge} strokeWidth="14.5" strokeLinecap="round" />
          <circle cx="100" cy="25" r="10.5" fill={edge} />
          <circle cx="78" cy="33" r="8.5" fill={edge} />
          <circle cx="122" cy="33" r="8.5" fill={edge} />
          {/* cera */}
          <line x1="100" y1="100" x2="100" y2="25" stroke={base} strokeWidth="15" strokeLinecap="round" />
          <line x1="100" y1="55" x2="78" y2="33" stroke={base} strokeWidth="11.5" strokeLinecap="round" />
          <line x1="100" y1="55" x2="122" y2="33" stroke={base} strokeWidth="11.5" strokeLinecap="round" />
          <line x1="100" y1="77" x2="84" y2="61" stroke={base} strokeWidth="9.5" strokeLinecap="round" />
          <line x1="100" y1="77" x2="116" y2="61" stroke={base} strokeWidth="9.5" strokeLinecap="round" />
          <circle cx="100" cy="25" r="6.8" fill={base} />
          <circle cx="78" cy="33" r="5.2" fill={base} />
          <circle cx="122" cy="33" r="5.2" fill={base} />
          {/* brillos */}
          <line x1="96" y1="94" x2="96" y2="30" stroke={light} strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
          <line x1="79" y1="34" x2="96" y2="51" stroke={light} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
          <circle cx="98" cy="23" r="2.2" fill="#ffffff" opacity="0.55" />
        </g>
      ))}
      <circle cx="100" cy="100" r="22" fill={edge} />
      <circle cx="100" cy="100" r="17.5" fill={base} />
      <polygon points="100,84 114,92 114,108 100,116 86,108 86,92" fill={shade(color, -0.14)} stroke={light} strokeOpacity="0.5" strokeWidth="1.4" />
      <circle cx="100" cy="100" r="8" fill={edge} />
      <circle cx="100" cy="100" r="4.6" fill={base} />
      <circle cx="98.5" cy="98.2" r="1.8" fill="#ffffff" opacity="0.6" />
    </g>
  );
}

function Blossom({ x, y, r, fill = '#fffaf0', stroke }: { x: number; y: number; r: number; fill?: string; stroke: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <ellipse
          key={i}
          cx="0"
          cy={-r * 0.62}
          rx={r * 0.44}
          ry={r * 0.62}
          fill={fill}
          stroke={stroke}
          strokeWidth="0.9"
          transform={`rotate(${i * 72})`}
        />
      ))}
      <circle cx="0" cy="0" r={r * 0.34} fill="#ecc98d" stroke={stroke} strokeWidth="0.6" />
    </g>
  );
}

function Nacimiento({ color, uid }: { color: string; uid: string }) {
  const edge = shade(color, -0.32);
  const deep = shade(color, -0.48);
  const light = shade(color, 0.36);
  const cream = shade(color, 0.55);
  const leaf = '#6ea06f';
  const leafDark = '#477752';
  const leafLight = '#9cc594';
  const tiers = [
    'M 66 83 Q 100 67 134 83',
    'M 51 107 Q 100 87 149 107',
    'M 41 133 Q 100 111 159 133',
    'M 39 155 Q 100 135 161 155',
  ];
  return (
    <g>
      <defs>
        <radialGradient id={`${uid}-dome`} cx="38%" cy="26%" r="82%">
          <stop offset="0%" stopColor={shade(color, 0.42)} />
          <stop offset="48%" stopColor={color} />
          <stop offset="100%" stopColor={shade(color, -0.22)} />
        </radialGradient>
        <linearGradient id={`${uid}-grotto`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7f5a3e" />
          <stop offset="55%" stopColor="#b08a64" />
          <stop offset="100%" stopColor="#d8bd98" />
        </linearGradient>
        <linearGradient id={`${uid}-leaf`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={leafLight} />
          <stop offset="100%" stopColor={leaf} />
        </linearGradient>
        <clipPath id={`${uid}-arch`}>
          <path d="M 66 172 L 66 143 C 66 130 76 120 100 118 C 124 120 134 130 134 143 L 134 172 Z" />
        </clipPath>
      </defs>

      {/* sombra y base de cera */}
      <ellipse cx="104" cy="177" rx="72" ry="17" fill={deep} opacity="0.22" />
      <path
        d="M 34 165 Q 100 187 166 165 Q 164 180 100 186 Q 36 180 34 165 Z"
        fill={light}
        opacity="0.85"
        stroke={edge}
        strokeOpacity="0.4"
        strokeWidth="1.2"
      />
      <ellipse cx="100" cy="166" rx="62" ry="13" fill={light} opacity="0.55" />

      {/* gruta / establo de relieve tejido */}
      <path
        d="M 47 171 C 34 158 32 140 41 125 C 32 106 44 82 65 73 C 75 55 90 47 100 45 C 110 47 125 55 135 73 C 156 82 168 106 159 125 C 168 140 166 158 153 171 Z"
        fill={`url(#${uid}-dome)`}
        stroke={edge}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {tiers.map((tier, index) => (
        <g key={index} fill="none" strokeLinecap="round">
          <path d={tier} transform="translate(0 -3)" stroke={light} strokeOpacity="0.85" strokeWidth="3.2" />
          <path d={tier} transform="translate(0 2)" stroke={edge} strokeOpacity="0.48" strokeWidth="2.6" />
        </g>
      ))}
      {/* nervaduras verticales suaves */}
      <g fill="none" stroke={edge} strokeOpacity="0.18" strokeWidth="2" strokeLinecap="round">
        <path d="M 100 48 C 78 68 62 108 58 160" />
        <path d="M 100 48 C 88 72 82 112 80 150" />
        <path d="M 100 48 C 112 72 118 112 120 150" />
        <path d="M 100 48 C 122 68 138 108 142 160" />
      </g>
      <path
        d="M 54 112 C 58 92 72 78 85 68"
        fill="none"
        stroke="#fffdf7"
        strokeOpacity="0.5"
        strokeWidth="3.4"
        strokeLinecap="round"
      />

      {/* abertura de la gruta */}
      <path
        d="M 66 172 L 66 143 C 66 130 76 120 100 118 C 124 120 134 130 134 143 L 134 172 Z"
        fill={`url(#${uid}-grotto)`}
        stroke={edge}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <g clipPath={`url(#${uid}-arch)`}>
        {/* resplandor interior */}
        <ellipse cx="100" cy="140" rx="34" ry="26" fill="#f6dba6" opacity="0.32" />
        {/* piso */}
        <path d="M 64 170 Q 100 164 136 170 L 136 176 L 64 176 Z" fill="#8f6a49" opacity="0.7" />
        {/* estrella / luz */}
        <path d="M 100 127 L 102 133 L 108 135 L 102 137 L 100 143 L 98 137 L 92 135 L 98 133 Z" fill="#fbe5ad" opacity="0.95" />
        {/* María (izquierda, arrodillada) */}
        <g>
          <path
            d="M 72 171 C 72 159 78 150 86 146 L 91 140 L 95 148 C 96 156 95 164 93 171 Z"
            fill={cream}
            stroke="#9a7654"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M 78 166 C 80 158 84 153 88 150" fill="none" stroke="#c5a27d" strokeWidth="1.4" strokeLinecap="round" />
          <path
            d="M 82 147 C 80 134 87 127 93 129 C 99 131 99 140 95 148 C 93 142 90 140 86 143 Z"
            fill={cream}
            stroke="#9a7654"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="90.5" cy="138" r="5.2" fill="#f4dcba" stroke="#9a7654" strokeWidth="1.4" />
          <path d="M 94 149 C 99 150 101 154 101 158" fill="none" stroke="#9a7654" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        {/* pesebre y Niño (centro) */}
        <g>
          <path d="M 85 163 L 88 173 L 112 173 L 115 163 Z" fill="#9b7250" stroke="#6f4e34" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M 86 163 L 85 158 M 92 163 L 92 157 M 100 163 L 100 156 M 108 163 L 108 157 M 114 163 L 115 158" stroke="#d8b581" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="100" cy="162" rx="11" ry="6" fill="#fff8e9" stroke="#9a7654" strokeWidth="1.4" />
          <circle cx="100" cy="156.5" r="4.8" fill="#fff8e9" stroke="#9a7654" strokeWidth="1.4" />
          <path d="M 96 155 Q 100 152 104 155" fill="none" stroke="#e2c38f" strokeWidth="1.4" strokeLinecap="round" />
        </g>
        {/* José (derecha, de pie) */}
        <g>
          <line x1="133" y1="124" x2="138" y2="174" stroke="#7a583b" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M 133 124 Q 133 116 127 118" fill="none" stroke="#7a583b" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M 107 171 C 107 155 112 143 121 136 L 128 143 C 131 152 131 163 130 171 Z"
            fill={cream}
            stroke="#9a7654"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M 116 150 C 117 158 116 165 115 170" fill="none" stroke="#c5a27d" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="121" cy="128" r="5.6" fill="#f4dcba" stroke="#9a7654" strokeWidth="1.4" />
          <path
            d="M 114 131 C 113 121 122 117 128 123 C 129 126 128 130 125 133 C 122 128 119 127 116 132 Z"
            fill="#ecd5b2"
            stroke="#9a7654"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M 118 150 C 125 146 130 148 133 152" fill="none" stroke="#9a7654" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      </g>
      <path
        d="M 66 172 L 66 143 C 66 130 76 120 100 118 C 124 120 134 130 134 143 L 134 172"
        fill="none"
        stroke={edge}
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* borde de cera en primer plano */}
      <path
        d="M 45 168 Q 100 184 156 168 Q 152 181 100 186 Q 48 181 45 168 Z"
        fill={shade(color, 0.26)}
        stroke={edge}
        strokeOpacity="0.45"
        strokeWidth="1.1"
      />

      {/* hojas verdes pintadas a mano (siempre verdes, como en la pieza real) */}
      <g>
        <path d="M 54 176 C 48 162 43 148 39 132" fill="none" stroke={leafDark} strokeWidth="3.2" strokeLinecap="round" />
        <path
          d="M 49 155 C 37 155 24 149 17 137 C 30 136 44 141 51 150 Z"
          fill={`url(#${uid}-leaf)`}
          stroke={leafDark}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path d="M 48 152 C 37 147 28 143 21 140" fill="none" stroke={leafDark} strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
        <path
          d="M 45 143 C 35 134 29 121 29 109 C 40 117 47 129 49 141 Z"
          fill={`url(#${uid}-leaf)`}
          stroke={leafDark}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path d="M 46 140 C 40 130 35 122 32 114" fill="none" stroke={leafDark} strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
        <path
          d="M 45 134 C 47 122 55 112 66 107 C 63 120 55 131 47 137 Z"
          fill={leafLight}
          stroke={leafDark}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M 42 127 C 36 116 35 104 40 94 C 47 104 48 116 46 126 Z"
          fill={leaf}
          stroke={leafDark}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M 55 168 C 61 163 68 162 74 164 C 68 170 61 173 55 172 Z"
          fill={leafLight}
          stroke={leafDark}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </g>

      {/* flores blancas en la cima + mecha */}
      <path d="M 104 32 Q 101 20 108 12" fill="none" stroke={shade(color, 0.5)} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M 108 12 L 109.5 8" stroke="#5f4332" strokeWidth="2.6" strokeLinecap="round" />
      <Blossom x={100} y={43} r={12} fill="#fffbf2" stroke={shade(color, -0.2)} />
      <Blossom x={86} y={51} r={8.2} fill="#fff8ec" stroke={shade(color, -0.2)} />
      <Blossom x={113} y={51} r={8.8} fill="#fff8ec" stroke={shade(color, -0.2)} />
      <Blossom x={101} y={57} r={6.4} fill="#fffdf7" stroke={shade(color, -0.2)} />
    </g>
  );
}

export function FigureSvg({ type, color, className, title }: Props) {
  const rawId = useId();
  const uid = `f${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      style={{ display: 'block', width: '100%', height: '100%', overflow: 'visible' }}
    >
      {type === 'peonia' && <Flower kind="peonia" color={color} uid={uid} />}
      {type === 'rosa' && <Flower kind="rosa" color={color} uid={uid} />}
      {type === 'mini' && <Flower kind="rosa" color={color} uid={uid} />}
      {type === 'osito' && <Osito color={color} uid={uid} />}
      {type === 'copo' && <Copo color={color} />}
      {type === 'nacimiento' && <Nacimiento color={color} uid={uid} />}
    </svg>
  );
}
