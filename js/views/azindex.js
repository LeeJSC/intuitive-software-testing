// #/index — A–Z concept index with hooks and an instant filter.
import { h, clear } from '../dom.js';
import { app } from '../state.js';
import { href } from '../router.js';
import { norm, stripTags } from '../util.js';
import { moduleColor } from '../links.js';
import { mastery } from '../store.js';
import { finalizeContent } from '../render.js';

export function indexView(main, route, scope) {
  const model = app.model;
  document.title = 'A–Z index · Intuitive Software Testing';
  const sorted = [...model.concepts].sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
  const letterOf = (t) => { const ch = (t.trim()[0] || '#').toUpperCase(); return /[A-Z]/.test(ch) ? ch : '#'; };
  const input = h('input', { class: 'filter-input', type: 'search', placeholder: 'Filter by title, alias or hook…', 'aria-label': 'Filter concepts', value: route.params.q || '' });
  const bar = h('nav', { class: 'az-bar', 'aria-label': 'Jump to letter' });
  const listEl = h('div', { class: 'az-list' });
  const count = h('p', { class: 'muted small', 'aria-live': 'polite' });

  const draw = () => {
    const q = norm(input.value);
    const toks = q ? q.split(' ') : [];
    const hits = sorted.filter((c) => {
      if (!toks.length) return true;
      const hay = norm([c.title, ...c.aliases, stripTags(c.hook)].join(' '));
      return toks.every((t) => hay.includes(t));
    });
    clear(listEl); clear(bar);
    const groups = new Map();
    for (const c of hits) { const L = letterOf(c.title); if (!groups.has(L)) groups.set(L, []); groups.get(L).push(c); }
    for (const L of '#ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      if (L === '#' && !groups.has('#')) continue;
      bar.append(groups.has(L)
        ? h('a', { href: `#az-${L}`, onclick: (e) => { e.preventDefault(); document.getElementById(`az-${L}`)?.scrollIntoView({ block: 'start' }); } }, L)
        : h('span', { class: 'off', 'aria-hidden': 'true' }, L));
    }
    for (const [L, cs] of groups) {
      listEl.append(h('section', { class: 'az-group', id: `az-${L}` },
        h('h2', { class: 'az-letter' }, L),
        h('dl', null, cs.flatMap((c) => [
          h('dt', null,
            h('span', { class: `mdot m-${mastery(c.id)}`, 'aria-hidden': 'true' }),
            h('a', { 'data-c': c.id, href: href('concept', c.id) }, c.title),
            c.aliases.length ? h('span', { class: 'az-aliases' }, c.aliases.slice(0, 4).join(' · ')) : null,
            h('a', { class: 'az-mod', href: href('module', c.module), style: { '--mc': moduleColor(c.module) } }, model.module(c.module)?.title || '')),
          h('dd', { html: c.hook || '' }),
        ]))));
    }
    if (!hits.length) listEl.append(h('p', { class: 'muted' }, 'Nothing matches that filter.'));
    count.textContent = `${hits.length} of ${sorted.length} concepts`;
    finalizeContent(listEl);
  };
  let t = 0;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(draw, 60); });
  scope.add(() => clearTimeout(t));
  main.append(h('section', { class: 'index-page' },
    h('header', { class: 'page-head' },
      h('p', { class: 'eyebrow' }, 'Look it up'),
      h('h1', { tabindex: '-1' }, 'A–Z index'),
      h('p', { class: 'lede' }, 'Every concept with its one-line hook. Click a name for a quick refresher.'),
      h('div', { class: 'filter-row' }, input, count)),
    bar, listEl));
  draw();
}
