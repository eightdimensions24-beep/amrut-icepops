import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { flavourImageNote, flavours, orderMessageFor } from '../data/site';
import { flavourStore, useActiveFlavour } from '../state/flavourStore';
import { experienceApi } from './Experience3D';
import OrderButton from './OrderButton';
import Accent from './Accent';

/**
 * Flavour picker. The selected flavour lives in the shared flavour store, so the 3D pops,
 * this panel, the page tint and the scroll story all read the same value.
 * With 3D on, the stage is an empty box the WebGL pops are drawn into (clicks are ray-picked);
 * without 3D it shows the product photos.
 */
export default function FlavourExplorer() {
  const active = useActiveFlavour();
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const f = flavours[active];

  const select = (i: number, focus = false) => {
    const n = (i + flavours.length) % flavours.length;
    flavourStore.set(n);
    if (focus) btnRefs.current[n]?.focus();
  };

  // Radio-group keyboard pattern: arrows move, Home/End jump.
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const map: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (e.key in map) {
      e.preventDefault();
      select(active + map[e.key], true);
    } else if (e.key === 'Home') {
      e.preventDefault();
      select(0, true);
    } else if (e.key === 'End') {
      e.preventDefault();
      select(flavours.length - 1, true);
    }
  };

  // Deep links: /#flavour-kachi-keri opens the explorer on that flavour (handy for Instagram bios).
  useEffect(() => {
    const fromHash = () => {
      const m = /^#flavour-(.+)$/.exec(window.location.hash);
      const i = m ? flavours.findIndex((fl) => fl.id === m[1]) : -1;
      if (i < 0) return;
      flavourStore.set(i);
      document.getElementById('flavours')?.scrollIntoView();
    };
    // On first load, wait until the page (and the 3D textures) have loaded so the jump lands
    // after the layout and the scene are ready.
    // (and so the browser's own scroll restoration on reload doesn't undo it).
    if (/^#flavour-/.test(window.location.hash) && 'scrollRestoration' in history) history.scrollRestoration = 'manual';
    const first = () => setTimeout(fromHash, 50);
    if (document.readyState === 'complete') first();
    else window.addEventListener('load', first, { once: true });
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, []);

  // Swipe (touch) or drag (mouse) sideways on the stage to move to the next / previous flavour.
  // Vertical moves are left to the page (touch-action: pan-y), so scrolling still works.
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const swiped = useRef(false);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    swiped.current = false;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || swiped.current) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      swiped.current = true; // one step per gesture; the click that ends it is ignored
      select(flavourStore.get() + (dx < 0 ? 1 : -1));
    }
  };
  const onPointerEnd = () => { drag.current = null; };

  const onStageClick = (e: MouseEvent<HTMLDivElement>) => {
    if (swiped.current) { swiped.current = false; e.stopPropagation(); return; }
    if (!document.documentElement.classList.contains('has-3d')) return;
    const hit = experienceApi.current?.pick(e.clientX, e.clientY);
    if (hit != null) select(hit);
  };

  return (
    <section className="flavours" id="flavours" aria-labelledby="flavours-title" style={{ '--c': f.color, '--s': f.shade } as CSSProperties}>
      <div className="flavours__inner">
        <header className="section-head">
          <p className="eyebrow">Pick your team</p>
          <h2 id="flavours-title"><Accent text="Kaunsa Wala Tumhara Favourite?" word="Favourite?" tone="rose" underline="#ffc94a" /></h2>
        </header>

        <div className="flavours__stage" onClickCapture={(e) => { if (swiped.current) { e.stopPropagation(); e.preventDefault(); swiped.current = false; } }}
          onClick={onStageClick} onPointerDown={onPointerDown} onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd} onPointerLeave={onPointerEnd}
          onDragStart={(e) => e.preventDefault()}>
          {flavours.map((fl, i) => (
            <div
              key={fl.id}
              className={`flavours__slot fallback-3d${i === active ? ' is-active' : ''}`}
              onClick={() => select(i)}
              aria-hidden={i !== active}
              style={{ '--k': i - active, '--pos': i - 2, '--ak': Math.abs(i - active), zIndex: 10 - Math.abs(i - active) } as CSSProperties}
            >
              <img
                src={fl.imageSmall}
                srcSet={`${fl.imageSmall} 170w, ${fl.image} 300w`}
                sizes="(max-width: 640px) 45vw, 200px"
                width={300}
                height={560}
                loading="lazy"
                decoding="async"
                alt={i === active ? `${fl.name} Amrut Ice-Pop in its sealed wrapper` : ''}
              />
            </div>
          ))}
        </div>
        <p className="flavours__swipe" aria-hidden="true">
          <button type="button" tabIndex={-1} onClick={() => select(active - 1)} aria-label="Previous flavour">‹</button>
          <span className="flavours__swipe-touch">Swipe to see every flavour</span>
          <span className="flavours__swipe-mouse">Drag or tap to see every flavour</span>
          <button type="button" tabIndex={-1} onClick={() => select(active + 1)} aria-label="Next flavour">›</button>
        </p>
        <p className="flavours__imgnote">{flavourImageNote}</p>

        <div className="flavours__card" aria-live="polite">
          <p className="flavours__index" aria-hidden="true">
            <span>{String(active + 1).padStart(2, '0')}</span> / {String(flavours.length).padStart(2, '0')}
          </p>
          <h3 className="flavours__name" key={f.id}>{f.name}</h3>
          <p className="flavours__desc flavours__team" key={`${f.id}-d`} style={{ '--c': f.color } as CSSProperties}>{f.team}</p>
        </div>

        <div className="flavours__picker" role="radiogroup" aria-label="Choose a flavour" onKeyDown={onKey}>
          {flavours.map((fl, i) => (
            <button
              key={fl.id}
              ref={(el) => { btnRefs.current[i] = el; }}
              type="button"
              role="radio"
              aria-checked={i === active}
              tabIndex={i === active ? 0 : -1}
              className={`picker-btn${i === active ? ' is-active' : ''}`}
              style={{ '--c': fl.color } as CSSProperties}
              onClick={() => select(i)}
            >
              <span className="picker-btn__dot" aria-hidden="true" />
              {fl.name}
            </button>
          ))}
        </div>

        <div className="flavours__order">
          <p className="flavours__note">Paanchon ek hi Mixed Pack mein.</p>
          <OrderButton label="Order Mixed Pack on WhatsApp" message={orderMessageFor(f.name)} />
        </div>
      </div>
    </section>
  );
}
