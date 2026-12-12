// Search / command palette (/ or Ctrl/Cmd+K) and the "Look up" selection button.
import { h, clear, icon, trapFocus } from './dom.js';
import { icons } from './icons.js';
import { app } from './state.js';
import { href } from './router.js';
import { search, buildLookup, lookUp, moduleSub } from './search.js';
import { getProgress, mastery } from './store.js';
import { moduleColor } from './links.js';
import { escapeHtml, norm } from './util.js';
import { openReport } from './report.js';

export const PAGES = [
  { id: 'home', title: 'Home — learning path', href: '#/', hook: 'Orientation, continue where you left off, the main path.', aliases: ['start', 'path'] },
  { id: 'toolkit', title: 'Toolkit shelf', href: '#/toolkit', hook: 'Quick refreshers: logic, graphs, languages, code.', aliases: ['refreshers'] },
  { id: 'map', title: 'Knowledge map', href: '#/map', hook: 'The prerequisite graph of every concept.', aliases: ['graph', 'dag'] },
  { id: 'index', title: 'A–Z index', href: '#/index', hook: 'Every concept alphabetically, with its one-line hook.', aliases: ['glossary', 'a z'] },
  { id: 'progress', title: 'Your progress', href: '#/progress', hook: 'Per-module progress, shaky concepts, export/import.', aliases: ['stats', 'review'] },
];

let root; let input; let list; let untrap; let restoreTo;
let results = [];
let active = 0;
let open = false;

export const isPaletteOpen = () => open;

function build() {
  if (root) return;
  input = h('input', {
    class: 'palette-input', type: 'search', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'palette-list',
    'aria-autocomplete': 'list', autocomplete: 'off', spellcheck: 'false', placeholder: 'Search concepts, acronyms (CACC, PPC), modules…',
    'aria-label': 'Search',
  });
  list = h('ul', { class: 'palette-list', id: 'palette-list', role: 'listbox', 'aria-label': 'Results' });
  const panel = h('div', { class: 'palette', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Search' },
    h('div', { class: 'palette-row' }, icon(icons.search), input, h('kbd', { class: 'palette-esc' }, 'Esc')),
    list,
    h('div', { class: 'palette-foot' },
      h('span', null, h('kbd', null, '↑'), h('kbd', null, '↓'), ' move'),
      h('span', null, h('kbd', null, 'Enter'), ' peek'),
      h('span', null, h('kbd', null, 'Shift'), '+', h('kbd', null, 'Enter'), ' open lesson')));
  root = h('div', { class: 'palette-root', hidden: true }, h('div', { class: 'palette-scrim', onclick: () => closePalette() }), panel);
  input.addEventListener('input', () => { active = 0; update(); });
  input.addEventListener('keydown', onKey);
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePalette(); } });
  untrap = null;
  root._panel = panel;
  document.body.append(root);
}

export function openPalette(q = '') {
  build();
  if (!open) {
    restoreTo = document.activeElement;
    open = true;
    root.hidden = false;
    untrap = trapFocus(root._panel);
    document.documentElement.classList.add('palette-open');
  }
  input.value = q;
  active = 0;
  update();
  input.focus();
  input.select();
}

export function closePalette({ restoreFocus = true } = {}) {
  if (!open) return;
  open = false;
  root.hidden = true;
  if (untrap) { untrap(); untrap = null; }
  document.documentElement.classList.remove('palette-open');
  if (restoreFocus && restoreTo && document.contains(restoreTo)) { try { restoreTo.focus({ preventScroll: true }); } catch { /* ignore */ } }
  restoreTo = null;
}

function recent() {
  const p = getProgress();
  return Object.entries(p.visited).sort((a, b) => b[1] - a[1]).map(([id]) => app.model.concept(id)).filter(Boolean).slice(0, 6)
    .map((c) => ({ type: 'concept', id: c.id, title: c.title, hook: c.hook, kind: c.kind, moduleTitle: moduleSub(app.model.moduleOf(c.id)), recent: true }));
}

function update() {
  const q = input.value;
  if (!app.searchIndex) { results = []; draw(q); return; }
  results = q.trim() ? search(app.searchIndex, q, 14) : [...recent(), ...PAGES.map((p) => ({ type: 'page', ...p, moduleTitle: 'Page' }))];
  if (active >= results.length) active = 0;
  draw(q);
}

