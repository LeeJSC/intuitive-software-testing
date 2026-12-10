// gr-sequencing: check sequencing constraints (e.g. File ADT: open / write / close) on a client's graph.
// gr-complementary: walk paths with creator (C) / destructor (D) edges and watch the balance; find anomalies.
import * as C from './core.js';
import { reduceOps, opsBalance } from './pathexpr.js';
import { createGraphView } from './render.js';
import { h, safeMount, tryLine, button } from './dom.js';

// ------------------------------------------------------------------ sequencing constraints
function mountSeq(el, config, ctx) {
  const g = C.makeGraph(config);
  if (!Array.isArray(config.constraints) || !config.constraints.length) throw new Error('needs "constraints"');
  const opsAt = (id) => (Array.isArray(g.byId.get(id).ops) ? g.byId.get(id).ops : []);
  const has = (id, op) => !!op && opsAt(id).includes(op);
  el.appendChild(tryLine(config.try || 'click a constraint to search the graph for a path that breaks it. A red path is a possible violation; whether it can really execute is a question for dynamic testing.'));
  const main = h('div', { class: 'w-graphs-main' });
  const view = createGraphView({ nodes: g.nodes, edges: g.edges }, { height: config.height || 300, compact: ctx.inDrawer, showDefUse: false });
  const side = h('div', { class: 'w-graphs-side' });
  main.append(view.el, side);
  el.appendChild(main);
  const list = h('ol', { class: 'w-graphs-olist' });
  const detail = h('div', { class: 'w-graphs-msg', 'aria-live': 'polite' });
  side.append(h('div', { class: 'w-graphs-h' }, 'Constraints'), list, detail);

  const find = (c) => {
    const avoid = (id) => has(id, c.avoid);
    const goal = (id) => has(id, c.to);
    if (c.from === 'START') {
      for (const s0 of g.init) {
        if (goal(s0) && !avoid(s0)) return [s0];
        if (!avoid(s0)) { const p = C.pathAvoiding(g, [s0], goal, avoid); if (p) return p; }
      }
      return null;
    }
    for (const s0 of g.ids.filter((id) => has(id, c.from))) { const p = C.pathAvoiding(g, [s0], goal, avoid); if (p) return p; }
    return null;
  };
  const results = config.constraints.map((c) => ({ c, path: find(c) }));
  let sel = -1;
  function paint() {
    view.clear();
    list.querySelectorAll('li').forEach((li, i) => li.classList.toggle('is-sel', i === sel));
    detail.innerHTML = '';
    if (sel < 0) return;
    const { c, path } = results[sel];
    if (!path) { detail.className = 'w-graphs-msg is-ok'; detail.textContent = 'No path in the graph can break this constraint. Statically safe.'; return; }
    view.highlightPath(path, c.kind === 'should' ? 'warn' : 'bad');
    detail.className = `w-graphs-msg is-${c.kind === 'should' ? 'warn' : 'bad'}`;
    detail.textContent = `Possible ${c.kind === 'should' ? 'warning' : 'fault'}: path ${C.fmtPath(g, path)}. Dynamic test requirement: try to execute this path.`;
  }
  results.forEach((r, i) => {
    const li = h('li', { tabindex: '0', class: r.path ? (r.c.kind === 'should' ? 'is-warn' : 'is-bad') : 'is-ok' },
      h('span', { class: 'w-graphs-mark' }, r.path ? (r.c.kind === 'should' ? '!' : '✗') : '✓'), ' ', r.c.text);
    const pick = () => { sel = sel === i ? -1 : i; paint(); };
    li.addEventListener('click', pick);
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter') pick(); });
    list.appendChild(li);
  });
  paint();
  return {};
}

