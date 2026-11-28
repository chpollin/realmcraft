const instruments = {
  broadcast: {
    title: 'Mixing desk',
    parts: [
      ['Headphones', 'The headphone level has its own dial. You can listen with the speaker fader down.'],
      ['Tape deck', 'There is one cassette in the transport. Its handwritten label is facing the desk.'],
      ['School speakers', 'The long fader feeds the school loudspeakers. The red lamp above it is the live indicator.']
    ]
  },
  orchard: {
    title: 'Bridge survey',
    parts: [
      ['West bank', 'At the opening, all three crews are within sight of the cider loft.'],
      ['Bridge', 'The deck is one cart wide. There is no passing place halfway across.'],
      ['East bank', 'The mill yard has room to turn the cart before the crossing.']
    ]
  },
  ninthbell: {
    title: 'Survey sheet, 1911',
    parts: [
      ['Inspection stairs', 'The stairs and the floor below are fastened to the same iron columns.'],
      ['Pump room', 'The survey crosses out the pump symbol. It gives no date for the alteration.'],
      ['Pipe run', 'The ink line reaches the brick wall. The continuation is on a missing sheet.']
    ]
  }
};

const openingObjects = {
  rootwitness: ['Look at the red thread', 'One end still holds the loop you tied around the sapling. Where it lay against the bark, the wool has kept its red. The loose ends have faded pink.'],
  lab2027: ['Read the envelope label', 'Site B. The technician’s initials cross the flap onto the brown paper. The two halves of each letter still meet at the seam.'],
  riverferry: ['Check the mooring post', 'The upper chalk stripe is dry. At this mark the ferryman allows two sacks per crossing. A fresh leaf in the ferry book has no names on it yet.'],
  mond: ['Read the handover book', 'On the last ruled page the outgoing operator signed off in pencil. The space beside that signature, for the watch taking over, is empty.']
};

function inspected(realmId) {
  try {
    const stored = JSON.parse(sessionStorage.getItem('realmcraft.inspection.' + realmId));
    return Array.isArray(stored) ? stored : [];
  } catch { return []; }
}
const seen = new Map();

export function instrumentNotes(realmId) {
  const items = openingObjects[realmId] ? [openingObjects[realmId]] : instruments[realmId]?.parts ?? [];
  const known = seen.get(realmId) ?? inspected(realmId);
  return items.filter(([name]) => known.includes(name)).map(([name, note]) => name + ': ' + note);
}

export function ferryBook(manifest) {
  const section = document.createElement('section');
  section.className = 'ferry-book';
  section.setAttribute('aria-label', 'Ferry book');
  const heading = document.createElement('h2');
  heading.textContent = 'Ferry book';
  const gauge = document.createElement('p');
  const water = manifest.water === 'low' ? 'Low water' : 'Normal water';
  gauge.textContent = water + ' allows ' + manifest.capacity + ' units per crossing. ' +
    manifest.booked + ' booked, ' + manifest.remaining + ' free.';
  section.append(heading, gauge);
  if (manifest.overbooked > 0) {
    const warning = document.createElement('p');
    warning.textContent = 'Release ' + manifest.overbooked + (manifest.overbooked === 1 ? ' unit' : ' units') + ' or wait for deeper water before crossing.';
    section.append(warning);
  }
  const table = document.createElement('table');
  const head = table.createTHead().insertRow();
  for (const label of ['Cargo', 'Available', 'Booked', 'Delivered']) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = label;
    head.append(cell);
  }
  const body = table.createTBody();
  for (const lot of manifest.lots) {
    const row = body.insertRow();
    const label = document.createElement('th');
    label.scope = 'row';
    label.textContent = lot.label;
    row.append(label);
    for (const quantity of [lot.available, lot.booked, lot.delivered]) {
      row.insertCell().textContent = String(quantity);
    }
  }
  section.append(table);
  return section;
}

function mechanicPanel(items) {
  const panel = document.createElement('div');
  panel.className = 'scene-mechanics';
  const names = new Map();
  for (const item of items) {
    const key = item.action + '/' + item.kind;
    names.set(key, (names.get(key) ?? 0) + 1);
  }
  for (const item of items) {
    if (item.kind === 'ferry') {
      panel.append(ferryBook(item));
      continue;
    }
    const group = document.createElement('section');
    const action = item.action.replaceAll('-', ' ');
    const title = document.createElement('h2');
    title.textContent = action[0].toUpperCase() + action.slice(1);
    if (names.get(item.action + '/' + item.kind) > 1) title.textContent += ' (' + item.id.replaceAll('-', ' ') + ')';
    group.append(title);
    const reading = document.createElement('p');
    if (item.kind === 'budget') {
      const meter = document.createElement('meter');
      meter.min = 0;
      meter.max = item.limit;
      meter.value = item.remaining;
      meter.setAttribute('aria-label', title.textContent + ' uses remaining');
      reading.textContent = item.remaining + ' of ' + item.limit + ' uses remaining';
      group.append(meter);
    } else if (item.kind === 'evidence') {
      const fact = item.fact.replaceAll('-', ' ');
      reading.textContent = (item.confirmed ? 'Established: ' : 'Awaiting evidence: ') + fact;
    } else continue;
    group.append(reading);
    panel.append(group);
  }
  return panel;
}

function rememberInspection(item, realmId, name) {
  item.ontoggle = () => {
    if (!item.open) return;
    const names = new Set(seen.get(realmId) ?? inspected(realmId));
    names.add(name);
    seen.set(realmId, [...names]);
    try { sessionStorage.setItem('realmcraft.inspection.' + realmId, JSON.stringify([...names])); } catch {}
  };
}

export function showInstrument(realmId, scene, items = [], returning = Boolean(scene)) {
  const host = document.querySelector('#realm-instrument');
  const instrument = instruments[realmId];
  const object = returning ? null : openingObjects[realmId];
  host.hidden = !instrument && !object && !items.length;
  const key = realmId ? realmId + (object ? '/opening' : '') : '';
  const changed = host.dataset.realm !== key;
  if (changed) host.replaceChildren();
  if (object && changed) {
    const [name, note] = object;
    const sheet = document.createElement('details');
    const caption = document.createElement('summary');
    caption.textContent = name;
    const text = document.createElement('p');
    text.className = 'instrument-report';
    text.textContent = note;
    sheet.append(caption, text);
    rememberInspection(sheet, realmId, name);
    host.append(sheet);
  }
  if (instrument && changed) {
    const sheet = document.createElement('details');
    const caption = document.createElement('summary');
    caption.textContent = instrument.title;
    const layout = document.createElement('div');
    layout.className = 'instrument-layout';
    for (const [name, note] of instrument.parts) {
      const item = document.createElement('details');
      const label = document.createElement('summary');
      label.textContent = name;
      const text = document.createElement('p');
      text.textContent = note;
      item.append(label, text);
      rememberInspection(item, realmId, name);
      layout.append(item);
    }
    const report = document.createElement('p');
    report.className = 'instrument-report';
    sheet.append(caption, layout, report);
    host.replaceChildren(sheet);
  }
  host.dataset.realm = key;
  host.querySelector('.scene-mechanics')?.remove();
  if (items.length) host.append(mechanicPanel(items));
  if (!instrument) return;
  const observation = scene?.turns?.at(-1)?.observations?.at(-1);
  const report = host.querySelector('.instrument-report');
  report.hidden = !observation;
  report.textContent = observation ? observation.witness + ': ' + observation.description : '';
}
