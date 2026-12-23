/**
 * ProductPackaging3D: the real Amrut packaging as 3D objects.
 *
 * Every printed surface uses the client's own photography (see scripts/prepare-textures.mjs):
 *  - Ice pop: a sealed, ice-filled film tube. Front = the wrapper print unrolled from the supplied
 *    product photo (including the "AMRUT ICE-POPS" name); back = the same wrapper's doodle pattern
 *    only (no back photo exists, so nothing is invented there). Crimped side and bottom seals are
 *    semi-transparent film; at the top the opened film forms a low, clean collar (the same film as
 *    the seals, not a white paper layer) and the frozen, bitten ice comes out of it.
 *  - Mixed Pack pouch: a filled pillow pouch with the real front (photo 7) and the real printed back
 *    (photo 1, with its centre seal), folded side gussets, crimped top and bottom heat seals and
 *    soft wrinkles where the film gathers near the seals.
 * Geometry is generated in code: no model files to download.
 */
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  FrontSide,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Plane,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
  type Material,
  type Texture,
} from 'three';
import type { Flavour } from '../data/site';
import type { Tier } from '../lib/env';

/* ------------------------------------------------------------------ helpers */

/** Deterministic pseudo-random so shapes are identical on every visit. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const spow = (v: number, p: number) => Math.sign(v) * Math.pow(Math.abs(v), p);
const smoothstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Builds an indexed grid surface from a point function f(i/nx, j/ny) → [x, y, z, u, v].
 * `outward` is a point the surface should face away from; winding is fixed to match it.
 */
function gridSurface(nx: number, ny: number, f: (a: number, b: number) => number[], facing: [number, number, number]) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const p = f(i / nx, j / ny);
      pos.push(p[0], p[1], p[2]);
      uv.push(p[3], p[4]);
    }
  }
  const row = nx + 1;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Make the surface face the requested direction (check the middle vertex's normal).
  const mid = Math.floor(ny / 2) * row + Math.floor(nx / 2);
  const n = g.attributes.normal;
  const dot = n.getX(mid) * facing[0] + n.getY(mid) * facing[1] + n.getZ(mid) * facing[2];
  if (dot < 0) {
    const ix = g.index!;
    for (let k = 0; k < ix.count; k += 3) {
      const t = ix.getX(k + 1);
      ix.setX(k + 1, ix.getX(k + 2));
      ix.setX(k + 2, t);
    }
    g.computeVertexNormals();
  }
  return g;
}

function prepMap(t: Texture, aniso: number) {
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

/* ------------------------------------------------------------------ ice pop */

/** Tube dimensions (scene units), matched to the product photo: width / length ≈ 0.33. */
export const POP = { L: 1.86, A: 0.31, B: 0.125, ICE: 0.44, FIN: 0.035 };

/** Half-width and half-thickness of the filled tube at t (0 bottom … 1 top). */
function tubeSize(t: number) {
  const a = POP.A * (1 + 0.07 * (1 - t)) * (1 + 0.05 * (1 - smoothstep(0, 0.06, t)));
  // flat at the crimped bottom seal, full along the body, slightly relaxed at the torn top
  const b = POP.B * (0.06 + 0.94 * smoothstep(0.015, 0.11, t)) * (1 - 0.12 * smoothstep(0.88, 1, t));
  return { a, b };
}

function tubeHalf(side: 1 | -1, nx: number, ny: number, seed: number) {
  const n = 2 / 2.6; // superellipse: flat faces, rounded edges
  const r = rng(seed);
  const lumps = Array.from({ length: 6 }, () => [r() * 20 + 8, r() * 6, r() * 6.28]);
  return gridSurface(nx, ny, (a, b) => {
    const t = b;
    const th = side > 0 ? a * Math.PI : Math.PI + a * Math.PI; // front: 0…π (z ≥ 0)
    const { a: ha, b: hb } = tubeSize(t);
    const cx = Math.cos(th), sz = Math.sin(th);
    // slightly lumpy, the way a frozen fill presses the film
    let lump = 0;
    lumps.forEach(([fy, fx, ph]) => (lump += Math.sin(t * fy + cx * fx + ph)));
    const k = 1 + 0.012 * lump * smoothstep(0.1, 0.2, t);
    const x = ha * spow(cx, n);
    const z = hb * spow(sz, n) * k;
    const y = -POP.L / 2 + t * POP.L;
    // Planar projection along z, as the photo was taken; stay inside the photo's tube edges.
    const u = side > 0 ? 0.5 + (x / ha) * 0.47 : 0.5 - (x / ha) * 0.47;
    return [x, y, z, u, t];
  }, [0, 0, side]);
}

/** Crimped seal strip (side fins and bottom seal) with tiny ridges. */
function sealStrip(w: number, h: number, ridgesAlongX: boolean, nx: number, ny: number) {
  const g = new BufferGeometry();
  const pos: number[] = [], idx: number[] = [], uv: number[] = [];
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const x = (i / nx - 0.5) * w, y = (j / ny - 0.5) * h;
      const ridge = 0.0035 * Math.sign(Math.sin((ridgesAlongX ? x : y) * 260));
      pos.push(x, y, ridge);
      uv.push(i / nx, j / ny);
    }
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i;
    idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1);
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * The frozen ice above the liner, with a bite taken out of it.
 *
 * Real geometry, so the bite reads from every angle during rotation:
 *  - the wall follows the tube's soft-cornered cross-section and rises to a flat frozen top with a
 *    slight meniscus and rounded shoulders (no dome);
 *  - a small, natural bite near one top corner: two or three curved tooth marks of slightly
 *    different size and depth (about 0.04 to 0.075 deep, so roughly 13 to 24% of the ice showing
 *    above the liner), blended smoothly so the ridges between them stay soft. Each pop gets its
 *    own seeded bite (side, number of marks, sizes, a slight front-to-back slant), so they look
 *    random but are identical on every visit;
 *  - the bitten face gets a slightly frostier colour (vertex colours) because it shows the
 *    crystalline inside of the ice instead of its smoother outer skin.
 */
