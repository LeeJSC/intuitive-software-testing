import { h, s, clear, tryLine, defineWidget, safely } from './dom.js';
import { checkCitoConfig, classIds, edgeKey, stubCost, cyclicComponents, integrationOrder, stubsFor, cheapestBreaks } from './logic/cito.js';
import { CITO_DEMO } from './logic/demos.js';

let uid = 0;
const KIND_LABEL = { use: 'uses', inherit: 'inherits from', aggregate: 'aggregates' };

function impl(root, config) {
  const cfg = { ...CITO_DEMO, ...config };
  checkCitoConfig(cfg);
  const nodes = classIds(cfg);
  const pos = {};
  const W = 420; const H = 300; const R = 115;
  nodes.forEach((n, i) => {
    const c = (cfg.classes.find((x) => (x.id || x) === n));
    if (c && typeof c === 'object' && c.x !== undefined) pos[n] = { x: 30 + c.x * (W - 60), y: 30 + c.y * (H - 60) };
    else { const a = -Math.PI / 2 + (2 * Math.PI * i) / nodes.length; pos[n] = { x: W / 2 + R * 1.45 * Math.cos(a), y: H / 2 + R * Math.sin(a) }; }
  });
  let broken = new Set(Array.isArray(config.broken) ? config.broken : []);
  const mid = `w-prc-arrow-${++uid}`;

  root.append(tryLine('An arrow X → Y means "X depends on Y". Click arrows to break them (each broken arrow = one stub) until no cycle is left; then read the integration order.'));
  const svgWrap = h('div', { class: 'w-prc-svgwrap' });
  const side = h('div', { class: 'w-prc-side' });
  const edgeList = h('div', { class: 'w-prc-edgelist', 'aria-label': 'dependencies' });
  const btns = h('div', { class: 'w-prc-row' },
    h('button', { type: 'button', class: 'w-prc-btn', on: { click: () => { broken = new Set(); update(); } } }, 'Reset'),
    h('button', { type: 'button', class: 'w-prc-btn', on: { click: () => best('count') } }, 'Fewest stubs'),
    h('button', { type: 'button', class: 'w-prc-btn', on: { click: () => best('cost') } }, 'Cheapest stubs'));
  root.append(h('div', { class: 'w-prc-split' }, svgWrap, side), btns, edgeList);

  function best(by) {
    safely(side, () => {
      const b = cheapestBreaks(nodes, cfg.deps, { by });
      if (!b) throw new Error('graph too large for exhaustive search');
      broken = new Set(b.keys); update();
    });
  }
  function toggle(k) { broken.has(k) ? broken.delete(k) : broken.add(k); update(); }

  function update() {
    safely(side, () => {
      const live = cfg.deps.filter((d) => !broken.has(edgeKey(d)));
      const comps = cyclicComponents(nodes, live);
      const inCycle = new Map(); comps.forEach((c, i) => c.forEach((n) => inCycle.set(n, i)));
      const ord = integrationOrder(nodes, cfg.deps, [...broken]);
      const stubs = stubsFor(cfg.deps, [...broken]);

      // ---- svg
      clear(svgWrap);
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'w-prc-svg', role: 'img', 'aria-label': 'class dependency graph' },
        s('defs', null, s('marker', { id: mid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', fill: 'currentColor' }))));
      for (const d of cfg.deps) {
        const a = pos[d.from]; const b = pos[d.to]; const k = edgeKey(d);
        const rev = cfg.deps.some((e) => e.from === d.to && e.to === d.from);
        const dx = b.x - a.x; const dy = b.y - a.y; const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len; const uy = dy / len; const r = 19;
        const x1 = a.x + ux * r; const y1 = a.y + uy * r; const x2 = b.x - ux * (r + 2); const y2 = b.y - uy * (r + 2);
        const off = rev ? 18 : 0; const cx = (x1 + x2) / 2 - uy * off; const cy = (y1 + y2) / 2 + ux * off;
        const path = `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`;
        const isB = broken.has(k);
        const cyc = !isB && inCycle.has(d.from) && inCycle.get(d.from) === inCycle.get(d.to);
        const g = s('g', { class: 'w-prc-edge' + (isB ? ' is-broken' : '') + (cyc ? ' is-cyc' : '') + ` k-${d.kind || 'use'}`, tabindex: 0, role: 'button', 'aria-label': `${d.from} ${KIND_LABEL[d.kind] || 'uses'} ${d.to}${isB ? ' (broken, stubbed)' : ''}`, on: { click: () => toggle(k), keydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(k); } } } },
          s('path', { d: path, class: 'w-prc-edge-hit' }),
          s('path', { d: path, class: 'w-prc-edge-line', 'marker-end': `url(#${mid})` }),
          isB ? s('text', { x: cx, y: cy - 4, class: 'w-prc-edge-tag', 'text-anchor': 'middle' }, 'stub') : null,
          !isB && d.kind && d.kind !== 'use' ? s('text', { x: cx, y: cy - 4, class: 'w-prc-edge-kind', 'text-anchor': 'middle' }, d.kind === 'inherit' ? 'inh' : 'agg') : null);
        svg.append(g);
      }
      for (const n of nodes) {
        const p = pos[n]; const idx = ord.order.indexOf(n);
        svg.append(s('g', { class: 'w-prc-node' + (inCycle.has(n) ? ' is-cyc' : '') },
          s('circle', { cx: p.x, cy: p.y, r: 18 }),
          s('text', { x: p.x, y: p.y + 5, 'text-anchor': 'middle' }, n),
          ord.ok ? s('text', { x: p.x + 18, y: p.y - 16, class: 'w-prc-node-ord' }, String(idx + 1)) : null));
      }
      svgWrap.append(svg);

      // ---- side panel
      clear(side);
      const totalCost = stubs.reduce((a, x) => a + x.cost, 0);
      if (comps.length) {
        side.append(h('p', { class: 'w-prc-verdict is-bad' }, `${comps.length} cycle cluster${comps.length > 1 ? 's' : ''} left: `, comps.map((c) => `{${c.join(', ')}}`).join(' ')),
          h('p', { class: 'w-prc-note', text: `These classes depend on each other in a loop, so none of them can go first without a stub. Already orderable: ${ord.order.join(', ') || '—'}.` }));
      } else {
        side.append(h('p', { class: 'w-prc-verdict is-good', text: 'No cycles left: a test order exists.' }),
          h('ol', { class: 'w-prc-order' }, ord.order.map((n) => h('li', null, h('b', { text: n }), ...stubs.filter((x) => x.tested === n).map((x) => h('span', { class: 'w-prc-chip is-hot', text: `stub for ${x.stubbed}` }))))));
      }
      side.append(h('p', null, h('b', { text: `Stubs: ${stubs.length}` }), `  (weighted cost ${totalCost}; inheritance stub = 3, aggregation = 2, use = 1)`));

      clear(edgeList);
      for (const d of cfg.deps) {
        const k = edgeKey(d);
        edgeList.append(h('button', { type: 'button', class: 'w-prc-btn w-prc-sm' + (broken.has(k) ? ' is-on' : ''), 'aria-pressed': String(broken.has(k)), on: { click: () => toggle(k) } }, `${d.from} ${KIND_LABEL[d.kind] || 'uses'} ${d.to} (${stubCost(d)})`));
      }
    });
  }
  update();
}

export default defineWidget({
  type: 'prc-cito',
  title: 'Class integration test order (CITO)',
  demo: {},
  impl,
});
