import { useEffect, useRef } from 'react';
import TourButton from './TourButton';
import { hero, intro } from '../data/site';
import { scrollController } from '../scroll/controller';
import { motionOff, prefersReducedMotion } from '../lib/env';
import { INTRO_BEATS, INTRO_T } from '../scroll/introTimeline';
import Accent from './Accent';
import OrderButton from './OrderButton';
import HeroVisual from './HeroVisual';
import SummerScene from './SummerScene';

/** White brush swash behind the accent word, with three mango ticks (as on the campaign art). */
function Brush() {
  return (
    <svg className="hero__brush" viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M14 52 C40 22 120 14 200 16 C246 17 284 24 292 36 C296 46 288 58 270 64 C220 80 120 84 50 80 C24 78 6 70 14 52 Z" fill="#fff" />
      <path d="M30 74 C80 84 160 84 236 74" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".7" />
    </svg>
  );
}
function Ticks({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <path d="M6 30 L18 26 M8 16 L20 20 M18 4 L24 14" stroke="#f7b928" strokeWidth="4.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** The headline on two set lines, the accent word (and what follows it) on the second, the accent in brand colour. */
function Headline({ text, accent }: { text: string; accent: string }) {
  const at = text.indexOf(accent);
  if (at < 0) return <>{text}</>;
  return (
    <>
      <span className="hero__line">{text.slice(0, at).trim()}</span>{' '}
      <span className="hero__line"><span className="hero__accent"><Ticks className="hero__ticks" /><Brush /><span className="hero__accent-word">{accent}</span></span>{text.slice(at + accent.length)}</span>
    </>
  );
}

/** Scroll windows (pinned-intro progress) in which each beat's text is shown. */
export { INTRO_BEATS };

/** Scroll so the pinned intro lands on progress p. */
function goToIntro(el: HTMLElement, p: number) {
  const top = el.getBoundingClientRect().top + window.scrollY + p * (el.offsetHeight - window.innerHeight);
  window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

/**
 * The opening: a tall section whose inner stage sticks to the screen (native scrolling, no
 * hijacking). The page-wide 3D canvas moves the products with the same scroll progress
 * (introPose in experience.ts):
 *   welcome  → the pops float round the headline, never over it (the welcome text fades with scroll)
 *   pack     → the pack rises in and opens; all five pops travel to its mouth together and slide
 *              in together (clipped at the mouth); the full pack turns to show its artwork
 *   world    → all five come back out of the mouth together and settle in a crown round the
 *              pack; the flavours are then shown one at a time by the story that follows
 * The welcome uses the whole screen (.intro__full), the later beats the .hero-visual box.
 * During "world" the backdrop picks up each flavour's colour as its pop comes out.
 */
export default function Hero() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const beats = [...el.querySelectorAll<HTMLElement>('[data-beat]')];
    let last = -2, lastIp = '';
    return scrollController.subscribe((S) => {
      const p = S.intro;
      // --ip only drives the welcome fade (done by p ≈ 0.12); stop rewriting it after that, since
      // a custom property on the section restyles everything inside it
      const ip = Math.min(p, 0.15).toFixed(4);
      if (ip !== lastIp) { lastIp = ip; el.style.setProperty('--ip', ip); }
      const active = INTRO_BEATS.findIndex(([a, b]) => p >= a && p < b);
      if (active === last) return;
      last = active;
      el.dataset.beat = String(active);
      beats.forEach((b, i) => {
        b.classList.toggle('is-active', i === active);
        b.inert = i !== active;
      });
    });
  }, []);

  // doodles lean very slightly with the cursor (mouse screens only; eased in CSS)
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (motionOff()) return; // visitor's Motion off: doodles stay put
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--mx', ((e.clientX / window.innerWidth - 0.5) * 2).toFixed(3));
        el.style.setProperty('--my', ((e.clientY / window.innerHeight - 0.5) * 2).toFixed(3));
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => { window.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf); };
  }, []);

  return (
    <section className="hero intro" id="top" ref={ref} aria-labelledby="hero-title" data-beat="0">
      <div className="intro__sticky">
        <div className="intro__tint" aria-hidden="true" />
        <div className="intro__full" aria-hidden="true" />
        {/* welcome scene: a nostalgic rooftop summer afternoon, drawn as separate layers behind the 3D pops */}
        <div className="intro__atmos" aria-hidden="true">
          <SummerScene />
        </div>

        <div className="intro__beat intro__beat--welcome is-active" data-beat="0">
          <p className="eyebrow intro__eyebrow">{intro.welcome.eyebrow}</p>
          <h1 id="hero-title" className="hero__title"><Headline text={hero.headline} accent={hero.headlineAccent} /></h1>
          <p className="hero__gu" lang="gu">{hero.headlineGu}</p>
          <p className="hero__sub">{hero.subline}</p>
          <div className="hero__actions" id="hero-actions">
            <span className="hero__cta-wrap">
              <button type="button" className="btn btn--ghost btn--lg"
                onClick={() => ref.current && goToIntro(ref.current, INTRO_T.discover)}>{intro.welcome.cta}</button>
            </span>
            <span className="hero__cta-wrap">
              <OrderButton size="lg" />
              <Ticks className="hero__ticks hero__ticks--cta" />
            </span>
          </div>
          <TourButton />
          <p className="intro__scroll" aria-hidden="true">{intro.welcome.scroll}</p>
        </div>

        <div className="intro__beat intro__beat--side" data-beat="1">
          <p className="eyebrow">{intro.pack.eyebrow}</p>
          <h2 className="intro__title"><Accent text={intro.pack.title} word="Paanch" tone="mango" /></h2>
          <p className="intro__text">{intro.pack.text}</p>
        </div>

        <div className="intro__beat intro__beat--side" data-beat="2">
          <p className="eyebrow">{intro.world.eyebrow}</p>
          <h2 className="intro__title"><Accent text={intro.world.title} word="Mood." tone="rose" /></h2>
          <p className="intro__text">{intro.world.text}</p>
          <div className="intro__next">
            <a className="btn btn--navy btn--lg" href="#story">
              Explore all flavours
              <svg className="btn__arrow" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
            <span className="intro__count" aria-hidden="true">01 — 05</span>
          </div>
        </div>

        <HeroVisual />
        {/* while the 3D pops load (slow phones): a small sign that something is coming */}
        <p className="loading-chip" role="status">
          <span className="loading-chip__dots" aria-hidden="true"><i /><i /><i /></span>
          Chuski taiyaar ho rahi hai…
        </p>
      </div>
    </section>
  );
}
