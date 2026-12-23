/**
 * ScrollStoryController: the master timeline of the pinned showcase, as pure functions of the
 * story's scroll progress s (0 → 1, from scroll position only). Scrolling down plays it,
 * scrolling up reverses it, and any position always gives the same frame.
 *
 *   0.000 – 0.855   five flavour chapters, 17.1% each, in story.order
 *                   (each: entrance → rotation → flavour burst → info → exit)
 *   0.855 – 1.000   Mixed Pack finale
 */
import { flavours, story } from '../data/site';
import { flavourScenes, type FlavourScene } from '../data/flavourScenes';

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Progress of s through the window [a, b]. */
export const seg = (s: number, [a, b]: readonly [number, number]) => clamp01((s - a) / (b - a));
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const inWindow = (s: number, [a, b]: readonly [number, number]) => s >= a && s < b;

/** Flavour index (into `flavours`) for each chapter. */
export const chapterFlavour: number[] = story.order.map((id) => Math.max(0, flavours.findIndex((f) => f.id === id)));
/** Scene config for each chapter. */
export const chapterScene: FlavourScene[] = story.order.map((id) => flavourScenes.find((c) => c.id === id)!);
export const CHAPTERS = chapterFlavour.length;
export const FINALE: [number, number] = [0.855, 1];
export const CH_LEN = FINALE[0] / CHAPTERS;

/** Chapter-local progress (can run below 0 / above 1 so neighbouring chapters overlap). */
export const chapterLocal = (i: number, s: number) => (s - i * CH_LEN) / CH_LEN;
export const finaleLocal = (s: number) => seg(s, FINALE);

/** Chapter shown at s (the finale counts as the last chapter). */
export const chapterAt = (s: number) => Math.min(CHAPTERS - 1, Math.max(0, Math.floor(s / CH_LEN)));
export const storyFlavourAt = (s: number) => chapterFlavour[chapterAt(s)];

/**
 * Scroll pacing. The timeline above is written in even chapter units, but the scroll distance is
 * not spread evenly over it: the quiet stretch of each chapter (the pop has finished its turn and
 * only drifts while its burst and info play, before the next flavour starts rising) and the tail
 * of the finale take less scroll than the stages where things move. So no stage is rushed, and no
 * run of scrolling leaves the screen unchanged. Pure, monotonic and reversible:
 * storyTime(raw pin progress) → timeline s, storyScroll(s) → raw pin progress.
 *
 * Stretches are [from, to, weight] in timeline s; weight 1 = the normal scroll per unit.
 */
const QUIET = 0.42; // a chapter's quiet stretch takes 42% of the scroll it used to
const PACE: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  for (let i = 0; i < CHAPTERS; i++) {
    const a = i * CH_LEN;
    const last = i === CHAPTERS - 1;
    out.push([a, a + 0.46 * CH_LEN, 1]); // entrance and turn (overlaps the last one's exit)
    // quiet: the turn is done; the next flavour starts rising at 0.76 (the last one has no next)
    out.push([a + 0.46 * CH_LEN, a + (last ? 1 : 0.76) * CH_LEN, QUIET]);
    if (!last) out.push([a + 0.76 * CH_LEN, a + CH_LEN, 1]); // next rising + this one leaving
  }
  const f = FINALE[0], fl = FINALE[1] - FINALE[0];
  out.push([f, f + 0.7 * fl, 1]); // pack rises, pops fly in, info arrives
  out.push([f + 0.7 * fl, FINALE[1], 0.5]); // settled finale, slow last turn
  return out;
})();
const PACE_TOTAL = PACE.reduce((t, [a, b, w]) => t + (b - a) * w, 0);
/** Share of the old scroll length the story now needs (the CSS height of .story follows it). */
export const STORY_SCROLL_SHARE = PACE_TOTAL;

/** Share of a screen height by which the story's timeline starts before the section pins (overlap with the opening). */
export const STORY_LEAD = 0.25;

/** Raw pin progress (0 → 1 over the pinned scroll) → timeline s. */
export function storyTime(r: number): number {
  let need = clamp01(r) * PACE_TOTAL;
  for (const [a, b, w] of PACE) {
    const len = (b - a) * w;
    if (need <= len) return a + need / w;
    need -= len;
  }
  return 1;
}
/** Timeline s → raw pin progress (the inverse of storyTime). */
export function storyScroll(s: number): number {
  let r = 0;
  for (const [a, b, w] of PACE) {
    if (s <= a) break;
    r += (Math.min(s, b) - a) * w;
  }
  return clamp01(r / PACE_TOTAL);
}

/** Story-wide windows for the HTML panels. */
export const panelWindows: [number, number][] = chapterScene.map((c, i) => [
  (i + c.text[0]) * CH_LEN,
  (i + c.text[1]) * CH_LEN,
]);
export const finaleTextWindow: [number, number] = [FINALE[0] + 0.045, 1.01];

/**
 * Background blend at s: [chapter a, chapter b, t]. Chapters change colour during the exit /
 * entrance overlap; the finale goes back to the brand's icy blue.
 */
export function bgBlend(s: number): [number, number, number] {
  const i = chapterAt(s);
  const l = chapterLocal(i, s);
  if (s >= FINALE[0]) return [CHAPTERS - 1, CHAPTERS, smooth(clamp01((s - FINALE[0]) / 0.06))];
  if (l > 0.86 && i < CHAPTERS - 1) return [i, i + 1, smooth(clamp01((l - 0.86) / 0.14))];
  return [i, i, 0];
}