function mark(title, q) {
  const t = escapeHtml(title);
  const nq = norm(q);
  if (!nq) return t;
  const i = title.toLowerCase().indexOf(nq);
  if (i < 0) return t;
  return escapeHtml(title.slice(0, i)) + '<mark>' + escapeHtml(title.slice(i, i + nq.length)) + '</mark>' + escapeHtml(title.slice(i + nq.length));
}

function draw(q) {
  clear(list);
  if (!results.length) {
    list.append(h('li', { class: 'palette-empty', role: 'presentation' }, q.trim() ? `No matches for “${q.trim()}”. Try a shorter word or an acronym.` : 'Start typing…'));
    input.removeAttribute('aria-activedescendant');
    return;
  }
  let lastGroup = null;
  results.forEach((r, k) => {
    const group = !q.trim() ? (r.recent ? 'Recently visited' : 'Pages') : null;
    if (group && group !== lastGroup) { list.append(h('li', { class: 'palette-group', role: 'presentation' }, group)); lastGroup = group; }
    const optId = `pal-opt-${k}`;
    const isConcept = r.type === 'concept';
    const li = h('li', {
      class: `palette-item${k === active ? ' active' : ''}`, id: optId, role: 'option', 'aria-selected': String(k === active),
      onclick: (e) => { if (!e.target.closest('.palette-open-btn')) choose(k, false); },
      onmousemove: () => { if (active !== k) { active = k; highlight(); } },
    },
    h('span', { class: `palette-kind kind-${r.type}`, style: isConcept ? { '--sw': moduleColor(app.model.concept(r.id)?.module) } : null },
      isConcept ? h('span', { class: `mdot m-${mastery(r.id)}` }) : icon(r.type === 'module' ? icons.path : icons.next)),
    h('span', { class: 'palette-main' },
      h('span', { class: 'palette-title', html: mark(r.title, q) }),
      h('span', { class: 'palette-sub' }, r.type === 'module' ? `Module · ${r.moduleTitle}` : r.moduleTitle),
      r.hook ? h('span', { class: 'palette-hook', html: escapeHtml(stripHook(r.hook)) }) : null),
    isConcept ? h('button', { class: 'palette-open-btn', type: 'button', tabindex: '-1', title: 'Open full lesson (Shift+Enter)', onclick: () => choose(k, true) }, 'Lesson', icon(icons.next)) : null);
    list.append(li);
  });
  highlight();
}

const stripHook = (s) => String(s || '').replace(/<[^>]*>/g, '');

function highlight() {
  const items = list.querySelectorAll('.palette-item');
  items.forEach((li, k) => { li.classList.toggle('active', k === active); li.setAttribute('aria-selected', String(k === active)); });
  const cur = items[active];
  if (cur) { input.setAttribute('aria-activedescendant', cur.id); cur.scrollIntoView({ block: 'nearest' }); }
}

function onKey(e) {
  if (e.key === 'ArrowDown') { e.preventDefault(); if (results.length) { active = (active + 1) % results.length; highlight(); } }
  else if (e.key === 'ArrowUp') { e.preventDefault(); if (results.length) { active = (active - 1 + results.length) % results.length; highlight(); } }
  else if (e.key === 'Enter') { e.preventDefault(); if (results[active]) choose(active, e.shiftKey || e.metaKey || e.ctrlKey); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePalette(); }
}

function choose(k, full) {
  const r = results[k];
  if (!r) return;
  closePalette({ restoreFocus: r.type === 'concept' && !full });
  if (r.type === 'concept') {
    if (full) { app.closePeek({ restoreFocus: false }); app.navigate(href('concept', r.id)); }
    else app.peek(r.id, { push: false });
  } else if (r.type === 'module') {
    app.closePeek({ restoreFocus: false }); app.navigate(href('module', r.id));
  } else {
    app.closePeek({ restoreFocus: false }); app.navigate(r.href);
  }
}

// ---------------------------------------------------------------- Look up a selection
// Select a word, phrase or sentence in a lesson or refresher and press "Look up": the best
// matching concept (title, alias or hook; plural/case-insensitive) opens in the peek drawer with
// the other matches listed above it. Only when nothing matches does it fall back to the palette.
let explainBtn = null;
let reportSelBtn = null;
let reportSel = null; // { conceptId, block } when the selection is inside a lesson body
let explainText = '';
let lookupTable = null;
const MAX_SELECTION = 300;

export function lookupSelection(text) {
  if (!lookupTable && app.model) lookupTable = buildLookup(app.model);
  return lookupTable ? lookUp(lookupTable, text, 6) : [];
}

