import { h, clear, frame, btn, drawGraph, defineWidget } from './util.js';
import { subsumed } from './core.js';

const PRESETS = {
  jellybeans: {
    nodes: [
      { id: 'interaction', label: 'Interaction', x: 0.5, y: 0, note: 'Taste every flavor together with some <i>other</i> flavor from the same block (Fruits / Nuts).' },
      { id: 'flavor', label: 'Flavor', x: 0.5, y: 0.45, note: 'Taste one bean of each of the 6 flavors.' },
      { id: 'color', label: 'Color', x: 0.2, y: 1, note: 'Taste one bean of each of the 4 colors. Every flavor has one color, so a flavor-adequate test set is automatically color-adequate (many-to-one mapping).' },
      { id: 'startsC', label: 'Starts-with-C', x: 0.8, y: 1, note: 'Taste every flavor whose name starts with C — just {Cantaloupe}, a subset of the flavor TRs.' },
    ],
    edges: [
      { from: 'interaction', to: 'flavor', conditional: true, why: 'Only if every interaction TR is feasible. Pistachio is the only nut, so “Pistachio with another nut” is infeasible — skip it and Pistachio may never be tasted.' },
      { from: 'flavor', to: 'color' }, { from: 'flavor', to: 'startsC' },
    ],
    select: 'flavor',
  },
  graphs: {
    nodes: [
      { id: 'CPC', label: 'CPC', x: 0.55, y: 0, note: 'Complete Path Coverage — every path (often infinite).', link: 'complete-path-coverage' },
      { id: 'PPC', label: 'PPC', x: 0.55, y: 0.2, note: 'Prime Path Coverage.', link: 'prime-path-coverage' },
      { id: 'ADUPC', label: 'ADUPC', x: 0.12, y: 0.42, note: 'All-du-Paths Coverage (data flow).', link: 'all-du-paths-coverage' },
      { id: 'EPC', label: 'EPC', x: 0.5, y: 0.42, note: 'Edge-Pair Coverage.', link: 'edge-pair-coverage' },
      { id: 'CRTC', label: 'CRTC', x: 0.88, y: 0.42, note: 'Complete Round Trip Coverage.', link: 'round-trip-coverage' },
      { id: 'AUC', label: 'AUC', x: 0.12, y: 0.64, note: 'All-Uses Coverage.', link: 'all-uses-coverage' },
      { id: 'EC', label: 'EC', x: 0.5, y: 0.64, note: 'Edge Coverage (≈ branch coverage).', link: 'edge-coverage' },
      { id: 'SRTC', label: 'SRTC', x: 0.88, y: 0.64, note: 'Simple Round Trip Coverage.', link: 'round-trip-coverage' },
      { id: 'ADC', label: 'ADC', x: 0.12, y: 0.86, note: 'All-Defs Coverage.', link: 'all-defs-coverage' },
      { id: 'NC', label: 'NC', x: 0.5, y: 1, note: 'Node Coverage (≈ statement coverage).', link: 'node-coverage' },
    ],
    edges: [['CPC', 'PPC'], ['PPC', 'ADUPC'], ['PPC', 'EPC'], ['PPC', 'CRTC'], ['ADUPC', 'AUC'], ['AUC', 'ADC'], ['AUC', 'EC'], ['EPC', 'EC'], ['CRTC', 'SRTC'], ['EC', 'NC']].map(([from, to]) => ({ from, to })),
    select: 'EC',
    caption: 'Book Fig. 2.15 (graph criteria). Data-flow relations assume the book’s three data-flow assumptions; structural ones assume best-effort touring.',
  },
  branchStatement: {
    nodes: [
      { id: 'branch', label: 'Branch', x: 0.5, y: 0, note: 'Every decision outcome (true and false) is taken by some test.' },
      { id: 'statement', label: 'Statement', x: 0.5, y: 1, note: 'Every statement is executed by some test.' },
    ],
    edges: [{ from: 'branch', to: 'statement' }],
    select: 'branch',
  },
};

