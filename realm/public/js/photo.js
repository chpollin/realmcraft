// A photograph of a real place, drawn anew with the pencil of the world: edges as lines, shadows as hatching.

import { colours } from './look.js';

const WIDE = 720, HIGH = 420;

/** The address of the drawing. */
export async function pencil(url, style) {
  const photo = new Image();
  photo.src = url;
  await photo.decode();
  const sheet = Object.assign(document.createElement('canvas'), { width: WIDE, height: HIGH }), c = sheet.getContext('2d', { willReadFrequently: true });
  const k = Math.max(WIDE / photo.width, HIGH / photo.height), w = photo.width * k, h = photo.height * k;
  c.filter = 'grayscale(1) contrast(1.25)';
  // Towers stand in the upper part of a picture taken upright.
  c.drawImage(photo, (WIDE - w) / 2, (HIGH - h) * (h > w ? .25 : .5), w, h);
  const all = c.getImageData(0, 0, WIDE, HIGH), px = all.data, light = new Float32Array(WIDE * HIGH);
  for (let i = 0; i < light.length; i++) light[i] = px[i * 4] / 255;
  const { ink, paper } = colours(style), night = paper.reduce((n, v) => n + v) < ink.reduce((n, v) => n + v);
  // On dark paper the pencil is light, and then it draws the light and not the shadows.
  if (night) for (let i = 0; i < light.length; i++) light[i] = 1 - light[i];
  const at = (x, y) => light[Math.min(HIGH - 1, Math.max(0, y)) * WIDE + Math.min(WIDE - 1, Math.max(0, x))];
  // How dark a place has to be for each layer of strokes, and the way they run.
  const layers = [[.72, (x, y) => x + y, 7], [.5, (x, y) => x - y, 7], [.33, (x, y) => x + 2 * y, 6], [.18, (x, y) => y * 2 - x, 5]];
  for (let y = 0; y < HIGH; y++) for (let x = 0; x < WIDE; x++) {
    const l = at(x, y), gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1), gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
    let dark = Math.min(1, Math.max(0, Math.hypot(gx, gy) - .28) * 1.3) + (1 - l) * .22;
    const shake = Math.sin(x * .11) * 1.4 + Math.sin(y * .07) * 1.6;
    for (const [least, along, gap] of layers) if (l < least && (((along(x, y) + shake) % gap) + gap) % gap < 1.7) dark += .42;
    const t = Math.min(.96, dark), i = (y * WIDE + x) * 4;
    for (let n = 0; n < 3; n++) px[i + n] = 255 * (paper[n] + (ink[n] - paper[n]) * t);
  }
  c.filter = 'none';
  c.putImageData(all, 0, 0);
  const blob = await new Promise((ok) => { sheet.toBlob(ok, 'image/webp', .88); });
  return URL.createObjectURL(blob);
}
