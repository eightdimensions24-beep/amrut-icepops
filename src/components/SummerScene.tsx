/**
 * The welcome's illustrated summer scene: a nostalgic Indian rooftop afternoon, drawn as separate
 * SVG layers (never one flat picture) so each piece can be placed, hidden and animated on its own.
 *
 *   sky       watercolour summer blue with a soft paper grain and a diagonal light streak
 *   far       pale rooftops, a water tower ("AMRUT"), distant trees
 *   air       hand-drawn clouds, a smiling sun, a kite, a leafy branch
 *   terrace   the parapet wall the children sit on, a cat, four children with ice pops
 *
 * Everything is decorative (aria-hidden) and sits behind the 3D pops and the text (z-index -1
 * via .intro__atmos). Positions, sizes and which pieces show on small screens live in styles.css
 * (.scene-*). Motion is CSS only (cloud drift, leaf sway, sun rays, kite sway), switched off by
 * html.reduce-motion like the rest of the site.
 */
const INK = '#23324a';
const line = { stroke: INK, strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const hide = { 'aria-hidden': true, focusable: false } as const;

/** Paper grain + diagonal light: one cheap SVG layer over the CSS sky gradient. */
export function SkyGrain() {
  return (
    <svg className="scene-grain" preserveAspectRatio="none" viewBox="0 0 400 300" {...hide}>
      <filter id="scene-paper">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" />
        <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0" />
      </filter>
      <filter id="scene-wash">
        <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="3" seed="11" />
        <feColorMatrix values="0 0 0 0 .55  0 0 0 0 .78  0 0 0 0 .95  0 0 0 .5 0" />
      </filter>
      <rect width="400" height="300" filter="url(#scene-wash)" opacity=".55" />
      <rect width="400" height="300" filter="url(#scene-paper)" opacity=".22" />
      <path d="M250 -10 L330 -10 L120 310 L40 310 Z" fill="#fff" opacity=".13" />
    </svg>
  );
}

/** A soft hand-drawn cloud: white body, pale blue belly, a light pencil edge. */
export function SceneCloud({ className = '', variant = 0 }: { className?: string; variant?: 0 | 1 | 2 }) {
  const shapes = [
    'M30 92c-18 0-26-20-12-31 2-20 26-27 40-15 8-22 40-28 54-8 16-14 44-6 46 16 20-2 32 18 22 32-4 6-10 7-16 7z',
    'M24 88c-16-2-20-22-6-30 0-18 22-26 36-14 10-24 48-26 58-2 12-8 32-2 34 14 18 0 26 22 12 30-4 2-8 3-12 3z',
    'M36 90c-20 0-28-24-10-34 4-24 34-30 48-12 14-26 56-24 64 4 20-8 42 6 38 26 16 6 14 18 0 16z',
  ];
  return (
    <svg viewBox="0 0 200 110" className={`scene-cloud ${className}`} {...hide}>
      <path d={shapes[variant]} fill="#fff" />
      <path d={shapes[variant]} fill="none" stroke="#a9d3ee" strokeWidth="2.2" strokeLinejoin="round" filter="url(#amrut-ink)" />
      <path d="M40 86c30 4 80 4 120-2" fill="none" stroke="#cfe7f7" strokeWidth="7" strokeLinecap="round" opacity=".9" />
    </svg>
  );
}

/** Smiling sun: mango disc, warm rim, uneven rays that turn slowly. */
export function SmilingSun({ className = '' }: { className?: string }) {
  const rays = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
  return (
    <svg viewBox="0 0 200 200" className={`scene-sun ${className}`} {...hide}>
      <g className="scene-sun__rays">
        {rays.map((a, i) => {
          const r0 = 60, r1 = 60 + (i % 2 ? 22 : 32);
          const rad = (a * Math.PI) / 180;
          return <line key={a} x1={100 + Math.cos(rad) * r0} y1={100 + Math.sin(rad) * r0} x2={100 + Math.cos(rad) * r1} y2={100 + Math.sin(rad) * r1}
            stroke="#f7b928" strokeWidth={i % 2 ? 6 : 8} strokeLinecap="round" />;
        })}
      </g>
      <circle cx="100" cy="100" r="46" fill="#ffd23f" />
      <circle cx="100" cy="100" r="46" fill="none" stroke="#f29d1b" strokeWidth="4" filter="url(#amrut-ink)" />
      <circle cx="88" cy="112" r="34" fill="#ffe27a" opacity=".55" />
      <path d="M82 92q4-6 8 0M110 92q4-6 8 0" fill="none" stroke="#7a4a12" strokeWidth="4" strokeLinecap="round" />
      <path d="M84 110q16 16 32 0" fill="none" stroke="#7a4a12" strokeWidth="4" strokeLinecap="round" />
      <circle cx="78" cy="108" r="6" fill="#ff8f6b" opacity=".6" />
      <circle cx="122" cy="108" r="6" fill="#ff8f6b" opacity=".6" />
    </svg>
  );
}

/** A patang: pink and mango diamond, cross spars, a wavy tail with bows. */
export function Kite({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 200" className={`scene-kite ${className}`} {...hide}>
      <g className="scene-kite__body">
        <path d="M60 6 L106 52 L60 110 L16 52 Z" fill="#ffd23f" />
        <path d="M60 6 L106 52 L60 52 Z" fill="#f0567f" />
        <path d="M60 52 L16 52 L60 110 Z" fill="#f0567f" />
        <path d="M60 6 L106 52 L60 110 L16 52 Z" fill="none" {...line} strokeWidth={2.6} filter="url(#amrut-ink)" />
        <path d="M60 6 L60 110 M16 52 L106 52" fill="none" stroke="#8a5a2b" strokeWidth="2" />
        <g className="scene-kite__tail">
          <path d="M60 110 C78 128 64 140 86 150 C106 160 96 176 124 182 C138 185 146 192 154 196" fill="none" stroke="#e23d6b" strokeWidth="2" strokeLinecap="round" />
          {[[76, 134], [96, 158], [126, 182]].map(([x, y], i) => (
            <path key={i} d={`M${x - 7} ${y - 4} L${x} ${y} L${x - 7} ${y + 5} Z M${x + 7} ${y - 4} L${x} ${y} L${x + 7} ${y + 5} Z`} fill={i % 2 ? '#ffd23f' : '#f0567f'} />
          ))}
        </g>
      </g>
    </svg>
  );
}

/** Leafy branch reaching in from the top-left corner. Leaves are placed along the branch (fixed). */
export function Branch({ className = '' }: { className?: string }) {
  const leaves: [number, number, number, number, string][] = [
    // x, y, rotation, size, colour
    [60, 70, -30, 1.1, '#4f9a32'], [92, 40, -70, .9, '#6db34a'], [120, 88, 20, 1, '#3f8a2e'], [150, 52, -40, 1.05, '#7cc35a'],
    [176, 100, 30, .95, '#4f9a32'], [200, 66, -20, 1, '#5aa83c'], [228, 112, 40, .9, '#6db34a'], [250, 80, -10, 1, '#3f8a2e'],
    [272, 128, 50, .85, '#7cc35a'], [292, 98, 10, .95, '#4f9a32'], [316, 140, 60, .8, '#5aa83c'], [336, 116, 20, .85, '#6db34a'],
    [356, 150, 70, .75, '#3f8a2e'], [372, 132, 35, .8, '#7cc35a'], [140, 128, 60, .85, '#5aa83c'], [100, 120, 50, .9, '#7cc35a'],
    [40, 30, -50, 1, '#5aa83c'], [214, 30, -60, .8, '#4f9a32'], [262, 46, -30, .8, '#7cc35a'], [330, 82, -10, .75, '#4f9a32'],
  ];
  return (
    <svg viewBox="0 0 400 200" className={`scene-branch ${className}`} {...hide}>
      <g className="scene-branch__sway">
        <path d="M-10 36 C60 50 130 70 200 86 C260 100 320 120 390 144" fill="none" stroke="#7a4a26" strokeWidth="14" strokeLinecap="round" />
        <path d="M-10 36 C60 50 130 70 200 86 C260 100 320 120 390 144" fill="none" stroke="#5c3519" strokeWidth="3" strokeLinecap="round" opacity=".6" transform="translate(0 4)" />
        <path d="M120 70 C140 50 160 40 190 30 M230 96 C250 120 260 130 280 150 M300 118 C320 100 336 92 350 90" fill="none" stroke="#7a4a26" strokeWidth="6" strokeLinecap="round" />
        {leaves.map(([x, y, r, s, c], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
            <path d="M0 0 C10 -14 34 -14 46 0 C34 14 10 14 0 0 Z" fill={c} />
            <path d="M2 0 L42 0" stroke="#2f6b20" strokeWidth="1.4" opacity=".55" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Round tree / bush clusters for the bottom corners. */
export function Bushes({ className = '', flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 300 220" className={`scene-bushes ${className}`} style={flip ? { transform: 'scaleX(-1)' } : undefined} {...hide}>
      <rect x="64" y="120" width="12" height="100" fill="#7a4a26" />
      <circle cx="70" cy="96" r="62" fill="#4f9a32" />
      <circle cx="120" cy="140" r="56" fill="#5aa83c" />
      <circle cx="30" cy="150" r="52" fill="#3f8a2e" />
      <circle cx="190" cy="176" r="50" fill="#6db34a" />
      <circle cx="96" cy="70" r="26" fill="#7cc35a" opacity=".7" />
      <circle cx="146" cy="118" r="20" fill="#8fd06a" opacity=".6" />
      <circle cx="210" cy="160" r="18" fill="#8fd06a" opacity=".55" />
    </svg>
  );
}

/** Far rooftops and the water tower, pale with distance. */
export function Skyline({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 1600 220" preserveAspectRatio="xMidYMax slice" className={`scene-skyline ${className}`} {...hide}>
      <g fill="#cfe1ec">
        <rect x="60" y="120" width="120" height="100" /><rect x="190" y="90" width="80" height="130" /><rect x="300" y="130" width="140" height="90" />
        <rect x="980" y="110" width="110" height="110" /><rect x="1100" y="70" width="70" height="150" /><rect x="1180" y="120" width="130" height="100" />
      </g>
      <g fill="#b9d3e2">
        <rect x="110" y="150" width="90" height="70" /><rect x="1040" y="140" width="90" height="80" />
        {[200, 220, 240].map((y) => <rect key={y} x="1110" y={y - 110} width="10" height="12" fill="#e6f0f6" />)}
        {[110, 135, 160].map((y) => <rect key={y} x="214" y={y} width="10" height="12" fill="#e6f0f6" />)}
      </g>
      {/* water tower */}
      <g className="scene-tower">
        <path d="M1420 112 L1408 220 M1500 112 L1512 220 M1440 112 L1436 220 M1480 112 L1484 220" stroke="#8a7a6a" strokeWidth="7" />
        <path d="M1412 160 L1508 196 M1508 160 L1412 196" stroke="#8a7a6a" strokeWidth="4" />
        <path d="M1392 58 C1392 46 1528 46 1528 58 L1528 112 C1528 124 1392 124 1392 112 Z" fill="#e9dcc8" />
        <path d="M1392 58 C1392 46 1528 46 1528 58 L1528 112 C1528 124 1392 124 1392 112 Z" fill="none" stroke="#8a7a6a" strokeWidth="3" />
        <path d="M1384 58 L1460 24 L1536 58 Z" fill="#c9a77f" stroke="#8a7a6a" strokeWidth="3" strokeLinejoin="round" />
        <text x="1460" y="98" textAnchor="middle" fontFamily="'Baloo 2', sans-serif" fontWeight="700" fontSize="34" fill="#2c5d8f" letterSpacing="1">AMRUT</text>
      </g>
    </svg>
  );
}

/** Ice pop held by a child: a coloured tube with a frosty highlight. */
function HeldPop({ x, y, c, r = 0 }: { x: number; y: number; c: string; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x="-7" y="-34" width="14" height="40" rx="5" fill={c} />
      <rect x="-4" y="-30" width="3" height="26" rx="1.5" fill="#fff" opacity=".55" />
      <path d="M-7 -6 h14" stroke="#fff" strokeWidth="2" opacity=".7" />
    </g>
  );
}

/**
 * Four children sitting on the terrace wall, seen from behind, looking up at the sky; three hold
 * ice pops. Flat watercolour fills with a soft ink line, like the reference campaign art.
 */
export function Children({ className = '' }: { className?: string }) {
  const skin = '#c98a5e', skinD = '#ad6f45', hair = '#2e211b';
  return (
    <svg viewBox="0 0 640 250" className={`scene-kids ${className}`} {...hide}>
      <defs>
        <clipPath id="kid1-shirt"><path d="M40 250 C40 190 48 150 70 140 L130 140 C152 150 160 190 160 250 Z" /></clipPath>
      </defs>
      <g filter="url(#amrut-ink)">
        {/* 1: boy, striped tee, orange pop raised */}
        <path d="M150 146 C164 120 170 96 168 70" fill="none" stroke={skin} strokeWidth="15" strokeLinecap="round" />
        <HeldPop x={168} y={66} c="#f7893b" r={8} />
        <circle cx="170" cy="72" r="9" fill={skinD} />
        <path d="M40 250 C40 190 48 150 70 140 L130 140 C152 150 160 190 160 250 Z" fill="#fdf3dc" />
        <g clipPath="url(#kid1-shirt)">{[150, 172, 194, 216, 238].map((y) => <rect key={y} x="30" y={y} width="140" height="11" fill="#f4c43c" />)}</g>
        <path d="M40 250 C40 190 48 150 70 140 L130 140 C152 150 160 190 160 250" fill="none" {...line} />
        <rect x="90" y="122" width="20" height="22" rx="6" fill={skinD} />
        <circle cx="100" cy="98" r="32" fill={hair} />
        <path d="M70 92 C74 66 126 62 132 92 C128 80 110 70 100 72 C88 70 74 80 70 92 Z" fill="#45332a" />
        <ellipse cx="68" cy="102" rx="6" ry="9" fill={skin} /><ellipse cx="132" cy="102" rx="6" ry="9" fill={skin} />

        {/* 2: girl, pink tee, two braids */}
        <path d="M200 250 C200 196 208 160 228 150 L282 150 C302 160 310 196 310 250 Z" fill="#f59cbc" />
        <path d="M200 250 C200 196 208 160 228 150 L282 150 C302 160 310 196 310 250" fill="none" {...line} />
        <path d="M228 168 C240 172 270 172 282 168" fill="none" stroke="#e57aa0" strokeWidth="3" />
        <rect x="245" y="132" width="20" height="22" rx="6" fill={skinD} />
        <circle cx="255" cy="108" r="30" fill={hair} />
        <path d="M232 118 C222 150 226 180 230 200" fill="none" stroke={hair} strokeWidth="11" strokeLinecap="round" />
        <path d="M278 118 C288 150 284 180 280 200" fill="none" stroke={hair} strokeWidth="11" strokeLinecap="round" />
        <path d="M226 150 l8 6 M227 166 l8 6 M228 182 l8 6 M284 150 l-8 6 M283 166 l-8 6 M282 182 l-8 6" stroke="#4a362b" strokeWidth="2" />
        <circle cx="230" cy="202" r="5" fill="#e23d3d" /><circle cx="280" cy="202" r="5" fill="#e23d3d" />
        <path d="M255 80 L255 100" stroke="#45332a" strokeWidth="3" />

        {/* 3: boy, blue cap worn backwards, white tee, green pop held high */}
        <path d="M410 150 C430 116 436 80 432 44" fill="none" stroke={skin} strokeWidth="15" strokeLinecap="round" />
        <HeldPop x={432} y={40} c="#8cd13f" r={-4} />
        <circle cx="432" cy="46" r="9" fill={skinD} />
        <path d="M340 250 C340 192 348 154 370 144 L430 144 C452 154 460 192 460 250 Z" fill="#f7f7f2" />
        <path d="M340 250 C340 192 348 154 370 144 L430 144 C452 154 460 192 460 250" fill="none" {...line} />
        <rect x="390" y="126" width="20" height="22" rx="6" fill={skinD} />
        <circle cx="400" cy="102" r="31" fill={hair} />
        <path d="M368 96 C368 64 432 62 432 96 Z" fill="#2f6fd6" />
        <path d="M368 96 C368 64 432 62 432 96" fill="none" {...line} />
        <path d="M372 94 C356 96 346 104 350 110 C362 108 372 104 380 98 Z" fill="#1f56b0" />
        <circle cx="400" cy="70" r="4" fill="#1f56b0" />
        <ellipse cx="369" cy="108" rx="6" ry="9" fill={skin} /><ellipse cx="431" cy="108" rx="6" ry="9" fill={skin} />

        {/* 4: girl, long ponytail, white tee with pink sleeves, pink pop */}
        <path d="M556 154 C574 132 586 110 590 86" fill="none" stroke={skin} strokeWidth="14" strokeLinecap="round" />
        <HeldPop x={590} y={82} c="#ef4f86" r={14} />
        <circle cx="590" cy="88" r="8" fill={skinD} />
        <path d="M490 250 C490 198 498 162 518 152 L568 152 C588 162 596 198 596 250 Z" fill="#fbf4f1" />
        <path d="M518 152 C506 156 498 166 494 178 L512 182 Z M568 152 C580 156 588 166 592 178 L574 182 Z" fill="#f59cbc" />
        <path d="M490 250 C490 198 498 162 518 152 L568 152 C588 162 596 198 596 250" fill="none" {...line} />
        <rect x="533" y="134" width="20" height="22" rx="6" fill={skinD} />
        <circle cx="543" cy="110" r="29" fill={hair} />
        <path d="M534 124 C522 160 530 196 544 222 C556 196 562 160 552 124 Z" fill={hair} />
        <circle cx="543" cy="122" r="5" fill="#e23d3d" />
      </g>
    </svg>
  );
}

/** A small cat sitting on the wall, looking out over the rooftops. */
export function Cat({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={`scene-cat ${className}`} {...hide}>
      <g filter="url(#amrut-ink)">
        <path d="M30 118 C96 118 108 112 104 100 C100 92 90 98 84 104" fill="none" stroke="#e48a3a" strokeWidth="8" strokeLinecap="round" />
        <path d="M28 118 C22 90 30 62 50 58 C70 56 84 80 80 118 Z" fill="#fbf6ee" />
        <path d="M30 100 C34 82 44 74 56 76 C48 90 46 104 48 118 L30 118 Z" fill="#e48a3a" />
        <path d="M28 118 C22 90 30 62 50 58 C70 56 84 80 80 118" fill="none" {...line} strokeWidth={2} />
        <circle cx="56" cy="44" r="20" fill="#fbf6ee" />
        <path d="M40 34 L40 16 L52 28 Z M70 32 L74 14 L62 26 Z" fill="#e48a3a" />
        <path d="M44 40 C50 30 62 30 68 40 C62 36 50 36 44 40 Z" fill="#e48a3a" />
        <circle cx="56" cy="44" r="20" fill="none" {...line} strokeWidth={2} />
        <path d="M66 48 q4 2 8 0" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** The whole scene, in layer order (back → front). */
export default function SummerScene() {
  return (
    <div className="scene" aria-hidden="true">
      <div className="scene-sky"><SkyGrain /></div>
      <div className="scene-far">
        <Skyline />
        <Bushes className="scene-bushes--l" />
        <Bushes className="scene-bushes--r" flip />
      </div>
      <div className="scene-air">
        <SceneCloud className="scene-cloud--1" variant={0} />
        <SceneCloud className="scene-cloud--2" variant={1} />
        <SceneCloud className="scene-cloud--3" variant={2} />
        <SceneCloud className="scene-cloud--4" variant={1} />
        <SceneCloud className="scene-cloud--5" variant={0} />
        <SceneCloud className="scene-cloud--6" variant={2} />
        <SmilingSun />
        <Kite />
        <Branch />
      </div>
      <div className="scene-terrace">
        <div className="scene-wall" />
        <Cat />
        <Children />
      </div>
    </div>
  );
}