export function initExplain() {
  explainBtn = h('button', { class: 'explain-btn', type: 'button', hidden: true, 'aria-label': 'Look up the selected text', title: 'Open the refresher for the selected term' }, icon(icons.search), 'Look up');
  explainBtn.addEventListener('mousedown', (e) => e.preventDefault()); // keep the selection
  explainBtn.addEventListener('click', () => {
    const text = explainText;
    hideExplain();
    const sel = window.getSelection();
    const inDrawer = !!(sel && sel.anchorNode && sel.anchorNode.parentElement && sel.anchorNode.parentElement.closest('.drawer'));
    const from = sel && sel.anchorNode && sel.anchorNode.parentElement && sel.anchorNode.parentElement.closest('[tabindex], a, button, p, li, section');
    if (sel) sel.removeAllRanges();
    const hits = lookupSelection(text);
    if (hits.length) {
      app.peek(hits[0].id, { push: inDrawer, from, lookup: { query: text, alts: hits.slice(1).map((r) => r.id) } });
    } else {
      if (inDrawer) app.closePeek({ restoreFocus: false });
      openPalette(text.length > 60 ? text.slice(0, 60) : text);
    }
  });
  reportSelBtn = h('button', { class: 'explain-btn explain-report', type: 'button', hidden: true, 'aria-label': 'Report a problem with the selected text', title: 'Report a problem with this text' }, icon(icons.flag), 'Report');
  reportSelBtn.addEventListener('mousedown', (e) => e.preventDefault());
  reportSelBtn.addEventListener('click', () => {
    const r = reportSel; const text = explainText;
    hideExplain();
    if (r) openReport({ conceptId: r.conceptId, block: r.block, quote: text });
  });
  document.body.append(explainBtn, reportSelBtn);
  let coarse = false;
  try { coarse = window.matchMedia('(pointer: coarse)').matches; } catch { /* ignore */ }
  const check = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) { hideExplain(); return; }
    const text = sel.toString().replace(/\s+/g, ' ').trim();
    const node = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
    const zone = node && node.closest('[data-explain]');
    if (!zone || node.closest('input,textarea,select,pre,svg,[contenteditable]') || text.length < 2 || text.length > MAX_SELECTION) { hideExplain(); return; }
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    if (!rect || (!rect.width && !rect.height)) { hideExplain(); return; }
    explainText = text;
    explainBtn.hidden = false;
    const bw = explainBtn.offsetWidth || 90;
    const bh = explainBtn.offsetHeight || 34;
    const left = Math.min(window.innerWidth - bw - 8, Math.max(8, rect.left + rect.width / 2 - bw / 2));
    // Above the selection with a gap (so it never covers the selected words); on touch screens the
    // OS selection menu sits above, so go below the selection handles instead.
    const above = rect.top - bh - 10;
    const below = rect.bottom + (coarse ? 30 : 10);
    const top = !coarse && above > 56 ? above : Math.min(window.innerHeight - bh - 8, below);
    explainBtn.style.left = `${left}px`;
    explainBtn.style.top = `${top}px`;
    // In a lesson body, offer "Report" right next to "Look up" (quote prefilled).
    const lesson = !node.closest('.drawer') && node.closest('.lesson') && app.route && app.route.name === 'concept';
    if (lesson) {
      const blk = node.closest('[data-bi]');
      reportSel = { conceptId: app.route.id, block: blk && blk.parentElement && blk.parentElement.classList.contains('lesson-body') ? Number(blk.dataset.bi) : null };
      reportSelBtn.hidden = false;
      const rw = reportSelBtn.offsetWidth || 80;
      const l2 = Math.min(window.innerWidth - rw - 8, left + bw + 6);
      explainBtn.style.left = `${Math.max(8, Math.min(left, l2 - bw - 6))}px`;
      reportSelBtn.style.left = `${l2}px`;
      reportSelBtn.style.top = `${top}px`;
    } else { reportSel = null; reportSelBtn.hidden = true; }
  };
  let t = 0;
  document.addEventListener('selectionchange', () => { clearTimeout(t); t = setTimeout(check, 180); });
  window.addEventListener('scroll', () => { if (!explainBtn.hidden) check(); }, { passive: true, capture: true });
}

export function hideExplain() { if (explainBtn) explainBtn.hidden = true; if (reportSelBtn) reportSelBtn.hidden = true; }
