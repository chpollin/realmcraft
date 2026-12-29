// The people of the worlds as numbers for the one person in shapes.js.

const list = (...values) => values.flat();

/**
 * `at` feet, `turn` 0 looks at the viewer and positive turns to the right of the picture, `pose` stand, sit or kneel,
 * `left` and `right` are the arms as seen by the viewer: [elbow, hand, 'open' | 'fist' | 'sleeve'] from the feet of the person.
 */
export function person(o) {
  const mode = (arm) => (arm ? { open: 1, fist: 2, sleeve: 3 }[arm[2] ?? 'open'] : 0);
  const far = [0, 0, 0], [el, hl] = o.left ?? [far, far], [er, hr] = o.right ?? [far, far];
  const cloth = o.cloth ?? 6, f = o.face ?? {}, h = o.head ?? {};
  return [
    list(o.at ?? far, o.turn ?? 0),
    [o.size ?? 1, o.wide ?? 1, { gown: 0, coat: 1, skirt: 2, suit: 3 }[o.body ?? 'gown'], o.seed ?? 1],
    [o.pitch ?? 0, o.lean ?? 0, { stand: 0, sit: 1, kneel: 2 }[o.pose ?? 'stand'], cloth],
    [h.nod ?? 0, h.turn ?? 0, h.tilt ?? 0, o.hatCloth ?? cloth],
    list(el, { none: 0, broad: 1, cap: 2, hood: 3, scarf: 4, kerchief: 5, skullcap: 6 }[o.hat ?? 'none']),
    list(hl, { none: 0, short: 1, long: 2, knot: 3, cropped: 4, wild: 5, fringe: 6 }[o.hair ?? 'none']),
    list(er, o.beard ?? 0),
    list(hr, mode(o.left) + 10 * mode(o.right)),
    [f.jaw ?? 1, f.gaunt ?? 0.4, f.nose ?? 0.4, f.age ?? 0.3],
    [f.brow ?? 0, f.look?.[0] ?? 0, f.look?.[1] ?? 0, f.lids ?? 0.85],
    [f.mouth ?? 0, f.full ?? 0, o.hairCloth ?? 7, o.sleeve ?? cloth],
    [{ none: 0, collar: 1, scarf: 2, ring: 3, shawl: 4 }[o.neck ?? 'none'], o.neckCloth ?? 1, 0, f.brows ?? 0.85],
  ];
}

