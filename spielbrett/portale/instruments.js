import { companyCallEntry } from './scene-document.js';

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
  rootwitness: 'One end still holds the loop you tied around the sapling. Where it lay against the bark, the wool has kept its red. The loose ends have faded pink.',
  lab2027: 'Site B. The technician’s initials cross the flap onto the brown paper. The two halves of each letter still meet at the seam.',
  riverferry: 'The upper chalk stripe is dry. At this mark the ferryman allows two sacks per crossing. A fresh leaf in the ferry book has no names on it yet.',
  mond: 'On the last ruled page the outgoing operator signed off in pencil. The space beside that signature, for the watch taking over, is empty.'
};

export function openingPerceptions(realmId) {
  if (openingObjects[realmId]) return [openingObjects[realmId]];
  return instruments[realmId]?.parts.map(([name, note]) => name + ': ' + note) ?? [];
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
    if (item.kind === 'theatre') {
      const book = document.createElement('section');
      const title = document.createElement('h2');
      title.textContent = 'Company call book';
      const entry = document.createElement('p');
      entry.textContent = companyCallEntry(item);
      title.id = 'company-call-title';
      book.setAttribute('aria-labelledby', title.id);
      const calls = document.createElement('ol');
      calls.className = 'company-calls';
      calls.setAttribute('role', 'list');
      const afternoon = { rehearsal: 'Cue rehearsed', repair: 'Lift repaired' }[item.preparation];
      const finale = { improvisation: 'Improvised finale', lift: 'Entrance through the floor', plain: 'Finale on the boards' }[item.performance];
      for (const [phase, label, record] of [
        ['opening', 'Opening night'],
        ['afternoon', 'Company call', afternoon],
        ['guest', 'Salt Hall', finale],
      ]) {
        const call = document.createElement('li');
        call.textContent = label;
        if (phase === item.phase) call.setAttribute('aria-current', 'step');
        if (record) {
          const note = document.createElement('span');
          note.textContent = record;
          call.append(note);
        }
        calls.append(call);
      }
      book.append(title, calls, entry);
      panel.append(book);
      continue;
    }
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

export function showInstrument(realmId, scene, items = [], returning = Boolean(scene)) {
  const host = document.querySelector('#realm-instrument');
  const content = document.createDocumentFragment();
  const instrument = instruments[realmId];
  if (!returning && openingObjects[realmId]) {
    const text = document.createElement('p');
    text.className = 'instrument-report';
    text.textContent = openingObjects[realmId];
    content.append(text);
  }
  if (!returning && instrument) {
    const title = document.createElement('h2');
    title.textContent = instrument.title;
    const layout = document.createElement('dl');
    layout.className = 'instrument-layout';
    for (const [name, note] of instrument.parts) {
      const group = document.createElement('div');
      const term = document.createElement('dt');
      term.textContent = name;
      const detail = document.createElement('dd');
      detail.textContent = note;
      group.append(term, detail);
      layout.append(group);
    }
    content.append(title, layout);
  }
  if (items.length) content.append(mechanicPanel(items));
  const observation = scene?.turns?.at(-1)?.observations?.at(-1);
  if (observation) {
    const report = document.createElement('p');
    report.className = 'instrument-report';
    report.textContent = observation.witness + ': ' + observation.description;
    content.append(report);
  }
  host.hidden = !content.childElementCount;
  host.replaceChildren(content);
}
