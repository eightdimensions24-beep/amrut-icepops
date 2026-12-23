import { SHOW_MASCOT } from '../lib/mascot';
/**
 * The page's single WebGL scene.
 *
 * One fixed, full-screen canvas sits behind the page text. The same Mixed Pack pouch and five
 * pops play several roles, each tied to an HTML "anchor" box so the 3D lines up with the layout:
 *   welcome   → .intro__full        the pops float in the background round the opening headline
 *   hero      → .hero-visual        the pops arrive one by one in a row, then the pouch rises,
 *                                    turns from side to front, and the pops gather round it
 *   story     → .story__stage       the pinned five-flavour showcase + Mixed Pack finale
 *                                    (ScrollStoryController → FlavourScene / FlavourExplosion /
 *                                    MixedPackFinale)
 *   explorer  → .flavours__stage    five pops in a row, the selected one forward
 *   final     → .pack__media        the closing pack: pouch in front, the pops fanned behind it
 * Opening and story poses are pure functions of scroll position, so scrolling back reverses them
 * exactly; values are only smoothed toward those targets each frame.
 */
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Euler,
  Fog,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Quaternion,
  Plane,
  PlaneGeometry,
  PMREMGenerator,
  Points,
  PointsMaterial,
  Raycaster,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { flavours } from '../data/site';
import type { Tier } from '../lib/env';
import { motionOff } from '../lib/env';
import { flavourStore } from '../state/flavourStore';
import { scrollController } from '../scroll/controller';
import {
  CHAPTERS, FINALE, bgBlend, chapterFlavour, chapterLocal, chapterScene, clamp01, easeOut, finaleLocal, smooth,
} from '../scroll/ScrollStoryController';
import { EXIT, INTRO_T } from '../scroll/introTimeline';
import { POUCH, createPop, createPouch, type PopModel, type PouchModel } from './ProductPackaging3D';
import { createBurst, createBurstShared, type Burst } from './FlavourExplosion';
import { CENTER, burstProgress, chapterCamera, chapterPose } from './FlavourScene';
import { finaleCamera, finalePop, finalePouch } from './MixedPackFinale';
import { CAM_Z, createCameraController, newW } from './ProductCameraController';
import { P, TAU, lerp, mix, type Pose } from './pose';

export type ExperienceOptions = {
  host: HTMLElement;
  pouchFront: string;
  pouchBack: string;
  tier: Tier;
  hover: boolean;
  /** Called if the GPU drops the WebGL context; the page should fall back to static images. */
  onLost?: () => void;
};

export type ExperienceApi = {
  /** Flavour index under a screen point (explorer clicks), or null */
  pick(clientX: number, clientY: number): number | null;
  /** Jump all smoothing to its target (testing aid) */
  snap(): void;
  /** Testing aid: rounded product transforms */
  state(): number[][];
  /** Testing aid: on-screen boxes [left, top, right, bottom] in CSS px of the pops then the pouch */
  boxes(): number[][];
  dispose(): void;
};

/** Product shadows (ground contact shadow and the welcome drop shadows). Off: the owner asked for no shadows. */
const SHOW_SHADOWS = false;

/* ------------------------------------------------------------------ hero + explorer poses */

const POUCH_PARKED = P(0.4, -0.8, -9, 0, -0.6, 0, 0.0001, 0);
const POUCH_GONE = P(0, -1.2, -7, 0.2, -0.6, 0, 0.0001, 0);

const blankPose = (): Pose => ({ pouch: P(0, 0, 0), pops: flavours.map(() => P(0, 0, 0)), zoom: 1, orbit: 0, lift: 0 });

/* ------------------------------------------------------------------ the opening */

/** Full height of a pop (tube + ice tip) at scale 1, for fitting pops into screen space. */
const POP_H = 2.32;

/**
 * Welcome slots, worked out every frame in screen pixels from the welcome text's own ink box
 * (the glyphs and buttons, not the wider block), so a pop never covers the headline, the
 * buttons or the cues at any screen size, and none is pushed against a screen edge.
 * Art direction: one composition of five equals, all the same on-screen height (only a ±4%
 * nuance), at similar depth, each tilted towards the headline, with clear space round the text
 * and the screen edges.
 *   wide screens   → a balanced asymmetry: two on the left (upper, lower), three on the right in
 *                    a zig-zag (inner, outer, inner)
 *   narrow screens → two above the text, three below (the middle one a little lower)
 * Each slot: screen centre, height in px, world depth, rotation.
 */
type Slot = { sx: number; sy: number; h: number; zw: number; rx: number; ry: number; rz: number };
const welcomeSlots: Slot[] = flavours.map(() => ({ sx: 0, sy: 0, h: 100, zw: 0, rx: 0, ry: 0, rz: 0 }));
/** Width of a pop as a share of its height (tube + fins), and its extents when tilted by rz. */
const POP_W = 0.29;
const extX = (h: number, rz: number) => h * (Math.abs(Math.sin(rz)) + POP_W * Math.abs(Math.cos(rz))) / 2;
const extY = (h: number, rz: number) => h * (Math.abs(Math.cos(rz)) + POP_W * Math.abs(Math.sin(rz))) / 2;

