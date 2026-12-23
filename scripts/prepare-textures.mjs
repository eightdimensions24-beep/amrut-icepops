// Builds the 3D packaging textures in public/textures/ from the supplied product photos.
// Nothing here is drawn or invented: every pixel comes from the client's photography.
//
//  pouch-front.jpg  photo 7 (the pouch front)
//  pouch-back.jpg   photo 1 (the printed back film, with its centre seal)
//  wrap-<id>.jpg    each pop's wrapper front, "unrolled" from flavours.webp: the tube is
//                   straightened along its measured edges so the print maps flat onto the 3D tube.
//                   Below the printed name the flavour props (fruit, spices) cover the tube in the
//                   photo; those rows are refilled from the same wrapper's own doodle pattern.
//  wrapb-<id>.jpg   back of each wrapper: no photo of it exists, so it carries only the wrapper's
//                   doodle pattern (no text), as the brief asks for neutral backs.
//  ice-<id>.jpg     the frozen ice poking out of the top of each pop.
import sharp from 'sharp';
import { mkdirSync } from 'fs';

mkdirSync('public/textures', { recursive: true });
const src = (f) => `src-assets/${f}`;
const out = (f) => `public/textures/${f}`;

await sharp(src('7.jpg')).extract({ left: 158, top: 150, width: 1020, height: 1302 }).resize({ width: 1024 })
  .jpeg({ quality: 78, mozjpeg: true }).toFile(out('pouch-front.jpg'));
await sharp(src('1.jpg')).extract({ left: 26, top: 130, width: 1084, height: 1396 }).resize({ width: 1024 })
  .jpeg({ quality: 78, mozjpeg: true }).toFile(out('pouch-back.jpg'));

const { data, info } = await sharp(src('flavours.webp')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const SW = info.width, SH = info.height, C = info.channels;
const px = (x, y) => {
  x = Math.max(0, Math.min(SW - 1, x)); y = Math.max(0, Math.min(SH - 1, y));
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const o = [0, 0, 0];
  for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
    const i = (Math.min(SH - 1, y0 + dy) * SW + Math.min(SW - 1, x0 + dx)) * C;
    o[0] += data[i] * w; o[1] += data[i + 1] * w; o[2] += data[i + 2] * w;
  }
  return o;
};
const coloured = (x, y) => {
  const i = (y * SW + x) * C;
  return Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) > 40;
};
function fitLine(ys, vs) {
  const n = ys.length, my = ys.reduce((a, b) => a + b) / n, mv = vs.reduce((a, b) => a + b) / n;
  let num = 0, den = 0;
  ys.forEach((y, i) => { num += (y - my) * (vs[i] - mv); den += (y - my) ** 2; });
  const k = num / den;
  return (y) => mv + k * (y - my);
}

// [id, column left, column width, last clean row (end of the printed name), ice top row]
const pops = [
  ['jeera-masala', 95, 360, 448],
  ['kachi-keri', 465, 360, 448],
  ['orange-blast', 845, 360, 448],
  ['rose', 1225, 370, 452],
  ['mango', 1605, 370, 448],
];
const TOP = 168, BOTTOM = 648; // below the paper tear … tube bottom
const OW = 256, OH = 768;
const BAND = [172, 256]; // doodle-only rows between the paper tear and the printed name

for (const [id, left, width, clean] of pops) {
  // Left edge for every row; right edge only where it is clean.
  const L = [], R = [];
  for (let y = 0; y < SH; y++) {
    let a = -1, b = -1;
    for (let x = left; x < left + width; x++) if (coloured(x, y)) { if (a < 0) a = x; b = x; }
    L[y] = a; R[y] = b;
  }
  const ys = []; for (let y = TOP; y <= 410; y += 2) ys.push(y); // rows where both edges are visible
  const centre = fitLine(ys, ys.map((y) => (L[y] + R[y]) / 2));
  const halfFit = fitLine(ys, ys.map((y) => (R[y] - L[y]) / 2));
  // Median-smoothed left edge gives the half-width lower down, where the right edge is hidden.
  const med = (y) => { const w = []; for (let k = -6; k <= 6; k++) w.push(L[Math.max(0, Math.min(SH - 1, y + k))]); return w.sort((p, q) => p - q)[6]; };
  const half = (y) => (y <= clean ? halfFit(y) : Math.max(halfFit(y), centre(y) - med(y))) * 0.92;
  const srcRow = (y) => {
    if (y <= clean) return y;
    // ping-pong through the doodle band so the refill has no seams
    const span = BAND[1] - BAND[0], k = (y - clean) % (2 * span);
    return k < span ? BAND[1] - k : BAND[0] + (k - span);
  };
  const front = Buffer.alloc(OW * OH * 3), back = Buffer.alloc(OW * OH * 3);
  for (let j = 0; j < OH; j++) {
    const y = TOP + ((BOTTOM - TOP) * j) / (OH - 1);
    const sy = srcRow(Math.round(y));
    const by = srcRow(clean + 1 + j * 0.62 * ((BAND[1] - BAND[0]) / 60));
    for (let i = 0; i < OW; i++) {
      const u = i / (OW - 1) * 2 - 1;
      // Rows refilled from the band use the band row's own geometry.
      let f = px(centre(sy) + u * half(sy), sy);
      const blend = (y - clean) / 14; // cross-fade into the refill so there is no hard seam
      if (blend > 0 && blend < 1) {
        const yy = Math.round(y), g = px(centre(yy) + u * half(yy), yy);
        f = f.map((v, c) => v * blend + g[c] * (1 - blend));
      }
      const b = px(centre(by) - u * half(by), by);
      front.set(f.map(Math.round), (j * OW + i) * 3);
      back.set(b.map(Math.round), (j * OW + i) * 3);
    }
  }
  await sharp(front, { raw: { width: OW, height: OH, channels: 3 } }).jpeg({ quality: 84, mozjpeg: true }).toFile(out(`wrap-${id}.jpg`));
  await sharp(back, { raw: { width: OW, height: OH, channels: 3 } }).jpeg({ quality: 80, mozjpeg: true }).toFile(out(`wrapb-${id}.jpg`));

  // Ice: the frozen tip between the top of the photo and the paper tear.
  let iy0 = 0; while (iy0 < 60 && L[iy0] < 0) iy0++;
  const iceC = (L[40] + R[40]) / 2, iceHalf = (R[40] - L[40]) / 2 + 2;
  await sharp(src('flavours.webp')).extract({ left: Math.round(iceC - iceHalf), top: iy0, width: Math.round(iceHalf * 2), height: 118 - iy0 })
    .flatten({ background: '#ffffff' }).resize(128, 128, { fit: 'fill' }).jpeg({ quality: 82 }).toFile(out(`ice-${id}.jpg`));
}
console.log('textures ready');
