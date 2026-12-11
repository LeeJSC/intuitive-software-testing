// #/ — orientation, continue, the learning path journey, toolkit shelf.
import { h, icon } from '../dom.js';
import { icons } from '../icons.js';
import { app } from '../state.js';
import { href } from '../router.js';
import { getProgress, mastery, MASTERY_LABEL } from '../store.js';
import { chip, moduleColor } from '../links.js';
import { stats, progressBar, firstUnfinished, timeOf, sideTripPill, plusOptional } from './common.js';
import { conceptMinutes, fmtMinutes } from '../timing.js';
import { plural } from '../util.js';

export function homeView(main) {
  const model = app.model;
  document.title = 'Intuitive Software Testing';
  const page = h('div', { class: 'home' });

  // hero + orientation
  page.append(h('section', { class: 'hero' },
    h('p', { class: 'eyebrow' }, 'A hands-on companion to Ammann & Offutt’s ', h('i', null, 'Introduction to Software Testing')),
    h('h1', { tabindex: '-1' }, 'Understand testing by ', h('em', null, 'feel'), ' first — then make it precise.'),
    h('ul', { class: 'howto' },
      h('li', null, h('span', { class: 'howto-ico' }, icon(icons.intuition)),
        h('div', null, h('strong', null, 'Intuition first'), h('span', null, 'Each lesson opens with a picture, a story and something to try. The exact definition, in the book’s words, comes after.'))),
      h('li', null, h('span', { class: 'howto-ico' }, icon(icons.sparkle)),
        h('div', null, h('strong', null, 'Refresh anything, in place'), h('span', null, 'Hover or click any ', h('span', { class: 'demo-link' }, 'underlined term'), ' to open a short refresher beside the page — you never lose your spot.'))),
      h('li', null, h('span', { class: 'howto-ico' }, icon(icons.search)),
        h('div', null, h('strong', null, 'Search from anywhere'), h('span', null,
          h('span', { class: 'only-hover' }, 'Press ', h('kbd', null, '/'), ' or ', h('kbd', null, 'Ctrl'), '+', h('kbd', null, 'K'), '. Select a word or phrase in a lesson and hit ', h('em', null, 'Look up'), ' to open its refresher. Press ', h('kbd', null, '?'), ' for all shortcuts.'),
          h('span', { class: 'only-touch' }, 'Tap the search icon at the top. Select a word or phrase in a lesson and tap ', h('em', null, 'Look up'), ' to open its refresher.')))))));

  if (!model.concepts.length) {
    page.append(h('section', { class: 'empty-state' }, h('h2', null, 'Content is on its way'), h('p', null, 'No lessons are loaded yet. Open ', h('a', { href: '?fixtures' }, 'the demo fixtures'), ' to try the app.')));
    main.append(page);
    return;
  }

  // continue / start
  const last = getProgress().last;
  const lastC = last && model.concept(last.id);
  const startId = model.pathSeq[0] || model.concepts[0].id;
  const target = lastC ? lastC : model.concept(startId);
  const tMod = model.moduleOf(target.id);
  const nextUp = lastC ? model.neighbors(lastC.id).next : null;
  const firstTool = model.toolkitSeq[0];
  const firstMod = model.mainModules[0];
  const firstModTime = firstMod ? timeOf(firstMod.concepts) : null;
  page.append(h('section', { class: 'continue', 'aria-label': lastC ? 'Continue where you left off' : 'Start here' },
    h('div', { class: 'continue-main' },
      h('p', { class: 'eyebrow' }, lastC ? 'Continue where you left off' : 'Start here'),
      h('h2', null, h('a', { href: href('concept', target.id) }, target.title)),
      h('p', { class: 'muted' }, tMod && tMod.optional ? [sideTripPill(), ' '] : null, tMod ? tMod.title : '', ' · ', fmtMinutes(conceptMinutes(target)), ' · ', MASTERY_LABEL[mastery(target.id)]),
      target.hook ? h('p', { class: 'continue-hook', html: target.hook }) : null,
      !lastC ? h('p', { class: 'small muted start-plan' },
        'Lessons take about 3–8 minutes each, so a 30–45 minute sitting covers 5–8 of them.',
        firstMod && firstModTime ? ` The first stop, ${firstMod.title}, is ${firstModTime.totalText} in all.` : '') : null),
    h('div', { class: 'continue-actions' },
      h('a', { class: 'btn btn-primary', href: href('concept', target.id) }, lastC ? 'Resume' : 'Begin', icon(icons.next)),
      nextUp ? h('a', { class: 'btn btn-ghost', href: href('concept', nextUp) }, 'Next: ', model.concept(nextUp).title) : null,
      !lastC && firstTool ? h('a', { class: 'btn btn-ghost', href: '#/toolkit', title: 'Two-minute refreshers on sets, logic, graphs, grammars and Java' }, 'Rusty on maths or Java? Warm up in the toolkit') : null)));

  // the path
  const pathIds = model.pathSeq;
  const all = stats(pathIds);
  const journey = h('ol', { class: 'journey' });
  const sideCard = (m) => {
    const st = stats(m.concepts);
    const tm = timeOf(m.concepts);
    const done = st.total && st.got === st.total;
    const started = st.visited > 0;
    return h('div', { class: `side-trip${done ? ' done' : started ? ' started' : ''}`, style: { '--mc': moduleColor(m.id) } },
      h('div', { class: 'stop-head' },
        h('div', { class: 'side-trip-title' }, sideTripPill(),
          h('h3', null, h('a', { href: href('module', m.id) }, m.title))),
        h('span', { class: 'stop-count muted small' }, `${st.visited}/${st.total} visited`, st.got ? ` · ${st.got} got it` : '',
          ` · ${st.visited && tm.left > 0 ? `${tm.leftText} left` : st.visited ? 'all opened' : `+${tm.totalText.replace(/^~/, '')} optional`}`)),
      m.blurb ? h('p', { class: 'stop-blurb', html: m.blurb }) : null,
      progressBar(st),
      h('details', { class: 'stop-concepts' },
        h('summary', null, plural(m.concepts.length, 'concept')),
        h('ol', { class: 'concept-list' }, m.concepts.map((id) => {
          const c = model.concept(id);
          return h('li', { class: `m-${mastery(id)}` }, h('span', { class: 'mdot', 'aria-hidden': 'true' }), h('a', { href: href('concept', id) }, c.title));
        }))),
      m.concepts.length ? h('a', { class: 'stop-go', href: href('concept', firstUnfinished(m.concepts) || m.concepts[0]) }, started ? 'Continue the side trip' : 'Take the side trip', icon(icons.chevronRight)) : null);
  };
  model.mainModules.forEach((m, k) => {
    const st = stats(m.concepts);
    const tm = timeOf(m.concepts);
    const done = st.total && st.got === st.total;
    const started = st.visited > 0;
    const li = h('li', { class: `stop${done ? ' done' : started ? ' started' : ''}`, style: { '--mc': moduleColor(m.id) } },
      h('div', { class: 'stop-marker', 'aria-hidden': 'true' }, done ? icon(icons.check) : String(k + 1)),
      h('div', { class: 'stop-card' },
        h('div', { class: 'stop-head' },
          h('h3', null, h('a', { href: href('module', m.id) }, m.title)),
          h('span', { class: 'stop-count muted small' }, `${st.visited}/${st.total} visited`, st.got ? ` · ${st.got} got it` : '',
            ` · ${st.visited && tm.left > 0 ? `${tm.leftText} left` : st.visited ? 'all opened' : tm.totalText}`)),
        m.blurb ? h('p', { class: 'stop-blurb', html: m.blurb }) : null,
        progressBar(st),
        h('details', { class: 'stop-concepts' },
          h('summary', null, plural(m.concepts.length, 'concept')),
          h('ol', { class: 'concept-list' }, m.concepts.map((id) => {
            const c = model.concept(id);
            return h('li', { class: `m-${mastery(id)}` }, h('span', { class: 'mdot', 'aria-hidden': 'true' }), h('a', { href: href('concept', id) }, c.title));
          }))),
        h('a', { class: 'stop-go', href: href('concept', firstUnfinished(m.concepts) || m.concepts[0] || '') }, started ? 'Continue' : 'Start', icon(icons.chevronRight))));
    if (!m.concepts.length) li.querySelector('.stop-go').remove();
    const trips = model.sideTripsOf(m.id);
    if (trips.length) li.append(h('div', { class: 'side-trips', role: 'group', 'aria-label': `Optional side trips after ${m.title}` }, trips.map(sideCard)));
    journey.append(li);
  });
  const hostless = model.sideModules.filter((m) => !model.hostOf(m.id));
  page.append(h('section', { class: 'path', 'aria-labelledby': 'path-h' },
    h('div', { class: 'section-head' },
      h('h2', { id: 'path-h' }, 'The learning path'),
      h('p', { class: 'muted' }, 'Ordered by intuition, not by chapter: input spaces first, then graphs, logic and syntax, then practice.'),
      h('div', { class: 'overall' }, progressBar(all), h('span', { class: 'small muted' }, `${all.visited} of ${all.total} visited · ${all.got} got it · `,
        (() => { const t = timeOf(pathIds); return !all.visited ? `${t.totalText} on the path, at your own pace` : t.left > 0 ? `${t.leftText} left of ${t.totalText} on the path` : `all opened (${t.totalText} on the path)`; })(),
        plusOptional(model.sideSeq)))),
    journey,
    hostless.length ? h('div', { class: 'side-trips', role: 'group', 'aria-label': 'Optional side trips' }, hostless.map(sideCard)) : null));

  // toolkit shelf
  if (model.toolkitModules.length) {
    page.append(h('section', { class: 'shelf', 'aria-labelledby': 'shelf-h' },
      h('div', { class: 'section-head' },
        h('h2', { id: 'shelf-h' }, icon(icons.toolkit), 'Toolkit shelf'),
        h('p', { class: 'muted' }, 'Rusty on sets, logic, graphs, grammars or Java? Two-minute refreshers — they open beside whatever you are reading.')),
      h('div', { class: 'shelf-grid' }, model.toolkitModules.map((m) => h('div', { class: 'shelf-card', style: { '--mc': moduleColor(m.id) } },
        h('h3', null, h('a', { href: href('module', m.id) }, m.title)),
        h('div', { class: 'chips' }, m.concepts.map((id) => chip(id)))))),
      h('a', { class: 'btn btn-ghost', href: '#/toolkit' }, 'Open the whole toolkit', icon(icons.next))));
  }

  page.append(h('footer', { class: 'home-foot muted small' },
    'An original study companion to Ammann & Offutt, ', h('i', null, 'Introduction to Software Testing'),
    ' (Cambridge University Press). Explanations, examples and exercises here are written from scratch; the book itself is not reproduced. ',
    h('a', { href: '#/map' }, 'Knowledge map'), ' · ', h('a', { href: '#/index' }, 'A–Z index'), ' · ', h('a', { href: '#/progress' }, 'Progress')));
  main.append(page);
}
