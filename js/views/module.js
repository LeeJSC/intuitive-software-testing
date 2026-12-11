// #/m/<id> — module overview.
import { h, icon } from '../dom.js';
import { icons } from '../icons.js';
import { app } from '../state.js';
import { href } from '../router.js';
import { masteryPill, moduleColor } from '../links.js';
import { stats, progressBar, firstUnfinished, timeOf, sideTripPill } from './common.js';
import { conceptMinutes, fmtMinutes } from '../timing.js';
import { notFoundView } from './notfound.js';

export function moduleView(main, route, scope) {
  const model = app.model;
  const m = model.module(route.id);
  if (!m) return notFoundView(main, route, scope, `There is no module called “${route.id}”.`);
  document.title = `${m.title} · Intuitive Software Testing`;
  // Main modules are numbered stops; optional side trips are not counted (SPEC v1.2).
  const list = m.part === 'toolkit' ? model.toolkitModules : model.mainModules;
  const i = list.indexOf(m);
  const { prev, next } = model.moduleNeighbors(m.id);
  const host = m.optional ? model.hostOf(m.id) : null;
  const trips = m.optional || m.part === 'toolkit' ? [] : model.sideTripsOf(m.id);
  const st = stats(m.concepts);
  const go = firstUnfinished(m.concepts);
  const tm = timeOf(m.concepts);

  main.append(h('section', { class: 'module-page', style: { '--mc': moduleColor(m.id) } },
    h('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' }, h('a', { href: '#/' }, 'Home'), h('span', { class: 'sep' }, '/'),
      m.part === 'toolkit' ? h('a', { href: '#/toolkit' }, 'Toolkit') : h('span', null, 'Learning path')),
    h('header', { class: 'module-head' },
      m.optional
        ? h('p', { class: 'eyebrow eyebrow-side' }, sideTripPill(), host ? ` off “${host.title}” · not a stop on the main path` : ' · not a stop on the main path')
        : h('p', { class: 'eyebrow' }, m.part === 'toolkit' ? 'Toolkit' : `Stop ${i + 1} of ${list.length} on the learning path`),
      h('h1', { tabindex: '-1' }, m.title),
      m.blurb ? h('p', { class: 'lede', html: m.blurb }) : null,
      h('p', { class: 'module-time' }, icon(icons.clock), ` ${st.total} ${st.total === 1 ? 'lesson' : 'lessons'} · ${tm.totalText} in all`,
        m.optional ? ' · optional, not counted in the path total' : '',
        st.visited && tm.left > 0 ? ` · ${tm.leftText} left in this module` : '', st.visited && tm.left === 0 ? ' · all opened' : ''),
      h('div', { class: 'module-progress' }, progressBar(st), h('span', { class: 'small muted' }, `${st.visited} of ${st.total} visited · ${st.got} got it · ${st.shaky} shaky`)),
      go ? h('a', { class: 'btn btn-primary', href: href('concept', go) }, st.visited ? 'Continue' : m.optional ? 'Start the side trip' : 'Start this module', icon(icons.next)) : null,
      trips.map((t) => h('p', { class: 'side-note' }, sideTripPill(), ' ', h('a', { href: href('module', t.id) }, t.title),
        ` · ${t.concepts.length} ${t.concepts.length === 1 ? 'lesson' : 'lessons'} · +${timeOf(t.concepts).totalText.replace(/^~/, '')} optional. Take it any time; the main path goes straight on.`))),
    h('ol', { class: 'module-concepts' }, m.concepts.map((id, k) => {
      const c = model.concept(id);
      return h('li', { class: 'mc-item' },
        h('span', { class: 'mc-num' }, String(k + 1)),
        h('div', { class: 'mc-main' },
          h('h2', { class: 'mc-title' }, h('a', { href: href('concept', id) }, c.title)),
          c.hook ? h('p', { class: 'mc-hook', html: c.hook }) : null,
          h('div', { class: 'mc-meta' }, masteryPill(id), h('span', { class: 'badge badge-time' }, icon(icons.clock), fmtMinutes(conceptMinutes(c))), c.bookRef ? h('span', { class: 'badge badge-book' }, icon(icons.book), `Book ${c.bookRef}`) : null,
            h('a', { class: 'btn btn-link btn-sm', 'data-c': id, href: href('concept', id) }, 'Quick peek'))));
    })),
    h('nav', { class: 'pager' },
      prev ? h('a', { class: 'pager-card prev', href: href('module', prev.id) }, h('span', { class: 'pager-dir' }, icon(icons.back), m.optional ? ' Side trip from' : ' Previous module'), h('span', { class: 'pager-title' }, prev.title)) : h('span', { class: 'pager-spacer' }),
      next ? h('a', { class: 'pager-card next', href: href('module', next.id) }, h('span', { class: 'pager-dir' }, m.optional ? 'Back on the path ' : 'Next module ', icon(icons.next)), h('span', { class: 'pager-title' }, next.title)) : h('span', { class: 'pager-spacer' }))));
}
