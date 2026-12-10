// #/c/<id> — the lesson page.
import { h, icon, clear } from '../dom.js';
import { icons } from '../icons.js';
import { app } from '../state.js';
import { href } from '../router.js';
import { renderBlocks } from '../blocks.js';
import { finalizeContent } from '../render.js';
import { chip, masteryPill, moduleColor } from '../links.js';
import { markVisited, mastery, setAssessment, getSettings, setSetting, MASTERY_LABEL } from '../store.js';
import { conceptGraph, wireHover } from '../graphview.js';
import { notFoundView } from './notfound.js';

export function lessonView(main, route, scope) {
  const model = app.model;
  const c = model.concept(route.id);
  if (!c) return notFoundView(main, route, scope, `There is no lesson called “${route.id}” (yet).`);
  const mod = model.moduleOf(c.id);
  const pos = mod ? mod.concepts.indexOf(c.id) : -1;
  markVisited(c.id);
  document.title = `${c.title} · Intuitive Software Testing`;

  const queue = [];
  const article = h('article', { class: 'lesson', 'data-explain': '' });

  // breadcrumb
  article.append(h('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' },
    h('a', { href: '#/' }, 'Home'), h('span', { class: 'sep', 'aria-hidden': 'true' }, '/'),
    mod ? h('a', { href: href('module', mod.id) }, mod.title) : h('span', null, 'Unsorted'),
    pos >= 0 ? h('span', { class: 'crumb-pos' }, `${pos + 1} of ${mod.concepts.length}`) : null));

  // header
  const head = h('header', { class: 'lesson-head' });
  head.append(
    h('div', { class: 'eyebrow lesson-eyebrow' }, h('span', { class: 'swatch', style: { background: moduleColor(c.module) } }),
      c.kind === 'refresher' ? 'Toolkit refresher' : (mod ? mod.title : 'Lesson')),
    h('h1', { class: 'lesson-title', tabindex: '-1' }, c.title),
    c.hook ? h('p', { class: 'lede', html: c.hook }) : null);
  const meta = h('div', { class: 'lesson-meta' });
  if (c.bookRef) meta.append(h('span', { class: 'badge badge-book', title: 'Where this lives in Ammann & Offutt' }, icon(icons.book), `Book ${c.bookRef}`));
  const pillSlot = h('span', null, masteryPill(c.id));
  meta.append(pillSlot,
    h('a', { class: 'badge badge-link', href: href('map', null, { c: c.id }), title: 'See this concept on the knowledge map' }, icon(icons.map), 'On the map'));
  head.append(meta);
  if (c.prereqs.length) {
    head.append(h('div', { class: 'prereqs' },
      h('span', { class: 'label' }, 'Builds on'),
      h('div', { class: 'chips' }, c.prereqs.map((p) => chip(p))),
      h('span', { class: 'muted small prereq-hint' }, 'Click any to refresh it without leaving.')));
  }
  article.append(head);

  // mini-map
  const deps = model.dependents.get(c.id) || [];
  if (c.prereqs.length || deps.length) article.append(miniMap(c, deps));

  // body
  const body = h('div', { class: 'lesson-body' });
  body.append(...renderBlocks(c.body, { concept: c, inDrawer: false, scope, queue, keyPrefix: '' }));
  if (!c.body.length) body.append(h('p', { class: 'muted' }, 'This lesson has no content yet.'));
  article.append(body);

  // takeaways
  if (c.takeaways.length) {
    const ul = h('ul', { 'data-al': '' });
    for (const t of c.takeaways) ul.append(h('li', { html: String(t) }));
    article.append(h('section', { class: 'takeaways', 'aria-labelledby': 'tk-h' }, h('h2', { id: 'tk-h' }, icon(icons.key), 'Takeaways'), ul));
  }

  // self-assessment
  article.append(assessment(c.id, pillSlot));

  // related
  if (c.related.length) {
    article.append(h('section', { class: 'related' }, h('h2', null, 'Related ideas'), h('div', { class: 'chips' }, c.related.map((r) => chip(r)))));
  }

  // pager
  article.append(pager(c));
  main.append(article);
  finalizeContent(article, { selfId: c.id, queue });

  // keyboard [ / ] for prev/next
  const { prev, next } = model.neighbors(c.id);
  scope.on(document, 'keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable], .widget')) return;
    if (document.documentElement.classList.contains('drawer-open') || document.documentElement.classList.contains('palette-open')) return;
    if (e.key === '[' && prev) { e.preventDefault(); app.navigate(href('concept', prev)); }
    if (e.key === ']' && next) { e.preventDefault(); app.navigate(href('concept', next)); }
  });
}