/** Everyone who appears in more than one picture: build, clothes and face. The scene adds place and pose. */
export const CAST = {
  kuna: { body: 'skirt', cloth: 8, wide: 1.05, seed: 4, hat: 'scarf', hatCloth: 1, neck: 'shawl', neckCloth: 6, sleeve: 8,
    face: { jaw: 1, gaunt: 0.75, nose: 0.5, age: 0.85, brow: 0.7, lids: 0.6, mouth: -0.35, brows: 0.6 } },
  velten: { body: 'coat', cloth: 6, wide: 1.12, seed: 1, hat: 'broad', hair: 'long', beard: 1.62, neck: 'collar', neckCloth: 1,
    face: { jaw: 1.02, gaunt: 1, nose: 0.9, age: 0.6, brow: -0.6, lids: 0.62, mouth: -0.1, brows: 0.95 } },
  ehrn: { body: 'gown', cloth: 6, wide: 0.92, seed: 7, hat: 'skullcap', hair: 'fringe', beard: 0.78, hairCloth: 8, neck: 'collar', neckCloth: 1,
    face: { jaw: 0.82, gaunt: 1.35, nose: 1, age: 1, brow: 0.9, lids: 0.8, mouth: -0.4, brows: 0.6 } },
  gela: { body: 'gown', cloth: 6, wide: 0.98, seed: 2.5, hat: 'hood', hatCloth: 8, hair: 'cropped',
    face: { jaw: 0.96, gaunt: 0.35, nose: 0.45, age: 0.5, brow: -0.25, lids: 0.75, mouth: -0.2, brows: 0.8 } },
  jost: { body: 'coat', cloth: 8, wide: 0.88, seed: 3, hat: 'cap', hatCloth: 6, hair: 'wild', neck: 'scarf', neckCloth: 6,
    face: { jaw: 0.86, gaunt: 0.5, nose: 0.55, age: 0, brow: 0.35, lids: 1.05, mouth: 0.75, brows: 0.75 } },
  trine: { body: 'skirt', cloth: 6, wide: 1.2, seed: 5, hat: 'kerchief', hatCloth: 1, hair: 'wild', neck: 'shawl', neckCloth: 8, sleeve: 1,
    face: { jaw: 1.2, gaunt: 0, full: 1, nose: 0.25, age: 0.55, brow: 0.1, lids: 0.7, mouth: 1, brows: 0.9 } },

  ansa: { body: 'suit', cloth: 1, seed: 1, hair: 'knot', neck: 'ring', neckCloth: 6, face: { jaw: 0.94, gaunt: 0.4, nose: 0.5, age: 0.45, brow: -0.15, lids: 0.75, mouth: -0.15 } },
  lio: { body: 'suit', cloth: 1, wide: 0.92, seed: 2, hair: 'long', neck: 'ring', neckCloth: 6, face: { jaw: 0.86, gaunt: 0.7, nose: 0.5, age: 0.2, brow: 0.6, lids: 0.9, mouth: 0 } },
  halvard: { body: 'suit', cloth: 8, wide: 1.2, seed: 3, hair: 'fringe', beard: 0.6, neck: 'ring', neckCloth: 6, face: { jaw: 1.15, gaunt: 0.2, full: 0.6, nose: 0.7, age: 0.8, brow: -0.4, lids: 0.65, mouth: 0 } },
  bo: { body: 'suit', cloth: 1, wide: 1.18, seed: 4, hair: 'short', neck: 'scarf', neckCloth: 8, face: { jaw: 1.15, gaunt: 0, full: 1, nose: 0.3, age: 0.5, brow: 0, lids: 0.7, mouth: 0.55 } },
  nadir: { body: 'coat', cloth: 6, wide: 1.05, seed: 5, hair: 'cropped', beard: 0.3, neck: 'ring', neckCloth: 6, face: { jaw: 1.02, gaunt: 0.7, nose: 0.8, age: 0.55, brow: -0.35, lids: 0.6, mouth: -0.2, brows: 1 } },
  jun: { body: 'suit', cloth: 8, wide: 0.86, seed: 6, hair: 'wild', neck: 'ring', neckCloth: 6, face: { jaw: 0.88, gaunt: 0.2, full: 0.4, nose: 0.2, age: 0, brow: 0.2, lids: 1.05, mouth: 0.65 } },

  ilvy: { body: 'coat', cloth: 8, wide: 0.9, seed: 1, hat: 'kerchief', hatCloth: 1, hair: 'wild', face: { jaw: 0.88, gaunt: 0.4, nose: 0.4, age: 0.25, brow: 0.15, lids: 0.95, mouth: 0.2 } },
  corvin: { body: 'coat', cloth: 6, wide: 1.08, seed: 2, hat: 'cap', hatCloth: 8, hair: 'short', beard: 0.5, neck: 'scarf', neckCloth: 8, face: { jaw: 1.05, gaunt: 0.6, nose: 0.7, age: 0.5, brow: 0.2, lids: 0.7, mouth: -0.1 } },
  menga: { body: 'skirt', cloth: 6, wide: 1.05, seed: 3, hair: 'knot', hairCloth: 8, neck: 'collar', face: { jaw: 1, gaunt: 0.3, nose: 0.5, age: 0.7, brow: -0.1, lids: 0.75, mouth: 0.35 } },
  tove: { body: 'coat', cloth: 8, wide: 1, seed: 4, hat: 'hood', hatCloth: 6, hair: 'cropped', face: { jaw: 0.95, gaunt: 0.6, nose: 0.4, age: 0.3, brow: 0.1, lids: 0.8, mouth: 0.25 } },
  rasul: { body: 'coat', cloth: 6, wide: 1.15, seed: 5, hair: 'cropped', beard: 0.72, neck: 'scarf', neckCloth: 1, face: { jaw: 1.08, gaunt: 0.4, nose: 0.9, age: 0.6, brow: -0.45, lids: 0.65, mouth: -0.1, brows: 1 } },
  ondine: { body: 'gown', cloth: 6, wide: 0.95, seed: 6, hair: 'short', neck: 'shawl', neckCloth: 1, face: { jaw: 0.94, gaunt: 0.35, nose: 0.55, age: 0.65, brow: 0.35, lids: 0.7, mouth: 0.1 } },

  // people without a name
  man: { body: 'coat', cloth: 8, wide: 1.05, seed: 2, hat: 'cap', hatCloth: 6, hair: 'long', beard: 0.6, face: { jaw: 1.05, gaunt: 0.8, nose: 0.7, age: 0.6, brow: 0.2, lids: 0.75, mouth: -0.2 } },
  youth: { body: 'coat', cloth: 1, wide: 0.92, seed: 6, hair: 'long', face: { jaw: 0.95, gaunt: 0.7, nose: 0.4, age: 0.1, brow: 0.6, lids: 0.9, mouth: -0.2 } },
  woman: { body: 'skirt', cloth: 6, wide: 0.98, seed: 3, hat: 'scarf', hatCloth: 8, neck: 'shawl', neckCloth: 1, face: { jaw: 0.92, gaunt: 0.7, nose: 0.4, age: 0.35, brow: 0.5, lids: 0.8, mouth: -0.3 } },
  oldman: { body: 'gown', cloth: 8, wide: 0.95, seed: 5, hair: 'fringe', beard: 0.85, hairCloth: 1, neck: 'scarf', neckCloth: 6, face: { jaw: 0.95, gaunt: 1.2, nose: 0.9, age: 1, brow: 0.7, lids: 0.55, mouth: -0.1, brows: 0.4 } },
  oldwoman: { body: 'gown', cloth: 6, wide: 0.92, seed: 8, hat: 'scarf', hatCloth: 1, neck: 'shawl', neckCloth: 8, face: { jaw: 0.9, gaunt: 1.2, nose: 0.7, age: 1, brow: 0.6, lids: 0.55, mouth: -0.15, brows: 0.35 } },
  hooded: { body: 'gown', cloth: 6, wide: 1, seed: 2, hat: 'hood', hatCloth: 6, hair: 'cropped', face: { jaw: 1, gaunt: 0.8, nose: 0.6, age: 0.4, brow: -0.1, lids: 0.65, mouth: -0.25 } },
  soldier: { body: 'coat', cloth: 6, wide: 1.12, seed: 9, hat: 'broad', hair: 'long', beard: 1.7, neck: 'collar', face: { jaw: 1.12, gaunt: 0.3, full: 0.5, nose: 0.6, age: 0.4, brow: 0.05, lids: 0.75, mouth: 0.5 } },
};

export const cast = (name, scene) => {
  const base = CAST[name];
  return person({ ...base, ...scene, face: { ...base.face, ...scene.face } });
};
