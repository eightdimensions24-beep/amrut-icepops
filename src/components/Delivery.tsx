import type { CSSProperties } from 'react';
import { delivery } from '../data/site';
import { GUJARAT_PATH, GUJARAT_VIEWBOX, MAP_CITIES } from '../data/gujarat';
import OrderButton from './OrderButton';
import Accent from './Accent';

/** Marker colour and label placement per city (labels sit clear of each other and the coast). */
const LABELS: Record<string, { color: string; dx: number; dy: number; anchor: 'start' | 'end' }> = {
  ahmedabad: { color: '#e8357a', dx: -20, dy: -14, anchor: 'end' },
  vadodara: { color: '#f47f08', dx: 20, dy: -8, anchor: 'start' },
  surat: { color: '#6aa513', dx: -20, dy: -8, anchor: 'end' },
};

const STATUS = { available: 'Available', soon: 'Coming soon' } as const;

export default function Delivery() {
  return (
    <section className="delivery" id="delivery" aria-labelledby="delivery-title">
      <div className="delivery__inner">
        <div className="delivery__copy">
          <p className="eyebrow">Delivery</p>
          <h2 id="delivery-title"><Accent text={delivery.heading} word="Sheher" tone="keri" /></h2>
          <p className="delivery__lede">{delivery.lede}</p>
          <p className="delivery__area">
            <span aria-hidden="true">📍 </span>
            {delivery.area}
          </p>
          <ol className="delivery__steps" aria-label="How ordering and delivery work">
            {delivery.steps.map((s) => <li key={s}>{s}</li>)}
          </ol>
          <OrderButton size="lg" label="Check delivery on WhatsApp" />
        </div>
        <figure className="gmap" aria-labelledby="gmap-title">
          <h3 className="gmap__title" id="gmap-title">Amrut across Gujarat</h3>
          <svg className="gmap__svg" viewBox={GUJARAT_VIEWBOX} role="img" aria-label={`Map of Gujarat: ${MAP_CITIES.map((c) => `${c.name} (${STATUS[delivery.cities[c.id]?.status ?? 'soon']})`).join(', ')}`}>
            <defs>
              <linearGradient id="gmap-land" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#dff1fc" />
                <stop offset="100%" stopColor="#b6dbf2" />
              </linearGradient>
              <filter id="gmap-shadow" x="-10%" y="-10%" width="120%" height="125%">
                <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#0b2a4a" floodOpacity="0.16" />
              </filter>
            </defs>
            <text x="150" y="455" className="gmap__sea">Arabian Sea</text>
            <path d={GUJARAT_PATH} fill="url(#gmap-land)" stroke="#0b2a4a" strokeOpacity="0.4" strokeWidth="1.6" strokeLinejoin="round" filter="url(#gmap-shadow)" />
            <polyline className="gmap__route" points={MAP_CITIES.map((c) => `${c.x},${c.y}`).join(' ')} fill="none" />
            {MAP_CITIES.map((c, i) => {
              const l = LABELS[c.id];
              return (
                <g key={c.id} className={`gmap__city gmap__city--${delivery.cities[c.id]?.status ?? 'soon'}`} style={{ '--c': l.color, '--d': `${i * 0.6}s` } as CSSProperties}>
                  <circle className="gmap__pulse" cx={c.x} cy={c.y} r="9" />
                  <circle className="gmap__pulse gmap__pulse--2" cx={c.x} cy={c.y} r="9" />
                  <path className="gmap__pin" transform={`translate(${c.x} ${c.y})`} d="M0 0c-3-9-14-14-14-25a14 14 0 0 1 28 0c0 11-11 16-14 25Z" />
                  <circle cx={c.x} cy={c.y - 25} r="5.5" fill="#fff" />
                  <text x={c.x + l.dx} y={c.y + l.dy} textAnchor={l.anchor} className={`gmap__label gmap__label--${c.id}`}>{c.name.toUpperCase()}</text>
                </g>
              );
            })}
            <g className="gmap__north" transform="translate(598 52)" aria-hidden="true">
              <path d="M0 -20 L8 6 L0 1 L-8 6 Z" />
              <text y="24" textAnchor="middle">N</text>
            </g>
          </svg>
          <figcaption>
            <ul className="gmap__list">
              {MAP_CITIES.map((c) => {
                const info = delivery.cities[c.id] ?? { status: 'soon' as const, note: '' };
                return (
                  <li key={c.id} className={`gmap__item gmap__item--${info.status}`} style={{ '--c': LABELS[c.id].color } as CSSProperties}>
                    <span className="gmap__city-name">{c.name.toUpperCase()}</span>
                    <span className="gmap__status">{STATUS[info.status]}</span>
                    {info.note && <span className="gmap__note">{info.note}</span>}
                  </li>
                );
              })}
            </ul>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
