// Friendly not-found page with search suggestions.
import { h, icon } from '../dom.js';
import { icons } from '../icons.js';
import { app } from '../state.js';
import { search } from '../search.js';
import { chip } from '../links.js';

export function notFoundView(main, route, scope, message) {
  document.title = 'Not found · Intuitive Software Testing';
  const guess = String(route.id || route.path || '').split('/').filter(Boolean).pop() || '';
  const q = guess.replace(/[-_]+/g, ' ');
  const hits = q && app.searchIndex ? search(app.searchIndex, q, 6).filter((r) => r.type === 'concept') : [];
  main.append(h('section', { class: 'notfound' },
    h('div', { class: 'nf-mark', 'aria-hidden': 'true' }, '404'),
    h('h1', { tabindex: '-1' }, 'This page took a different path'),
    h('p', { class: 'lede' }, message || 'We could not find that page. It may not have been written yet, or the link changed.'),
    hits.length ? h('div', { class: 'nf-suggest' }, h('p', { class: 'label' }, 'Did you mean'), h('div', { class: 'chips' }, hits.map((r) => chip(r.id)))) : null,
    h('div', { class: 'nf-actions' },
      h('button', { class: 'btn btn-primary', type: 'button', onclick: () => app.openPalette(q) }, icon(icons.search), 'Search'),
      h('a', { class: 'btn', href: '#/' }, 'Back to the learning path'))));
}
