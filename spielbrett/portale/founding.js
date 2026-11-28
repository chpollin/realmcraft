const questions = [
  ['World', 'Where are we, and what is changing?', 'The last ferry is about to lose radio contact with the moon station.'],
  ['Role', 'Who are you, and what can you actually do?', 'I work the ferry radio. I can hear the station, but I cannot see inside.'],
  ['Opening scene', 'What happens just before your first move?', 'The station calls me by a name only my sister knew.'],
  ['Rules and time', 'What makes a decision matter here?', 'We have five minutes of contact. A reply costs us one transmission window.'],
  ['Style and memory', 'How should this world feel, and what should it remember?', 'Grainy lunar photographs. Keep the exact words of every reply.']
];
const storageKey = 'realmcraft.portal.founding.v1';
let draft;

function loadDraft() {
  if (draft) return draft;
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (saved && Number.isInteger(saved.step) && saved.step >= 0 && saved.step <= questions.length &&
        Array.isArray(saved.answers) && saved.answers.length === questions.length &&
        saved.answers.every(value => typeof value === 'string') && typeof saved.document === 'string') return saved;
  } catch {}
  let idea = '';
  try {
    const old = JSON.parse(sessionStorage.getItem('realmcraft.portal.opening.create'));
    if (typeof old?.intention === 'string') idea = old.intention;
  } catch {}
  return { step: 0, answers: [idea, '', '', '', ''], document: '', generated: '', workshop: null };
}

function remember() {
  try { sessionStorage.setItem(storageKey, JSON.stringify(draft)); } catch {}
}

function compose() {
  const sections = questions.map(([label], i) => '## ' + label + '\n' + (draft.answers[i].trim() || 'Open for discovery.'));
  return ['# Realm Document', 'Stage: Founding | Turn: 0', ...sections,
    '## Current position\nBegin at the opening scene. The player has not acted yet.',
    '## Play record\nNo turns recorded.',
    '## Instructions for the game master\nTreat the player’s world and role as established. Ask one question at a time when something matters for play. Wait for a free intention. After each turn update the current position, witnessed facts, unresolved questions and play record. Record active rules separately from proposals. Offer the updated document to carry into another chat. With a local RealmCraft campaign, use the kernel for tested rules and named saves.'
  ].join('\n\n') + '\n';
}

export function founding(heading, scene, actions, openWorkshop) {
  draft = loadDraft();
  function render(focus = true) {
    const review = draft.step === questions.length;
    heading.textContent = 'Create a realm';
    scene.textContent = review ? 'Your Realm Document' : questions[draft.step][1];
    actions.replaceChildren();
    const intro = document.createElement('p');
    intro.className = 'founding-intro';
    intro.textContent = review
      ? 'Edit this document or paste the version you worked out in your game chat. Download it and give it to your AI harness to play.'
      : (draft.step === 0 ? 'Answer five questions here, or work through them in your AI harness and bring its draft back. Then edit and download your Realm Document.' : 'Leave this open if you want to discover it in play.');
    const label = document.createElement('label');
    label.htmlFor = 'founding-answer';
    label.textContent = review ? 'Game document (Markdown)' : (draft.step + 1) + ' / ' + questions.length + ' — ' + questions[draft.step][0];
    const field = document.createElement('textarea');
    field.id = label.htmlFor;
    field.rows = review ? 12 : 4;
    field.value = review ? draft.document : draft.answers[draft.step];
    if (!review) field.placeholder = questions[draft.step][2];
    const controls = document.createElement('div');
    controls.className = 'founding-controls';
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    function control(name, fn) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = name; b.onclick = fn; controls.append(b);
      return b;
    }
    async function copyToHarness(prompt) {
      try {
        await navigator.clipboard.writeText(prompt);
        status.textContent = 'Paste the copied prompt into your AI harness chat.';
      } catch {
        const manual = document.createElement('textarea');
        manual.readOnly = true;
        manual.setAttribute('aria-label', 'Prompt to copy into your AI harness');
        manual.value = prompt;
        status.textContent = 'Copy the selected prompt into your AI harness chat.';
        status.append(manual);
        manual.focus(); manual.select();
      }
    }
    function move(step) {
      draft.step = step;
      if (step === questions.length) {
        const generated = compose();
        if (!draft.document || draft.document === draft.generated) {
          draft.document = generated;
          draft.generated = generated;
        }
      }
      remember(); render();
    }
    if (draft.step) control('Back', () => move(draft.step - 1));
    let primary;
    if (review) {
      primary = control('Download Realm Document', () => {
        const url = URL.createObjectURL(new Blob([draft.document], { type: 'text/markdown;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url; link.download = 'realm-document.md'; link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
      const copy = control('Copy prompt for AI harness', async () => {
        try {
          const workshop = openWorkshop ? await openWorkshop(draft, remember) : null;
          await copyToHarness((workshop ? workshop.prompt + '\n\n' : '') + field.value);
        } catch {
          await copyToHarness(field.value);
        }
      });
      if (draft.generated !== compose()) {
        status.textContent = 'Your edited document is preserved. Your guided answers have changed.';
        control('Show revised draft', () => {
          const alternate = document.createElement('textarea');
          alternate.readOnly = true; alternate.value = compose();
          alternate.setAttribute('aria-label', 'Revised draft from your answers');
          status.replaceChildren(alternate); alternate.focus();
        });
      }
      if (openWorkshop) control('Open companion workshop', async event => {
        const button = event.currentTarget; button.disabled = true;
        try { const workshop = await openWorkshop(draft, remember); location.assign(workshop.companion); }
        catch { status.textContent = 'The local workshop is unavailable. Your document is saved in this tab.'; }
        finally { button.disabled = false; }
      });
      field.oninput = () => { draft.document = field.value; primary.disabled = copy.disabled = !field.value.trim(); remember(); };
      copy.disabled = !field.value.trim();
    } else {
      primary = control(draft.step === questions.length - 1 ? 'Review document' : 'Continue', () => move(draft.step + 1));
      field.oninput = () => { draft.answers[draft.step] = field.value; primary.disabled = draft.step === 0 && !field.value.trim(); remember(); };
      if (draft.step === 0) {
        control('Develop in my AI harness', () => copyToHarness(
          'Help me found a RealmCraft realm. Ask one question at a time about the world, role and perception, opening conflict, mechanics and time, visual style and memory. Build on my answers. When I am ready, return a single editable Markdown Realm Document with the agreed opening, current position, play record and instructions for free play. Ask before inventing answers to open questions.' +
          (field.value.trim() ? '\n\nMy starting idea:\n' + field.value : '')));
        control('Paste a Realm Document', () => {
          move(questions.length);
          actions.querySelector('#founding-answer').select();
        });
      }
    }
    primary.disabled = (review || draft.step === 0) && !field.value.trim();
    actions.append(intro, label, field, controls, status);
    if (focus) field.focus();
  }
  render(false);
}