const ICE_TOP = 0.43;
function iceGeometry(tier: Tier, seed: number) {
  const A = 0.205, BZ = 0.205 * 0.6, Y0 = -0.2, RC = 0.045, RB = 0.02;
  const nt = tier === 'low' ? 64 : 128, nw = tier === 'low' ? 14 : 24, ns = 6, nc = tier === 'low' ? 10 : 18;
  const inset = 1 - RB / 0.15;
  const pw = 2 / 2.5; // slightly squared ellipse, like the filled tube

  const r = rng(seed);
  const ph = [r() * 6.28, r() * 6.28, r() * 6.28];
  // unbitten top: an almost flat frozen face (pushed out of the tube, not a dome), small rounded
  // corners and a gentle, organic unevenness
  const top0 = (x: number, z: number) => {
    const c = Math.max(0, Math.abs(x) - (A - RC));
    return ICE_TOP + 0.005 * (1 - (x / A) ** 2) * (1 - (z / BZ) ** 2)
      + 0.0045 * Math.sin(x * 21 + ph[0]) * Math.cos(z * 27 + ph[1])
      + 0.002 * Math.sin(x * 57 - z * 43 + ph[2])
      - (RC - Math.sqrt(Math.max(0, RC * RC - c * c)));
  };
  // the bite: 2-3 overlapping tooth marks near one top corner, seen from the front
  const side = r() < 0.5 ? 1 : -1;
  const marks = r() < 0.5 ? 2 : 3;
  const teeth: { cx: number; cy: number; R: number; sq: number }[] = [];
  let cx = side * (A - 0.012 - r() * 0.03);
  for (let i = 0; i < marks; i++) {
    const R = 0.05 + r() * 0.02;
    const depth = (i === 0 ? 0.05 : 0.034) + r() * 0.014; // deepest at the corner, never a deep hole
    teeth.push({ cx, cy: ICE_TOP - depth + R, R, sq: 0.75 + r() * 0.35 });
    cx -= side * (0.058 + r() * 0.018);
  }
  const slant = (r() - 0.5) * 0.16; // bitten a little more from the front or the back
  const smin = (a: number, b: number, k: number) => -k * Math.log(Math.exp(-a / k) + Math.exp(-b / k));
  const bite = (x: number, z: number) => {
    let y = Infinity;
    for (const t of teeth) {
      const dx = x - t.cx;
      // each mark a slightly different oval, so the bite is organic rather than drawn with a compass
      // (bottom of the mark at cy - R; walls rise by R * sq at |dx| = R, then keep rising steeply so
      // the profile stays continuous and meets the top smoothly)
      const ax = Math.abs(dx), yb = t.cy - t.R;
      const yy = ax < t.R ? yb + (t.R - Math.sqrt(t.R * t.R - dx * dx)) * t.sq : yb + t.R * t.sq + (ax - t.R) * 4;
      y = y === Infinity ? yy : smin(y, yy, 0.006); // soft ridge between marks
    }
    const zn = z / BZ;
    return y + slant * (z / BZ) * 0.04
      + 0.006 * (1 - zn * zn) // where the upper and lower teeth met
      + 0.0025 * Math.sin(x * 90 + z * 60) * Math.sin(z * 70 - x * 40) // frozen unevenness
      + 0.0016 * Math.sin(x * 210 + z * 150 + ph[0]) * Math.sin(z * 190 - x * 120); // fine broken-ice grain
  };
  const surface = (x: number, z: number) => {
    const t0 = top0(x, z), b = bite(x, z);
    // soft, slightly rounded break where the bite meets the top (no knife edge)
    const y = b < t0 + 0.03 ? smin(t0, b, 0.0045) : t0;
    return { y, w: smoothstep(0, 0.008, t0 - y) };
  };

  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  const H = ICE_TOP - Y0;
  // Same planar projection from the photographed ice as before (front and mirrored back).
  const photoU = (x: number, z: number) => 0.5 + ((z >= 0 ? x : -x) / (2 * A)) * 0.92;
  const photoV = (y: number) => Math.max(0.1, Math.min(1, 0.1 + ((y - Y0) / H) * 0.9));
  const rim = (k: number) => {
    const th = (k / nt) * Math.PI * 2;
    return { th, ox: A * spow(Math.cos(th), pw), oz: BZ * spow(Math.sin(th), pw) };
  };
  const push = (x: number, y: number, z: number, u: number, v: number, w: number) => {
    pos.push(x, y, z);
    uv.push(u, v);
    // freshly bitten ice is a touch lighter and frostier; the ice right at the liner sits in the
    // wrapper's shadow (soft contact shading)
    const ao = 0.74 + 0.26 * smoothstep(0.1, 0.25, y);
    const c = (1 + 0.14 * w) * ao;
    col.push(c, c, c * 1.015);
  };

  // wall + rounded shoulder
  const wallRows = nw + ns + 1;
  for (let j = 0; j < wallRows; j++) {
    for (let k = 0; k < nt; k++) {
      const { th, ox, oz } = rim(k);
      const E = surface(ox, oz).y;
      let x: number, y: number, z: number;
      if (j <= nw) {
        y = Y0 + (j / nw) * (E - RB - Y0);
        // frozen fill presses unevenly against the film; fades out before the shoulder
        const n = Math.sin(th * 3 + y * 9) * 0.5 + Math.sin(th * 7 - y * 17 + 1.3) * 0.3 + Math.sin(th * 13 + y * 31) * 0.2;
        const fade = 1 - smoothstep(E - RB - 0.1, E - RB, y);
        const lump = 1 + 0.011 * n * fade * Math.min(1, (y + 0.05) * 4);
        const inside = smoothstep(0.02, 0.16, y); // below the liner it stays inside the flatter tube
        x = ox * lump * (0.94 + 0.06 * inside);
        z = oz * lump * (0.8 + 0.2 * inside);
      } else {
        const phi = ((j - nw) / ns) * (Math.PI / 2);
        const sc = 1 - (1 - Math.cos(phi)) * (1 - inset);
        x = ox * sc; z = oz * sc; y = E - RB + RB * Math.sin(phi);
      }
      push(x, y, z, photoU(x, z), photoV(y), 0);
    }
  }
  for (let j = 0; j < wallRows - 1; j++) {
    for (let k = 0; k < nt; k++) {
      const a = j * nt + k, b = j * nt + ((k + 1) % nt), c = a + nt, d = b + nt;
      idx.push(a, b, d, a, d, c);
    }
  }
  // top: polar grid from the centre to the shoulder; heights come from the same surface as the rim
  const capStart = pos.length / 3;
  for (let c = 0; c <= nc; c++) {
    const rho = 1 - c / nc; // c = 0 at the rim
    for (let k = 0; k < nt; k++) {
      const { ox, oz } = rim(k);
      const sf = surface(ox * rho, oz * rho);
      const x = ox * inset * rho, z = oz * inset * rho;
      push(x, sf.y, z, photoU(x, z), photoV(sf.y), sf.w);
    }
  }
  for (let c = 0; c < nc; c++) {
    for (let k = 0; k < nt; k++) {
      const a = capStart + c * nt + k, b = capStart + c * nt + ((k + 1) % nt), cc = a + nt, d = b + nt;
      idx.push(a, b, d, a, d, cc);
    }
  }

  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  g.setIndex(idx);
  // Face the wall outwards and the top upwards (fix winding per part if needed).
  const fix = (from: number, to: number, probe: number, want: (nx: number, ny: number, nz: number) => boolean) => {
    g.computeVertexNormals();
    const n = g.attributes.normal;
    if (want(n.getX(probe), n.getY(probe), n.getZ(probe))) return;
    for (let t = from; t < to; t += 3) { const v = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = v; }
    g.setIndex(idx);
  };
  const wallTris = (wallRows - 1) * nt * 6;
  fix(0, wallTris, Math.floor(nw / 2) * nt, (nx) => nx > 0); // k = 0 faces +x
  fix(wallTris, idx.length, capStart + Math.floor(nc / 2) * nt + Math.floor(nt / 2), (_x, ny) => ny > 0);
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ exposed ice surface */

/**
 * The flavour's ice colour, read from the photographed ice itself (ignoring the white background
 * and the brightest highlights), so every flavour keeps exactly its product colour.
 */
function photoIceColor(img: CanvasImageSource & { width: number; height: number }) {
  const N = 32;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, N, N);
  const d = g.getImageData(0, 0, N, N).data;
  const px: [number, number, number, number][] = [];
  for (let i = 0; i < d.length; i += 4) {
    const [R, G, B] = [d[i], d[i + 1], d[i + 2]];
    const mx = Math.max(R, G, B), mn = Math.min(R, G, B);
    if (mx > 235 && mx - mn < 25) continue; // background / paper
    px.push([R, G, B, 0.3 * R + 0.59 * G + 0.11 * B]);
  }
  if (!px.length) return new Color('#cccccc');
  px.sort((a, b) => a[3] - b[3]);
  const keep = px.slice(Math.floor(px.length * 0.15), Math.ceil(px.length * 0.75)); // drop shadows and glare
  const avg = [0, 1, 2].map((k) => keep.reduce((t, p) => t + p[k], 0) / keep.length / 255);
  // the photo's flat lighting greys the ice slightly: restore some of its natural saturation
  const col = new Color().setRGB(avg[0], avg[1], avg[2], SRGBColorSpace);
  const hsl = { h: 0, s: 0, l: 0 };
  col.getHSL(hsl);
  return col.setHSL(hsl.h, Math.min(1, hsl.s * 1.3), hsl.l);
}

