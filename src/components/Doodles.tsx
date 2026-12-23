/**
 * Amrut doodle set: small hand-drawn illustrations used as accents (never as content).
 * Style: imperfect navy ink outlines over flat brand fills (mango, orange, pink, sky, white), like
 * vintage ice-pop wrappers. A shared "ink" filter (InkDefs, rendered once) roughens every outline a
 * little so the lines read as drawn by hand rather than as clean vector icons.
 *
 * All doodles are decorative: aria-hidden, no pointer events (set in styles.css, .doodle).
 * Motion lives in CSS (.doodle--float, --turn, --draw, --twinkle), so each placement chooses its own.
 */
import type { CSSProperties } from 'react';

const INK = '#0b2a4a';
const MANGO = '#ffc94a';
const ORANGE = '#ff8a3d';
const PINK = '#f58bb4';

type P = { className?: string; style?: CSSProperties };
const cls = (name: string, extra?: string) => `doodle doodle--${name}${extra ? ` ${extra}` : ''}`;
const ink = { stroke: INK, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, filter: 'url(#amrut-ink)' };

/** Shared defs: render once per page. The turbulence is tiny, so lines wobble, never smear. */
export function InkDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <filter id="amrut-ink" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
        <feDisplacementMap in="SourceGraphic" scale="1.8" />
      </filter>
    </svg>
  );
}

/** Hand-drawn sun: a slightly lumpy mango disc with uneven rays. */
export function Sun({ className, style }: P) {
  // rays at irregular angles and lengths (fixed, so the drawing is the same on every visit)
  const rays = [[-90, 9], [-48, 7], [-8, 10], [34, 6], [76, 9], [118, 7], [160, 10], [205, 6], [245, 8]];
  return (
    <svg viewBox="0 0 100 100" className={cls('sun', className)} style={style} aria-hidden="true" focusable="false">
      <g {...ink} fill="none">
        {rays.map(([a, l], i) => {
          const r = (a * Math.PI) / 180, r0 = 28, r1 = 28 + l + 6;
          return <path key={i} d={`M${50 + Math.cos(r) * r0} ${50 + Math.sin(r) * r0} Q${50 + Math.cos(r + 0.06) * (r0 + r1) / 2} ${50 + Math.sin(r + 0.06) * (r0 + r1) / 2} ${50 + Math.cos(r) * r1} ${50 + Math.sin(r) * r1}`} />;
        })}
      </g>
      <path {...ink} fill={MANGO} d="M50 29 C62 28 72 37 71 50 C71 62 62 72 49 71 C37 71 28 61 29 49 C29 37 39 29 50 29 Z" />
      <path {...ink} strokeWidth={1.6} stroke="#fff" fill="none" d="M38 44 C40 38 45 35 50 35" />
    </svg>
  );
}

/** Small cloud with two wind strokes. */
export function Cloud({ className, style }: P) {
  return (
    <svg viewBox="0 0 120 64" className={cls('cloud', className)} style={style} aria-hidden="true" focusable="false">
      <path {...ink} fill="#fff" d="M20 48 C9 48 7 35 17 32 C16 21 29 16 36 23 C40 11 59 9 64 21 C71 14 85 17 85 28 C96 26 103 35 98 43 C101 48 96 51 91 50 L22 50 C21 49 20 49 20 48 Z" />
      <path {...ink} fill="none" strokeWidth={1.8} d="M30 58 C42 55 52 59 64 56 M74 58 C80 57 86 59 92 57" />
    </svg>
  );
}

/** Mango cheek, cut and scored. */
export function MangoSlice({ className, style }: P) {
  return (
    <svg viewBox="0 0 80 80" className={cls('mango', className)} style={style} aria-hidden="true" focusable="false">
      <path {...ink} fill={MANGO} d="M14 46 C10 26 28 10 46 12 C64 14 72 30 66 48 C60 64 40 72 28 66 C20 62 16 56 14 46 Z" />
      <g {...ink} stroke={ORANGE} strokeWidth={1.7} fill="none" opacity={0.75}>
        <path d="M24 30 L54 60 M34 21 L62 49 M20 44 L42 66" />
        <path d="M22 54 L52 22 M32 63 L62 31" />
      </g>
      <path {...ink} stroke="#fff" strokeWidth={1.6} fill="none" d="M22 36 C24 28 30 22 38 19" />
    </svg>
  );
}

