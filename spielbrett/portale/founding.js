const key = 'realmcraft.portal.manuscript.v2';
let draft;
let stopReading;

function load() {
  if (draft) return draft;
  draft = { document: '', note: '', workshop: null, scene: null };
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (saved && typeof saved.document === 'string' && typeof saved.note === 'string') {
      Object.assign(draft, saved);
    } else {
      const old = JSON.parse(sessionStorage.getItem('realmcraft.portal.founding.v1'));
      const opening = JSON.parse(sessionStorage.getItem('realmcraft.portal.opening.create'));
      draft.document = old?.document || old?.answers?.filter(Boolean).join('\n\n') || '';
      draft.note = draft.document ? '' : opening?.intention || '';
      draft.workshop = old?.workshop || null;
    }
  } catch {}
  return draft;
}

function remember() {
  try { sessionStorage.setItem(key, JSON.stringify(draft)); } catch {}
}

function manuscript() {
  const scene = draft.scene;
  if (!scene) return draft.document;
  const sections = [draft.document];
  if (scene.situation && scene.situation !== draft.document) sections.push(scene.situation);
  scene.turns.forEach((turn, i) => {
    sections.push('## Turn ' + (i + 1), turn.intention, turn.outcome);
    for (const observation of turn.observations) sections.push(observation.witness + ': ' + observation.description);
  });
  if (scene.rules.length) sections.push('## Campaign rules', ...scene.rules.map(rule =>
    rule.id + ' v' + rule.version + ': ' + rule.actionType + ' requires ' + rule.requiresFact));
  return sections.filter(Boolean).join('\n\n');
}

export function importDocument(text) {
  load();
  if (text === manuscript()) return true;
  if ((draft.document || draft.note) && !window.confirm('Replace the document in this tab with the selected file?')) return false;
  draft = { document: text, note: '', workshop: null, scene: null };
  remember();
  return true;
}

export function founding(heading, scene, actions, openWorkshop) {
  stopReading?.();
  load();
  let active = true;
  let timer;
  function stop() {
    active = false;
    clearTimeout(timer);
    window.removeEventListener('hashchange', leave);
  }
  function leave() { if (location.hash !== '#create') stop(); }
  stopReading = stop;
  window.addEventListener('hashchange', leave);
  const el = (tag, text = '') => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  const button = (name, action) => {
    const node = el('button', name);
    node.type = 'button';
    node.onclick = action;
    return node;
  };
  const page = el('article');
  page.className = 'realm-pages';
  page.setAttribute('aria-label', 'Realm Document');
  const entry = el('textarea');
  entry.id = 'founding-answer';
  entry.rows = 2;
  entry.value = draft.note;
  const status = el('p');
  status.setAttribute('role', 'status');
  const writing = el('div');
  const notes = el('details');
  notes.append(el('summary', 'Add a world note'));
  const controls = el('div');
  controls.className = 'founding-controls';
  const footer = el('div');
  footer.className = 'manuscript-tools';

  function display() {
    const started = Boolean(manuscript().trim());
    heading.textContent = started ? 'Your Realm Document' : 'Create a realm';
    scene.textContent = started ? '' : 'What’s the first thing we should know about your world?';
    scene.hidden = started;
    page.hidden = !started;
    page.replaceChildren();
    for (const passage of manuscript().split(/\n\s*\n/)) {
      if (/^##? [^\n]+$/.test(passage)) page.append(el('h2', passage.replace(/^##? /, '')));
      else if (passage) page.append(el('p', passage));
    }
    if (started && !notes.contains(writing)) notes.append(writing);
    notes.hidden = !started;
    entry.placeholder = started ? 'What else belongs in this world?' : 'In my world…';
    harness.textContent = started ? 'Continue in my AI harness' : 'Develop in my AI harness';
    entry.setAttribute('aria-label', started ? 'Next passage' : 'Your first sentence');
    add.textContent = started ? 'Add passage' : 'Begin';
    add.hidden = !entry.value.trim();
    download.hidden = !started;
    companion.hidden = !openWorkshop || !draft.workshop;
  }
  const add = button('Begin', () => {
    const passage = entry.value.trim();
    if (!passage) return;
    draft.document += (draft.document ? '\n\n' : '') + passage;
    draft.note = entry.value = '';
    remember(); display(); notes.open = false; harness.focus();
  });
  entry.oninput = () => { draft.note = entry.value; remember(); add.hidden = !entry.value.trim(); };
  entry.onkeydown = event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); add.click(); }
  };
  const download = button('Download Realm Document', () => {
    const url = URL.createObjectURL(new Blob([manuscript()], { type: 'text/markdown;charset=utf-8' }));
    const a = el('a'); a.href = url; a.download = 'realm-document.md'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const companion = el('a', 'Open companion workshop');
  function updateLink() { companion.href = '../?workshop=' + encodeURIComponent(draft.workshop || ''); }
  const harness = button('Develop in my AI harness', async () => {
    if (!draft.document && entry.value.trim()) add.click();
    harness.disabled = true;
    let instructions = '';
    try {
      if (openWorkshop) {
        const workshop = await openWorkshop(draft, remember);
        instructions = workshop.manuscriptPrompt + '\n\n';
        updateLink(); companion.hidden = false;
      }
    } catch { /* The portable handoff also works without a local workshop. */ }
    const prompt = instructions + 'Continue my Realm Document. Keep my first sentence verbatim. Let the details I give guide one story-specific question at a time. Wait for my free move, then append my intention and its observed outcome to the document. Return the updated Markdown for another chat. For a started local workshop, record each resolved move using the scene protocol in knowledge/operations.md so the open document can follow play.' +
      '\n\n' + [manuscript(), entry.value.trim()].filter(Boolean).join('\n\n');
    try { await navigator.clipboard.writeText(prompt); status.textContent = 'Prompt copied. Paste it into your AI harness.'; }
    catch {
      const field = el('textarea'); field.value = prompt; field.readOnly = true;
      field.setAttribute('aria-label', 'Prompt to copy into your AI harness');
      status.textContent = 'Copy this prompt into your AI harness.'; status.append(field); field.focus(); field.select();
    } finally { harness.disabled = false; }
  });
  controls.append(add);
  footer.append(harness, download, companion);
  writing.append(entry, controls);
  actions.replaceChildren(page, writing, footer, notes, status);
  updateLink(); display();
  let syncMessage = '';
  async function follow() {
    if (!active || !actions.contains(page)) return;
    if (openWorkshop && draft.workshop && !document.hidden) {
      const id = draft.workshop;
      try {
        const response = await fetch('/api/realms/workshops/' + encodeURIComponent(id) + '/scene', { cache: 'no-store' });
        if (!response.ok) {
          if (!syncMessage && !status.querySelector('textarea')) {
            syncMessage = 'Live scene unavailable. Your last document is still here.';
            status.textContent = syncMessage;
          }
        } else {
          if (syncMessage && status.textContent === syncMessage) status.textContent = '';
          syncMessage = '';
          const result = await response.json();
          if (active && draft.workshop === id && JSON.stringify(result.scene) !== JSON.stringify(draft.scene)) {
            draft.scene = result.scene; remember(); display();
          }
        }
      } catch { /* Retain the last readable scene while disconnected. */ }
    }
    if (active) timer = setTimeout(follow, 2500);
  }
  follow();
}
