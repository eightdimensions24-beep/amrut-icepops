// Turns the client photos in src-assets/ into web-sized images in public/images/.
// Re-run with `npm run images` after replacing any photo.
import sharp from 'sharp';
const src = (f) => `src-assets/${f}`;
const out = (f) => `public/images/${f}`;

// Pouch front (photo 7): tight crop around the bag.
const pouch = { left: 150, top: 82, width: 1042, height: 1430 };
await sharp(src('7.jpg')).extract(pouch).resize({ width: 640 }).webp({ quality: 78 }).toFile(out('pouch.webp'));
await sharp(src('7.jpg')).extract(pouch).resize({ width: 1000 }).webp({ quality: 80 }).toFile(out('pouch-lg.webp'));
// Texture for the 3D pouch card.
await sharp(src('7.jpg')).extract(pouch).resize({ width: 1024 }).jpeg({ quality: 74, mozjpeg: true }).toFile(out('pouch-texture.jpg'));

// Logo sticker from the box top (photo 6, flat blue background).
await sharp(src('6.jpg')).extract({ left: 815, top: 572, width: 392, height: 300 }).resize({ width: 300 }).webp({ quality: 85 }).toFile(out('logo.webp'));
await sharp(src('6.jpg')).extract({ left: 815, top: 572, width: 392, height: 300 }).resize({ width: 64, height: 64, fit: 'cover' }).png().toFile('public/favicon.png');

// Tubes on ice (photo 8) as the social sharing image.
await sharp(src('8.jpg')).resize({ width: 1200, height: 630, fit: 'cover', position: 'centre' }).jpeg({ quality: 82, mozjpeg: true }).toFile('public/og-image.jpg');
console.log('images ready');

// Flavour pops (transparent PNG/WebP sheet of 5 pops with their flavour props), left to right:
// Jeera Masala, Kachi Keri, Orange Blast, Rose, Mango. File names match the flavour ids in src/data/site.ts.
const pops = [
  ['jeera-masala', 95, 360],
  ['kachi-keri', 465, 360],
  ['orange-blast', 845, 360],
  ['rose', 1225, 370],
  ['mango', 1605, 370],
];
for (const [id, left, width] of pops) {
  const buf = await sharp(src('flavours.webp')).extract({ left, top: 0, width: Math.min(width, 2000 - left), height: 667 }).png().toBuffer();
  const trimmed = await sharp(buf).trim({ threshold: 1 }).toBuffer();
  await sharp(trimmed).resize({ height: 560 }).webp({ quality: 80, alphaQuality: 90 }).toFile(out(`pop-${id}.webp`));
  // Small copy for phones and the hero (also used as the 3D texture).
  await sharp(trimmed).resize({ height: 320 }).webp({ quality: 78, alphaQuality: 85 }).toFile(out(`pop-${id}-sm.webp`));
}
