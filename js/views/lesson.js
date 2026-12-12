// #/c/<id> — the lesson page.
import { h, icon, clear } from '../dom.js';
import { icons } from '../icons.js';
import { app } from '../state.js';
import { href } from '../router.js';
import { renderBlocks } from '../blocks.js';
import { finalizeContent } from '../render.js';
import { chip, masteryPill, moduleColor } from '../links.js';
import { markVisited, markLast, mastery, setAssessment, getSettings, setSetting, MASTERY_LABEL } from '../store.js';
import { conceptMinutes, fmtMinutes } from '../timing.js';
import { timeOf, sideTripPill } from './common.js';
import { conceptGraph, wireHover } from '../graphview.js';
import { notFoundView } from './notfound.js';
import { openReport, attachBlockFlags } from '../report.js';

export function lessonView(main, route, scope) {
  const model = app.model;
  const c = model.concept(route.id);
  if (!c) return notFoundView(main, route, scope, `There is no lesson called “${route.id}” (yet).`);
  const mod = model.moduleOf(c.id);
  const pos = mod ? mod.concepts.indexOf(c.id) : -1;
  markLast(c.id);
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
  if (mod && mod.optional) meta.append(h('a', { class: 'badge badge-side', href: href('module', mod.id), title: 'Not a stop on the main learning path: take it any time, or skip it for now.' }, 'Optional side trip'));
  const mins = conceptMinutes(c);
  const modLeft = mod && mod.part === 'path' ? timeOf(mod.concepts.filter((id) => id !== c.id)) : null;
  meta.append(h('span', {
    class: 'badge badge-time',
    title: `Estimated time for reading plus the hands-on parts.${modLeft && modLeft.left > 0 ? ` After this, about ${modLeft.leftText.replace('~', '')} of unvisited lessons remain in this module.` : ''}`,
  }, icon(icons.clock), fmtMinutes(mins)));
  if (c.bookRef) meta.append(h('span', { class: 'badge badge-book', title: 'Where this lives in Ammann & Offutt' }, icon(icons.book), `Book ${c.bookRef}`));
  const pillSlot = h('span', null, masteryPill(c.id));
  meta.append(pillSlot,
    h('a', { class: 'badge badge-link', href: href('map', null, { c: c.id }), title: 'See this concept on the knowledge map' }, icon(icons.map), 'On the map'));
  head.append(meta);
  if (c.prereqs.length) head.append(prereqRow(c));
  article.append(head);

  // mini-map
  const deps = model.dependents.get(c.id) || [];
  if (c.prereqs.length || deps.length) article.append(miniMap(c, deps));

  // body
  const body = h('div', { class: 'lesson-body' });
  body.append(...renderBlocks(c.body, { concept: c, inDrawer: false, scope, queue, keyPrefix: '' }));
  if (!c.body.length) body.append(h('p', { class: 'muted' }, 'This lesson has no content yet.'));
  attachBlockFlags(body, c.id, scope);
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

  article.append(h('p', { class: 'report-row' }, h('button', { class: 'btn btn-link btn-sm', type: 'button', onclick: () => openReport({ conceptId: c.id }) }, icon(icons.flag), 'Report a problem with this lesson'),
    h('span', { class: 'muted small' }, ' · no sign-in needed')));

  // pager
  article.append(...pager(c));
  main.append(article);
  finalizeContent(article, { selfId: c.id, queue });

  // Count the lesson as visited only once the learner engages: any interaction
  // in the lesson, reaching the takeaways, or a minute on the page (F-ux-03).
  if (mastery(c.id) === 'unseen') {
    let done = false;
    const visit = () => {
      if (done) return;
      done = true;
      markVisited(c.id);
      if (mastery(c.id) === 'seen') { clear(pillSlot); pillSlot.append(masteryPill(c.id)); }
    };
    const onAct = (e) => { if (!e.target.closest || !e.target.closest('.crumbs, .pager')) visit(); };
    scope.on(article, 'pointerdown', onAct);
    scope.on(article, 'keydown', onAct);
    scope.on(article, 'input', onAct);
    const timer = setTimeout(visit, 60000);
    scope.add(() => clearTimeout(timer));
    const end = article.querySelector('.takeaways, .assess');
    if (end && typeof IntersectionObserver === 'function') {
      const io = new IntersectionObserver((ents) => { if (ents.some((en) => en.isIntersecting)) visit(); });
      io.observe(end);
      scope.add(() => io.disconnect());
    }
  }

  // keyboard [ / ] for prev/next
  const { prev, next } = model.neighbors(c.id);
  scope.on(document, 'keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable], .widget')) return;
    if (['drawer-open', 'palette-open', 'modal-open'].some((k) => document.documentElement.classList.contains(k))) return;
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
    const fromSide = otherModule && model.module(c.module)?.optional;
    const modLabel = fromSide ? (dir === 'next' ? 'Back on the main path' : 'Back to the main path') : dir === 'next' ? 'Next module' : 'Previous module';
    return h('a', { class: `pager-card ${dir}`, href: href('concept', id), rel: dir },
      h('span', { class: 'pager-dir' }, dir === 'prev' ? [icon(icons.back), ' Previous'] : ['Next ', icon(icons.next)],
        h('kbd', { class: 'pager-key' }, dir === 'prev' ? '[' : ']')),
      otherModule ? h('span', { class: 'pager-mod' }, `${modLabel}: ${otherModule.title}`) : null,
      h('span', { class: 'pager-title' }, k.title));
  };
  const nav = h('nav', { class: 'pager', 'aria-label': 'Lesson navigation' }, card(prev, 'prev'), card(next, 'next'));
  // Last lesson of a main module with side trips: offer them without putting them on the chain (SPEC v1.2).
  const mod = model.module(c.module);
  const trips = mod && !mod.optional && mod.part === 'path' && mod.concepts[mod.concepts.length - 1] === c.id ? model.sideTripsOf(mod.id) : [];
  if (!trips.length) return [nav];
  return [nav, ...trips.map((t) => h('p', { class: 'side-note' }, sideTripPill(), ' Before you move on, or any time later: ',
    h('a', { href: href('module', t.id) }, t.title), ` (${t.concepts.length} ${t.concepts.length === 1 ? 'lesson' : 'lessons'}, +${timeOf(t.concepts).totalText.replace(/^~/, '')} optional).`))];
}

