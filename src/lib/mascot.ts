/** Chuski the mascot is off (owner's choice, 2026-12-17). To bring it back: set this to true,
 *  add <Mascot /> back in App.tsx and move src-assets/mascot-web/ files back into public/. */
export const SHOW_MASCOT = false;

import type { MascotPose } from '../data/site';

/** Lets any part of the page make the mascot react (e.g. a pack added, the tour starting). */
export type MascotCue = { pose: MascotPose; line: string; hold?: number };
export const MASCOT_EVENT = 'amrut-mascot';
export const mascotSay = (cue: MascotCue) =>
  window.dispatchEvent(new CustomEvent<MascotCue>(MASCOT_EVENT, { detail: cue }));

/** The auto-tour tells the mascot when it starts and stops. */
export const TOUR_EVENT = 'amrut-tour';
export const tourState = (running: boolean) =>
  window.dispatchEvent(new CustomEvent<boolean>(TOUR_EVENT, { detail: running }));

/** Mascot.tsx → the 3D Chuski: which pose to play (sent on every change, `hop` counts repeats). */
export type MascotPoseCue = { pose: MascotPose; hop: number };
export const MASCOT_POSE_EVENT = 'amrut-mascot-pose';
/** The 3D Chuski has drawn its first frame: the 2D picture can step aside. */
export const MASCOT_3D_READY = 'amrut-mascot-3d-ready';
