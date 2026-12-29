// A text that the LLM writes while people read it.

import { el } from './dom.js';
import { pencil, writing, follow } from './stage.js';
import { tell } from './api.js';

/** A text that somebody writes at this moment. It goes on in memory when it is not on the page. */
export class Voice {
  constructor(id, onEnd, who = '') { this.id = id; this.onEnd = onEnd; this.who = who; this.listen(); }
  async listen() {
    this.text = ''; this.live = true; this.failed = '';
    this.paint(); writing(true);
    try { await tell(this.id, (piece) => { this.text += piece; this.paint(); }); if (!this.text.trim()) this.failed = 'Es kam keine Antwort.'; }
    catch (e) { this.failed = e.message; }
    this.live = false; writing(false); this.paint(); this.onEnd?.();
  }
  /** A new place on the page for the text as far as it is there. */
  node() { this.at = el('span.prose'); this.paint(); return this.at; }
  paint() {
    if (!this.at) return;
    this.at.replaceChildren(this.spoken, this.live ? pencil(true) : '', ...(this.failed ? [` ${this.failed} `, el('button.again', { type: 'button', onclick: () => this.listen() }, 'Noch einmal')] : []));
    if (this.at.isConnected) follow();
  }
  /** The name already stands before the line. */
  get spoken() { const t = this.text.trimStart(); return this.who && t.startsWith(`${this.who}:`) ? t.slice(this.who.length + 1).trimStart() : t; }
  /** Lets go of the page and of the words. */
  forget() { this.at?.replaceChildren(); this.at = null; this.onEnd = null; }
}
