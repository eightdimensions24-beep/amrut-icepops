import { useEffect, useState } from 'react';
import { brand, mixedPack } from '../data/site';
import { scrollController } from '../scroll/controller';
import OrderButton from './OrderButton';

/** Phone-only bar that keeps WhatsApp one thumb-tap away once the hero buttons scroll off. */
export default function MobileOrderBar() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const targets = [...document.querySelectorAll<HTMLElement>('#hero-actions, .pack__cta')];
    if (!targets.length || !('IntersectionObserver' in window)) {
      setShow(true);
      return;
    }
    const visible = new Map<Element, boolean>();
    // Hide while the welcome buttons or the closing order button are on screen. The welcome
    // buttons only count while the welcome beat of the pinned opening is showing.
    const update = () => setShow(![...visible.entries()].some(([el, on]) => on && !el.closest('.intro__beat:not(.is-active)')));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => visible.set(e.target, e.isIntersecting));
      update();
    }, { threshold: 0.15 });
    targets.forEach((t) => io.observe(t));
    const unsub = scrollController.subscribe(update);
    return () => {
      io.disconnect();
      unsub();
    };
  }, []);

  return (
    <div className={`order-bar${show ? ' is-visible' : ''}`} inert={!show}>
      <p className="order-bar__text">
        <strong>{mixedPack.pieces} pops</strong><span className="order-bar__more"> · {mixedPack.flavourCount} flavours</span>
      </p>
      <a className="order-bar__call" href={`tel:${brand.phoneTel}`} aria-label={`Call ${brand.phoneDisplay}`}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>
      </a>
      <OrderButton size="sm" label="Order now" />
    </div>
  );
}
