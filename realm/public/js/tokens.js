// Faces and places as small pictures for the map. They come out of the same drawings as the large ones, one after the other.

import * as drawing from '../drawing/index.js';
import { pencil } from './photo.js';

const CUT = { face: [350, 30, 300, 300, 96], bust: [262, 24, 476, 305, 480], land: [0, 0, 1000, 640, 480] }; // x, y, width, height of a sheet of 1000 by 640, and how wide it becomes
const made = new Map(), waiting = [];
let working = false, sheet = null;

const keyOf = (view, name, cut) => `${view.id}/${name}/${cut}/${view.style.medium}/${view.style.negative ? 1 : 0}`;

/** The address of a picture, or nothing as long as it is not there. onReady is called once when it comes. */
export function token(view, name, cut, onReady) {
  const photo = cut === 'land' && view.land?.photos?.[name];
  if (!photo && !view.drawn.includes(name)) return '';
  const key = keyOf(view, name, cut);
  if (made.has(key)) return made.get(key);
  made.set(key, '');
  if (photo) { pencil(`/drawings/${encodeURIComponent(view.id)}/${name}.jpg`, view.style).then((url) => { made.set(key, url); onReady?.(); }).catch(() => {}); return ''; }
  drawing.adopt(view.id, { names: view.drawn, base: `/drawings/${encodeURIComponent(view.id)}/` });
  waiting.push({ key, view, name, cut, onReady });
  work();
  return '';
}

async function work() {
  if (working) return;
  working = true;
  sheet ??= Object.assign(document.createElement('canvas'), { width: 1000, height: 640 });
  for (let job; (job = waiting.shift());) {
    try {
      const { key, view, name, cut, onReady } = job, [x, y, w, h, wide] = CUT[cut];
      const stands = await drawing.paint(sheet, drawing.picture({ world: view.id, person: name, where: name }), { style: { ...view.style, tokens: 0, stain: 0, frame: cut === 'land' ? view.style.frame : 0 }, words: ' ' });
      if (stands === false) { made.delete(key); continue; }
      const small = Object.assign(document.createElement('canvas'), { width: wide, height: Math.round(wide * h / w) });
      small.getContext('2d').drawImage(sheet, x, y, w, h, 0, 0, small.width, small.height);
      const blob = await new Promise((ok) => { small.toBlob(ok, 'image/webp', .9); });
      if (blob) { made.set(key, URL.createObjectURL(blob)); onReady?.(); }
    } catch (e) { console.warn('Ein Bild fehlt.', e); }
  }
  working = false;
}
