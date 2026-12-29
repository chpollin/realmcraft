// Draws the worlds of the player. The LLM describes a place or a face in building
// blocks, own.js checks the description, and a browser without a window computes it.
// A drawing that fails is missing and nothing else.

import { join } from 'node:path';
import { createDraftsman } from './draw.mjs';
import { checkLook, checkPlace, placeScene, portraitScene } from './public/drawing/geometry/own.js';

/** folder: where the worlds lie, each with a folder of its own for its drawings. */
export function createArtist(llm, folder) {
  let draftsman = null;

  /** Asks once more with what was wrong, and takes what is right then. */
  async function describe(task, input, problemsOf) {
    const first = await llm.json(task, input);
    const problems = problemsOf(first);
    return problems.length ? { ...first, ...await llm.json(task, { ...input, problems, before: first }) } : first;
  }

  async function compute(world, name, scene, done, wanted) {
    if (!wanted()) return;
    draftsman ??= createDraftsman();
    const out = await draftsman.draw([{ name, scene }], join(folder, world.id));
    for (const { reason } of out.failed) console.error(`drawing ${world.id} ${name}: ${reason}`);
    if (out.done.includes(name) && wanted()) done(name);
  }

  function draw(world, { places, people }, done, wanted) {
    const about = { title: world.title, opening: world.opening, role: world.role, place: world.names.place.nom, stores: world.names.stores.nom, outsiders: world.names.outsiders.nom, peoples: world.peoples ?? [] };
    const quiet = (what, job) => job.catch((err) => console.error(`drawing ${world.id} ${what}: ${err.message}`));
    const persons = world.persons.filter((p) => people.includes(p.id));
    return Promise.all([
      ...places.map((which) => quiet(which, (async () => {
        const spec = await describe('place', { world: about, ...(world.named?.[which] ? { which: 'named', named: world.named[which] } : { which }), persons: world.persons.map(({ id, name, is }) => ({ id, name, is })) }, checkPlace);
        if (!checkPlace(spec).length) await compute(world, which, placeScene(spec), done, wanted);
      })())),
      persons.length ? quiet('looks', (async () => {
        const looks = await describe('looks', { world: about, persons: persons.map(({ id, name, pronoun, is, people: of }) => ({ id, name, pronoun, is, ...(of ? { people: of } : {}) })) }, (a) => persons.flatMap((p) => checkLook(a[p.id]).map((t) => `${p.id}: ${t}`)));
        for (const p of persons) if (!checkLook(looks[p.id]).length) await compute(world, p.id, portraitScene(looks[p.id]), done, wanted);
      })()) : null,
    ]);
  }

  return { draw, close: () => draftsman?.close() };
}
