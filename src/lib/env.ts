/** Device and preference checks shared by the 3D scene, the scroll story and the fallbacks. */
const params = () => new URLSearchParams(typeof location !== 'undefined' ? location.search : '');

/** ?force3d is a testing aid: it ignores reduced motion and Data Saver. */
export const isForced3D = () => params().has('force3d');

/**
 * Whether the operating system's "reduce motion" setting (Windows: Animation effects off) should
 * calm the site. Off by the owner's choice: the full animated 3D experience (floating, rotating
 * pops, hover tilt, text reveals, map pulses) always plays. Set to true to honour the OS setting
 * again; every reduced-motion branch on the site reads this one function.
 */
const FOLLOW_OS_REDUCED_MOTION = false;

/**
 * The visitor's own "Motion off" switch (footer and phone menu), remembered in this browser.
 * Off = nothing moves by itself: no floating or drifting, no cursor tilt, no doodle or map
 * animations. Scroll-driven movement stays, because the visitor controls it.
 */
const MOTION_KEY = 'amrut-motion';
let motionOffNow = (() => {
  try { return typeof localStorage !== 'undefined' && localStorage.getItem(MOTION_KEY) === 'off'; } catch { return false; }
})();
export const motionOff = () => motionOffNow;
export function setMotionOff(off: boolean) {
  motionOffNow = off;
  try { localStorage.setItem(MOTION_KEY, off ? 'off' : 'on'); } catch { /* private mode: this visit only */ }
  document.documentElement.classList.toggle('reduce-motion', prefersReducedMotion());
  window.dispatchEvent(new Event('amrut-motion'));
}

export function prefersReducedMotion() {
  if (isForced3D()) return false;
  if (motionOffNow) return true;
  if (!FOLLOW_OS_REDUCED_MOTION) return false;
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * "Reduce motion" (e.g. Windows Animation effects off) no longer hides the 3D products: the scene
 * still shows and follows the visitor's own scrolling, but nothing moves by itself (see calmMotion).
 */
export function canUse3D() {
  if (typeof window === 'undefined') return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (!isForced3D() && conn?.saveData) return false;
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Reduced motion asked for: keep the 3D, but no idle floating, drifting particles or cursor tilt. */
export const calmMotion = () => prefersReducedMotion();

export type Tier = 'low' | 'mid' | 'high';

/** Rough device class: drives particles, shadows, texture size and render resolution. */
export function deviceTier(): Tier {
  const q = params().get('tier');
  if (q === 'low' || q === 'mid' || q === 'high') return q;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory ?? 4;
  const small = Math.min(screen.width, screen.height) < 500;
  if (cores <= 4 || mem <= 2) return 'low';
  if (small || cores <= 6 || mem <= 4) return 'mid';
  return 'high';
}

export const canHover = () => typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches;
