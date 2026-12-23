/**
 * The page's one scroll controller.
 * A single passive scroll/resize listener turns scrollY into named progress values.
 * Subscribers (DOM writers) are called at most once per animation frame, and only when
 * something changed. The 3D loop reads `sample()` directly each frame.
 * No scroll-jacking: native scrolling is never intercepted.
 */
import { STORY_LEAD, storyTime } from './ScrollStoryController';

export type ScrollSample = {
  y: number;
  vw: number;
  vh: number;
  /** 0 → 1 across the pinned opening (welcome → meet the pops → the pack) */
  intro: number;
  /** 0 → 1 while the opening scrolls away after its pinned part */
  hero: number;
  /** 0 when the story section's top enters at the bottom of the screen, 1 when it is pinned */
  storyEnter: number;
  /** 0 → 1 across the pinned story */
  story: number;
  /** true while any part of the story section is on screen */
  storyVisible: boolean;
  /** the story section's bottom edge in viewport pixels (from measured sizes: no layout read) */
  storyBottom: number;
  /** 0 → 1 as the flavour explorer arrives */
  explorerEnter: number;
  /** 0 → 1 as the closing pack + order section arrives */
  finalEnter: number;
};

type Section = { top: number; height: number };
type Listener = (s: ScrollSample) => void;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sections: Record<'hero' | 'story' | 'explorer' | 'final', Section> = {
  hero: { top: 0, height: 1 },
  story: { top: 0, height: 1 },
  explorer: { top: 0, height: 1 },
  final: { top: 0, height: 1 },
};
const ids = { hero: 'top', story: 'story', explorer: 'flavours', final: 'mixed-pack' } as const;
const listeners = new Set<Listener>();
let raf = 0;
let started = false;
let last: ScrollSample | null = null;

function measure() {
  const y = window.scrollY;
  (Object.keys(ids) as (keyof typeof ids)[]).forEach((k) => {
    const el = document.getElementById(ids[k]);
    if (!el) return;
    const r = el.getBoundingClientRect();
    sections[k] = { top: r.top + y, height: r.height };
  });
}

export function sample(): ScrollSample {
  const y = window.scrollY;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const { hero, story, explorer, final } = sections;
  const pinSpan = Math.max(1, story.height - vh);
  const introSpan = Math.max(1, hero.height - vh);
  return {
    y, vw, vh,
    intro: clamp01((y - hero.top) / introSpan),
    hero: clamp01((y - hero.top - introSpan) / vh),
    storyEnter: clamp01((y + vh - story.top) / vh),
    // timeline progress: quiet stretches take less scroll than moving ones (see storyTime)
    // The story's timeline starts while the section is still sliding in (its top a quarter-screen
    // below the top: STORY_LEAD), so the first flavour arrives as the opening leaves.
    story: storyTime((y - story.top + STORY_LEAD * vh) / (pinSpan + STORY_LEAD * vh)),
    storyVisible: y + vh > story.top && y < story.top + story.height,
    storyBottom: story.top + story.height - y,
    // the pops move to the picker row while its heading is still low on the screen (later, quicker),
    // so they don't drift across "Find your bachpan flavour" for long
    explorerEnter: clamp01((y + vh - explorer.top - vh * 0.04) / (vh * 0.5)),
    finalEnter: clamp01((y + vh - final.top) / (vh * 0.85)),
  };
}

function flush() {
  raf = 0;
  const s = sample();
  if (last && s.y === last.y && s.vw === last.vw && s.vh === last.vh) return;
  last = s;
  listeners.forEach((l) => l(s));
}

const schedule = () => {
  if (!raf) raf = requestAnimationFrame(flush);
};

function start() {
  if (started) return;
  started = true;
  measure();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', () => {
    measure();
    last = null;
    schedule();
  });
  // Section heights change when images and fonts load.
  new ResizeObserver(() => {
    measure();
    last = null;
    schedule();
  }).observe(document.body);
}

export const scrollController = {
  subscribe(l: Listener) {
    start();
    listeners.add(l);
    l(sample());
    return () => {
      listeners.delete(l);
    };
  },
  sample() {
    start();
    return sample();
  },
  remeasure() {
    measure();
    last = null;
    schedule();
  },
};
