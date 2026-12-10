// gr-subsumption: the book's subsumption diagram; pick two criteria → proof sketch or a live counterexample.
import * as C from './core.js';
import { SUB_CRITERIA, SUB_EDGES, subsumes, subsumptionChain, findCounterexample } from './subsume.js';
import { createGraphView } from './render.js';
import { h, safeMount, tryLine, select, peekLink } from './dom.js';

const POS = {
  CPC: [0.6, 0], PPC: [0.6, 0.2], ADUPC: [0.1, 0.42], EPC: [0.55, 0.42], CRTC: [0.92, 0.42],
  AUC: [0.1, 0.63], EC: [0.55, 0.63], SRTC: [0.92, 0.63], ADC: [0.1, 0.84], NC: [0.55, 1],
};

function mountSub(el, config, ctx) {
  let a = SUB_CRITERIA.includes(config.a) ? config.a : 'EC';
  let b = SUB_CRITERIA.includes(config.b) ? config.b : 'PPC';
  let picking = 'a';
  el.appendChild(tryLine(config.try || 'click a criterion, then a second one (or use the menus). An arrow A → B means “A subsumes B”. For pairs without a chain of arrows the widget hunts for a counterexample graph and test set.'));
  const main = h('div', { class: 'w-graphs-main' });
  const spec = {
    nodes: SUB_CRITERIA.map((c) => ({ id: c, label: c, x: POS[c][0], y: POS[c][1], note: C.CRITERIA[c].name })),
    edges: SUB_EDGES.map(([from, to]) => ({ from, to })),
  };
  const view = createGraphView(spec, { height: config.height || 330, compact: ctx.inDrawer, clickable: true, showDefUse: false, onNodeClick: (id) => { if (picking === 'a') { a = id; picking = 'b'; } else { b = id; picking = 'a'; } sync(); } });
  const side = h('div', { class: 'w-graphs-side' });
  main.append(view.el, side);
  el.appendChild(main);
  const pickers = h('div', { class: 'w-graphs-toolbar' });
  const verdict = h('div', { class: 'w-graphs-verdict', 'aria-live': 'polite' });
  side.append(pickers, verdict);
  const ceBox = h('div', { class: 'w-graphs-ce' });
  el.appendChild(ceBox);
  const cache = new Map();
  let ceView = null;

  function sync() {
    pickers.innerHTML = '';
    const opts = SUB_CRITERIA.map((c) => ({ value: c, label: `${c} — ${C.CRITERIA[c].name}` }));
    pickers.append(h('label', { class: 'w-graphs-lbl' }, 'Does ', select(opts, a, (x) => { a = x; sync(); }, 'stronger criterion')),
      h('label', { class: 'w-graphs-lbl' }, ' subsume ', select(opts, b, (x) => { b = x; sync(); }, 'weaker criterion')), '?');
    view.clear();
    view.setNodeClass(a, 'on'); view.setNodeClass(b, 'hl');
    verdict.innerHTML = ''; ceBox.innerHTML = '';
    if (ceView) { ceView.destroy(); ceView = null; }
    if (a === b) { verdict.append('A criterion trivially subsumes itself. Pick two different ones.'); return; }
    if (subsumes(a, b)) {
      const chain = subsumptionChain(a, b);
      chain.forEach(([x, y]) => { view.setEdgeClass(x, y, 'ok'); view.setNodeClass(x, 'ok'); view.setNodeClass(y, 'ok'); });
      verdict.append(h('div', { class: 'w-graphs-badge is-ok' }, `Yes: ${a} subsumes ${b}`),
        h('p', null, 'Any test set that satisfies ', peekLink(ctx, C.CRITERIA[a].concept, a), ' is guaranteed to satisfy ', peekLink(ctx, C.CRITERIA[b].concept, b), '. Why, link by link:'),
        h('ol', { class: 'w-graphs-ol' }, chain.map(([x, y, why]) => h('li', null, h('b', null, `${x} → ${y}: `), why))));
      if (subsumes(b, a)) verdict.append(h('p', null, 'They subsume each other.'));
      return;
    }
    verdict.append(h('div', { class: 'w-graphs-badge is-bad' }, `No: ${a} does not subsume ${b}`), h('p', { class: 'w-graphs-muted' }, 'No chain of arrows leads from the first to the second. Here is a concrete counterexample:'));
    const key = `${a}>${b}`;
    if (!cache.has(key)) cache.set(key, findCounterexample(a, b));
    const ce = cache.get(key);
    if (!ce) { verdict.append(h('p', null, 'No counterexample in the built-in graph library (see the lesson).')); return; }
    const g = C.makeGraph(ce.graph);
    const fp = (p) => C.fmtPath(g, p);
    ceView = createGraphView({ nodes: g.nodes, edges: g.edges }, { height: 220, compact: ctx.inDrawer });
    ce.missed.alts.forEach((p) => ceView.highlightPath(p, 'bad'));
    const testsList = h('div', { class: 'w-graphs-chips' }, ce.tests.map((t, i) => {
      const chip = h('span', { class: 'w-graphs-chip', tabindex: '0' }, `t${i + 1}: ${fp(t)}`);
      chip.addEventListener('mouseenter', () => { ceView.clear(); ceView.highlightPath(t, 'ok'); });
      chip.addEventListener('mouseleave', () => { ceView.clear(); ce.missed.alts.forEach((p) => ceView.highlightPath(p, 'bad')); });
      return chip;
    }));
    const isDF = C.DATAFLOW.has(a) || C.DATAFLOW.has(b);
    ceBox.append(h('div', { class: 'w-graphs-h' }, `Counterexample: ${ce.graph.name}`),
      h('div', { class: 'w-graphs-main' }, ceView.el, h('div', { class: 'w-graphs-side' },
        h('p', null, h('b', null, 'T = '), `${ce.tests.length} test path${ce.tests.length > 1 ? 's' : ''} (hover):`), testsList,
        h('p', null, `T meets all ${ce.aTRs.length} ${a} requirement${ce.aTRs.length === 1 ? '' : 's'}${ce.aTRs.length ? '' : ' (there are none on this graph)'}, but misses this ${b} requirement (red): `, h('code', null, ce.missed.label),
          ce.missed.alts.length > 1 ? ` (none of its ${ce.missed.alts.length} du-paths is toured)` : '', '.'),
        isDF ? h('p', { class: 'w-graphs-muted' }, 'Node/edge annotations: d = defs, u = uses. Tours of du-paths must be def-clear.') : null)));
  }
  sync();
  return { destroy() { if (ceView) ceView.destroy(); } };
}

export default {
  type: 'gr-subsumption',
  title: 'Subsumption explorer with counterexamples',
  demo: { a: 'AUC', b: 'EPC' },
  mount: safeMount(mountSub),
};