function layoutWelcome(r: { left: number; top: number; right: number; bottom: number }, top: number, vw: number, vh: number) {
  // bottom margin: a little more on tall phones, whose browser bars come and go
  const bot = vh - Math.max(14, Math.min(40, vh * (vw < 700 ? 0.045 : 0.016))), U = Math.max(1, bot - top);
  const gap = Math.max(28, vw * 0.025); // clear space round the text
  const edge = Math.max(24, vw * 0.04); // clear space to the screen edges
  const set = (i: number, sx: number, sy: number, h: number, zw: number, rx: number, ry: number, rz: number) => {
    // keep every pop fully on screen and under the header
    const ex = extX(h, rz), ey = extY(h, rz);
    sx = Math.min(vw - edge - ex, Math.max(edge + ex, sx));
    sy = Math.min(bot - ey, Math.max(top + ey, sy));
    Object.assign(welcomeSlots[i], { sx, sy, h, zw, rx, ry, rz });
  };
  const sideL = r.left - gap - edge, sideR = vw - r.right - gap - edge;
  const side = Math.min(sideL, sideR);
  // one size for all five: the right-hand column holds two pops side by side (zig-zag), the
  // height leaves calm space above and below, and very large screens don't get giant pops
  const H = Math.min((side - 24) / (4 * extX(1, 0.3)), U * 0.36, 300);
  let Hm = 0;
  if (H >= 140) {
    const xl = r.left - gap - sideL / 2, xr = r.right + gap + sideR / 2;
    const zz = extX(H, 0.3) + 12; // half the zig-zag offset on the right
    // left pair
    set(0, xl + sideL * 0.06, top + U * 0.27, H * 1.02, -0.4, 0.08, 0.45, 0.3);
    set(2, xl - sideL * 0.06, top + U * 0.76, H * 0.98, -0.3, 0, 0.3, -0.26);
    // right trio: inner, outer, inner
    set(1, xr - zz, top + U * 0.19, H, -0.5, -0.08, -0.4, -0.3);
    set(4, xr + zz, top + U * 0.5, H * 0.98, -0.45, 0.06, -0.3, 0.2);
    set(3, xr - zz, top + U * 0.81, H * 1.02, -0.35, 0.08, -0.45, 0.28);
  } else if ((Hm = Math.min((side - 16) / (2 * extX(1, 0.3)), U * 0.28, 260)) >= 120) {
    // mid widths (tablets in landscape, small laptops): one column a side, two left, three right
    const xl = r.left - gap - sideL / 2, xr = r.right + gap + sideR / 2;
    set(0, xl + sideL * 0.08, top + U * 0.24, Hm * 1.02, -0.4, 0.08, 0.45, 0.3);
    set(2, xl - sideL * 0.08, top + U * 0.76, Hm * 0.98, -0.3, 0, 0.3, -0.26);
    set(1, xr - sideR * 0.08, top + U * 0.16, Hm, -0.5, -0.08, -0.4, -0.3);
    set(4, xr + sideR * 0.1, top + U * 0.5, Hm * 0.98, -0.45, 0.06, -0.3, 0.22);
    set(3, xr - sideR * 0.08, top + U * 0.84, Hm * 1.02, -0.35, 0.08, -0.45, 0.28);
  } else {
    // narrow: two above, three below, all one size
    const tb = Math.max(0, r.top - top - gap * 0.4), bb = Math.max(0, bot - r.bottom - gap * 0.4);
    const Hn = Math.max(40, Math.min(tb * 0.92, bb * 0.86, vw * 0.4, 300));
    const yT = top + tb / 2, yB = r.bottom + gap * 0.4 + bb / 2;
    if (vw >= 700) {
      // portrait tablets: the rooftop children sit bottom-centre, so three pops go above the
      // text and two to the bottom corners, leaving the children in view
      const Ht = Hn * 0.9;
      set(0, vw * 0.2, yT + tb * 0.04, Ht, -0.4, 0.08, 0.45, 0.42);
      set(4, vw * 0.5, yT - tb * 0.04, Ht * 0.98, -0.45, 0.06, 0.35, 0.06);
      set(1, vw * 0.8, yT + tb * 0.04, Ht * 0.98, -0.5, -0.08, -0.4, -0.42);
      set(2, vw * 0.12, yB, Ht * 0.98, -0.3, 0, 0.3, -0.3);
      set(3, vw * 0.88, yB, Ht * 1.02, -0.35, 0.08, -0.45, 0.3);
      return;
    }
    set(0, vw * 0.3, yT, Hn, -0.4, 0.08, 0.45, 0.42);
    set(1, vw * 0.7, yT, Hn * 0.98, -0.5, -0.08, -0.4, -0.42);
    set(2, vw * 0.2, yB - bb * 0.04, Hn * 0.98, -0.3, 0, 0.3, -0.3);
    set(4, vw * 0.5, yB + bb * 0.06, Hn, -0.45, 0.06, 0.35, 0.06);
    set(3, vw * 0.8, yB - bb * 0.04, Hn * 1.02, -0.35, 0.08, -0.45, 0.3);
  }
}

/** The welcome text's ink box: the union of its lines of text and its buttons. */
const inkBox = { left: 0, top: 0, right: 0, bottom: 0 };
const inkRange = typeof document !== 'undefined' ? document.createRange() : null;
function measureInk(el: HTMLElement) {
  let l = Infinity, t = Infinity, rr = -Infinity, b = -Infinity;
  const add = (q: { left: number; top: number; right: number; bottom: number; width: number }) => {
    if (!q.width) return;
    l = Math.min(l, q.left); t = Math.min(t, q.top); rr = Math.max(rr, q.right); b = Math.max(b, q.bottom);
  };
  for (const child of Array.from(el.children) as HTMLElement[]) {
    if (child.matches('.hero__actions')) Array.from(child.children).forEach((c) => add(c.getBoundingClientRect()));
    else if (inkRange) {
      // the letters only (not decorations such as the brush swash and ticks behind "Chuski")
      const walk = document.createTreeWalker(child, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent?.trim()) continue;
        inkRange.selectNodeContents(n);
        add(inkRange.getBoundingClientRect());
      }
      if (child.matches('.intro__scroll')) { // its little animated line, centred under the words
        const q = child.getBoundingClientRect(), cx = q.left + q.width / 2;
        add({ left: cx - 2, right: cx + 2, top: q.top, bottom: q.bottom, width: 4 });
      }
    }
  }
  if (l === Infinity) Object.assign(inkBox, el.getBoundingClientRect().toJSON());
  else Object.assign(inkBox, { left: l, top: t, right: rr, bottom: b });
  return inkBox;
}

/** Order each flavour goes into / comes out of the pack (its story chapter). */
const order = flavours.map((_, i) => Math.max(0, chapterFlavour.indexOf(i)));

/** How far each pop has travelled from the welcome (screen-wide) to the hero box, 0 → 1. */
const introEnter = flavours.map(() => 0);
/** Whether each pop is going through the pack's mouth this frame (it is clipped at the mouth). */
const introClip = flavours.map(() => false);
/** How far the pack's top is opened, 0 → 1. */
let introOpen = 0;
/** Cursor position (−1…1), eased: drives a gentle per-pop parallax in the welcome (0 on touch screens). */
const par = { x: 0, y: 0, tx: 0, ty: 0 };

/** The pack through the whole sequence (top tilted back a little, so you look into the mouth). */
const PACK_IN = P(0, -0.35, 0, -0.2, 0, 0, 0.95);
/** Pack-local height of the mouth (top edge), and a pop's local half-height inside the pack. */
const MOUTH_Y = POUCH.H / 2;
const IN_S = 0.65; // pop scale inside the pack, relative to the pack's scale
const IN_HALF = (POP_H / 2) * IN_S;
/**
 * A pop's size never changes from the moment it starts moving to the pack until it settles
 * (only its position and rotation do), so it always matches its size inside the pack.
 */
const POP_S = PACK_IN.s * IN_S;
/**
 * Where each pop sits inside the pack (pack-local x, z): two staggered rows (front / back) so the
 * five fit the mouth side by side without touching each other or the pouch film.
 */
const IN_SLOT = [0, 1, 2, 3, 4].map((c) => ({ x: (c - 2) * 0.3, z: c % 2 ? -0.1 : 0.1 }));
/** Height above the mouth where a pop lines up before sliding in (pack-local, pop centre). */
const ABOVE = MOUTH_Y + IN_HALF + 0.12;
/** Pack-local centre height of a pop resting inside (fully below the mouth). */
const INSIDE = -0.12;

/**
 * Where the pops wait round the pack before going in, by order. Left to right they match their
 * spots in the mouth (IN_SLOT), so no two paths cross on the way in.
 */
