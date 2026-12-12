// The peek drawer: the refresher system. A right-hand drawer (a full-screen
// sheet on small screens) with a back-stack of concepts.
import { h, clear, icon, Scope, trapFocus, reducedMotion } from './dom.js';
import { icons } from './icons.js';
import { app } from './state.js';
import { href } from './router.js';
import { renderBlocks } from './blocks.js';
import { finalizeContent } from './render.js';
import { chip, humanize, moduleColor } from './links.js';
import { mastery, setAssessment, MASTERY_LABEL } from './store.js';
import { hideCard } from './links.js';
import { openReport } from './report.js';

let root; let panel; let body; let trail; let backBtn; let foot; let titleId = 'drawer-title';
let stack = [];
let scope = null;
let restoreTo = null;
let untrap = null;
let closeTimer = 0;
let opened = false;
let lookupInfo = null; // { forId, query, alts } from "Look up"

export function isPeekOpen() { return opened; }

function build() {
  if (root) return;
  backBtn = h('button', { class: 'icon-btn drawer-back', type: 'button', 'aria-label': 'Back to previous refresher', onclick: () => back() }, icon(icons.back));
  trail = h('nav', { class: 'drawer-trail', 'aria-label': 'Refresher trail' });
  const closeBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close refresher (Esc)', title: 'Close (Esc)', onclick: () => closePeek() }, icon(icons.close));
  body = h('div', { class: 'drawer-body', 'data-explain': '' });
  foot = h('footer', { class: 'drawer-foot' });
  panel = h('aside', { class: 'drawer', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, tabindex: '-1' },
    h('header', { class: 'drawer-head' }, backBtn, trail, closeBtn),
    body, foot);
  const scrim = h('div', { class: 'drawer-scrim', onclick: () => closePeek() });
  root = h('div', { class: 'drawer-root', hidden: true }, scrim, panel);
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); e.stopPropagation(); closePeek(); }
    if (e.key === 'Backspace' && e.altKey) { e.preventDefault(); back(); }
  });
  document.body.append(root);
}

export function openPeek(id, { push = false, from = null, lookup = null } = {}) {
  build();
  hideCard();
  id = String(id);
  lookupInfo = lookup ? { forId: id, query: String(lookup.query || ''), alts: (lookup.alts || []).filter((a) => a !== id) } : null;
  const wasOpen = isPeekOpen();
  if (!wasOpen) {
    stack = [id];
    opened = true;
    // Return focus to the link that opened the drawer (touch browsers do not focus links on tap).
    restoreTo = from && from.isConnected ? from : document.activeElement;
    clearTimeout(closeTimer);
    root.hidden = false;
    document.documentElement.classList.add('drawer-open');
    const shell = document.getElementById('shell');
    if (shell) shell.inert = true;
    untrap = trapFocus(panel);
    requestAnimationFrame(() => root.classList.add('open'));
  } else if (push) {
    const at = stack.indexOf(id);
    if (at >= 0) stack = stack.slice(0, at + 1);
    else stack.push(id);
    if (stack.length > 15) stack = stack.slice(-15);
  } else {
    stack = [id];
  }
  draw();
}

function back() {
  if (stack.length > 1) { stack.pop(); draw(); }
}

export function closePeek({ restoreFocus = true } = {}) {
  if (!isPeekOpen()) return;
  opened = false;
  if (scope) { scope.dispose(); scope = null; }
  if (untrap) { untrap(); untrap = null; }
  root.classList.remove('open');
  document.documentElement.classList.remove('drawer-open');
  const shell = document.getElementById('shell');
  if (shell) shell.inert = false;
  const finish = () => { root.hidden = true; clear(body); stack = []; };
  if (reducedMotion()) finish(); else closeTimer = setTimeout(finish, 220);
  if (restoreFocus && restoreTo && document.contains(restoreTo)) {
    try { restoreTo.focus({ preventScroll: true }); } catch { /* ignore */ }
  }
  restoreTo = null;
}

/** Re-render the drawer (after settings change). */
export function refreshPeek() { if (isPeekOpen()) draw(); }

