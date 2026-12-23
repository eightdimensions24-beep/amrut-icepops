/**
 * FlavourScene: one flavour chapter of the showcase. Every chapter runs the same choreography,
 * driven only by its chapter-local scroll progress l (see ScrollStoryController):
 *
 *   l −0.24 … 0.14  entrance   up out of the flavour's box in the bottom navigation (when its
 *                              position is known; otherwise from the flavour's entry point)
 *   l  0.00 … 0.46  rotation   one full turn (front, side, back, side) ending at the hero angle;
 *                              the camera swings round and moves in
 *   burst.window    explosion  flavour burst around the product (FlavourExplosion), from ~0.22
 *   text window     info       HTML panel (Story.tsx), 0.06 … 0.96 (overlaps the next entrance): number and name arrive as the
 *                              product settles, the description follows, and all of it holds
 *                              with the product and its burst until the exit
 *   l  0.84 … 1.18  exit       product leaves; the next chapter's product is already entering
 *
 * Same framing and product scale in every chapter; only the config differs.
 */
import type { FlavourScene } from '../data/flavourScenes';
import { seg, smooth } from '../scroll/ScrollStoryController';
import { P, TAU, lerp, mix } from './pose';

/** The product's spot in the story frame. */
export const CENTER = P(0, 0.02, 0.5, 0, 0, 0, 1.12);
export const PARKED = P(0, -0.4, -9, 0, 0, 0, 0.0001, 0);

const from = P(0, 0, 0), turn = P(0, 0, 0), leave = P(0, 0, 0);

/** Product pose for chapter-local l. Returns false when the product is not in this chapter at all. */
export function chapterPose(cfg: FlavourScene, l: number, out: P, isLast: boolean, origin?: { x: number; y: number } | null): boolean {
  if (l < -0.24 || (!isLast && l > 1.18)) {
    Object.assign(out, PARKED);
    return false;
  }
  // Every scroll-driven stage starts and ends gently (smoothstep: peak speed 1.5x the average,
  // against 3x for the cubic ease-out it replaced), so one wheel notch never throws a product
  // across the screen at a hand-over.
  const e1 = smooth(seg(l, [-0.24, 0.14]));
  const e2 = seg(l, [0, 0.46]);
  const e2s = smooth(e2);
  const e3 = isLast ? 0 : smooth(seg(l, [0.84, 1.18]));

  // Entrance: from the entry point (relative to the centre spot) to front-on.
  const en = cfg.entry;
  Object.assign(from, CENTER, { x: CENTER.x + en.x, y: CENTER.y + en.y, z: CENTER.z + en.z, rx: en.rx, ry: en.ry, rz: en.rz, dim: 0.85 });
  if (origin) {
    // comes up out of its own flavour box at the bottom of the showcase (small, then full size)
    Object.assign(from, { x: origin.x, y: origin.y, z: CENTER.z + 0.4, s: CENTER.s * 0.04 }); // grows out of the box (no pop-in)
  }
  mix(from, CENTER, e1, out);

  // Rotation: a full turn that settles at the flavour's hero angle, with a little tilt and lift.
  Object.assign(turn, out);
  turn.ry = lerp(out.ry, TAU + cfg.camera.heroRy, e2s);
  turn.rx = out.rx + 0.16 * Math.sin(Math.PI * e2);
  turn.rz = lerp(out.rz, cfg.camera.heroRz, e2s);
  turn.y = out.y + 0.07 * Math.sin(Math.PI * e2);
  turn.z = out.z + 0.22 * Math.sin(Math.PI * e2);
  Object.assign(out, turn);
  // Hold: a slow, scroll-tied drift at the hero angle while the burst and info play.
  if (l > 0.46) out.ry += 0.16 * Math.min(l - 0.46, 0.4);

  // Exit towards the flavour's exit point.
  if (e3 > 0) {
    const ex = cfg.exit;
    Object.assign(leave, { x: CENTER.x + ex.x, y: CENTER.y + ex.y, z: CENTER.z + ex.z, rx: ex.rx, ry: out.ry + ex.ry, rz: ex.rz, s: CENTER.s * 0.9, dim: 0.55 });
    mix(out, leave, e3, out);
    // shrinks away at the end of its exit instead of vanishing mid-size
    out.s *= 1 - smooth(seg(l, [1.04, 1.18]));
  }
  return true;
}

/** Camera for chapter-local l: orbit swing during the turn, move-in at the hero moment. */
export function chapterCamera(cfg: FlavourScene, l: number, isLast: boolean) {
  const e2 = seg(l, [0, 0.46]);
  const e3 = isLast ? 0 : seg(l, [0.84, 1.18]);
  const inward = smooth(seg(l, [0, 0.46])) * (1 - smooth(e3));
  return {
    zoom: 1 + cfg.camera.dolly * inward,
    orbit: cfg.camera.orbit * Math.sin(Math.PI * e2),
    lift: cfg.camera.lift * inward,
  };
}

/** Burst progress (0 → 1) for chapter-local l. */
export const burstProgress = (cfg: FlavourScene, l: number) => seg(l, cfg.burst.window);
