import { useEffect, useRef, useState } from 'react';
import { tourState } from '../lib/mascot';
import { createPortal } from 'react-dom';

/**
 * "Play" auto-tour for people who won't scroll through the story themselves: the page scrolls
 * itself, slowly through the pinned 3D story (opening, the pack, the five flavours) and quicker
 * through the rest, and stops with the order box in view. Any wheel, touch, key or click by the
 * visitor stops it at once, so they can take over. It only scrolls the page; every animation is
 * the normal scroll-driven one, so nothing can get out of step.
 */
export default function TourButton() {
  const [running, setRunning] = useState(false);
  const raf = useRef(0);

  const stop = () => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    setRunning(false);
  };
  useEffect(() => { tourState(running); }, [running]);

  useEffect(() => {
    if (!running) return;
    const vh = window.innerHeight;
    const story = document.getElementById('story');
    const order = document.querySelector<HTMLElement>('.order') ?? document.getElementById('mixed-pack');
    if (!story || !order) { setRunning(false); return; }
    const storyEnd = story.offsetTop + story.offsetHeight - vh; // last pinned frame (the finale)
    const target = Math.max(0, order.getBoundingClientRect().top + window.scrollY - vh * 0.18);
    // Speed in screen-heights per second: the opening at a steady pace, the five flavours slower
    // (about 3 s each, time to see the burst and read the name), brisker after the story.
    const storyTop = story.offsetTop;
    const opening = vh * 0.3, flavours = vh * 0.17, fast = vh * 0.95;
    let y = window.scrollY, last = performance.now(), started = last;

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const ease = Math.min(1, (now - started) / 900); // gentle start
      let v = y < storyTop - vh * 0.25 ? opening : y < storyEnd ? flavours : fast;
      v *= ease * Math.min(1, Math.max(0.15, (target - y) / (vh * 0.6))); // gentle stop
      y = Math.min(target, y + v * dt);
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
      if (y >= target - 0.5) { stop(); return; }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);

    // The visitor takes over: any of these stops the tour (the Stop button also lands here).
    const takeOver = () => stop();
    const opts = { passive: true, capture: true } as const;
    const evs = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    evs.forEach((e) => window.addEventListener(e, takeOver, opts));
    return () => {
      cancelAnimationFrame(raf.current);
      evs.forEach((e) => window.removeEventListener(e, takeOver, opts));
    };
  }, [running]);

  return (
    <>
      <button type="button" className="tour-btn" onClick={() => setRunning(true)} aria-describedby="tour-hint">
        <span className="tour-btn__icon" aria-hidden="true">
          <svg width="12" height="12" viewBox="0 0 12 12"><path d="M3 1.8v8.4L10 6z" fill="currentColor" /></svg>
        </span>
        Dekhiye kaise kaam karta hai
        <span className="visually-hidden" id="tour-hint"> (the page scrolls by itself; touch or scroll to stop)</span>
      </button>
      {running && createPortal(
        <button type="button" className="tour-stop" onClick={stop}>
          <span className="tour-stop__sq" aria-hidden="true" /> Stop tour
        </button>,
        document.body,
      )}
    </>
  );
}