/**
 * Colour map for the exposed ice: slow-freezing layers and soft colour variation, fine feathery
 * crystals, frost specks and tiny trapped air bubbles, all in the flavour's own colour.
 */
function iceSurfaceTexture(base: Color, seed: number) {
  const r = rng(seed);
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const hex = (k: Color) => `#${k.getHexString(SRGBColorSpace)}`;
  const deep = hex(base.clone().multiplyScalar(0.78));
  const body = hex(base);
  const light = hex(base.clone().lerp(new Color('#ffffff'), 0.3));
  const grad = g.createLinearGradient(0, S, 0, 0);
  grad.addColorStop(0, deep);
  grad.addColorStop(0.5, body);
  grad.addColorStop(1, hex(base.clone().lerp(new Color('#ffffff'), 0.1)));
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 110; i++) { // soft colour variation
    const x = r() * S, y = r() * S, rad = 10 + r() * 40;
    const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, r() < 0.5 ? deep : light);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 0.07 + r() * 0.1;
    g.fillStyle = rg;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.strokeStyle = '#ffffff';
  g.lineCap = 'round';
  for (let i = 0; i < 120; i++) { // feathery ice crystals
    let x = r() * S, y = r() * S, a = r() * Math.PI * 2;
    const len = 5 + r() * 22;
    g.globalAlpha = 0.07 + r() * 0.15;
    g.lineWidth = 0.5 + r();
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 3; k++) {
      a += (r() - 0.5) * 0.6;
      x += (Math.cos(a) * len) / 3; y += (Math.sin(a) * len) / 3;
      g.lineTo(x, y);
      if (r() < 0.55) {
        const b = a + (r() < 0.5 ? 0.9 : -0.9);
        g.moveTo(x, y); g.lineTo(x + Math.cos(b) * len * 0.22, y + Math.sin(b) * len * 0.22); g.moveTo(x, y);
      }
    }
    g.stroke();
  }
  for (let i = 0; i < 520; i++) { // frost specks
    g.globalAlpha = 0.08 + r() * 0.25;
    g.fillStyle = '#ffffff';
    g.fillRect(r() * S, r() * S, 1 + r(), 1 + r());
  }
  for (let i = 0; i < 22; i++) { // tiny air bubbles
    const x = r() * S, y = r() * S, rad = 0.8 + r() * 2.2;
    g.globalAlpha = 0.25;
    g.lineWidth = 0.7;
    g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.stroke();
  }
  g.globalAlpha = 1;
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  return t;
}

