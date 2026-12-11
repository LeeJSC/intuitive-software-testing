// lg-subsumption — the book's Figure 3.1 (plus the DNF criteria of §3.6) as a clickable
// diagram: pick a criterion, see everything it subsumes and the counterexamples for what it doesn't.
import { h, s, clear, tryLine, safeMount, uid } from './dom.js';

const NODES = {
  CoC: { x: 0.5, y: 0.06, name: 'Combinatorial Coverage', req: 'every combination of clause values' },
  RACC: { x: 0.27, y: 0.28, name: 'Restricted Active Clause Coverage', req: 'each clause flips p with all minor clauses held fixed' },
  RICC: { x: 0.73, y: 0.28, name: 'Restricted Inactive Clause Coverage', req: 'each clause flips without affecting p, minors fixed in each pair' },
  CACC: { x: 0.27, y: 0.48, name: 'Correlated Active Clause Coverage', req: 'each clause determines p and p takes both values' },
  GICC: { x: 0.73, y: 0.48, name: 'General Inactive Clause Coverage', req: 'each clause T/F while not determining p, with p T and with p F' },
  GACC: { x: 0.27, y: 0.68, name: 'General Active Clause Coverage', req: 'each clause T and F while determining p' },
  CC: { x: 0.27, y: 0.9, name: 'Clause Coverage', req: 'each clause true and false' },
  PC: { x: 0.73, y: 0.9, name: 'Predicate Coverage', req: 'the predicate true and false' },
  UTPC: { x: 0.08, y: 0.48, name: 'Unique True Point Coverage', req: 'a unique true point for every implicant of f and of f̄', dnf: true },
  CUTPNFP: { x: 0.08, y: 0.2, name: 'Corresponding Unique True Point and Near False Point Pair Coverage', req: 'for each literal: a UTP and an NFP differing only in that clause', dnf: true },
  IC: { x: 0.08, y: 0.72, name: 'Implicant Coverage', req: 'every implicant of f and f̄ true at least once', dnf: true },
};
const EDGES = [
  ['CoC', 'RACC'], ['CoC', 'RICC'], ['RACC', 'CACC'], ['CACC', 'GACC'], ['CACC', 'PC'], ['GACC', 'CC'],
  ['RICC', 'GICC'], ['GICC', 'CC'], ['GICC', 'PC'],
  ['CoC', 'CUTPNFP'], ['CoC', 'UTPC'], ['CUTPNFP', 'RACC'], ['UTPC', 'IC'], ['IC', 'PC'],
];
const NOT = {
  CC: [['PC', 'p = a ∨ b, tests {TF, FT}: both clauses take both values, yet p is never false.']],
  PC: [['CC', 'p = a ∨ b, tests {TF, FF}: p takes both values, yet b is never true.']],
  GACC: [['PC', 'p = a ↔ b, tests {TT, FF}: each clause determines p both times, but p is true in both tests.']],
  CACC: [['RACC', 'p = a ∧ (b ∨ c), rows TTF & FFT: CACC for a, but the minor clauses changed.'], ['GICC', 'ACC says nothing about tests where a clause should NOT matter.']],
  RACC: [['GICC', 'Active and inactive criteria are independent: neither family subsumes the other.'], ['UTPC', 'ACC needs about n + 1 tests; UTPC can need exponentially many — so no ACC flavour subsumes it.']],
  GICC: [['GACC', 'ICC never asks for a test where the clause is in charge.']],
  RICC: [['RACC', 'Inactive pairs never make the clause determine p.']],
  UTPC: [['GACC', 'f = ac + bc̄, tests {TTT, TTF, FFT, FFF}: UTPC holds, but a = b in every test, so c (which needs a ⊕ b) never determines f.'], ['CUTPNFP', 'UTPC never asks for near false points.']],
  CUTPNFP: [['UTPC', 'CUTPNFP only looks at f’s implicants, never f̄’s, so it need not give a UTP for every implicant of f̄.']],
  IC: [['GACC', 'One test can satisfy several implicants at once, so a clause may never be shown to matter.']],
};
// Arrows that hold only thanks to best effort (book §3.2.3), with the case where it bites.
const FINE = {
  GICC: 'Fine print for → PC: on a ∨ b every “inactive with p false” requirement is infeasible, so {TT, TF, FT} meets GICC with p never false. Best effort replaces those requirements by PC’s “p = false”: add FF.',
  RICC: 'Fine print for → PC: as for GICC, on a ∨ b (or a ∧ b) the inactive pairs exist for one value of p only; best effort adds a test for the other value.',
};