/** Direct prereqs as chips, plus not-yet-started prereqs of those (depth 2) behind a toggle (F-ux-08). */
function prereqRow(c) {
  const model = app.model;
  const direct = c.prereqs.filter((p) => model.concept(p));
  const seen = new Set([c.id, ...direct]);
  const deeper = [];
  for (const p of direct) for (const pp of model.concept(p).prereqs) {
    if (!seen.has(pp) && model.concept(pp)) { seen.add(pp); if (mastery(pp) === 'unseen') deeper.push(pp); }
  }
  const more = deeper.length ? h('div', { class: 'chips prereq-more', hidden: true }, deeper.map((p) => chip(p))) : null;
  const toggle = deeper.length ? h('button', {
    class: 'btn btn-link btn-sm prereq-toggle', type: 'button', 'aria-expanded': 'false',
    onclick: () => { more.hidden = !more.hidden; toggle.setAttribute('aria-expanded', String(!more.hidden)); toggle.textContent = more.hidden ? `+${deeper.length} earlier` : 'Fewer'; },
  }, `+${deeper.length} earlier`) : null;
  if (toggle) toggle.title = 'Ideas these build on that you have not opened yet';
  return h('div', { class: 'prereqs' },
    h('span', { class: 'label' }, 'Builds on'),
    h('div', { class: 'chips' }, direct.map((p) => chip(p)), toggle),
    more,
    h('span', { class: 'muted small prereq-hint' }, 'Open any to refresh it without leaving.'));
}

const narrow = () => typeof matchMedia === 'function' && matchMedia('(max-width: 600px)').matches;

function miniMap(c, deps) {
  const model = app.model;
  const ids = new Set([c.id]);
  for (const p of c.prereqs) if (model.concept(p)) {
    ids.add(p);
    for (const pp of model.concept(p).prereqs) if (model.concept(pp) && ids.size < 14) ids.add(pp);
  }
  for (const d of deps.slice(0, 8)) ids.add(d);
  const details = h('details', { class: 'minimap' });
  // Collapsed by default so the hook and first idea fill the first screen (F-ux-02).
  if (getSettings().fitsOpen && !narrow()) details.open = true;
  details.addEventListener('toggle', () => { if (!narrow()) setSetting('fitsOpen', details.open); });
  const box = h('div', { class: 'minimap-canvas' });
  let built = false;
  const build = () => {
    if (built) return;
    built = true;
    if (narrow()) {
      // Phones: a readable list instead of a tiny graph.
      const before = c.prereqs.filter((p) => model.concept(p));
      box.classList.add('minimap-list');
      if (before.length) box.append(h('p', { class: 'label' }, 'Before this'), h('div', { class: 'chips' }, before.map((p) => chip(p))));
      if (deps.length) box.append(h('p', { class: 'label' }, 'Builds on this'), h('div', { class: 'chips' }, deps.slice(0, 8).map((d) => chip(d))));
      return;
    }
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
    box);
  if (!narrow()) details.append(h('p', { class: 'minimap-legend muted small' }, 'Left: what this builds on. Right: what builds on it. Click a node to refresh it.'));
  return details;
}