function draw() {
  if (scope) scope.dispose();
  scope = new Scope();
  const id = stack[stack.length - 1];
  const c = app.model && app.model.concept(id);

  // trail
  backBtn.hidden = stack.length < 2;
  clear(trail);
  stack.forEach((sid, k) => {
    const sc = app.model && app.model.concept(sid);
    const label = sc ? sc.title : humanize(sid);
    if (k > 0) trail.append(h('span', { class: 'sep', 'aria-hidden': 'true' }, '›'));
    if (k === stack.length - 1) trail.append(h('span', { class: 'crumb current', 'aria-current': 'true' }, label));
    else trail.append(h('button', { class: 'crumb', type: 'button', onclick: () => { stack = stack.slice(0, k + 1); draw(); } }, label));
  });

  clear(body);
  clear(foot);
  body.scrollTop = 0;
  if (!c) {
    body.append(h('div', { class: 'drawer-missing' },
      h('div', { class: 'eyebrow' }, 'Coming soon'),
      h('h2', { id: titleId }, humanize(id)),
      h('p', null, 'This refresher has not been written yet. Try searching for a related term.'),
      h('button', { class: 'btn', type: 'button', onclick: () => { closePeek(); app.openPalette(humanize(id)); } }, icon(icons.search), 'Search instead')));
    focusTitle();
    return;
  }
  const mod = app.model.moduleOf(id);
  const queue = [];
  const content = h('article', { class: 'peek' });
  if (lookupInfo && lookupInfo.forId === id) {
    const q = lookupInfo.query.length > 70 ? `${lookupInfo.query.slice(0, 70)}…` : lookupInfo.query;
    content.append(h('div', { class: 'peek-lookup' },
      h('p', { class: 'small muted' }, 'Looked up “', h('span', null, q), '”', lookupInfo.alts.length ? '. Also matches:' : '.'),
      lookupInfo.alts.length ? h('div', { class: 'chips' }, lookupInfo.alts.map((a) => chip(a))) : null,
      h('button', { class: 'btn btn-link btn-sm', type: 'button', onclick: () => { const qq = lookupInfo.query; closePeek({ restoreFocus: false }); app.openPalette(qq.slice(0, 60)); } }, icon(icons.search), 'Search instead')));
  }
  content.append(
    h('div', { class: 'peek-eyebrow' },
      h('span', { class: 'swatch', style: { background: moduleColor(c.module) } }),
      mod ? mod.title : '',
      c.kind === 'refresher' ? h('span', { class: 'pill' }, 'Refresher') : null),
    h('h2', { class: 'peek-title', id: titleId, tabindex: '-1' }, c.title),
    c.hook ? h('p', { class: 'peek-hook', html: c.hook }) : null);
  const meta = h('div', { class: 'peek-meta' });
  if (c.bookRef) meta.append(h('span', { class: 'badge badge-book', title: 'Where this lives in the book' }, icon(icons.book), `Book ${c.bookRef}`));
  meta.append(assessMini(id));
  content.append(meta);
  if (c.prereqs.length) {
    content.append(h('div', { class: 'peek-prereqs' }, h('span', { class: 'label' }, 'Builds on'), ...c.prereqs.map((p) => chip(p))));
  }
  const rc = { concept: c, inDrawer: true, scope, queue };
  const blocksWrap = h('div', { class: 'peek-blocks' });
  if (c.peek) {
    blocksWrap.append(...renderBlocks(c.peek, { ...rc, keyPrefix: 'p' }));
  } else {
    blocksWrap.append(...renderBlocks(c.body.slice(0, 2), { ...rc, keyPrefix: '' }));
  }
  content.append(blocksWrap);
  if (c.takeaways.length) {
    const ul = h('ul', { 'data-al': '' });
    for (const t of c.takeaways) ul.append(h('li', { html: String(t) }));
    content.append(h('section', { class: 'peek-takeaways' }, h('div', { class: 'eyebrow' }, 'Remember'), ul));
  }
  body.append(content);
  finalizeContent(body, { selfId: id, queue });

  const onLesson = app.route && app.route.name === 'concept' && app.route.id === id;
  foot.append(
    onLesson
      ? h('button', { class: 'btn btn-primary', type: 'button', onclick: () => closePeek() }, 'Back to this lesson')
      : h('a', { class: 'btn btn-primary', href: href('concept', id), onclick: (e) => { e.preventDefault(); closePeek({ restoreFocus: false }); app.navigate(href('concept', id)); } }, 'Open full lesson', icon(icons.next)),
    h('button', { class: 'btn btn-ghost btn-sm drawer-report', type: 'button', title: 'Report a problem with this refresher', onclick: () => openReport({ conceptId: id, block: c.peek ? 'peek' : null }) }, icon(icons.flag), 'Report'),
    h('span', { class: 'drawer-keys muted small' }, h('kbd', null, 'Esc'), ' close', stack.length > 1 ? [' · ', h('kbd', null, 'Alt'), '+', h('kbd', null, '⌫'), ' back'] : null));
  focusTitle();
}

function focusTitle() {
  requestAnimationFrame(() => {
    const t = document.getElementById(titleId);
    if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
  });
}

function assessMini(id) {
  const wrap = h('div', { class: 'assess-mini', role: 'group', 'aria-label': 'How well do you know this?' });
  const draw = () => {
    clear(wrap);
    const m = mastery(id);
    for (const [val, label] of [['new', 'New'], ['shaky', 'Shaky'], ['got', 'Got it']]) {
      wrap.append(h('button', {
        type: 'button', class: `seg m-${val}${m === val ? ' on' : ''}`, 'aria-pressed': String(m === val), title: `Mark as “${MASTERY_LABEL[val]}”`,
        onclick: () => { setAssessment(id, m === val ? null : val); draw(); },
      }, label));
    }
  };
  draw();
  return wrap;
}