const WAIT = [
  P(-1.85, -0.8, 0.3, 0.06, 0.5, 0.22, POP_S),
  P(-1.75, 1.0, 0.15, 0.1, 0.45, 0.25, POP_S),
  P(0.1, 2.05, -0.5, 0.1, 0.25, 0.06, POP_S),
  P(1.78, 1.05, 0.1, -0.08, -0.4, -0.28, POP_S),
  P(1.85, -0.85, 0.35, 0, -0.3, -0.2, POP_S),
];
/** Each pop's own path to the mouth: how high it arcs, which way it spins, and how it leans. */
const PATH = [
  { arc: 0.6, spin: 1, lean: -0.3 },
  { arc: 0.35, spin: -1, lean: -0.2 },
  { arc: 0.1, spin: 1, lean: 0 },
  { arc: 0.35, spin: -1, lean: 0.2 },
  { arc: 0.6, spin: 1, lean: 0.3 },
];
/**
 * Where they settle once out: a crown above the pack, each pop pointing away from it
 * (155° … 25° on an ellipse round the pack), spaced so none touch.
 */
const CROWN = [158, 124, 90, 56, 22].map((deg) => {
  const th = (deg * Math.PI) / 180;
  return P(2.0 * Math.cos(th), -0.15 + 1.85 * Math.sin(th), 0.4, 0.05, -(th - Math.PI / 2) * 0.25, th - Math.PI / 2, POP_S);
});

const eulTmp = new Euler(0, 0, 0, 'YXZ');
const vTmp = new Vector3();
/** A point given in the pack's own frame → composition coordinates, with the pack's rotation. */
function packPoint(pack: P, lx: number, ly: number, lz: number, out: P) {
  eulTmp.set(pack.rx, pack.ry, pack.rz);
  vTmp.set(lx, ly, lz).multiplyScalar(pack.s).applyEuler(eulTmp);
  out.x = pack.x + vTmp.x;
  out.y = pack.y + vTmp.y;
  out.z = pack.z + vTmp.z;
  out.rx = pack.rx;
  out.ry = pack.ry;
  out.rz = pack.rz;
  out.s = POP_S;
  out.dim = 1;
  return out;
}

const tmpA = P(0, 0, 0), packNow = P(0, 0, 0), tmpCrown = P(0, 0, 0);

/**
 * The pinned opening, deterministic in its scroll progress p (0 → 1) plus a gentle idle float.
 *   (times are INTRO_T in src/scroll/introTimeline.ts, paced with no idle gaps)
 *   start      welcome   pops float round the headline (they fly in once when the page loads)
 *   gather     gather    the pops leave the welcome and wait round the pack, floating
 *   rise/open  pack      the Mixed Pack rises into the centre and settles; its top opens
 *   enter      enter     all five move together, each on its own arc, line up over the mouth in two
 *                        staggered rows and slide in together; below the mouth they are clipped,
 *                        so they really go inside (no fading, no shrinking)
 *   turn       reveal    the full pack makes one slow turn; camera moves in
 *   exit       exit      all five together on one shared timeline (no stagger): they rise out of
 *                        the mouth side by side, ice tips first (cut at the mouth until clear), then
 *                        each fans out on its own arc and turn into a crown above the pack
 *   exit[1]–1  settled   a short hold with the five floating in the crown; the story follows
 * h = the opening scrolling away afterwards (the crown fans out a little).
 */
function introPose(
  hero: Pose, welcome: Pose, p: number, h: number, t: number, t0: number,
  a: { x: number; y: number; scale: number }, k: number, vw: number, vh: number,
) {
  // ---- the pack (stays central the whole time)
  const rise = smooth(clamp01((p - INTRO_T.rise[0]) / (INTRO_T.rise[1] - INTRO_T.rise[0])));
  const turn = smooth(clamp01((p - INTRO_T.turn[0]) / (INTRO_T.turn[1] - INTRO_T.turn[0])));
  const po = hero.pouch;
  Object.assign(po, PACK_IN);
  po.y -= (1 - rise) * 3.1;
  po.ry += (1 - rise) * 0.7 + TAU * turn + Math.sin(t * 0.45) * 0.02 * (1 - turn * (1 - turn) * 4);
  po.rx = lerp(po.rx, 0.02, Math.sin(Math.PI * turn)); // upright while it turns
  po.s *= lerp(0.55, 1, rise);
  if (rise <= 0) po.s = 0.0001;
  po.dim = 1;
  introOpen = smooth(clamp01((p - INTRO_T.open[0]) / (INTRO_T.open[1] - INTRO_T.open[0])));
  // a steady copy of the pack (no idle sway) for placing pops in its mouth
  Object.assign(packNow, PACK_IN);

  // On tall, narrow screens (phones) the crown comes in towards the
  // pack so nothing leaves the screen; on wide screens nx = 1.
  const nx = clamp01((vw / vh - 0.42) / 0.5) * 0.38 + 0.62;

  const enter = clamp01((p - INTRO_T.enter[0]) / (INTRO_T.enter[1] - INTRO_T.enter[0]));
  const app = smooth(clamp01(enter / 0.62)); // to the mouth, all together
  const down = smooth(clamp01((enter - 0.62) / 0.38)); // in, all together

  flavours.forEach((_, i) => {
    // welcome: screen slot → composition coordinates (compensating for depth so it lands on the slot)
    const sl = welcomeSlots[i];
    const persp = (CAM_Z - sl.zw) / CAM_Z;
    const o = welcome.pops[i];
    o.x = ((sl.sx - vw / 2) * k * persp - a.x) / a.scale;
    o.y = (-(sl.sy - vh / 2) * k * persp - a.y) / a.scale;
    o.z = sl.zw / a.scale;
    o.s = (sl.h * k * persp) / a.scale / POP_H;
    // each pop floats on its own rhythm (different periods and phases, small amplitudes), so the
    // five never move in step and never drift out of their places
    const fq = 1 + i * 0.13;
    o.ry = sl.ry + Math.sin(t * 0.27 * fq + i * 1.7) * 0.08; // a gentle sway, not a turn
    o.rz = sl.rz + Math.sin(t * 0.41 * fq + i * 2.3) * 0.035;
    o.rx = sl.rx + Math.sin(t * 0.33 * fq + i * 0.9) * 0.03;
    o.y += Math.sin(t * 0.62 * fq + i * 1.9) * 0.045;
    o.x += Math.sin(t * 0.37 * fq + i * 2.9) * 0.02;
    o.dim = 0.9;
    // cursor parallax: nearer-looking pops (larger slots) move a little more, and turn slightly towards
    // the cursor; the amplitude (~8 px at most) keeps every pop clear of the headline and buttons
    const depthK = 0.6 + 0.4 * ((i * 0.37) % 1);
    o.x += par.x * 0.055 * depthK / a.scale;
    o.y -= par.y * 0.04 * depthK / a.scale;
    o.ry += par.x * 0.16 * depthK;
    o.rx += par.y * 0.06 * depthK;
    // scroll: as the welcome text lifts away the pops drift a little outward and up (deterministic, reverses exactly)
    const so = smooth(clamp01(p / INTRO_T.gather.start));
    { const len = Math.hypot(o.x, o.y) || 1; o.x += (o.x / len) * so * 0.22; o.y += (o.y / len) * so * 0.12 + so * 0.1; }
    // first load: each pop glides in from outside, away from the text, one after another
    const e = easeOut(clamp01((t - t0 - 0.2 - i * 0.13) / 1.1));
    if (e < 1) {
      const dx = o.x, dy = o.y, len = Math.hypot(dx, dy) || 1;
      o.x += (dx / len) * (1 - e) * 2.2;
      o.y += (dy / len) * (1 - e) * 2.2;
      o.ry += (1 - e) * 2.4;
      o.s *= Math.max(0.0001, e);
    }
    introEnter[i] = smooth(clamp01((p - INTRO_T.gather.start - i * INTRO_T.gather.stagger) / INTRO_T.gather.len));

    const c = order[i];
    const slot = IN_SLOT[c];
    const path = PATH[c];
    const out = hero.pops[i];
    let clip = false;

    // waiting round the pack, floating (the float fades out as they start to move)
    Object.assign(out, WAIT[c]);
    const idle = 1 - app;
    out.y += Math.sin(t * 0.9 + i * 1.3) * 0.05 * idle;
    out.ry += Math.sin(t * 0.6 + i) * 0.06 * idle;

    if (enter > 0) {
      // all five at once, each on its own arc and spin, ending upright over its spot in the mouth
      const above = packPoint(packNow, slot.x, ABOVE, slot.z, tmpA);
      mix(out, above, app, out);
      out.y += Math.sin(Math.PI * app) * path.arc;
      out.ry += Math.sin(Math.PI * app) * 1.1 * path.spin;
      out.rz += Math.sin(Math.PI * app) * path.lean;
      if (app >= 0.999) {
        packPoint(packNow, slot.x, lerp(ABOVE, INSIDE, down), slot.z, out);
        clip = true; // everything below the mouth is cut: it disappears into the pack
      }
    }

    // out again, all five together on one shared timeline: they rise out of the mouth side by
    // side (ice tips first), then each fans out on its own arc and turn into its place in the crown
    const ex = clamp01((p - INTRO_T.exit[0]) / (INTRO_T.exit[1] - INTRO_T.exit[0]));
    if (ex > 0) {
      const up = smooth(clamp01(ex / EXIT.rise));
      const fan = smooth(clamp01((ex - EXIT.fan) / (1 - EXIT.fan)));
      packPoint(packNow, slot.x, lerp(INSIDE, ABOVE + 0.06, up), slot.z, out);
      clip = up < 0.999; // still partly inside: keep cutting at the mouth
      if (fan > 0) {
        Object.assign(tmpCrown, CROWN[c]);
        tmpCrown.x *= nx;
        mix(out, tmpCrown, fan, out);
        out.y += Math.sin(Math.PI * fan) * path.arc * 0.6;
        out.z += Math.sin(Math.PI * fan) * 0.35;
        out.ry += TAU * fan * path.spin; // one full turn, each its own way, ending on its front
        out.x *= 1 + 0.08 * h;
      }
      if (fan >= 1) {
        out.y += Math.sin(t * 0.9 + i * 1.7) * 0.04;
        out.rz += Math.sin(t * 0.7 + i) * 0.02;
      }
    } else if (enter >= 1) {
      // resting inside the pack until its turn (fully below the mouth, so fully cut away)
      packPoint(packNow, slot.x, INSIDE, slot.z, out);
      clip = true;
    }
    introClip[i] = clip;
  });

  hero.zoom = 1 + 0.12 * h + 0.1 * Math.sin(Math.PI * turn);
  hero.orbit = -0.05 * h + 0.16 * Math.sin(Math.PI * turn) + 0.06 * Math.sin(Math.PI * rise);
  hero.lift = 0;
  welcome.zoom = 1;
  welcome.orbit = 0.04 * Math.sin(t * 0.15);
  welcome.lift = 0;
}

