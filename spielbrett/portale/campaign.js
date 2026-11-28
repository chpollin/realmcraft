import { ferryBook } from './instruments.js';
import { calendarOf } from '../../engine/core/calendar.js';
import { hashValue } from '../../engine/core/hash.js';
import { regionName } from '../../engine/world/regions.js';
import { buildEnv, sameWorld } from '../js/data/kernel.js';
import { moduleData } from '../js/data/options.js';
import { server } from '../js/data/server.js';

async function loadWorld(id) {
  const names = ['welt', 'regeln', 'entwicklungen', 'ereignisse', 'bestimmungen'];
  const files = names.map((name, i) => (i < 2 ? '' : 'content/') + name + '.json');
  const values = await Promise.all(files.map(file => server.pack(id, file)));
  return Object.fromEntries(names.map((name, i) => [name, values[i]]));
}

function paragraph(text, className) {
  const element = document.createElement('p');
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function pastureText(name, region, pasture, stock, de) {
  if (de) {
    const wear = pasture.wear === 0 ? 'Das Gras zeigt keine Weidespuren.'
      : pasture.wear === pasture.limit ? 'Die Weide ist abgegrast.' : 'Das Gras ist stellenweise abgeweidet.';
    return `${name} lagert in ${region}. Beim Lager stehen ${stock} Tiere. ${wear}`;
  }
  const wear = pasture.wear === 0 ? 'The grass shows no signs of grazing.'
    : pasture.wear === pasture.limit ? 'The pasture is grazed bare.' : 'The grass is cropped short in patches.';
  return `${name} camp in ${region}. Their herd of ${stock} is still by the camp. ${wear}`;
}

function render(host, view, pack, life, scene) {
  const de = view.settings?.language === 'de';
  const people = view.peoples[view.people];
  const land = pack.welt.creation?.world;
  const article = document.createElement('article');
  article.className = 'campaign-scene';
  article.lang = de ? 'de' : 'en';
  article.dataset.kind = life?.pasture ? 'pasture' : scene ? 'scene' : 'realm';
  const heading = document.createElement('h1');
  heading.textContent = land?.name || pack.welt.name;
  article.append(heading);
  if (land?.description) article.append(paragraph(land.description, 'campaign-opening'));
  if (life?.pasture) {
    const p = life.pasture;
    const region = regionName(view.map.seed, pack.welt, p.region);
    article.dataset.wear = String(p.wear);
    article.dataset.wearLimit = String(p.limit);
    article.append(paragraph(pastureText(people.name, region, p, life.herds.stock, de), 'campaign-pasture'));
    if (!scene && p.canGraze && p.grazeGrowth > 0) article.append(paragraph(de
      ? 'Eine Hirtin hält das Gatter mit dem Stiefel zu. „Oben am Bach steht gutes Gras. Soll ich die anderen holen?“'
      : 'A herder holds the gate shut with her boot. “There’s good grass up by the stream. Shall I fetch the others?”', 'campaign-outcome'));
    if (p.canGraze && p.grazeGrowth === 0) article.append(paragraph(de
      ? 'Eine weitere Saison auf dieser Weide bringt keinen Zuwachs.'
      : 'Another season of grazing here would bring no herd growth.'));
  }
  if (scene) {
    if (scene.title && scene.title !== heading.textContent) {
      const title = document.createElement('h2');
      title.textContent = scene.title;
      article.append(title);
    }
    if (scene.situation && scene.situation !== land?.description) article.append(paragraph(scene.situation));
    if (scene.outcome) article.append(paragraph(scene.outcome, 'campaign-outcome'));
    if (scene.ferry) article.append(ferryBook(scene.ferry));
  } else if (!life?.pasture) {
    const calendar = calendarOf(pack.regeln, view.turn);
    article.append(paragraph(de ? `${people.name}, Jahr ${calendar.year}.` : `${people.name}, year ${calendar.year}.`));
  }
  host.replaceChildren(article);
}

export function mountCampaign(host, id) {
  let active = true;
  let timer;
  let pack;
  let row;
  let signature;
  if (document.documentElement.hasAttribute('data-static') || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
    host.replaceChildren(paragraph('This campaign opens on its local RealmCraft server.'));
    return () => {};
  }
  host.replaceChildren(paragraph('Opening the realm…'));
  async function update() {
    try {
      if (document.hidden) return;
      row ??= (await server.index())?.campaigns?.find(item => item.id === id);
      if (!row) throw new Error('Campaign unavailable');
      pack ??= await loadWorld(row.world);
      const [view, response] = await Promise.all([server.view(id, row.player),
        fetch('/api/campaigns/' + encodeURIComponent(id) + '/scene', { cache: 'no-store' })]);
      if (!response.ok && response.status !== 404) throw new Error('Scene unavailable');
      const scene = response.ok ? (await response.json()).scene : null;
      const fingerprint = hashValue(view);
      const current = JSON.stringify([fingerprint, scene]);
      if (!active || current === signature) return;
      const content = await server.content(id);
      if (content?.viewHash !== fingerprint) throw new Error('View changed during refresh');
      const env = buildEnv(pack, content.items);
      const life = sameWorld(view, env) ? moduleData(view, env).lebensweise : null;
      if (active) {
        render(host, view, pack, life, scene);
        signature = current;
      }
    } catch {
      if (active) {
        signature = undefined;
        row = pack = null;
        host.replaceChildren(paragraph('The campaign could not be read. Reconnecting…'));
      }
    } finally {
      if (active) timer = setTimeout(update, 2500);
    }
  }
  update();
  return () => { active = false; clearTimeout(timer); };
}