// ------------------------------------------------------------------ complementary operations
function mountComp(el, config, ctx) {
  const g = C.makeGraph(config);
  const opOf = (a, b) => { const e = g.edgeByKey.get(C.ekey(a, b)); return e && ['C', 'D'].includes(e.op) ? e.op : '1'; };
  el.appendChild(tryLine(config.try || 'click nodes to walk a test path. C edges create (push, open), D edges destroy (pop, close). The meter shows how many things are “open”. Can you make it go below zero, or finish above zero?'));
  const main = h('div', { class: 'w-graphs-main' });
  let cur = [];
  const view = createGraphView({ nodes: g.nodes, edges: g.edges.map((e) => ({ ...e, label: `${e.label ? `${e.label} ` : ''}${e.op || '1'}` })) },
    { height: config.height || 260, compact: ctx.inDrawer, clickable: true, showDefUse: false, onNodeClick: (id) => {
      if (!cur.length) cur = [id];
      else if (g.has(cur[cur.length - 1], id)) cur = [...cur, id];
      else { view.flash(id); return; }
      update();
    } });
  const side = h('div', { class: 'w-graphs-side' });
  main.append(view.el, side);
  el.appendChild(main);
  const line = h('div', { class: 'w-graphs-pathline' });
  const meter = h('div', { class: 'w-graphs-meter', 'aria-live': 'polite' });
  const verdict = h('div', { class: 'w-graphs-msg' });
  const found = h('div', { class: 'w-graphs-explain' });
  side.append(line, h('div', { class: 'w-graphs-toolbar' },
    button('Undo', () => { cur = cur.slice(0, -1); update(); }), button('Clear', () => { cur = []; update(); }, { class: 'is-ghost' }),
    button('Find anomalies', () => {
      const r = C.opAnomalies(g, opOf);
      found.innerHTML = '';
      found.append(h('div', null, h('b', null, 'More destroys than creates: '), r.underflow ? C.fmtPath(g, r.underflow) : 'impossible on this graph'),
        h('div', null, h('b', null, 'Creates left over at the end: '), r.leftover ? C.fmtPath(g, r.leftover) : 'impossible on this graph'));
      if (r.underflow) { cur = r.underflow; update(); }
    }, { class: 'is-ghost' })), meter, verdict, found);

  function update() {
    view.clear();
    if (cur.length) { view.highlightPath(cur, 'on'); view.setNodeClass(cur[cur.length - 1], 'cur'); }
    line.textContent = cur.length ? C.fmtPath(g, cur) : 'Click an initial node to start.';
    const ops = cur.slice(1).map((n, i) => opOf(cur[i], n)).join('');
    const b = opsBalance(ops);
    meter.innerHTML = '';
    meter.append(h('div', { class: 'w-graphs-muted' }, `operations: ${ops || '(none)'}   reduced: ${reduceOps(ops)}`));
    const bars = h('div', { class: 'w-graphs-meterbars' });
    b.trace.forEach((v, i) => bars.appendChild(h('span', { class: v < 0 ? 'is-neg' : '', style: `height:${Math.min(100, 14 + Math.abs(v) * 18)}%`, title: `after ${ops[i]}: ${v}` }, String(v))));
    meter.appendChild(bars);
    const atEnd = cur.length && g.finSet.has(cur[cur.length - 1]);
    verdict.className = `w-graphs-msg ${b.underflow ? 'is-bad' : atEnd && b.leftover ? 'is-warn' : atEnd ? 'is-ok' : ''}`;
    verdict.textContent = b.underflow ? 'A destructor ran with nothing to destroy (e.g. pop on an empty stack, close on a closed file). A test following this path should expose an anomaly.'
      : atEnd && b.leftover ? `Finished with ${b.final} creation(s) never destroyed (e.g. a file left open).` : atEnd ? 'Balanced test path.' : '';
  }
  update();
  return {};
}

export const seqWidget = {
  type: 'gr-sequencing',
  title: 'Sequencing-constraint checker',
  demo: {
    nodes: [{ id: '1', label: '1 open', ops: ['open'], initial: true }, { id: '2', label: '2' }, { id: '3', label: '3 write', ops: ['write'] }, { id: '4', label: '4 close', ops: ['close'] }, { id: '5', label: '5 write', ops: ['write'], final: true }],
    edges: [{ from: '1', to: '2' }, { from: '2', to: '3' }, { from: '3', to: '2' }, { from: '2', to: '4' }, { from: '4', to: '5' }],
    constraints: [
      { text: 'open must come before every write', from: 'START', to: 'write', avoid: 'open', kind: 'must' },
      { text: 'no write after close unless open in between', from: 'close', to: 'write', avoid: 'open', kind: 'must' },
      { text: 'a write should come before every close', from: 'open', to: 'close', avoid: 'write', kind: 'should' },
    ],
  },
  mount: safeMount(mountSeq),
};
export const compWidget = {
  type: 'gr-complementary',
  title: 'Complementary operations (creators vs destructors)',
  demo: {
    nodes: [{ id: 'n0', initial: true }, { id: 'n1' }, { id: 'n2' }, { id: 'n3', final: true }],
    edges: [{ from: 'n0', to: 'n1', label: 'push', op: 'C' }, { from: 'n1', to: 'n2', label: 'pop', op: 'D' }, { from: 'n2', to: 'n1', label: 'loop', op: '1' }, { from: 'n2', to: 'n3', op: '1' }, { from: 'n1', to: 'n3', op: '1' }],
  },
  mount: safeMount(mountComp),
};