/** The closing pack: pouch in front, the five pops fanned behind it. f = the section arriving, 0 → 1. */
function finalPose(out: Pose, f: number, t: number) {
  const fp = smooth(clamp01(f * 1.15));
  const po = out.pouch;
  po.x = 0;
  po.y = -0.3 - (1 - fp) * 1.6;
  po.z = 0.55;
  po.rx = 0.03;
  po.ry = -0.22 + Math.sin(t * 0.4) * 0.03 - (1 - fp) * 1.2;
  po.rz = 0.02;
  po.s = 0.9 * (0.7 + 0.3 * fp);
  po.dim = 1;
  flavours.forEach((_, i) => {
    const k = i - 2, ak = Math.abs(k);
    const e = smooth(clamp01((f - 0.15 - ak * 0.12) / 0.55));
    const o = out.pops[i];
    o.x = k * 0.64;
    o.y = 0.78 - ak * 0.2 + Math.sin(t * 0.9 + i * 1.4) * 0.05 - (1 - e) * 2.2;
    o.z = -0.45 - ak * 0.12;
    o.rx = 0;
    o.ry = -k * 0.22 + Math.sin(t * 0.5 + i) * 0.04 + (1 - e) * 2 * (k < 0 ? -1 : 1); // mirrored: the left pair spins one way, the right pair the other
    o.rz = -k * 0.2;
    o.s = 0.74 * (0.6 + 0.4 * e);
    o.dim = 1;
  });
  out.zoom = 1.16 + 0.06 * (1 - fp); // dollied in on the pack: the pouch is the hero
  out.orbit = 0.15 * (1 - fp);
  out.lift = 0.12;
}

const chapterTmp = P(0, 0, 0);
/** The story frame's composition size (w, h): the product fills about two thirds of the stage height. */
const STORY_BOUNDS = [3.1, 3.9] as const;

/** The showcase: deterministic in story progress s. */
function storyPose(out: Pose, s: number, origins: ({ x: number; y: number } | null)[]) {
  out.zoom = 1;
  out.orbit = 0;
  out.lift = 0;
  const f = finaleLocal(s);
  for (let c = 0; c < CHAPTERS; c++) {
    const fi = chapterFlavour[c];
    const cfg = chapterScene[c];
    const isLast = c === CHAPTERS - 1;
    const l = chapterLocal(c, s);
    chapterPose(cfg, l, isLast ? chapterTmp : out.pops[fi], isLast, origins[c]);
    if (isLast) Object.assign(out.pops[fi], chapterTmp);
    // camera moves of overlapping chapters add up, so hand-overs are seamless
    const cam = chapterCamera(cfg, l, isLast);
    out.zoom += cam.zoom - 1;
    out.orbit += cam.orbit;
    out.lift += cam.lift;
  }
  if (s >= FINALE[0]) {
    for (let c = 0; c < CHAPTERS; c++) {
      const fi = chapterFlavour[c];
      finalePop(fi, f, c === CHAPTERS - 1 ? chapterTmp : null, out.pops[fi]);
    }
    finalePouch(f, out.pouch);
    const cam = finaleCamera(f);
    out.orbit += cam.orbit;
    // the last chapter's camera move fades out as the finale opens
    const k = 1 - easeOut(clamp01(f / 0.4));
    out.zoom = 1 + (out.zoom - 1) * (0.4 + 0.6 * k) + (cam.zoom - 1); // the finale's own dolly-in applies in full
    out.lift = out.lift * k + cam.lift;
  } else {
    Object.assign(out.pouch, POUCH_PARKED);
  }
}