/** Grey frost detail: bump (fine crystalline relief) and roughness (frosted vs. slightly wet). */
function iceFrostTexture(seed: number) {
  const r = rng(seed);
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#b8b8b8';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 200; i++) {
    const x = r() * S, y = r() * S, rad = 3 + r() * 20, v = r() < 0.5 ? 100 : 235;
    const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, `rgba(${v},${v},${v},${0.18 + r() * 0.28})`);
    rg.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = rg;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.strokeStyle = '#f2f2f2';
  for (let i = 0; i < 150; i++) {
    const x = r() * S, y = r() * S, a = r() * Math.PI * 2, len = 3 + r() * 12;
    g.globalAlpha = 0.25 + r() * 0.4;
    g.lineWidth = 0.6 + r();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  for (let i = 0; i < 800; i++) {
    const v = r() < 0.5 ? 80 : 255;
    g.globalAlpha = 0.2 + r() * 0.35;
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(r() * S, r() * S, 1, 1);
  }
  g.globalAlpha = 1;
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/**
 * The opened end of the wrapper film: a low collar that hugs the ice and flares only a little,
 * with a soft, gently uneven cut edge (where the film was opened) instead of a tall, jagged paper
 * tear. Height and edge differ slightly per pop.
 */
function collarGeometry(seed: number) {
  const rand = rng(seed);
  const ph = [rand() * 6.28, rand() * 6.28];
  const h = 0.05 + rand() * 0.012;
  const { a, b } = tubeSize(1);
  return gridSurface(64, 4, (u, v) => {
    const th = u * Math.PI * 2;
    const flare = 1 + 0.05 * v * v;
    // a soft wave along the cut edge (a few mm), never spikes
    const edge = v * (0.006 * Math.sin(th * 3 + ph[0]) + 0.004 * Math.sin(th * 7 + ph[1]));
    const x = a * 1.01 * flare * spow(Math.cos(th), 2 / 2.6);
    const z = Math.max(b, 0.1) * 1.12 * flare * 1.2 * spow(Math.sin(th), 2 / 2.6);
    return [x, v * h + edge, z, u, v];
  }, [0, 0, 1]);
}

export type PopTextures = { front: Texture; back: Texture; ice: Texture };

export type PopModel = {
  group: Group;
  /** 0 = fully faded into the background, 1 = full colour */
  setDim(v: number): void;
  /**
   * Hide everything below a world-space plane (the pouch mouth) while the pop goes into or comes
   * out of the Mixed Pack; null = draw the whole pop. Uses real clipping, not transparency.
   */
  setClip(plane: Plane | null): void;
  dispose(): void;
};

const UP = new Vector3(0, 1, 0);

export function createPop(f: Flavour, index: number, tier: Tier, tex: PopTextures): PopModel {
  const group = new Group();
  const inner = new Group();
  inner.position.y = -0.22; // centre the pop (wrapper + ice) on the group origin
  group.add(inner);
  const physical = tier !== 'low';
  const aniso = tier === 'high' ? 8 : 4;
  [tex.front, tex.back, tex.ice].forEach((t) => prepMap(t, aniso));

  // Glossy film over a frozen fill: clear-coat gives the sharp film highlight, the base stays satin.
  const film = (map: Texture) =>
    physical
      ? new MeshPhysicalMaterial({ map, roughness: 0.44, metalness: 0, clearcoat: 0.9, clearcoatRoughness: 0.2, specularIntensity: 0.55, side: FrontSide }) /* film: soft wide highlight, not a hard plastic glint */
      : new MeshStandardMaterial({ map, roughness: 0.4, side: FrontSide });
  const frontMat = film(tex.front);
  const backMat = film(tex.back);
  const nx = tier === 'low' ? 18 : 30, ny = tier === 'low' ? 24 : 48;
  const front = new Mesh(tubeHalf(1, nx, ny, 3 + index), frontMat);
  const back = new Mesh(tubeHalf(-1, nx, ny, 3 + index), backMat);

  // Heat seals: semi-transparent film tinted by the fill.
  const sealMat = new MeshPhysicalMaterial({
    color: new Color(f.wrapper).lerp(new Color('#ffffff'), 0.25), roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1,
    transparent: true, opacity: 0.72, side: DoubleSide, depthWrite: false,
  });
  const fins: Mesh[] = [];
  const finGeo = sealStrip(POP.FIN, POP.L * 0.97, false, 2, 60);
  for (const s of [-1, 1]) {
    const fin = new Mesh(finGeo, sealMat);
    fin.position.set(s * (tubeSize(0.5).a + POP.FIN / 2 - 0.004), 0.01, 0);
    fins.push(fin);
  }
  const bottomGeo = sealStrip(tubeSize(0).a * 2 + POP.FIN * 2, 0.085, true, 80, 2);
  const bottom = new Mesh(bottomGeo, sealMat);
  bottom.position.y = -POP.L / 2 - 0.03;
  fins.push(bottom);

  // Exposed ice: the flavour's own colour (sampled from the photographed ice) with frozen detail;
  // satin, frosted surface (no plastic gloss), a little translucency on capable devices.
  const iceBase = photoIceColor(tex.ice.image as HTMLImageElement);
  const iceTex = iceSurfaceTexture(iceBase, 911 + index * 29);
  const frost = iceFrostTexture(301 + index * 17);
  iceTex.anisotropy = frost.anisotropy = aniso;
  const iceMat = physical
    ? new MeshPhysicalMaterial({
      map: iceTex, vertexColors: true, roughness: 0.58, roughnessMap: frost, bumpMap: frost, bumpScale: 1.2,
      metalness: 0, specularIntensity: 0.6, clearcoat: 0.2, clearcoatRoughness: 0.5,
      sheen: 0.5, sheenRoughness: 0.7, sheenColor: new Color('#f2f9ff'),
      transmission: tier === 'high' ? 0.12 : 0, thickness: 0.3, ior: 1.31,
      attenuationColor: iceBase.clone().multiplyScalar(0.7), attenuationDistance: 0.4,
      emissive: iceBase, emissiveIntensity: 0.05,
    })
    : new MeshStandardMaterial({ map: iceTex, vertexColors: true, roughness: 0.55, emissive: iceBase, emissiveIntensity: 0.04 });
  const ice = new Mesh(iceGeometry(tier, 517 + index * 101), iceMat);
  ice.position.y = POP.L / 2 - 0.02;

  // the opened film at the top: the same translucent, flavour-tinted film as the seals (no white paper)
  const collarColor = new Color(f.wrapper).lerp(new Color('#ffffff'), 0.45);
  const paperMat = physical
    ? new MeshPhysicalMaterial({
      color: collarColor, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12, specularIntensity: 0.5,
      transparent: true, opacity: 0.62, side: DoubleSide, depthWrite: false,
    })
    : new MeshStandardMaterial({ color: collarColor, roughness: 0.35, transparent: true, opacity: 0.62, side: DoubleSide, depthWrite: false });
  const paper = new Mesh(collarGeometry(71 + index * 13), paperMat);
  paper.position.y = POP.L / 2 - 0.035;
  paper.renderOrder = 2; // drawn after the ice, so the ice shows through the film

  const meshes = [front, back, ice, paper, ...fins];
  meshes.forEach((m) => {
    m.castShadow = m !== paper;
    m.receiveShadow = true;
    m.userData.flavourIndex = index;
    inner.add(m);
  });
  group.userData.flavourIndex = index;

  const sealBase = sealMat.color.clone();
  const mats: Material[] = [frontMat, backMat, sealMat, iceMat, paperMat];
  // One clip plane per pop, always attached (so switching it never recompiles a shader); parked far
  // below when unused, so nothing is cut.
  const clip = new Plane(UP.clone(), 1e9);
  mats.forEach((m) => {
    m.clippingPlanes = [clip];
    m.clipShadows = true;
  });
  let lastDim = -1;
  return {
    group,
    setDim(v: number) {
      const d = Math.round(v * 100) / 100;
      if (d === lastDim) return;
      lastDim = d;
      const k = 0.5 + 0.5 * d;
      frontMat.color.setScalar(k);
      backMat.color.setScalar(k);
      iceMat.color.setScalar(k);
      paperMat.color.copy(collarColor).multiplyScalar(k);
      sealMat.color.copy(sealBase).multiplyScalar(k);
    },
    setClip(plane: Plane | null) {
      if (plane) clip.copy(plane);
      else clip.set(UP, 1e9);
    },
    dispose() {
      new Set(meshes.map((m) => m.geometry)).forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      [tex.front, tex.back, tex.ice, iceTex, frost].forEach((t) => t.dispose());
    },
  };
}

/* ------------------------------------------------------------------ pouch */

/** Pouch size: the photographed bag is 1020 × 1302 px → 2 × 2.553 units. */
export const POUCH = { W: 2, H: 2.553, T: 0.19, G: 0.11, SEAL: 0.045 };

export type PouchModel = {
  group: Group;
  setDim(v: number): void;
  /**
   * Open the top: 0 = sealed (the original pouch), 1 = the top edge parted into a lens-shaped mouth
   * (front lip forward, back lip back, closed at the side seals), with the inner film showing.
   * Only the top of the bag moves; the printed faces keep their artwork and UVs.
   */
  setOpen(v: number): void;
  dispose(): void;
};

/** Half-depth of the opened mouth at its middle (pouch units). */
const MOUTH = 0.2;

export function createPouch(frontTex: Texture, backTex: Texture, tier: Tier): PouchModel {
  const { W, H, T, G, SEAL } = POUCH;
  const nx = tier === 'low' ? 24 : 56, ny = tier === 'low' ? 30 : 72;
  const sealV = 1 - SEAL * 2 / H * 2; // |v| beyond this is flat heat seal

  /** Fill envelope: 0 at the seals, 1 in the middle. */
  const env = (u: number, v: number) => {
    const ev = 1 - smoothstep(sealV - 0.16, sealV, Math.abs(v));
    const eu = 1 - Math.pow(Math.abs(u), 6);
    return Math.pow(Math.max(0, eu), 0.7) * Math.pow(ev, 0.8);
  };
  /** Gusset depth along the side (also closes at the seals). */
  const gus = (v: number) => G * (1 - smoothstep(sealV - 0.2, sealV, Math.abs(v)));
  /** Wrinkles where the film gathers towards the seals and corners. */
  const wr = rng(42);
  const waves = Array.from({ length: 5 }, () => [12 + wr() * 18, wr() * 6.28, 0.5 + wr()]);
  const wrinkle = (u: number, v: number) => {
    const band = smoothstep(0.55, sealV - 0.02, Math.abs(v)) * (1 - smoothstep(sealV - 0.02, sealV, Math.abs(v)));
    const side = smoothstep(0.75, 0.98, Math.abs(u)) * 0.6;
    let w = 0;
    waves.forEach(([f, ph, a]) => (w += a * Math.sin(u * f + ph + v * 3)));
    return (band + side * (1 - band)) * w * 0.0045;
  };
  const crimp = (v: number) => (Math.abs(v) > sealV ? 0.003 * Math.sign(Math.sin(v * 520)) : 0);

  const face = (side: 1 | -1) =>
    gridSurface(nx, ny, (a, b) => {
      const u = a * 2 - 1, v = b * 2 - 1;
      const e = env(u, v);
      // The filled bag draws in a little at the sides as it puffs out.
      const x = u * (W / 2) * (1 - 0.035 * e * (1 - Math.pow(Math.abs(v), 4)));
      const y = v * (H / 2);
      const edgeZ = gus(v) * smoothstep(0.86, 1, Math.abs(u)); // meets the gusset at the edge
      const z = side * (Math.max(T * e, edgeZ) + wrinkle(u, v) * (0.4 + e) + crimp(v) + 0.002);
      const tu = side > 0 ? a : 1 - a; // back is read from behind
      return [x, y, z, tu, b];
    }, [0, 0, side]);

  /** Folded side gusset: front edge → inward fold → back edge. */
  const gusset = (s: 1 | -1) =>
    gridSurface(8, ny, (a, b) => {
      const v = b * 2 - 1;
      const g = gus(v);
      const k = a * 2 - 1; // -1 back edge … 0 fold … 1 front edge
      const x = s * (W / 2 - g * 0.85 * (1 - Math.abs(k)));
      const z = k * g;
      return [x, v * (H / 2), z, s > 0 ? 0.995 : 0.005, b];
    }, [s, 0, 0]);

  const aniso = tier === 'high' ? 16 : 6; // sharpest print when the pouch is seen at an angle
  prepMap(frontTex, aniso);
  prepMap(backTex, aniso);
  const physical = tier !== 'low';
  const film = (map: Texture) =>
    physical
      ? // Satin laminate: a soft, wide sheen instead of a mirror-like clearcoat, so the key light
        // no longer blows out the top of the pouch and the print stays readable.
        new MeshPhysicalMaterial({ map, roughness: 0.52, clearcoat: 0.35, clearcoatRoughness: 0.32, specularIntensity: 0.28, envMapIntensity: 0.7 })
      : new MeshStandardMaterial({ map, roughness: 0.5, envMapIntensity: 0.7 });
  const frontMat = film(frontTex);
  const backMat = film(backTex);
  const gussetMat = film(frontTex);

  const frontGeo = face(1), backGeo = face(-1);
  const meshes = [
    new Mesh(frontGeo, frontMat),
    new Mesh(backGeo, backMat),
    new Mesh(gusset(1), gussetMat),
    new Mesh(gusset(-1), gussetMat),
  ];
  const group = new Group();
  meshes.forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  });

  // The mouth: how far each face vertex moves (in z) when the top is opened.
  const mouth = [frontGeo, backGeo].map((g, k) => {
    const side = k === 0 ? 1 : -1;
    const pos = g.attributes.position as BufferAttribute;
    const base = Float32Array.from(pos.array as Float32Array);
    const off = new Float32Array(pos.count);
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const u = (i / nx) * 2 - 1, v = (j / ny) * 2 - 1;
        const lift = Math.pow(smoothstep(0.45, 1, v), 1.5);
        off[j * (nx + 1) + i] = side * MOUTH * lift * Math.pow(Math.max(0, 1 - u * u), 0.8);
      }
    }
    return { g, pos, base, off };
  });
  // Inner film, seen through the mouth: the same faces drawn from inside in a plain silvery film.
  const liningMat = new MeshStandardMaterial({ color: '#a9b4bf', roughness: 0.6, metalness: 0.15, envMapIntensity: 0.6, side: BackSide });
  const lining = [frontGeo, backGeo].map((g) => new Mesh(g, liningMat));
  lining.forEach((m) => {
    m.visible = false;
    m.receiveShadow = true;
    group.add(m);
  });
  let lastOpen = 0;

  const mats = [frontMat, backMat, gussetMat, liningMat];
  let lastDim = -1;
  return {
    group,
    setDim(v: number) {
      const d = Math.round(v * 100) / 100;
      if (d === lastDim) return;
      lastDim = d;
      [frontMat, backMat, gussetMat].forEach((m) => m.color.setScalar(0.5 + 0.5 * d));
      liningMat.color.set('#a9b4bf').multiplyScalar(0.5 + 0.5 * d);
    },
    setOpen(v: number) {
      const o = Math.round(Math.min(1, Math.max(0, v)) * 100) / 100;
      if (o === lastOpen) return;
      lastOpen = o;
      mouth.forEach(({ g, pos, base, off }) => {
        const arr = pos.array as Float32Array;
        for (let k = 0; k < off.length; k++) arr[k * 3 + 2] = base[k * 3 + 2] + off[k] * o;
        pos.needsUpdate = true;
        g.computeVertexNormals();
        g.computeBoundingSphere();
      });
      lining.forEach((m) => (m.visible = o > 0));
    },
    dispose() {
      meshes.forEach((m) => m.geometry.dispose());
      mats.forEach((m) => m.dispose());
      frontTex.dispose();
      backTex.dispose();
    },
  };
}
