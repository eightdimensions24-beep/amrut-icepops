import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/env';

/**
 * Counts up to `to` the first time it scrolls into view. The final number is in the HTML from
 * the start (for no-JS, search and screen readers); only the visible digits animate.
 */
export default function CountUp({ to, prefix = '', duration = 1100 }: { to: number; prefix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !('IntersectionObserver' in window)) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - t0) / duration);
        el.textContent = `${prefix}${Math.round(to * (1 - Math.pow(1 - k, 3)))}`;
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      el.textContent = `${prefix}0`;
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to, prefix, duration]);
  return <span ref={ref}>{prefix}{to}</span>;
}
