/**
 * MixedPackFinale: after the fifth flavour, the Amrut Mixed Pack pouch rises into the centre and
 * all five pops fly in around it, like the closing shot of a product commercial.
 * Pure function of finale progress f (0 → 1).
 */
import { seg, smooth } from '../scroll/ScrollStoryController';
import { P, mix, type P as PoseP } from './pose';

/**
 * Final arrangement, in flavour order (Jeera, Kachi, Orange, Rose, Mango): a symmetrical fan
 * behind the pouch, left to right Jeera (outer) · Kachi Keri (inner) · Orange Blast (centre, highest)
 * · Rose (inner) · Mango (outer). All five sit behind the pouch (negative z) at one size, the outer
 * pair lower and further out so every wrapper and bitten top stays visible; each leans outwards a
 * little more than its neighbour and turns slightly differently (controlled asymmetry).
 * P(x, y, z, rx, ry, rz, s)
 */
const SLOTS = [
  P(-1.42, 0.36, -0.5, 0.03, 0.38, 0.36, 0.64),
  P(-0.8, 0.94, -0.68, 0.03, 0.21, 0.18, 0.64),
  P(0, 1.2, -0.82, 0.04, 0, 0, 0.64),
  P(0.8, 0.94, -0.68, 0.03, -0.21, -0.18, 0.64),
  P(1.42, 0.36, -0.5, 0.03, -0.38, -0.36, 0.64),
]; // exact mirror pairs; the depth correction in experience.ts keeps them symmetric on screen
const POUCH_START = P(0, -5.6, -3.5, 0.5, -0.9, 0.12, 0.82, 0.7); // rises from below the frame
const POUCH_END = P(0, -0.12, 0.05, 0.03, -0.3, 0.015, 0.82, 1); // turned enough to show its depth

/** Finale framing: dolly-in amount and downward shift (story units). */
export const FIN_ZOOM = 0.2, FIN_LIFT = 0.3;

const tmp = P(0, 0, 0);

export function finalePouch(f: number, out: PoseP) {
  const e = smooth(seg(f, [0, 0.55])); // gentle start: no jump as the finale begins
  mix(POUCH_START, POUCH_END, e, out);
  out.ry += 0.12 * Math.max(0, f - 0.55); // a last, slow scroll-tied turn
}

/**
 * Pop i's finale pose. `before` is where the pop is when the finale starts (the last flavour is
 * still centre-stage; the others fly in from the back).
 */
export function finalePop(i: number, f: number, before: PoseP | null, out: PoseP) {
  const slot = SLOTS[i];
  // symmetric timing: the centre pop first, then each mirrored pair together, all on one easing
  const d = Math.abs(i - 2) * 0.04;
  const e = smooth(seg(f, [0.04 + d, 0.58 + d * 0.5]));
  if (before) Object.assign(tmp, before);
  else Object.assign(tmp, slot, { x: slot.x * 2.6, y: slot.y + 1.6, z: -7, ry: slot.ry - 2.4 * (slot.x > 0 ? -1 : 1), s: 0.02, dim: 0.3 }); // flies in from far behind (mirrored spin)
  mix(tmp, slot, e, out);
  out.ry -= Math.sign(slot.x) * 0.1 * Math.max(0, f - 0.55); // last slow turn, mirrored (each side opens outwards)
}

export function finaleCamera(f: number) {
  const e = smooth(seg(f, [0, 0.6]));
  // camera dolly in on the pack (the whole group, nothing rescaled) and a small drop, so the pouch
  // reads as the hero and the fan's tops keep clear of the header
  return { zoom: 1 + FIN_ZOOM * e, orbit: -0.08 * Math.sin(Math.PI * e), lift: FIN_LIFT * e };
}