/** Explorer pops: smoothed in time (user-driven), with a spin when a pop becomes active. */
const explorerCur = flavours.map((_, i) => P((i - 2) * 1.15, 0, 0, 0, -0.2, 0, 0.95, 0.75));
let spinStart = -1e9;
let lastActive = -1;
function explorerPose(out: Pose, active: number, narrow: boolean, t: number, dt: number, instant: boolean, onScreen: boolean) {
  Object.assign(out.pouch, POUCH_GONE);
  if (active !== lastActive) {
    // the welcome spin plays only for a choice made in the picker itself, not when the scroll
    // story changed the flavour while the picker was off screen
    if (lastActive !== -1 && onScreen) spinStart = t;
    lastActive = active;
  }
  const spin = TAU * (1 - easeOut(clamp01((t - spinStart) / 0.9)));
  const a = instant ? 1 : 1 - Math.exp(-dt * 7);
  flavours.forEach((_, i) => {
    const on = i === active;
    const off = narrow ? i - active : i - 2;
    const far = narrow && Math.abs(i - active) >= 2;
    const target = on
      ? P(off * (narrow ? 1.25 : 1.15), 0.05, 1.3, 0.08, -0.35, -0.06, narrow ? 1.12 : 1.22, 1)
      : P(off * (narrow ? 1.25 : 1.15), -0.12, far ? -1.6 : -0.5, 0, -0.2, 0.04 * (i - 2), 0.92, far ? 0.45 : 0.72);
    const c = explorerCur[i];
    mix(c, target, a, c);
    const o = Object.assign(out.pops[i], c);
    o.y += Math.sin(t * 1.1 + i) * 0.03;
    if (on) o.ry += spin;
  });
  out.zoom = 1;
  out.orbit = 0;
  out.lift = 0;
}

/* ------------------------------------------------------------------ main */

const FINALE_PALETTE = { bg: ['#e6f6fe', '#9fd3f0'], keyLight: '#ffffff', rim: '#8fd3f5' };