function closure(from) {
  const out = new Set(); const todo = [from];
  while (todo.length) { const x = todo.pop(); for (const [a, b] of EDGES) if (a === x && !out.has(b)) { out.add(b); todo.push(b); } }
  return out;
}

function mountSub(el, cfg, ctx) {
  const showDnf = !!cfg.dnf;
  const st = { sel: NODES[cfg.highlight] ? cfg.highlight : 'CACC' };
  clear(el);
  el.appendChild(tryLine(cfg.try || 'click a criterion. Everything it subsumes lights up; the panel lists what it does NOT guarantee, with a counterexample.'));
  const wrap = h('div', { class: 'w-lg-split' });
  const pic = h('div'); const info = h('div', { class: 'w-lg-cpanel' });
  wrap.appendChild(pic); wrap.appendChild(info); el.appendChild(wrap);
  const mid = uid('lg-sa');
  function render() {
    clear(pic); clear(info);
    const W = ctx.inDrawer ? 300 : 400; const H = 300;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'w-lg-hsvg', role: 'img', 'aria-label': 'Subsumption among logic coverage criteria' });
    svg.appendChild(s('defs', null, s('marker', { id: mid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'w-lg-harrow' }))));
    const vis = Object.keys(NODES).filter((k) => showDnf || !NODES[k].dnf);
    const xs = (k) => (showDnf ? NODES[k].x * 0.86 + 0.12 : (NODES[k].x - 0.1) * 1.15 + 0.02) * (W - 70) + 35;
    const ys = (k) => NODES[k].y * (H - 30) + 15;
    const sub = closure(st.sel);
    for (const [a, b] of EDGES) {
      if (!vis.includes(a) || !vis.includes(b)) continue;
      const x1 = xs(a); const y1 = ys(a); const x2 = xs(b); const y2 = ys(b);
      const dx = x2 - x1; const dy = y2 - y1; const len = Math.hypot(dx, dy);
      const on = (a === st.sel || sub.has(a)) && sub.has(b);
      svg.appendChild(s('line', { x1: x1 + dx * 14 / len, y1: y1 + dy * 14 / len, x2: x2 - dx * 16 / len, y2: y2 - dy * 16 / len, class: 'w-lg-hedge' + (on ? ' w-lg-hedge-on' : ''), 'marker-end': `url(#${mid})` }));
    }
    for (const k of vis) {
      const w = Math.max(40, k.length * 8 + 12);
      const cls = k === st.sel ? 'w-lg-h-sel' : sub.has(k) ? 'w-lg-h-all' : 'w-lg-h-na';
      const g = s('g', { class: 'w-lg-hclick', tabindex: 0, role: 'button', 'aria-label': NODES[k].name },
        s('rect', { x: xs(k) - w / 2, y: ys(k) - 11, width: w, height: 22, rx: 6, class: 'w-lg-hnode ' + cls }),
        s('text', { x: xs(k), y: ys(k) + 4, 'text-anchor': 'middle', class: 'w-lg-htext' }, k), s('title', null, NODES[k].name));
      const pick = () => { st.sel = k; render(); };
      g.addEventListener('click', pick);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      svg.appendChild(g);
    }
    pic.appendChild(svg);
    const N = NODES[st.sel];
    info.appendChild(h('div', null, h('b', null, `${st.sel} — ${N.name}`)));
    info.appendChild(h('div', { class: 'w-lg-small' }, 'Requires: ' + N.req + '.'));
    const subs = [...sub].filter((x) => vis.includes(x));
    info.appendChild(h('div', { class: 'w-lg-small' }, h('b', null, 'Subsumes: '), subs.length ? subs.join(', ') : 'nothing below it'));
    const nots = (NOT[st.sel] || []).filter(([x]) => vis.includes(x));
    if (nots.length) info.appendChild(h('div', { class: 'w-lg-small' }, h('b', null, 'Does not subsume:'), h('ul', null, nots.map(([x, why]) => h('li', null, h('b', null, x + ': '), why)))));
    if (FINE[st.sel]) info.appendChild(h('div', { class: 'w-lg-small w-lg-warn' }, FINE[st.sel]));
    info.appendChild(h('div', { class: 'w-lg-small w-lg-muted' }, 'Arrows assume infeasible requirements are handled best-effort (replace them by the counterpart in a weaker criterion).'));
  }
  render();
  return { destroy() { clear(el); } };
}

export default {
  type: 'lg-subsumption',
  title: 'Subsumption among logic criteria',
  demo: { highlight: 'CACC', dnf: false },
  mount(el, config, ctx) { return safeMount(el, () => mountSub(el, config || {}, ctx || {})); },
};
