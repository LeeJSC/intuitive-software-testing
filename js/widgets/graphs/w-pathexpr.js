// gr-path-expression: step through node elimination to a path expression, then count paths with it.
import * as PE from './pathexpr.js';
import { layeredLayout } from './layout.js';
import { createGraphView } from './render.js';
import { h, safeMount, tryLine, button } from './dom.js';

function fmtNum(x) { return x === Infinity ? '∞' : Number.isFinite(x) ? String(x) : '—'; }

function mountPE(el, config, ctx) {
  const r = PE.reduceGraph(config);
  const ids = config.nodes.map((n) => String(n.id));
  const lay = layeredLayout(ids, config.edges.map((e) => ({ from: String(e.from), to: String(e.to) })), [r.start]);
  const pos = new Map(ids.map((id) => { const p = lay.pos.get(id); return [id, { x: p.x, y: 0.1 + 0.8 * p.y }]; }));
  pos.set('__S', { x: 0.5, y: 0 }); pos.set('__T', { x: 0.5, y: 1 });
  let k = 0;
  let bound = Number.isFinite(config.defaultBound) ? config.defaultBound : 2;
  let conservative = config.conservative !== false;

  el.appendChild(tryLine(config.try || 'press <b>Next</b> to apply the reduction rules one at a time. The edge labels grow into a path expression; at the end, use it to count paths.'));
  const head = h('div', { class: 'w-graphs-h', 'aria-live': 'polite' });
  const text = h('p', { class: 'w-graphs-explain' });
  const stage = h('div', { class: 'w-graphs-stage' });
  const back = button('◀ Back', () => { if (k > 0) { k--; show(); } });
  const next = button('Next ▶', () => { if (k < r.steps.length - 1) { k++; show(); } });
  const counter = h('span', { class: 'w-graphs-muted' });
  el.append(h('div', { class: 'w-graphs-toolbar' }, back, next, button('Restart', () => { k = 0; show(); }, { class: 'is-ghost' }), counter), head, text, stage);
  const out = h('div', { class: 'w-graphs-summary' });
  el.appendChild(out);
  let view = null;

  function show() {
    const st = r.steps[k];
    back.disabled = k === 0; next.disabled = k === r.steps.length - 1;
    counter.textContent = ` step ${k + 1} of ${r.steps.length}`;
    head.textContent = st.title; text.textContent = st.text;
    if (view) view.destroy();
    const spec = { nodes: st.nodes.map((n) => ({ ...n, ...pos.get(n.id) })), edges: st.edges.map((e) => ({ from: e.from, to: e.to, label: e.label })) };
    view = createGraphView(spec, { height: config.height || 240, compact: ctx.inDrawer, showDefUse: false });
    (st.focus || []).forEach((id) => view.setNodeClass(id, 'hl'));
    stage.innerHTML = ''; stage.appendChild(view.el);
    renderOut();
  }
  function renderOut() {
    out.innerHTML = '';
    if (k !== r.steps.length - 1) return;
    const unbounded = JSON.stringify(r.result).includes('"max":null') || /\*/.test(r.text);
    const w = config.weights || {};
    const bIn = h('input', { type: 'number', min: '0', max: '20', value: String(bound), class: 'w-graphs-input w-graphs-num', 'aria-label': 'iterations for unbounded loops', onchange: (e) => { bound = Math.max(0, Math.min(20, Number(e.target.value) || 0)); renderOut(); } });
    const cons = h('input', { type: 'checkbox', checked: conservative, onchange: (e) => { conservative = e.target.checked; renderOut(); } });
    out.append(
      h('div', null, h('b', null, 'Path expression: '), h('span', { class: 'w-graphs-expr', html: PE.toHTML(r.result) })),
      r.expandedText !== r.text ? h('div', null, h('b', null, 'Distributed (sum of path products): '), h('span', { class: 'w-graphs-expr', html: PE.toHTML(r.expanded) })) : null,
      unbounded ? h('div', { class: 'w-graphs-toolbar' }, h('label', { class: 'w-graphs-lbl' }, 'Treat each unbounded loop (*) as at most ', bIn, ' iterations')) : null,
      h('table', { class: 'w-graphs-table' }, h('tbody', null,
        h('tr', null, h('th', null, 'Maximum number of paths'), h('td', null, fmtNum(PE.countPaths(r.result, w, bound))), h('td', { class: 'w-graphs-muted' }, 'A+B → W_A+W_B, AB → W_A·W_B, Aⁿ → Σ W_A^i')),
        h('tr', null, h('th', null, 'Length of the longest path'), h('td', null, fmtNum(PE.maxLength(r.result, w, bound))), h('td', { class: 'w-graphs-muted' }, 'A+B → max, AB → W_A+W_B, Aⁿ → n·W_A')),
        h('tr', null, h('th', null, 'Fewest paths that reach every edge'), h('td', null, fmtNum(PE.minPaths(r.result, w, conservative))), h('td', { class: 'w-graphs-muted' }, 'A+B → W_A+W_B, AB → max(W_A,W_B), Aⁿ → W_A or 1')))),
      h('label', { class: 'w-graphs-lbl' }, cons, ' conservative loops (one test per way through the loop body)'),
      h('p', { class: 'w-graphs-muted' }, 'These are upper bounds: some counted paths may be infeasible.'));
  }
  show();
  return { destroy() { if (view) view.destroy(); } };
}

export default {
  type: 'gr-path-expression',
  title: 'Path expressions: reduce a graph, then count',
  demo: {
    nodes: ['n0', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6'].map((id, i) => ({ id, initial: i === 0, final: i === 6 })),
    edges: [['n0', 'n1', 'a'], ['n1', 'n2', 'b'], ['n1', 'n2', 'c'], ['n2', 'n3', 'd'], ['n3', 'n3', 'e'], ['n3', 'n4', 'f'], ['n4', 'n2', 'g'], ['n4', 'n5', 'h'], ['n5', 'n6', 'i']].map(([from, to, label]) => ({ from, to, label })),
  },
  mount: safeMount(mountPE),
};
