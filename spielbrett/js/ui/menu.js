// Game menu on the board: the menu button of the top bar and Escape (when
// nothing else is left to close) open it, with resume, save, load, settings,
// rules, the end screen of a finished campaign and the way back to the start
// screen. Settings and rules opened from here return to the menu when they
// close. Save and Load work in the dialog itself through the campaign's save
// endpoints; the kernel decides when either is allowed.

import { el } from '../dom.js';
import { icon } from '../icons.js';
import { t } from '../i18n/index.js';
import { server } from '../data/server.js';
import { issueText } from '../data/adapter.js';
import { dialogHead } from './dialoge.js';
import { openEinstellungen } from './einstellungen.js';
import { openRegeln } from './regeln.js';

/** The start screen is the board page without a campaign. */
export const toStart = () => { location.href = location.pathname; };

const LABEL_MAX = 80;

/**
 * @param {{ api: object, regeln: () => object|null, ended: () => boolean, onResult: () => void }} opts
 */
export function installMenu({ api, regeln, ended, onResult }) {
  const dlg = document.getElementById('dlg-menu');
  const button = document.getElementById('menu-knopf');
  // 'main', or the sub view 'save' / 'load'; `note` is the last answer of the server.
  let mode = 'main';
  let note = null;
  let confirming = null;
  let saves = [];

  // A sub-dialog hands back to the menu unless something else opened meanwhile.
  function sub(item, show) {
    dlg.close();
    const other = show();
    other?.addEventListener('close', () => {
      if (!document.querySelector('dialog[open]')) open(item);
    }, { once: true });
  }

  function show(next, { keep = false } = {}) {
    mode = next;
    if (!keep) { note = null; confirming = null; }
    render();
    (dlg.querySelector('[data-fokus]') ?? dlg.querySelector('[data-menu]'))?.focus();
  }

  async function openLoad() {
    const res = await server.saves(api.game.cid).catch(() => null);
    saves = res?.saves ?? [];
    show('load');
  }

  const ITEMS = [
    { id: 'resume', icon: 'weiter', run: () => dlg.close() },
    { id: 'save', icon: 'schrein', run: () => show('save') },
    { id: 'load', icon: 'liste', run: openLoad },
    { id: 'settings', icon: 'zahnrad', run: () => sub('settings', openEinstellungen) },
    { id: 'rules', icon: 'buch', run: () => sub('rules', () => { const r = regeln(); return r ? openRegeln(r) : null; }), when: () => Boolean(regeln()) },
    { id: 'result', icon: 'bestimmung', run: () => { dlg.close(); onResult(); }, when: ended },
    { id: 'to-start', icon: 'verlassen', run: toStart },
  ];

  const issuesNote = (res) => ({ error: true, text: (res.issues ?? []).map((i) => issueText(i, t)).join(' ') });
  const back = () => el('button', { class: 'btn btn-quiet', type: 'button', 'data-menu': 'back', onclick: () => show('main') }, t('shell.save.back'));
  const noteLine = () => (note ? el('p', { class: note.error ? 'menu-fehler' : 'menu-hinweis', role: note.error ? 'alert' : 'status', text: note.text }) : null);

  function saveView() {
    const input = el('input', { class: 'menu-eingabe', type: 'text', id: 'menu-save-label', maxlength: String(LABEL_MAX), 'data-fokus': '' });
    const submit = async (e) => {
      e.preventDefault();
      // The label is optional; the season in play names a save that was given none.
      const label = input.value.trim() || t.fmt('board.time', { season: api.model.zeit.saison, year: api.model.zeit.jahr });
      const res = await server.save(api.game.cid, label);
      note = res.ok === false ? issuesNote(res) : { text: t.fmt('shell.save.done', { label }) };
      show('save', { keep: true });
    };
    return el('form', { class: 'menu-formular', onsubmit: submit },
      el('label', { for: 'menu-save-label', text: t('shell.save.label') }), input,
      noteLine(),
      el('div', { class: 'menu-aktionen' }, el('button', { class: 'btn btn-primary', type: 'submit', 'data-menu': 'save-do' }, t('shell.save.do')), back()));
  }

  function loadView() {
    const nameOf = (m) => m.label ?? t.fmt('shell.load.autosave', { slot: m.auto?.slot ?? '' });
    const chosen = confirming && saves.find((m) => m.slot === confirming);
    if (chosen) {
      const load = async () => {
        const res = await server.load(api.game.cid, chosen.slot);
        if (res.ok === false) { note = issuesNote(res); show('load', { keep: true }); return; }
        // The campaign files were replaced under the board; a reload shows the restored state.
        location.reload();
      };
      return el('div', { class: 'menu-formular' },
        el('p', { text: t.fmt('shell.load.confirm', { label: nameOf(chosen) }) }),
        noteLine(),
        el('div', { class: 'menu-aktionen' },
          el('button', { class: 'btn btn-primary', type: 'button', 'data-menu': 'load-do', 'data-fokus': '', onclick: load }, t('shell.load.do')),
          el('button', { class: 'btn btn-quiet', type: 'button', onclick: () => show('load') }, t('shell.load.cancel'))));
    }
    return el('div', { class: 'menu-formular' },
      saves.length
        ? el('ul', { class: 'plain menu-staende' }, ...saves.map((m) => el('li', {},
          el('button', { class: 'menu-punkt', type: 'button', 'data-save': m.slot, 'data-fokus': '', onclick: () => { confirming = m.slot; show('load', { keep: true }); } },
            el('span', { class: 'menu-stand-name', text: nameOf(m) }),
            el('span', { class: 'menu-stand-zeit', text: `${t.fmt('board.time', { season: t(`season.${m.season}`, m.season), year: m.year })}, ${t.fmt('shell.load.turn', { n: m.turn })}` })))))
        : el('p', { class: 'menu-hinweis', text: t('shell.load.empty') }),
      noteLine(),
      el('div', { class: 'menu-aktionen' }, back()));
  }

  function render() {
    const body = mode === 'save' ? saveView() : mode === 'load' ? loadView() : null;
    dlg.replaceChildren(
      dialogHead(dlg, t(mode === 'main' ? 'shell.menu.title' : `shell.menu.${mode}`), mode === 'main' ? 'menu' : ITEMS.find((i) => i.id === mode).icon),
      body ? el('div', { class: 'overlay-body spielmenu' }, body)
        : el('nav', { class: 'overlay-body spielmenu', 'aria-labelledby': 'dlg-menu-titel' },
          el('ul', { class: 'plain' }, ...ITEMS.filter((i) => !i.when || i.when()).map((i) => el('li', {},
            el('button', { class: `menu-punkt${i.id === 'resume' ? ' btn-primary' : ''}`, type: 'button', 'data-menu': i.id, onclick: i.run },
              icon(i.icon, { size: 20 }), el('span', { text: t(`shell.menu.${i.id}`) })))))));
  }

  function open(focus = 'resume') {
    for (const d of document.querySelectorAll('dialog[open]')) d.close();
    mode = 'main';
    note = null;
    confirming = null;
    render();
    dlg.showModal();
    (dlg.querySelector(`[data-menu="${focus}"]`) ?? dlg.querySelector('[data-menu]'))?.focus();
  }

  button?.addEventListener('click', () => open());
  // Escape on the board with nothing else to close (board.js calls it).
  api.openMenu = () => open();
  return { open };
}
