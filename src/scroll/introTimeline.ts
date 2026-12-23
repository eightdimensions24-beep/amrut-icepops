/**
 * Scroll timeline of the pinned opening (intro progress p, 0 → 1), shared by the 3D scene and the
 * HTML text so both stay in step. Kept free of three.js so the page text can use it cheaply.
 *
 * Paced so every stretch of scrolling moves something: the stages follow on (or overlap) with no
 * idle gaps, and only a short hold is left at the end so the settled crown can be seen.
 * Stages are written in "beats" and divided by LEN, the total, so they stay easy to retime.
 */
const LEN = 0.77; // the end hold is 0.03 beats: long enough to see the settled crown, no dead scroll
const w = (a: number, b: number) => [a / LEN, b / LEN] as const;

export const INTRO_T = {
  /** the welcome text fades and lifts away (CSS reads the same numbers via --ip) */
  welcomeOut: w(0.03, 0.09),
  /** the five pops leave their welcome places for their spots round the pack (start + per-pop stagger, length) */
  gather: { start: 0.09 / LEN, stagger: 0.015 / LEN, len: 0.12 / LEN },
  /** the pack rises into the centre */
  rise: w(0.14, 0.26),
  /** its mouth opens */
  open: w(0.22, 0.27),
  /** all five travel to the pack's mouth together, then slide in together */
  enter: w(0.27, 0.39),
  /** the full pack turns */
  turn: w(0.4, 0.51),
  /**
   * all five come out together on one shared timeline (no stagger) and fan out into the crown;
   * from exit[1] on every pop is fully out and settled, so the flavour story (the next section,
   * after the opening is scrolled past) can only start with all five out of the pack
   */
  exit: w(0.52, 0.74),
  /** where "Discover Amrut" lands: the pack just filled */
  discover: 0.395 / LEN,
};

/** Within the shared exit (0 → 1): all rise out of the mouth together until `rise`, then fan out from `fan`. */
export const EXIT = { rise: 0.4, fan: 0.32 };

/** Scroll windows (intro progress) in which each beat's text is shown: welcome, the pack, the pops out. */
export const INTRO_BEATS: [number, number][] = [[-1, INTRO_T.welcomeOut[1]], [0.16 / LEN, 0.515 / LEN], [0.52 / LEN, 2]]; // the pack's line now arrives as the pack rises (was 0.26), overlapping the gather
