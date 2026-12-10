// #/toolkit — the refresher shelf.
import { h, icon } from '../dom.js';
import { icons } from '../icons.js';
import { app } from '../state.js';
import { href } from '../router.js';
import { moduleColor } from '../links.js';
import { mastery } from '../store.js';

export function toolkitView(main) {
  const model = app.model;
  document.title = 'Toolkit · Intuitive Software Testing';
  const page = h('section', { class: 'toolkit-page' },
    h('header', { class: 'page-head' },
      h('p', { class: 'eyebrow' }, 'Refresher shelf'),
      h('h1', { tabindex: '-1' }, 'The toolkit'),
      h('p', { class: 'lede' }, 'The background the book quietly assumes: sets, logic, graphs, grammars, Java. Click a card for a two-minute refresher in the side drawer, or open the full page.')));
  if (!model.toolkitModules.length) page.append(h('p', { class: 'muted' }, 'No toolkit refreshers are loaded yet.'));
  for (const m of model.toolkitModules) {
    page.append(h('section', { class: 'tk-group', style: { '--mc': moduleColor(m.id) } },
      h('h2', null, h('span', { class: 'swatch' }), m.title),
      m.blurb ? h('p', { class: 'muted', html: m.blurb }) : null,
      h('div', { class: 'card-grid' }, m.concepts.map((id) => {
        const c = model.concept(id);
        return h('div', { class: `tk-card m-${mastery(id)}` },
          h('h3', null, h('a', { 'data-c': id, href: href('concept', id), class: 'stretched' }, c.title)),
          c.hook ? h('p', { html: c.hook }) : null,
          h('div', { class: 'tk-foot' }, h('span', { class: 'mdot', 'aria-hidden': 'true' }),
            h('a', { class: 'tk-full', href: href('concept', id) }, 'Full page', icon(icons.chevronRight))));
      }))));
  }
  main.append(page);
}
