// Concept links, chips, hover cards and module colours.
import { h } from './dom.js';
import { app } from './state.js';
import { mastery, MASTERY_LABEL } from './store.js';
import { href } from './router.js';
import { stripTags } from './util.js';

export function humanize(id) {
  const s = String(id || '').replace(/[-_]+/g, ' ').trim();
  return s ? s[0].toUpperCase() + s.slice(1) : 'Untitled';
}

/** Hue per module, stable by module order. */
export function moduleHue(moduleId) {
  const i = app.model ? app.model.moduleIndex.get(moduleId) ?? 0 : 0;
  return Math.round((i * 137.508 + 170) % 360);
}
export const moduleColor = (moduleId) => `hsl(${moduleHue(moduleId)} 52% 50%)`;

/** Make every a[data-c] inside root a working concept link (or a "coming soon" stub). */
export function decorateLinks(root) {
  const model = app.model;
  for (const a of root.querySelectorAll('a[data-c]')) {
    const id = a.getAttribute('data-c');
    if (model && model.conceptById.has(id)) {
      // prose links only — chips, map nodes, cards keep their own styling
      if (!a.classList.length || a.classList.contains('autolink')) a.classList.add('clink');
      a.classList.remove('clink-missing');
      if (!a.getAttribute('href')) a.setAttribute('href', href('concept', id));
    } else {
      a.classList.add('clink-missing');
      a.removeAttribute('href');
      a.setAttribute('aria-disabled', 'true');
      a.setAttribute('title', 'Coming soon — this refresher has not been written yet');
    }
  }
  for (const a of root.querySelectorAll('a[href^="http"]')) {
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', 'noopener noreferrer');
  }
}

/** A concept chip that opens the peek drawer. */
export function chip(id, { showMastery = true, label } = {}) {
  const c = app.model && app.model.concept(id);
  if (!c) {
    return h('a', { class: 'chip chip-missing clink-missing', 'data-c': id, 'aria-disabled': 'true', title: 'Coming soon' },
      h('span', { class: 'chip-text' }, label || humanize(id)), h('span', { class: 'chip-soon' }, 'soon'));
  }
  const m = mastery(id);
  return h('a', { class: `chip m-${m}`, 'data-c': id, href: href('concept', id), title: `${c.title} — ${MASTERY_LABEL[m]}` },
    showMastery ? h('span', { class: 'mdot', 'aria-hidden': 'true' }) : null,
    h('span', { class: 'chip-text' }, label || c.title),
    showMastery ? h('span', { class: 'sr-only' }, ` (${MASTERY_LABEL[m]})`) : null);
}

export function masteryPill(id) {
  const m = mastery(id);
  return h('span', { class: `mpill m-${m}` }, h('span', { class: 'mdot', 'aria-hidden': 'true' }), MASTERY_LABEL[m]);
}

// ---------------------------------------------------------------- hover cards
let card = null;
let timer = 0;
let hideTimer = 0;
let currentLink = null;

function ensureCard() {
  if (card) return card;
  card = h('div', { class: 'hovercard', role: 'tooltip', id: 'hovercard', hidden: true });
  document.body.append(card);
  return card;
}

function showCard(a) {
  const id = a.getAttribute('data-c');
  const c = app.model && app.model.concept(id);
  const el = ensureCard();
  if (!c) return;
  const mod = app.model.moduleOf(id);
  const m = mastery(id);
  el.innerHTML = '';
  el.append(
    h('div', { class: 'hc-eyebrow' }, h('span', { class: 'hc-swatch', style: { background: moduleColor(c.module) } }), mod ? mod.title : '', c.kind === 'refresher' ? ' · Refresher' : ''),
    h('div', { class: 'hc-title' }, c.title),
    c.hook ? h('div', { class: 'hc-hook' }, stripTags(c.hook)) : null,
    h('div', { class: 'hc-foot' }, h('span', { class: `mpill m-${m}` }, h('span', { class: 'mdot' }), MASTERY_LABEL[m]), h('span', { class: 'hc-hint' }, 'Click to refresh')));
  el.hidden = false;
  el.classList.remove('show');
  const r = a.getBoundingClientRect();
  const w = Math.min(340, window.innerWidth - 16);
  el.style.width = w + 'px';
  const ch = el.offsetHeight;
  let left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
  let top = r.bottom + 8;
  if (top + ch > window.innerHeight - 8) top = Math.max(8, r.top - ch - 8);
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
  a.setAttribute('aria-describedby', 'hovercard');
  requestAnimationFrame(() => el.classList.add('show'));
}

export function hideCard() {
  clearTimeout(timer);
  if (currentLink) currentLink.removeAttribute('aria-describedby');
  currentLink = null;
  if (card) { card.hidden = true; card.classList.remove('show'); }
}

export function initHoverCards() {
  let canHover = true;
  try { canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch { /* ignore */ }
  const schedule = (a, delay) => {
    clearTimeout(timer); clearTimeout(hideTimer);
    if (currentLink === a) return;
    timer = setTimeout(() => { currentLink = a; showCard(a); }, delay);
  };
  document.addEventListener('pointerover', (e) => {
    if (!canHover || e.pointerType === 'touch') return;
    const a = e.target.closest && e.target.closest('a[data-c]');
    if (!a || a.classList.contains('clink-missing') || a.closest('.palette')) return;
    schedule(a, 350);
  });
  document.addEventListener('pointerout', (e) => {
    const a = e.target.closest && e.target.closest('a[data-c]');
    if (!a) return;
    if (e.relatedTarget && a.contains(e.relatedTarget)) return;
    clearTimeout(timer);
    hideTimer = setTimeout(hideCard, 80);
  });
  document.addEventListener('focusin', (e) => {
    const a = e.target.closest && e.target.closest('a[data-c]');
    if (a && !a.classList.contains('clink-missing') && e.target.matches(':focus-visible')) schedule(a, 500);
  });
  document.addEventListener('focusout', () => { clearTimeout(timer); hideCard(); });
  window.addEventListener('scroll', hideCard, { passive: true, capture: true });
  document.addEventListener('pointerdown', hideCard);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideCard(); });
}
