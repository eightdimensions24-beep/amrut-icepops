import { Fragment, useEffect, useRef, type CSSProperties } from 'react';
import { flavours, images, mixedPack, story } from '../data/site';
import { flavourScenes } from '../data/flavourScenes';
import { flavourStore } from '../state/flavourStore';
import { scrollController } from '../scroll/controller';
import {
  CHAPTERS, CH_LEN, FINALE, STORY_LEAD, bgBlend, storyScroll, chapterAt, chapterFlavour, chapterScene, finaleTextWindow, inWindow, panelWindows,
} from '../scroll/ScrollStoryController';
import { canUse3D, prefersReducedMotion } from '../lib/env';
import OrderButton from './OrderButton';

const FINALE_BG: [string, string] = ['#e6f6fe', '#9fd3f0'];

/** Scroll so story progress lands on s (the middle of a chapter's text window). */
function goToStory(el: HTMLElement, s: number) {
  const lead = STORY_LEAD * window.innerHeight; // the timeline starts this far before the pin (see controller)
  const top = el.getBoundingClientRect().top + window.scrollY - lead + storyScroll(s) * (el.offsetHeight - window.innerHeight + lead);
  window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

function mixHex(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
}

/** Word-by-word reveal: each word gets its own delay. */
function Words({ text, accent }: { text: string; accent?: string }) {
  return (
    <>
      {text.split(' ').map((w, i, all) => (
        <Fragment key={i}>
          <span className="w" style={{ '--i': i } as CSSProperties}><span className={accent && w.replace(/[^\w]/g, '') === accent ? 'accent accent--orange' : undefined}>{w}</span></span>
          {i < all.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </>
  );
}

/**
 * The pinned five-flavour showcase. The section is tall; its inner stage sticks to the screen
 * while you scroll through it (native scrolling, no hijacking). One scroll subscription toggles
 * the text panels, colours the background and shares the current flavour with the rest of the page.
 * The 3D (product, burst, finale) is drawn by the page-wide canvas into .story__stage.
 */
export default function Story() {
  const sectionRef = useRef<HTMLElement>(null);
  const chapters = chapterFlavour.map((fi, c) => ({ f: flavours[fi], scene: chapterScene[c] }));

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    // Reduced motion without 3D: the stacked, unpinned layout. With 3D the pinned story runs
    // normally; it only moves when the visitor scrolls.
    if (prefersReducedMotion() && !canUse3D()) {
      el.classList.add('is-static');
      return;
    }
    const panels = [...el.querySelectorAll<HTMLElement>('[data-panel]')];
    const steps = [...el.querySelectorAll<HTMLElement>('[data-step]')];
    let lastActive = -2;
    const windows = [...panelWindows, finaleTextWindow];
    const bgs = [...flavourScenes.map((c) => c.bg), FINALE_BG];
    let lastChapter = -1;
    let lastShown = '';
    // Scroll-linked CSS variables are written only when their value changes (an inherited custom
    // property set on the section restyles everything inside it), and positions come from the
    // scroll controller's measured sizes, so this never forces a layout in the middle of a frame.
    const railnav = el.querySelector<HTMLElement>('.story__railnav');
    let lastS = '', lastLeave = '', lastBg1 = '', lastBg2 = '';
    return scrollController.subscribe((S) => {
      const s = S.story;
      const sv = Math.min(s, 0.03).toFixed(4); // --s only drives the hint that fades in the first 3%
      if (sv !== lastS) { lastS = sv; el.style.setProperty('--s', sv); }
      // --leave: 0 while pinned → 1 once the section's bottom has risen 40% of a screen, so the
      // flavour boxes get out of the way before the pops fly on to the flavour picker
      const leave = Math.min(1, Math.max(0, (S.vh - S.storyBottom) / (S.vh * 0.4)));
      const lv = leave.toFixed(3);
      if (lv !== lastLeave) {
        lastLeave = lv;
        railnav?.style.setProperty('--leave', lv);
        el.classList.toggle('is-left', leave >= 1);
      }
      panels.forEach((p, i) => p.classList.toggle('is-active', S.storyVisible && inWindow(s, windows[i])));
      steps.forEach((p, i) => p.classList.toggle('is-done', s >= (i < CHAPTERS ? i * CH_LEN : FINALE[0])));
      // the box of the flavour on stage (the pack box during the finale) is the active one
      const active = s >= FINALE[0] ? CHAPTERS : chapterAt(s);
      if (active !== lastActive) {
        lastActive = active;
        steps.forEach((p, i) => {
          p.classList.toggle('is-active', i === active);
          p.querySelector('button')?.toggleAttribute('aria-current', i === active);
        });
        // phones: the box rail scrolls sideways; keep the active box in view
        const rail = steps[active]?.parentElement;
        const box = steps[active];
        if (rail && box && rail.scrollWidth > rail.clientWidth + 1) {
          rail.scrollTo({ left: box.offsetLeft - (rail.clientWidth - box.offsetWidth) / 2, behavior: 'smooth' });
        }
      }
      const [a, b, t] = bgBlend(s);
      const bg1 = mixHex(bgs[a][0], bgs[b][0], t), bg2 = mixHex(bgs[a][1], bgs[b][1], t);
      if (bg1 !== lastBg1) { lastBg1 = bg1; el.style.setProperty('--sbg1', bg1); }
      if (bg2 !== lastBg2) { lastBg2 = bg2; el.style.setProperty('--sbg2', bg2); }
      const shown = s >= FINALE[0] ? 'finale' : String(chapterAt(s));
      if (shown !== lastShown) {
        lastShown = shown;
        el.dataset.shown = shown; // for the static (no-3D) stand-in images
      }
      // Only write the flavour when the story's own value changes, so an explorer choice is never overwritten.
      if (S.storyVisible) {
        const c = chapterAt(s);
        if (c !== lastChapter) {
          lastChapter = c;
          flavourStore.set(chapterFlavour[c]);
        }
      }
    });
  }, []);

  return (
    <section className="story" id="story" ref={sectionRef} aria-labelledby="story-title" data-shown="0">
      <div className="story__sticky">
        <h2 id="story-title" className="visually-hidden">Ek-ek karke, paanchon flavours</h2>

        <div className="story__stage" aria-hidden="true">
          {/* Static stand-ins when 3D is off. */}
          {chapters.map(({ f }, c) => (
            <img key={f.id} className="story__still" data-still={c} src={f.image} width={300} height={560} alt="" loading="lazy" decoding="async" />
          ))}
          <img className="story__still story__still--pouch" data-still="finale" src={images.pouch} width={640} height={878} alt="" loading="lazy" decoding="async" />
        </div>

        <div className="story__panels">
          {chapters.map(({ f, scene }, c) => (
            <article key={f.id} className="story__panel" data-panel={c} style={{ '--c': scene.accent, '--c2': f.color } as CSSProperties}>
              <p className="story__num">
                <span className="story__count"><b>{String(c + 1).padStart(2, '0')}</b>/{String(CHAPTERS).padStart(2, '0')}</span>
                <span className="story__label">{scene.label}</span>
              </p>
              <h3 className="story__title"><Words text={f.name} /></h3>
              <p className="story__text">{f.description}</p>
              <img className="story__thumb" src={f.image} width={300} height={560} alt={`${f.name} Amrut Ice-Pop`} loading="lazy" decoding="async" />
            </article>
          ))}

          <article className="story__panel story__panel--finale" data-panel="finale">
            <p className="story__eyebrow">{story.finale.eyebrow}</p>
            <h3 className="story__title story__title--brand"><Words text={story.finale.title} accent="Amrut" /></h3>
            <p className="story__tagline">{story.finale.line}</p>
            <ul className="story__names" aria-label="Flavours in the pack">
              {flavours.map((f) => (
                <li key={f.id} style={{ '--c': f.color } as CSSProperties}>{f.name}</li>
              ))}
            </ul>
            <OrderButton label={mixedPack.cta} className="story__cta" />
            <img className="story__thumb story__thumb--pouch" src={images.pouch} width={640} height={878} alt={`${mixedPack.name} pouch`} loading="lazy" decoding="async" />
          </article>
        </div>

        {/* The five flavour boxes: each flavour's product comes up from its own box (see experience.ts). */}
        <nav className="story__railnav" aria-label="Jump to a flavour in the showcase">
          <ol className="story__rail">
            {chapters.map(({ f }, c) => (
              <li key={f.id} data-step className="story__box" style={{ '--c': f.color } as CSSProperties}>
                <button type="button" title={f.name}
                  onClick={() => sectionRef.current && goToStory(sectionRef.current, (panelWindows[c][0] + panelWindows[c][1]) / 2)}>
                  <span className="story__box-num" aria-hidden="true">{String(c + 1).padStart(2, '0')}</span>
                  <span className="story__box-name">{f.name}</span>
                </button>
              </li>
            ))}
            <li data-step className="story__rail-pack">
              <button type="button" aria-label={mixedPack.name} title={mixedPack.name}
                onClick={() => sectionRef.current && goToStory(sectionRef.current, (finaleTextWindow[0] + 1) / 2)}>
                <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M7 4h10l1 3v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7zm1.4 1.6L8 7h8l-.4-1.4zM9 10v7h2v-7zm4 0v7h2v-7z"/></svg>
              </button>
            </li>
          </ol>
        </nav>
        <p className="story__note">{story.propsNote}</p>
        <p className="story__hint" aria-hidden="true">Scroll</p>
      </div>
    </section>
  );
}
