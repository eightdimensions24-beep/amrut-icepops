import { useEffect, useRef, useState } from 'react';
import { flavours, mascot, story, type FlavourId, type MascotPose } from '../data/site';
import { flavourStore } from '../state/flavourStore';
import { motionOff } from '../lib/env';
import { MASCOT_3D_READY, MASCOT_EVENT, MASCOT_POSE_EVENT, TOUR_EVENT, type MascotCue, type MascotPoseCue } from '../lib/mascot';

/**
 * "Chuski", the brand mascot, as a small companion in the corner of the screen.
 * - Changes pose and says one line for each part of the page (watched with observers,
 *   so it costs nothing per scroll frame).
 * - Cheers for each flavour in the story and in the picker, when a pack is added and when the
 *   order is sent, and runs along during the auto-tour.
 * - Leans into the scroll, turns a little toward the pointer, hops when hovered or tapped.
 * It does not talk (no speech bubble, owner's choice): it reacts with poses only.
 * - Floats gently, and can be dragged anywhere on the screen (mouse or finger). Where it was left
 *   is remembered on this device; double-click puts it back in the corner. Arrow keys move it too.
 * The Motion switch stops the floating, bobbing and leaning.
 */
const POS_KEY = 'amrut-mascot-pos';
type Spot = { fx: number; fy: number }; // 0..1 across the free space, so it survives resizes
const readSpot = (): Spot | null => {
  try { const v = JSON.parse(localStorage.getItem(POS_KEY) ?? 'null'); return v && typeof v.fx === 'number' ? v : null; } catch { return null; }
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export default function Mascot() {
  const [pose, setPose] = useState<MascotPose>('wave');
  const [hop, setHop] = useState(0);
  const [shown, setShown] = useState(false);
  const [away, setAway] = useState(false); // waves goodbye and steps out of the way over the footer
  const awayTimer = useRef(0);
  const bodyRef = useRef<HTMLDivElement>(null);
  const section = useRef('');
  const touring = useRef(false);
  const pokes = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<Spot | null>(readSpot);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ id: number; x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const skipClick = useRef(false);
  // On desktop the 3D model (src/three/mascot3d.ts) takes over once it has drawn; phones keep the picture.
  const [threeD, setThreeD] = useState(false);
  const threeDRef = useRef(false);
  threeDRef.current = threeD;
  useEffect(() => {
    const on = () => setThreeD(true);
    window.addEventListener(MASCOT_3D_READY, on);
    return () => window.removeEventListener(MASCOT_3D_READY, on);
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent<MascotPoseCue>(MASCOT_POSE_EVENT, { detail: { pose, hop } }));
  }, [pose, hop, threeD]);

  // Cues still carry a line (data/site.ts) but Chuski only acts them out: pose + hop, no words.
  const say = (cue: MascotCue) => {
    clearTimeout(awayTimer.current); // any new cue brings Chuski back (the footer sends it away again)
    setAway(false);
    setPose(cue.pose);
    setHop((h) => h + 1);
  };
  const sayRef = useRef(say);
  sayRef.current = say;

  // Arrive a moment after the page, then greet.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setShown(true);
      if (!section.current) { section.current = 'welcome'; sayRef.current(mascot.sections.welcome); }
    }, 1400);
    return () => clearTimeout(t);
  }, []);

  // Which part of the page is in the middle of the screen.
  useEffect(() => {
    const enter = (key: string) => {
      if (touring.current && key !== 'order' && key !== 'footer') return; // the tour keeps "run"
      if (section.current === key) return;
      section.current = key;
      clearTimeout(awayTimer.current);
      setAway(false);
      const cue = mascot.sections[key];
      if (cue) sayRef.current(cue);
      if (key === 'footer') awayTimer.current = window.setTimeout(() => setAway(true), 2600);
    };
    const flavourCue = () => {
      const f = flavours[flavourStore.get()];
      sayRef.current({ pose: 'jump', line: mascot.flavourLines[f.id as FlavourId] ?? f.name });
    };

    // Plain sections: whichever one crosses the middle line of the screen.
    const map: [string, string][] = [['#flavours', 'flavours'], ['#delivery', 'delivery'], ['#mixed-pack', 'order'], ['#faq', 'faq'], ['footer', 'footer']];
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const key = map.find(([sel]) => (e.target as Element).matches(sel))?.[1];
        if (key === 'flavours') { setAway(false); section.current = 'flavours'; sayRef.current(mascot.sections.flavours); }
        else if (key) enter(key);
      }
    }, { rootMargin: '-50% 0px -50% 0px' });
    map.forEach(([sel]) => { const el = document.querySelector(sel); if (el) io.observe(el); });

    // The pinned welcome beats and story chapters mark themselves with .is-active.
    const watch = (sel: string, onActive: (el: HTMLElement) => void) => {
      const els = [...document.querySelectorAll<HTMLElement>(sel)];
      const mo = new MutationObserver((recs) => {
        for (const r of recs) {
          const el = r.target as HTMLElement;
          if (el.classList.contains('is-active') && !(r.oldValue ?? '').includes('is-active')) onActive(el);
        }
      });
      els.forEach((el) => mo.observe(el, { attributes: true, attributeFilter: ['class'], attributeOldValue: true }));
      return mo;
    };
    const beats = watch('.intro__beat', (el) => enter(['welcome', 'pack', 'world'][Number(el.dataset.beat)] ?? 'welcome'));
    const panels = watch('.story__panel', (el) => {
      if (el.dataset.panel === 'finale') return enter('finale');
      const i = Number(el.dataset.panel);
      const id = story.order[i];
      if (!id) return;
      section.current = `story-${i}`;
      sayRef.current({ pose: touring.current ? 'run' : 'jump', line: mascot.flavourLines[id] });
    });

    // The picker: a new flavour chosen while the picker is on screen.
    const unsub = flavourStore.subscribe(() => { if (section.current === 'flavours' || section.current === 'flavours-pick') { section.current = 'flavours-pick'; flavourCue(); } });

    // Reactions sent from elsewhere (order builder, tour).
    const onCue = (e: Event) => sayRef.current((e as CustomEvent<MascotCue>).detail);
    const onTour = (e: Event) => {
      touring.current = (e as CustomEvent<boolean>).detail;
      if (touring.current) { section.current = 'tour'; sayRef.current(mascot.sections.tour); }
    };
    window.addEventListener(MASCOT_EVENT, onCue);
    window.addEventListener(TOUR_EVENT, onTour);
    return () => {
      io.disconnect(); beats.disconnect(); panels.disconnect(); unsub();
      window.removeEventListener(MASCOT_EVENT, onCue);
      window.removeEventListener(TOUR_EVENT, onTour);
      clearTimeout(awayTimer.current);
    };
  }, []);

  // Lean into the scroll and turn toward the pointer (one small rAF only while something moves).
  useEffect(() => {
    let lastY = window.scrollY, lean = 0, turn = 0, targetTurn = 0, raf = 0, lastT = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      const k = 1 - Math.exp(-dt * 9);
      lean += (0 - lean) * k;
      turn += (targetTurn - turn) * k;
      const el = bodyRef.current;
      if (el) el.style.transform = `rotate(${(lean + turn).toFixed(2)}deg)`;
      raf = Math.abs(lean) > 0.05 || Math.abs(targetTurn - turn) > 0.05 ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(tick); } };
    const onScroll = () => {
      const y = window.scrollY, d = y - lastY; lastY = y;
      if (motionOff()) return;
      lean = Math.max(-9, Math.min(9, lean - d * 0.06)); // lags behind the scroll, then springs back
      kick();
    };
    const onMove = (e: PointerEvent) => {
      if (motionOff() || e.pointerType !== 'mouse' || threeDRef.current) return; // the 3D model turns itself
      const el = bodyRef.current; if (!el) return;
      const r = el.getBoundingClientRect();
      targetTurn = Math.max(-7, Math.min(7, (e.clientX - (r.left + r.width / 2)) / 90));
      kick();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); window.removeEventListener('pointermove', onMove); };
  }, []);

  const poke = () => {
    if (skipClick.current) { skipClick.current = false; return; } // that was the end of a drag
    pokes.current++;
    say({ pose: pokes.current % 2 ? 'cheer' : 'jump', line: '' });
  };

  // ---- drag anywhere -------------------------------------------------------------------
  const free = () => {
    const el = rootRef.current;
    const w = el?.offsetWidth ?? 0, h = el?.offsetHeight ?? 0;
    return { fw: Math.max(1, window.innerWidth - w), fh: Math.max(1, window.innerHeight - h) };
  };
  const place = (left: number, top: number) => {
    const el = rootRef.current; if (!el) return;
    const { fw, fh } = free();
    el.style.left = `${Math.max(0, Math.min(fw, left))}px`;
    el.style.top = `${Math.max(0, Math.min(fh, top))}px`;
    el.style.right = 'auto';
    el.style.bottom = 'auto';
  };
  const save = () => {
    const el = rootRef.current; if (!el) return;
    const { fw, fh } = free();
    const s = { fx: clamp01(el.offsetLeft / fw), fy: clamp01(el.offsetTop / fh) };
    localStorage.setItem(POS_KEY, JSON.stringify(s));
    setSpot(s);
  };
  // put it back where it was left (and keep it on screen when the window changes size)
  useEffect(() => {
    const apply = () => {
      const el = rootRef.current; if (!el) return;
      if (!spot) { el.style.left = el.style.top = el.style.right = el.style.bottom = ''; return; }
      const { fw, fh } = free();
      place(spot.fx * fw, spot.fy * fh);
    };
    apply();
    window.addEventListener('resize', apply);
    return () => window.removeEventListener('resize', apply);
  }, [spot, threeD]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const el = rootRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < 6) return; // a tap, not a drag (yet)
      d.moved = true;
      setDragging(true);
      say({ pose: 'cheer', line: '' }); // arms up while being carried
    }
    place(d.left + dx, d.top + dy);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.moved) {
      skipClick.current = true; // the click that follows a drag is not a poke
      window.setTimeout(() => { skipClick.current = false; }, 0);
      setDragging(false);
      save();
      say({ pose: 'jump', line: '' }); // lands with a hop
    }
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 60 : 20;
    const m: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const v = m[e.key];
    if (!v) return;
    e.preventDefault();
    const el = rootRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    place(r.left + v[0], r.top + v[1]);
    save();
  };
  const reset = () => {
    localStorage.removeItem(POS_KEY);
    setSpot(null);
  };

  return (
    <div ref={rootRef} className={`mascot${shown && !away ? ' is-shown' : ''}${threeD ? ' is-3d' : ''}${dragging ? ' is-dragging' : ''}${spot ? ' is-placed' : ''}`}>
      {/* preload every pose so a change never flickers */}
      <div className="mascot__preload" aria-hidden="true">
        {mascot.poses.map((p) => <img key={p} src={mascot.pose(p)} alt="" decoding="async" />)}
      </div>
      <button type="button" className="mascot__btn" onClick={poke} onDoubleClick={reset} onKeyDown={onKeyDown}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
        aria-label={`${mascot.name}, the Amrut mascot. Tap to say hi, drag or use the arrow keys to move, double-click to send back to the corner`}>
        <span className="mascot__float">
        <div className="mascot__body" ref={bodyRef}>
          <img key={`${pose}-${hop}`} className="mascot__img" src={mascot.pose(pose)} alt="" draggable={false} />
          <canvas id="chuski-3d" className="mascot__3d" aria-hidden="true" />
        </div>
        </span>
      </button>
    </div>
  );
}
