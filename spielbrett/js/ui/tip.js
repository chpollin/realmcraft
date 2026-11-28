// Two-stage tooltips. Hover or focus shows the short form (name and value);
// a click, Enter or Space on the trigger pins the tip open with the detail
// (calculation, origin). Escape or a click elsewhere closes it again.

import { el } from '../dom.js';
import { icon } from '../icons.js';

let pinned = null;
let seq = 0;
let floating = null;

function positionTip() {
  if (!floating) return;
  const { tip, trigger } = floating;
  if (!tip.matches(':popover-open')) return hideTip();
  const anchor = trigger.getBoundingClientRect();
  const { width, height } = tip.getBoundingClientRect();
  const edge = 8;
  const below = innerHeight - anchor.bottom;
  const above = anchor.top;
  const useAbove = tip.classList.contains('tip-up')
    ? above >= height + edge || above > below
    : below < height + edge && above > below;
  const x = Math.max(edge, Math.min(innerWidth - width - edge, anchor.left + (anchor.width - width) / 2));
  const y = Math.max(edge, Math.min(innerHeight - height - edge, useAbove ? anchor.top - height - edge : anchor.bottom + edge));
  tip.style.left = x + 'px';
  tip.style.top = y + 'px';
}

let tipSize;
function hideTip() {
  if (!floating) return;
  tipSize?.disconnect();
  window.removeEventListener('resize', positionTip);
  document.removeEventListener('scroll', positionTip, true);
  if (floating.tip.matches(':popover-open')) floating.tip.hidePopover();
  floating = null;
}

function showTip(trigger, tip) {
  if (floating?.tip === tip) return;
  if (pinned && !pinned.contains(trigger)) closePinnedTip();
  hideTip();
  if (!tip.isConnected) return;
  tip.showPopover();
  floating = { tip, trigger };
  positionTip();
  if (window.ResizeObserver) {
    tipSize ??= new ResizeObserver(positionTip);
    tipSize.observe(tip);
  }
  window.addEventListener('resize', positionTip);
  document.addEventListener('scroll', positionTip, true);
}


/**
 * @param {HTMLElement} trigger focusable element the tip belongs to
 * @param {(Node|string)[]} short
 * @param {(Node|string)[]} [detail]
 * @param {{up?: boolean, right?: boolean, left?: boolean, action?: boolean}} [opts]
 * With `action` the trigger has its own click; the detail then opens after a
 * short dwell of pointer or focus instead of on click.
 * @returns {HTMLElement} wrapper holding trigger and tip
 */
export function withTip(trigger, short, detail, opts = {}) {
  const id = `tip-${++seq}`;
  const cls = ['tip', opts.up ? 'tip-up' : '', opts.right ? 'tip-rechts' : '', opts.left ? 'tip-links' : ''].filter(Boolean).join(' ');
  const tip = el('span', { class: cls, role: 'tooltip', id },
    el('span', { class: 'tip-kurz' }, ...short, detail?.length ? icon('trendAb', { size: 12, cls: 'tip-pfeil' }) : null),
    detail?.length ? el('span', { class: 'tip-mehr' }, ...detail) : null);
  const wrap = el('span', { class: 'has-tip' }, trigger, tip);
  trigger.setAttribute('aria-describedby', id);
  if (typeof tip.showPopover === 'function') {
    tip.popover = 'manual';
    const show = () => showTip(trigger, tip);
    const leave = () => {
      if (floating?.tip === tip && pinned !== wrap && !trigger.matches(':hover, :focus')) hideTip();
    };
    trigger.addEventListener('focus', show);
    trigger.addEventListener('pointerenter', show);
    trigger.addEventListener('blur', leave);
    trigger.addEventListener('pointerleave', leave);
  }
  if (detail?.length && opts.action) {
    let timer = 0;
    const deep = () => { timer = setTimeout(() => wrap.classList.add('is-deep'), 700); };
    const flat = () => { clearTimeout(timer); wrap.classList.remove('is-deep'); };
    trigger.addEventListener('pointerenter', deep);
    trigger.addEventListener('pointerleave', flat);
    trigger.addEventListener('focus', deep);
    trigger.addEventListener('blur', flat);
  } else if (detail?.length) {
    trigger.classList.add('tip-ausklappbar');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      if (pinned === wrap) closePinnedTip();
      else pin(wrap, trigger);
    });
  }
  return wrap;
}

function pin(wrap, trigger) {
  closePinnedTip();
  pinned = wrap;
  wrap.classList.add('is-open');
  const tip = wrap.querySelector('[popover]');
  if (tip) showTip(trigger, tip);
  trigger.setAttribute('aria-expanded', 'true');
}

/** Closes the pinned tip; returns true when one was open (Escape uses this first). */
export function closePinnedTip() {
  if (!pinned && !floating) return false;
  hideTip();
  if (!pinned) return true;
  pinned.classList.remove('is-open');
  pinned.querySelector('[aria-expanded]')?.setAttribute('aria-expanded', 'false');
  pinned = null;
  return true;
}

document.addEventListener('click', (e) => {
  if (pinned && !pinned.contains(e.target)) closePinnedTip();
});