export async function mountExperience(o: ExperienceOptions): Promise<ExperienceApi> {
  const { host, tier } = o;
  const narrowQuery = matchMedia('(max-width: 640px)');

  const renderer = new WebGLRenderer({ antialias: tier !== 'low', alpha: true, powerPreference: 'high-performance' });
  const maxDpr = tier === 'low' ? 1.25 : tier === 'mid' ? 1.6 : 2;
  let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping; // keeps product colours true
  renderer.toneMappingExposure = 0.98;
  renderer.setClearColor(0x000000, 0);
  // No product shadows anywhere (owner's choice): no shadow map, no ground or drop shadows.
  // Set SHOW_SHADOWS (top of this file) to true to bring them back.
  renderer.shadowMap.enabled = SHOW_SHADOWS && tier !== 'low';
  renderer.shadowMap.type = PCFShadowMap;
  renderer.localClippingEnabled = true; // the pack's mouth clips pops going in / out

  // Load every packaging texture (all from the client's photos) before showing anything.
  const loader = new TextureLoader();
  const load = (url: string) => loader.loadAsync(url);
  const [pouchFront, pouchBack, popTex] = await Promise.all([
    load(o.pouchFront),
    load(o.pouchBack),
    Promise.all(flavours.map(async (f) => {
      const [front, back, ice] = await Promise.all([
        load(`/textures/wrap-${f.id}.jpg`), load(`/textures/wrapb-${f.id}.jpg`), load(`/textures/ice-${f.id}.jpg`),
      ]);
      return { front, back, ice };
    })),
  ]);
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.6;
  scene.fog = new Fog('#dff3fd', 11, 26);

  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, CAM_Z);
  const cam = createCameraController(camera);

  // Studio lighting: soft key with shadows, tinted rim, low fill.
  const hemi = new HemisphereLight('#ffffff', '#9cc6e4', 0.3);
  scene.add(hemi);
  const key = new DirectionalLight('#fff8ee', 1.75);
  key.castShadow = SHOW_SHADOWS && tier !== 'low';
  key.shadow.mapSize.set(tier === 'high' ? 2048 : 1024, tier === 'high' ? 2048 : 1024); // crisper, cleaner contact shadows
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const rim = new DirectionalLight('#ffffff', 1.25);
  rim.position.set(-5, 2.5, -4);
  scene.add(rim);
  const fill = new DirectionalLight('#ffffff', 0.35);
  fill.position.set(4, -1, 6);
  scene.add(fill);

  // Products
  const pouch: PouchModel = createPouch(pouchFront, pouchBack, tier);
  scene.add(pouch.group);
  const pops: PopModel[] = flavours.map((f, i) => createPop(f, i, tier, popTex[i]));
  pops.forEach((p) => scene.add(p.group));

  // Flavour bursts, one per chapter
  const burstShared = createBurstShared(tier);
  const bursts: Burst[] = chapterScene.map((cfg, c) => createBurst(cfg, c, tier, burstShared));
  bursts.forEach((b) => scene.add(b.group));

  // Soft contact shadow under the composition.
  const ground = new Mesh(new PlaneGeometry(14, 14), new ShadowMaterial({ opacity: 0.1 }) /* a touch stronger, so the products sit on the scene */);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.visible = SHOW_SHADOWS && tier !== 'low';
  scene.add(ground);

  // Welcome drop shadows: on the welcome screen the pops float in the sky, far from the ground
  // plane, so only the lowest ones caught a ground shadow. Instead every pop gets the same soft
  // drop shadow from one light (the sun, upper right): same blur, colour, opacity and offset
  // relative to its size, following its tilt. The ground shadow fades out while they are shown.
  const shadowTex = (() => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 384;
    const g = c.getContext('2d')!;
    g.filter = 'blur(16px)';
    g.fillStyle = '#18324d';
    g.beginPath();
    g.roundRect(34, 34, 60, 316, 26);
    g.fill();
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  })();
  const shadowGeo = new PlaneGeometry(1, 1);
  const popShadows = flavours.map(() => {
    const m = new Mesh(shadowGeo, new MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    m.visible = false;
    scene.add(m);
    return m;
  });
  const shUp = new Vector3();

  // Frost particles drifting in the background.
  const count = tier === 'low' ? 50 : tier === 'mid' ? 140 : 280;
  const pGeo = new BufferGeometry();
  const pArr = new Float32Array(count * 3);
  const pBase = new Float32Array(count * 4); // x, y, z, speed
  for (let i = 0; i < count; i++) {
    pBase[i * 4] = (Math.random() - 0.5) * 16;
    pBase[i * 4 + 1] = (Math.random() - 0.5) * 10;
    pBase[i * 4 + 2] = -6 + Math.random() * 9;
    pBase[i * 4 + 3] = 0.08 + Math.random() * 0.18;
  }
  pGeo.setAttribute('position', new BufferAttribute(pArr, 3));
  const flake = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    return new CanvasTexture(c);
  })();
  const pMat = new PointsMaterial({ size: 0.09, map: flake, transparent: true, depthWrite: false, opacity: 0.75, color: '#ffffff' });
  const particles = new Points(pGeo, pMat);
  particles.frustumCulled = false;
  scene.add(particles);

  /* ---------------- per-frame state */
  const anchors = {
    welcome: document.querySelector<HTMLElement>('.intro__full'),
    welcomeText: document.querySelector<HTMLElement>('.intro__beat--welcome'),
    header: document.querySelector<HTMLElement>('.site-header'),
    hero: document.querySelector<HTMLElement>('.hero-visual'),
    story: document.querySelector<HTMLElement>('.story__stage'),
    boxes: [...document.querySelectorAll<HTMLElement>('.story__box')],
    explorer: document.querySelector<HTMLElement>('.flavours__stage'),
    final: document.querySelector<HTMLElement>('.pack__media'),
  };
  const poses = { welcome: blankPose(), hero: blankPose(), story: blankPose(), explorer: blankPose(), final: blankPose() };
  const boxOrigins: ({ x: number; y: number } | null)[] = Array.from({ length: CHAPTERS }, () => null);
  const fovK = 2 * Math.tan((camera.fov * Math.PI) / 360) * CAM_Z;
  const mouthPlane = new Plane();
  const mouthPoint = new Vector3();
  const mouthNormal = new Vector3();
  const wWel = flavours.map(newW);
  const wTmp2 = newW();
  const wHero = flavours.map(newW).concat([newW()]); // last = pouch
  const wStory = flavours.map(newW).concat([newW()]);
  const wExpl = flavours.map(newW).concat([newW()]);
  const wTmp = newW();
  const wOut = newW();
  const wBurst = newW();
  const burstPos = P(CENTER.x, CENTER.y, CENTER.z, 0, 0, 0, 1);

  const sm = { intro: 0, hero: 0, story: 0, storyEnter: 0, explorerEnter: 0, finalEnter: 0 };
  let snapNext = true;
  let inkVw = 0, inkVh = 0, inkReady = false; // last welcome-ink measurement (see frame)

  // Colours
  const heroFog = new Color('#dff3fd');
  const palette = chapterScene.map((c) => ({ bg: new Color(c.bg[0]), key: new Color(c.keyLight), rim: new Color(c.rim) }));
  palette.push({ bg: new Color(FINALE_PALETTE.bg[0]), key: new Color(FINALE_PALETTE.keyLight), rim: new Color(FINALE_PALETTE.rim) });
  const storyBg = new Color(), storyKey = new Color(), storyRim = new Color();
  const explTint = new Color(flavours[flavourStore.get()].tint);
  const explRim = new Color(flavours[flavourStore.get()].color);
  const tmpC = new Color();
  const white = new Color('#ffffff');
  const FINAL_RIM = new Color('#8fd3f5');

  /**
   * Depth-true placement for a composition that sits off-centre on screen (the Mixed Pack fans):
   * an object behind (or in front of) the anchor plane is drawn pulled towards (or away from) the
   * middle of the screen by perspective, so a symmetric fan around a pack on the left or right
   * came out lopsided. Scaling x and y by the object's own depth puts it exactly where the layout
   * places it on screen; its depth, size cue and occlusion stay real. k = how much to apply (0-1).
   */
  const facingQ = new Quaternion();
  const UP_Y = new Vector3(0, 1, 0);
  function screenTrue(w: typeof wOut, k: number, face = false) {
    if (k <= 0) return;
    const f = 1 + k * ((CAM_Z - w.pos.z) / CAM_Z - 1);
    w.pos.x *= f;
    w.pos.y *= f;
    // pops: turn by the camera's viewing angle, so mirrored pops also look mirrored (same visible
    // width on both sides) instead of all being seen slightly from one side
    if (face) w.quat.premultiply(facingQ.setFromAxisAngle(UP_Y, k * Math.atan2(-w.pos.x, CAM_Z - w.pos.z)));
  }

  function applyTo(obj: Object3D, w: typeof wOut) {
    obj.position.copy(w.pos);
    obj.quaternion.copy(w.quat);
    obj.scale.setScalar(Math.max(w.scale, 0.0001));
    obj.visible = w.scale > 0.002;
  }

  let width = 0, height = 0;
  function resize() {
    width = host.clientWidth;
    height = host.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  const onMove = (e: PointerEvent) => {
    if (motionOff()) return; // visitor's Motion off: no cursor tilt
    const nx = (e.clientX / window.innerWidth - 0.5) * 2, ny = (e.clientY / window.innerHeight - 0.5) * 2;
    cam.pointer(nx, ny);
    par.tx = nx; par.ty = ny;
  };
  if (o.hover) window.addEventListener('pointermove', onMove, { passive: true });

  let last = performance.now();
  const t0 = last / 1000;
  let clock = t0; // idle-animation time; stands still while the visitor has Motion off
  let frameTimes: number[] = [];

  function frame(now: number) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    // Motion off: the clock that drives idle floating, sways and the drifting frost stops, so
    // only the visitor's own scrolling moves things; the cursor tilt eases back to centre.
    const still = motionOff();
    if (!still) clock += dt;
    const t = clock;
    if (still) { par.tx = 0; par.ty = 0; cam.pointer(0, 0); }
    const S = scrollController.sample();
    const narrow = narrowQuery.matches;

    // Follow the live scroll position almost directly: the browser already smooths wheel steps, so
    // only a light touch here (time constant ~33 ms: 90% of a step in ~75 ms, settled in ~0.2 s).
    const instant = snapNext;
    const a = instant ? 1 : 1 - Math.exp(-dt * 30);
    sm.intro = lerp(sm.intro, S.intro, a);
    sm.hero = lerp(sm.hero, S.hero, a);
    sm.story = lerp(sm.story, S.story, a);
    sm.storyEnter = lerp(sm.storyEnter, S.storyEnter, a);
    sm.explorerEnter = lerp(sm.explorerEnter, S.explorerEnter, a);
    sm.finalEnter = lerp(sm.finalEnter, S.finalEnter, a);
    snapNext = false;
    const pa = 1 - Math.exp(-dt * 2.4); // slow, floaty follow
    par.x = lerp(par.x, par.tx, pa);
    par.y = lerp(par.y, par.ty, pa);

    const aWel = cam.anchorOf(anchors.welcome, 4.6, 4.7, S.vw, S.vh);
    // The welcome layout depends on where the headline's ink sits; measure it only while the welcome
    // is on screen (or the window changed size), not on every frame of the whole page.
    if (anchors.welcomeText && (S.intro < 0.2 || S.vw !== inkVw || S.vh !== inkVh || !inkReady)) {
      const headerBottom = anchors.header ? Math.max(0, anchors.header.getBoundingClientRect().bottom) : 64;
      layoutWelcome(measureInk(anchors.welcomeText), headerBottom + 10, S.vw, S.vh);
      inkVw = S.vw; inkVh = S.vh; inkReady = true;
    }
    introPose(poses.hero, poses.welcome, sm.intro, sm.hero, t, t0, aWel, fovK / S.vh, S.vw, S.vh);
    // story framing: tight on one product in the chapters, wider again for the five-pop finale
    const finK = smooth(clamp01((sm.story - FINALE[0]) / 0.06));
    const storyBW = lerp(STORY_BOUNDS[0], 3.5, finK), storyBH = lerp(STORY_BOUNDS[1], 4.6, finK); // finale: a little headroom under the header
    // where each flavour's box sits, in the story frame's coordinates (its product comes up out of it)
    const aSt = cam.anchorOf(anchors.story, storyBW, storyBH, S.vw, S.vh);
    for (let c = 0; c < CHAPTERS; c++) {
      const el = anchors.boxes[c];
      const r = el && el.offsetParent ? el.getBoundingClientRect() : null;
      if (!r || !r.width) { boxOrigins[c] = null; continue; }
      const kk = fovK / S.vh;
      const o = (boxOrigins[c] ??= { x: 0, y: 0 });
      o.x = ((r.left + r.width / 2 - S.vw / 2) * kk - aSt.x) / aSt.scale;
      o.y = (-(r.top + r.height / 2 - S.vh / 2) * kk - aSt.y) / aSt.scale;
    }
    storyPose(poses.story, sm.story, boxOrigins);
    explorerPose(poses.explorer, flavourStore.get(), narrow, t, dt, instant, S.explorerEnter > 0.9);
    finalPose(poses.final, sm.finalEnter, t);

    const aHero = cam.anchorOf(anchors.hero, 4.6, 4.7, S.vw, S.vh);
    const aStory = cam.anchorOf(anchors.story, storyBW, storyBH, S.vw, S.vh);
    const aExpl = cam.anchorOf(anchors.explorer, narrow ? 2.3 : 5.9, 3.3, S.vw, S.vh);
    const aFin = cam.anchorOf(anchors.final, 3.6, 3.6, S.vw, S.vh);

    const bStory = smooth(sm.storyEnter);
    const bExpl = smooth(sm.explorerEnter);
    // The closing pack takes over once the explorer has left the screen (the products rise into
    // it from below instead of flying across the delivery map); its own pose animates the arrival.
    const explGone = !anchors.explorer || anchors.explorer.getBoundingClientRect().bottom < 0;
    const bFin = sm.finalEnter > 0.001 && (explGone || sm.finalEnter > 0.6) ? 1 : 0;

    flavours.forEach((_, i) => {
      cam.toWorld(poses.welcome.pops[i], poses.welcome, aWel, wWel[i]);
      cam.toWorld(poses.hero.pops[i], poses.hero, aHero, wHero[i]);
      cam.mixW(wWel[i], wHero[i], introEnter[i], wTmp2);
      cam.toWorld(poses.story.pops[i], poses.story, aStory, wStory[i]);
      screenTrue(wStory[i], finK, true);
      cam.toWorld(poses.explorer.pops[i], poses.explorer, aExpl, wExpl[i]);
      cam.mixW(wTmp2, wStory[i], bStory, wTmp);
      cam.mixW(wTmp, wExpl[i], bExpl, wOut);
      if (bFin) {
        cam.toWorld(poses.final.pops[i], poses.final, aFin, wOut);
        screenTrue(wOut, 1, true);
      }
      applyTo(pops[i].group, wOut);
      pops[i].setDim(wOut.dim);
      // drop shadow (welcome only): down-left of the pop, the same for all five
      const sh = popShadows[i];
      const sw = bStory < 0.001 && bExpl < 0.001 && !bFin ? 1 - introEnter[i] : 0;
      sh.visible = SHOW_SHADOWS && sw > 0.01 && pops[i].group.visible;
      if (sh.visible) {
        const g = pops[i].group, hW = POP_H * g.scale.x;
        shUp.set(0, 1, 0).applyQuaternion(g.quaternion);
        sh.rotation.set(0, 0, Math.atan2(shUp.y, shUp.x) - Math.PI / 2);
        sh.scale.set(hW * POP_W * 1.75, hW * 1.12, 1);
        sh.position.set(g.position.x - hW * 0.07, g.position.y - hW * 0.09, g.position.z - hW * 0.02);
        (sh.material as MeshBasicMaterial).opacity = 0.4 * sw;
      }
    });
    {
      const introNow = bStory < 0.001 && bExpl < 0.001 && !bFin;
      const welW = introNow ? introEnter.reduce((a2, e) => a2 + (1 - e), 0) / introEnter.length : 0;
      (ground.material as ShadowMaterial).opacity = 0.1 * (1 - welW);
    }
    const pi = flavours.length;
    cam.toWorld(poses.hero.pouch, poses.hero, aHero, wHero[pi]);
    // the pack's top opens only in the opening section (closed again everywhere else)
    pouch.setOpen(introOpen * (1 - bStory) * (1 - bExpl) * (bFin ? 0 : 1));
    cam.toWorld(poses.story.pouch, poses.story, aStory, wStory[pi]);
    screenTrue(wStory[pi], finK);
    cam.toWorld(poses.explorer.pouch, poses.explorer, aExpl, wExpl[pi]);
    cam.mixW(wHero[pi], wStory[pi], bStory, wTmp);
    cam.mixW(wTmp, wExpl[pi], bExpl, wOut);
    if (bFin) {
      cam.toWorld(poses.final.pouch, poses.final, aFin, wOut);
      screenTrue(wOut, 1);
    }
    applyTo(pouch.group, wOut);
    pouch.setDim(wOut.dim);

    // Pops going through the pack's mouth are clipped at it (everything below the top edge is cut),
    // so they genuinely disappear into / come up out of the pack.
    const introOnly = bStory < 0.001 && bExpl < 0.001 && !bFin;
    if (introOnly && introClip.some(Boolean)) {
      pouch.group.updateMatrixWorld(true);
      mouthPoint.set(0, MOUTH_Y - 0.004, 0).applyMatrix4(pouch.group.matrixWorld);
      mouthNormal.set(0, 1, 0).applyQuaternion(pouch.group.quaternion);
      mouthPlane.setFromNormalAndCoplanarPoint(mouthNormal, mouthPoint);
    }
    pops.forEach((pp, i) => pp.setClip(introOnly && introClip[i] ? mouthPlane : null));

    // Flavour bursts: placed round the product spot in the story frame, only while the story is in view.
    const inStory = bStory > 0.98 && bExpl < 0.02 && !bFin;
    cam.toWorld(burstPos, poses.story, aStory, wBurst);
    bursts.forEach((b, c) => {
      const e = inStory ? burstProgress(chapterScene[c], chapterLocal(c, sm.story)) : 0;
      b.update(e);
      if (e > 0 && e < 1) {
        b.group.position.copy(wBurst.pos);
        b.group.quaternion.copy(wBurst.quat);
        b.group.scale.setScalar(wBurst.scale);
      }
    });

    // Ground shadow + key light follow the composition.
    const focusY = bFin ? aFin.y : lerp(lerp(aHero.y, aStory.y, bStory), aExpl.y, bExpl);
    const focusX = bFin ? aFin.x : lerp(lerp(aHero.x, aStory.x, bStory), aExpl.x, bExpl);
    const sc = bFin ? aFin.scale : lerp(lerp(aHero.scale, aStory.scale, bStory), aExpl.scale, bExpl);
    ground.position.set(focusX, focusY - 2.5 * sc, 0);
    key.position.set(focusX + 3 * sc, focusY + 5 * sc, 6);
    key.target.position.set(focusX, focusY, 0);
    const half = 4 * sc;
    if (Math.abs(key.shadow.camera.right - half) > 0.01) {
      key.shadow.camera.left = -half; key.shadow.camera.right = half;
      key.shadow.camera.top = half; key.shadow.camera.bottom = -half;
      key.shadow.camera.near = 0.5; key.shadow.camera.far = 20;
      key.shadow.camera.updateProjectionMatrix();
    }

    // Colour: the story's palette follows scroll exactly; the explorer eases to the chosen flavour.
    const [ca, cb, ct] = bgBlend(sm.story);
    storyBg.copy(palette[ca].bg).lerp(palette[cb].bg, ct);
    storyKey.copy(palette[ca].key).lerp(palette[cb].key, ct);
    storyRim.copy(palette[ca].rim).lerp(palette[cb].rim, ct);
    const fl = flavours[flavourStore.get()];
    const ce = 1 - Math.exp(-dt * 4);
    explTint.lerp(tmpC.set(fl.tint), ce);
    explRim.lerp(tmpC.set(fl.color), ce);
    const fog = (scene.fog as Fog).color;
    fog.copy(heroFog).lerp(storyBg, bStory).lerp(explTint, bExpl).lerp(heroFog, bFin);
    rim.color.copy(white).lerp(storyRim, 0.75 * bStory).lerp(tmpC.copy(explRim).lerp(white, 0.35), bExpl).lerp(FINAL_RIM, bFin);
    key.color.set('#fff8ee').lerp(storyKey, bStory * (1 - bExpl) * (1 - bFin));
    pMat.color.copy(white).lerp(storyRim, 0.2 * bStory * (1 - bExpl) * (1 - bFin));

    // Frost drifts up slowly and parallaxes with scroll.
    const pos = pGeo.attributes.position as BufferAttribute;
    const scrollShift = S.y * 0.0025;
    for (let i = 0; i < count; i++) {
      const depth = (pBase[i * 4 + 2] + 6) / 9;
      let y = pBase[i * 4 + 1] + t * pBase[i * 4 + 3] + scrollShift * (0.4 + depth);
      y = ((((y + 5) % 10) + 10) % 10) - 5;
      pos.setXYZ(i, pBase[i * 4] + Math.sin(t * 0.3 + i) * 0.15, y, pBase[i * 4 + 2]);
    }
    pos.needsUpdate = true;

    cam.update(dt);
    renderer.render(scene, camera);

    // Adaptive resolution: step down if frames are consistently slow.
    frameTimes.push(dt);
    if (frameTimes.length >= 90) {
      const avg = frameTimes.reduce((x, y) => x + y, 0) / frameTimes.length;
      frameTimes = [];
      if (avg > 1 / 40 && dpr > 1) {
        dpr = Math.max(1, dpr - 0.25);
        renderer.setPixelRatio(dpr);
        resize();
      }
    }
  }

  /* ---------------- run only while a 3D section is on screen */
  let raf = 0;
  let onScreen = false;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    frame(now);
  };
  const start = () => {
    if (raf || !onScreen || document.hidden) return;
    last = performance.now();
    host.style.visibility = 'visible';
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };
  const zones = ['top', 'story', 'flavours', 'mixed-pack'].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
  // Decide from the zones' real positions (not only the observer's last report), so a page that
  // opens straight at a section (#flavours, #flavour-mango share links) always wakes the 3D up.
  const checkZones = () => {
    const vh = window.innerHeight;
    onScreen = zones.some((z) => {
      const r = z.getBoundingClientRect();
      return r.bottom > 0 && r.top < vh;
    });
    if (onScreen) start();
    else {
      stop();
      host.style.visibility = 'hidden';
    }
  };
  const io = new IntersectionObserver(checkZones);
  zones.forEach((z) => io.observe(z));
  const onScrollWake = () => { if (!raf) checkZones(); };
  window.addEventListener('scroll', onScrollWake, { passive: true });
  window.addEventListener('load', checkZones, { once: true });
  const onVis = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVis);
  let disposed = false;
  const onLost = (e: Event) => {
    e.preventDefault();
    stop();
    if (!disposed) o.onLost?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', onLost);

  // Compile shaders up front, then draw the first frame so the 3D replaces the static images without a gap.
  renderer.compile(scene, camera);
  frame(performance.now());

  // 3D Chuski in the corner, drawn by this same renderer, on every screen size.
  let disposeMascot: (() => void) | null = null;
  {
    const startMascot = () => import('./mascot3d')
      .then(({ mountMascot3D }) => mountMascot3D(renderer, env))
      .then((d) => { if (disposed) d(); else disposeMascot = d; })
      .catch((err) => console.warn('3D mascot skipped:', err));
    if (!SHOW_MASCOT) { /* mascot switched off */ }
    else if (document.readyState === 'complete') startMascot();
    else window.addEventListener('load', startMascot, { once: true });
  }

  const raycaster = new Raycaster();
  const ndc = new Vector2();

  return {
    pick(clientX, clientY) {
      ndc.set((clientX / width) * 2 - 1, -(clientY / height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObjects(pops.map((p) => p.group), true)[0];
      const idx = hit?.object.userData.flavourIndex;
      return typeof idx === 'number' ? idx : null;
    },
    /** Testing aid: rounded world transforms of the products (to check scroll determinism). */
    state() {
      return [...pops.map((p) => p.group), pouch.group].map((g) =>
        [g.position.x, g.position.y, g.position.z, g.quaternion.y, g.scale.x].map((v) => Math.round(v * 1000) / 1000));
    },
    boxes() {
      const v = new Vector3();
      const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
      return [...pops.map((p) => p.group), pouch.group].map((g) => {
        g.updateMatrixWorld(true);
        let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
        g.traverse((o) => {
          const m = o as Mesh;
          if (!m.isMesh || !m.visible) return;
          const pos = m.geometry.attributes.position;
          for (let k = 0; k < pos.count; k += 7) {
            v.fromBufferAttribute(pos, k).applyMatrix4(m.matrixWorld).project(camera);
            const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
            l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
          }
        });
        return [l, t, r, b].map(Math.round);
      });
    },
    snap() {
      snapNext = true;
      spinStart = -1e9;
      frame(performance.now());
    },
    dispose() {
      disposed = true;
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('scroll', onScrollWake);
      window.removeEventListener('load', checkZones);
      window.removeEventListener('pointermove', onMove);
      pops.forEach((p) => p.dispose());
      pouch.dispose();
      bursts.forEach((b) => b.dispose());
      burstShared.dispose();
      ground.geometry.dispose();
      (ground.material as ShadowMaterial).dispose();
      popShadows.forEach((m) => (m.material as MeshBasicMaterial).dispose());
      shadowGeo.dispose();
      shadowTex.dispose();
      pGeo.dispose();
      pMat.dispose();
      flake.dispose();
      disposeMascot?.();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