/** Half an orange slice with its segments. */
export function OrangeSlice({ className, style }: P) {
  const segs = [200, 236, 270, 304, 340];
  return (
    <svg viewBox="0 0 80 56" className={cls('orange', className)} style={style} aria-hidden="true" focusable="false">
      <path {...ink} fill={ORANGE} d="M7 46 C7 26 22 9 40 9 C59 9 73 26 73 46 Z" />
      <path {...ink} strokeWidth={1.4} fill="#ffd9a8" d="M14 45 C14 29 26 16 40 16 C55 16 66 29 66 45 Z" />
      <g {...ink} strokeWidth={1.4} fill="none" stroke={ORANGE}>
        {segs.map((a) => { const r = (a * Math.PI) / 180; return <path key={a} d={`M40 45 L${40 + Math.cos(r) * 25} ${45 + Math.sin(r) * 25}`} />; })}
      </g>
    </svg>
  );
}

/** A little pink ice pop on a stick, melting at the edge, with one drip. */
export function MeltingPop({ className, style }: P) {
  return (
    <svg viewBox="0 0 56 104" className={cls('melt', className)} style={style} aria-hidden="true" focusable="false">
      <path {...ink} fill="#fff" d="M24 62 L24 88 C24 93 31 93 31 88 L31 62 Z" />
      <path {...ink} fill={PINK} d="M12 16 C12 6 43 6 43 16 L43 58 C43 63 39 65 37 61 C35 69 30 69 29 62 C27 67 22 67 21 61 C18 65 12 63 12 58 Z" />
      <path {...ink} stroke="#fff" strokeWidth={2} fill="none" d="M19 18 L19 44" />
      <path {...ink} fill={PINK} className="doodle__drip" d="M37 70 C40 75 41 78 38 80 C35 81 34 77 37 70 Z" />
    </svg>
  );
}

/** Hand-drawn arrow with one loop; draws itself (pathLength 1, see .doodle--draw). */
export function LoopArrow({ className, style }: P) {
  return (
    <svg viewBox="0 0 120 80" className={cls('arrow', className)} style={style} aria-hidden="true" focusable="false">
      <g {...ink} fill="none" strokeWidth={2.4}>
        <path pathLength={1} className="doodle__line" d="M6 72 C20 75 34 68 42 56 C49 45 40 36 33 44 C27 53 45 61 62 51 C78 42 92 35 110 31" />
        <path pathLength={1} className="doodle__line doodle__line--head" d="M98 22 L111 31 L100 41" />
      </g>
    </svg>
  );
}

/** Wavy marker underline; stretches to the word it sits under. */
export function WavyLine({ className, style, color = MANGO }: P & { color?: string }) {
  return (
    <svg viewBox="0 0 200 18" preserveAspectRatio="none" className={cls('wave', className)} style={style} aria-hidden="true" focusable="false">
      <path pathLength={1} className="doodle__line" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round"
        d="M4 11 C20 4 34 17 52 10 C70 3 84 16 102 10 C120 4 134 16 152 10 C168 4 182 14 196 8" />
    </svg>
  );
}

/** Tiny four-point star in ink. */
export function InkStar({ className, style, fill = MANGO }: P & { fill?: string }) {
  return (
    <svg viewBox="0 0 30 30" className={cls('star', className)} style={style} aria-hidden="true" focusable="false">
      <path {...ink} strokeWidth={1.6} fill={fill} d="M15 3 C16 11 19 14 27 15 C19 16 16 19 15 27 C14 19 11 16 3 15 C11 14 14 11 15 3 Z" />
    </svg>
  );
}