function mount(el, config, ctx) {
  const base = config.preset ? PRESETS[config.preset] : null;
  if (config.preset && !base) throw new Error(`Unknown preset "${config.preset}" (use ${Object.keys(PRESETS).join(' / ')})`);
  const cfg = { ...(base || {}), ...config };
  const nodes = cfg.nodes; const edges = cfg.edges;
  if (!Array.isArray(nodes) || !nodes.length || !Array.isArray(edges)) throw new Error('Config needs nodes:[{id,label,x,y}] and edges:[{from,to}] (or a preset).');
  const ids = new Set(nodes.map((n) => n.id));
  for (const e of edges) if (!ids.has(e.from) || !ids.has(e.to)) throw new Error(`Edge ${e.from} → ${e.to} uses an unknown criterion`);
  const hasCond = edges.some((e) => e.conditional);
  const root = frame(el, 'sub', cfg.try || 'click a criterion. Everything it <b>subsumes</b> lights up: any test set satisfying the clicked criterion is guaranteed to satisfy those too.' + (hasCond ? ' Then switch infeasibility on.' : ''), ctx);
  let sel = ids.has(cfg.select) ? cfg.select : nodes[0].id;
  let feasibleAll = true;
  const W = 420; const H = cfg.height || (nodes.length > 4 ? 340 : 220);
  const holder = h('div', { class: 'w-fnd-svgwrap' });
  const info = h('div', { class: 'w-fnd-info', 'aria-live': 'polite' });
  const tools = h('div', { class: 'w-fnd-row' });
  root.append(holder, tools, info);
  if (cfg.caption) root.append(h('p', { class: 'w-fnd-note', text: cfg.caption }));
  const condBtn = btn('', () => { feasibleAll = !feasibleAll; render(); }, 'w-fnd-chip');
  if (hasCond) tools.append(condBtn);
  const drawn = drawGraph(W, H, nodes, edges.map((e) => ({ ...e, dashed: !!e.conditional })), { box: true, clickable: true, r: 16, label: 'subsumption hierarchy' });
  holder.append(drawn.svg);
  for (const n of nodes) {
    const g = drawn.nodeEls[n.id];
    const pick = () => { sel = n.id; render(); };
    g.addEventListener('click', pick);
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  }
  function render() {
    condBtn.textContent = feasibleAll ? 'Assume all TRs feasible ✓ (click to add infeasible TRs)' : 'Some TRs infeasible ✗ (click to assume all feasible)';
    const subs = new Set(subsumed(edges, sel, { includeConditional: feasibleAll }));
    const above = new Set(nodes.filter((n) => subsumed(edges, n.id, { includeConditional: feasibleAll }).includes(sel)).map((n) => n.id));
    for (const n of nodes) {
      const g = drawn.nodeEls[n.id];
      g.setAttribute('class', 'w-fnd-node' + (n.id === sel ? ' w-fnd-node-sel' : subs.has(n.id) ? ' w-fnd-node-sub' : above.has(n.id) ? ' w-fnd-node-above' : ''));
    }
    for (const { e, g } of drawn.edgeEls) {
      const active = (e.from === sel || subs.has(e.from)) && subs.has(e.to) && (!e.conditional || feasibleAll);
      g.setAttribute('class', 'w-fnd-edge-g' + (active ? ' w-fnd-edge-on' : '') + (e.conditional && !feasibleAll ? ' w-fnd-edge-broken' : ''));
    }
    clear(info);
    const n = nodes.find((x) => x.id === sel);
    const name = (id) => (nodes.find((x) => x.id === id) || {}).label || id;
    info.append(h('p', { html: `<b>${n.label}</b>: ${n.note || ''}` }));
    info.append(h('p', { html: subs.size ? `Subsumes: <b>${[...subs].map(name).join(', ')}</b>.` : 'Subsumes nothing else in this picture.' }));
    if (above.size) info.append(h('p', { class: 'w-fnd-muted', text: `Is subsumed by: ${[...above].map(name).join(', ')}.` }));
    const broken = edges.filter((e) => e.conditional && !feasibleAll && e.from === sel);
    for (const e of broken) info.append(h('p', { class: 'w-fnd-bad-text', html: `No longer subsumes ${name(e.to)}: ${e.why || 'an infeasible TR breaks the guarantee.'}` }));
    if (n.link && ctx && typeof ctx.peek === 'function') info.append(btn(`Refresh “${n.label}”`, () => ctx.peek(n.link), 'w-fnd-chip'));
  }
  render();
  return { destroy() { clear(el); } };
}

export default defineWidget({
  type: 'fnd-subsumption',
  title: 'Subsumption explorer',
  demo: { preset: 'jellybeans' },
  mount,
});
