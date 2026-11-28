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

function inspected(realmId) {
  try {
    const stored = JSON.parse(sessionStorage.getItem('realmcraft.inspection.' + realmId));
    return Array.isArray(stored) ? stored : [];
  } catch { return []; }
}
const seen = new Map();

export function instrumentNotes(realmId) {
  const items = instruments[realmId]?.parts ?? [];
  const known = seen.get(realmId) ?? inspected(realmId);
  return items.filter(([name]) => known.includes(name)).map(([name, note]) => name + ': ' + note);
}

export function showInstrument(realmId, scene) {
  const host = document.querySelector('#realm-instrument');
  const instrument = instruments[realmId];
  host.hidden = !instrument;
  if (!instrument) { host.replaceChildren(); delete host.dataset.realm; return; }
  if (host.dataset.realm !== realmId) {
    host.dataset.realm = realmId;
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
      item.ontoggle = () => {
        if (!item.open) return;
        const names = new Set(seen.get(realmId) ?? inspected(realmId));
        names.add(name);
        seen.set(realmId, [...names]);
        try { sessionStorage.setItem('realmcraft.inspection.' + realmId, JSON.stringify([...names])); } catch {}
      };
      layout.append(item);
    }
    const report = document.createElement('p');
    report.className = 'instrument-report';
    sheet.append(caption, layout, report);
    host.replaceChildren(sheet);
  }
  const observation = scene?.turns?.at(-1)?.observations?.at(-1);
  const report = host.querySelector('.instrument-report');
  report.hidden = !observation;
  report.textContent = observation ? observation.witness + ': ' + observation.description : '';
}
