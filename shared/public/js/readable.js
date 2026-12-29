/** JSON wants a zero before the point. One number without it would cost a whole answer. */
export const zeros = (t) => t.replace(/([[,:]\s*-?)\.(?=\d)/g, '$10.');

/** What can be read of a JSON text that is still being written. The page and the server both use it. */
export function readable(text) {
  const t = zeros(text);
  const from = t.indexOf('{');
  if (from < 0) return {};
  const closers = [];
  const cuts = [];
  let quoted = false;
  let i = from;
  for (; i < t.length; i++) {
    const c = t[i];
    if (quoted) { if (c === '\\') i++; else if (c === '"') quoted = false; continue; }
    if (c === '"') quoted = true;
    else if (c === '{') closers.unshift('}');
    else if (c === '[') closers.unshift(']');
    else if (c === '}' || c === ']') { closers.shift(); if (!closers.length) break; }
    else if (c === ',') cuts.push([i, closers.join('')]);
  }
  // A text that breaks off inside a sentence is shown as far as it goes.
  const tries = [[t.slice(from, i + 1) + (quoted ? '"' : ''), closers.join('')], ...cuts.reverse().slice(0, 4).map(([at, rest]) => [t.slice(from, at), rest])];
  for (const [start, rest] of tries) try { return JSON.parse(start + rest); } catch { /* shorter */ }
  return {};
}
