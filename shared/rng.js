// sfc32 on 32-bit integers. The four words live in the game state, so a saved
// game continues with exactly the draws an uninterrupted one would have had.

export function seedRng(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x9e3779b9) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
    return (z ^ (z >>> 16)) >>> 0;
  };
  const words = [next(), next(), next(), next()];
  for (let i = 0; i < 12; i++) draw(words);
  return words;
}

function draw(w) {
  const t = (((w[0] + w[1]) >>> 0) + w[3]) >>> 0;
  w[3] = (w[3] + 1) >>> 0;
  w[0] = (w[1] ^ (w[1] >>> 9)) >>> 0;
  w[1] = (w[2] + (w[2] << 3)) >>> 0;
  w[2] = ((w[2] << 21) | (w[2] >>> 11)) >>> 0;
  w[2] = (w[2] + t) >>> 0;
  return t;
}

/** Integer in [0, n), advancing `words` in place, without modulo bias. */
export function below(words, n) {
  // Nothing to choose from would otherwise be drawn for without end.
  if (n < 1) return 0;
  const limit = Math.floor(0x100000000 / n) * n;
  for (;;) {
    const x = draw(words);
    if (x < limit) return x % n;
  }
}

/** Item chosen in proportion to its integer weight. */
export function pickWeighted(words, items, weightOf) {
  const total = items.reduce((sum, x) => sum + weightOf(x), 0);
  if (total <= 0) return undefined;
  let r = below(words, total);
  for (const x of items) {
    r -= weightOf(x);
    if (r < 0) return x;
  }
  return undefined;
}