function assessment(id, pillSlot) {
  const wrap = h('section', { class: 'assess', 'aria-labelledby': 'as-h' });
  const row = h('div', { class: 'assess-row', role: 'group', 'aria-labelledby': 'as-h' });
  const note = h('p', { class: 'muted small assess-note', 'aria-live': 'polite' });
  const opts = [
    ['new', 'New to me', 'I need another pass.'],
    ['shaky', 'Shaky', 'I follow, but could not explain it yet.'],
    ['got', 'Got it', 'I could teach this to a friend.'],
  ];
  const draw = () => {
    clear(row);
    const m = mastery(id);
    for (const [val, label, sub] of opts) {
      row.append(h('button', {
        type: 'button', class: `assess-opt m-${val}${m === val ? ' on' : ''}`, 'aria-pressed': String(m === val),
        onclick: () => {
          const nextVal = m === val ? null : val;
          setAssessment(id, nextVal);
          note.textContent = nextVal ? `Saved: “${MASTERY_LABEL[nextVal]}”.${nextVal === 'shaky' ? ' It will show up in your review list.' : ''}` : 'Cleared.';
          draw();
          clear(pillSlot); pillSlot.append(masteryPill(id));
        },
      }, h('span', { class: 'mdot', 'aria-hidden': 'true' }), h('span', { class: 'assess-label' }, label), h('span', { class: 'assess-sub' }, sub)));
    }
  };
  draw();
  wrap.append(h('h2', { id: 'as-h' }, 'How does this feel now?'), row, note);
  return wrap;
}

function pager(c) {
  const model = app.model;
  const { prev, next } = model.neighbors(c.id);
  const card = (id, dir) => {
    if (!id) return h('span', { class: 'pager-spacer' });
    const k = model.concept(id);
    const otherModule = k.module !== c.module ? model.module(k.module) : null;
    return h('a', { class: `pager-card ${dir}`, href: href('concept', id), rel: dir },
      h('span', { class: 'pager-dir' }, dir === 'prev' ? [icon(icons.back), ' Previous'] : ['Next ', icon(icons.next)],
        h('kbd', { class: 'pager-key' }, dir === 'prev' ? '[' : ']')),
      otherModule ? h('span', { class: 'pager-mod' }, `${dir === 'next' ? 'Next module' : 'Previous module'}: ${otherModule.title}`) : null,
      h('span', { class: 'pager-title' }, k.title));
  };
  return h('nav', { class: 'pager', 'aria-label': 'Lesson navigation' }, card(prev, 'prev'), card(next, 'next'));
}

function miniMap(c, deps) {
  const model = app.model;
  const ids = new Set([c.id]);
  for (const p of c.prereqs) if (model.concept(p)) {
    ids.add(p);
    for (const pp of model.concept(p).prereqs) if (model.concept(pp) && ids.size < 14) ids.add(pp);
  }
  for (const d of deps.slice(0, 8)) ids.add(d);
  const details = h('details', { class: 'minimap' });
  if (getSettings().minimap) details.open = true;
  details.addEventListener('toggle', () => setSetting('minimap', details.open));
  const box = h('div', { class: 'minimap-canvas' });
  let built = false;
  const build = () => {
    if (built) return;
    built = true;
    const g = conceptGraph({ ids: [...ids], focusId: c.id, compact: true });
    g.svg.style.maxWidth = '100%';
    g.svg.style.height = 'auto';
    wireHover(g.svg, g.edgeEls, g.nodeEls);
    box.append(g.svg);
  };
  details.addEventListener('toggle', () => { if (details.open) build(); });
  if (details.open) build();
  details.append(
    h('summary', null, icon(icons.target), h('span', null, 'Where this fits'),
      h('span', { class: 'muted small' }, ` ${c.prereqs.length} before · ${deps.length} after`)),
    box,
    h('p', { class: 'minimap-legend muted small' }, 'Left: what this builds on. Right: what builds on it. Click a node to refresh it.'));
  return details;
}
