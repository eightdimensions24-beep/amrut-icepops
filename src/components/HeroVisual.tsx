import { useEffect, useRef, type CSSProperties } from 'react';
import { flavours, images, mixedPack } from '../data/site';
import { scrollController } from '../scroll/controller';
import { prefersReducedMotion } from '../lib/env';

/** Fan angles (deg) for the five pops, left to right. */
const FAN = [-22, -11, 0, 11, 22];

/**
 * The hero product box. It is the 3D scene's anchor (the WebGL pouch and pops are placed
 * inside this box), and it holds the static pouch + pop photos shown until — or instead of —
 * the 3D scene.
 */
export default function HeroVisual() {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (prefersReducedMotion()) {
      wrap.style.setProperty('--p', '0.7'); // fanned out, no scroll-linked movement
      return;
    }
    let last = '';
    return scrollController.subscribe((S) => {
      // static stand-in: pops fan out as the pack beat of the intro arrives (written only on change)
      const v = Math.min(1, Math.max(0, (S.intro - 0.5) * 2.5) + S.hero).toFixed(3);
      if (v !== last) { last = v; wrap.style.setProperty('--p', v); }
    });
  }, []);

  return (
    <div className="hero-visual" ref={wrapRef} style={{ '--p': 0 } as CSSProperties}>
      <div className="hero-visual__glow" aria-hidden="true" />
      <div className="hero-visual__static fallback-3d">
        {flavours.map((f, i) => (
          <img
            key={f.id}
            className="hero-visual__tube"
            src={f.imageSmall}
            width={170}
            height={320}
            alt=""
            decoding="async"
            style={{ '--a': `${FAN[i]}deg`, '--k': i - 2, '--ak': Math.abs(i - 2) } as CSSProperties}
          />
        ))}
        <img
          className="hero-visual__pouch"
          src={images.pouch}
          width={640}
          height={878}
          alt={`${mixedPack.name} pouch, with Jeera Masala, Kachi Keri, Orange Blast, Rose and Mango ice pops around it`}
          fetchPriority="high"
          decoding="async"
        />
      </div>
    </div>
  );
}
