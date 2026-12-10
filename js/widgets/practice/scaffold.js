import { h, s, clear, tryLine, segmented, defineWidget, safely } from './dom.js';
import { checkScaffoldConfig, scaffoldPlan } from './logic/scaffold.js';
import { SCAFFOLD_DEMO } from './logic/demos.js';

let uid = 0;

function impl(root, config) {
  const cfg = config.components ? config : { ...SCAFFOLD_DEMO, ...config };
  checkScaffoldConfig(cfg);
  let strategy = config.strategy === 'bottom-up' ? 'bottom-up' : 'top-down';
  let step = 0;
  const mid = `w-prc-sc-${++uid}`;

  // layered layout: depth = longest call chain from the root
  const depth = {}; const ids = cfg.components.map((c) => c.id);
  const callsOf = (id) => cfg.components.find((c) => c.id === id).calls || [];
  const setDepth = (id, d, seen) => { if (seen.has(id)) return; if ((depth[id] ?? -1) >= d) return; depth[id] = d; const s2 = new Set(seen).add(id); callsOf(id).forEach((c) => setDepth(c, d + 1, s2)); };
  setDepth(cfg.root, 0, new Set());
  ids.forEach((id) => { if (depth[id] === undefined) depth[id] = 0; });
  const layers = []; ids.forEach((id) => { (layers[depth[id]] = layers[depth[id]] || []).push(id); });
  const W = 460; const LH = 86; const H = layers.length * LH + 30;
  const pos = {};
  layers.forEach((L, d) => L.forEach((id, i) => { pos[id] = { x: ((i + 1) * W) / (L.length + 1), y: 46 + d * LH }; }));

  root.append(tryLine('Step through an integration strategy. Solid boxes are real, already-integrated components; dashed boxes are scaffolding you had to write: stubs stand in for callees, drivers stand in for callers.'));
  const stepLbl = h('span', { class: 'w-prc-mono' });
  root.append(h('div', { class: 'w-prc-row' }, h('span', { class: 'w-prc-label', text: 'Strategy:' }), segmented([{ value: 'top-down', label: 'Top-down' }, { value: 'bottom-up', label: 'Bottom-up' }], strategy, (v) => { strategy = v; step = 0; draw(); }, 'strategy')),
    h('div', { class: 'w-prc-row' },
      h('button', { type: 'button', class: 'w-prc-btn', on: { click: () => { step = Math.max(0, step - 1); draw(); } } }, '◀ Back'),
      h('button', { type: 'button', class: 'w-prc-btn', on: { click: () => { step = Math.min(ids.length - 1, step + 1); draw(); } } }, 'Next ▶'), stepLbl));
  const svgWrap = h('div', { class: 'w-prc-svgwrap' });
  const info = h('div', { class: 'w-prc-detail' });
  root.append(svgWrap, info);

  function draw() {
    safely(svgWrap, () => {
      const plan = scaffoldPlan(cfg, strategy);
      const st = plan.steps[Math.min(step, plan.steps.length - 1)];
      stepLbl.textContent = ` step ${step + 1} / ${plan.steps.length}: integrate ${st.added}`;
      const inSet = new Set(st.integrated);
      clear(svgWrap);
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'w-prc-svg', role: 'img', 'aria-label': 'integration scaffolding' },
        s('defs', null, s('marker', { id: mid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', fill: 'currentColor' }))));
      for (const c of cfg.components) for (const d of c.calls || []) {
        const a = pos[c.id]; const b = pos[d];
        const live = inSet.has(c.id);
        svg.append(s('line', { x1: a.x, y1: a.y + 14, x2: b.x, y2: b.y - 16, class: 'w-prc-sc-edge' + (live ? ' is-on' : ''), 'marker-end': `url(#${mid})` }));
      }
      for (const id of ids) {
        const p = pos[id]; const real = inSet.has(id); const stub = st.stubs.includes(id); const drv = st.drivers.includes(id);
        const cls = real ? (id === st.added ? 'is-new' : 'is-real') : stub ? 'is-stub' : 'is-absent';
        svg.append(s('g', { class: `w-prc-sc-node ${cls}` },
          s('rect', { x: p.x - 40, y: p.y - 15, width: 80, height: 30, rx: 6 }),
          s('text', { x: p.x, y: p.y + 5, 'text-anchor': 'middle' }, stub ? `stub ${id}` : id)));
        if (drv) {
          svg.append(s('g', { class: 'w-prc-sc-node is-stub' }, s('rect', { x: p.x - 34, y: p.y - 44, width: 68, height: 22, rx: 5 }), s('text', { x: p.x, y: p.y - 29, 'text-anchor': 'middle', class: 'w-prc-small' }, 'driver')));
          svg.append(s('line', { x1: p.x, y1: p.y - 22, x2: p.x, y2: p.y - 16, class: 'w-prc-sc-edge is-on', 'marker-end': `url(#${mid})` }));
        }
      }
      svgWrap.append(svg);
      clear(info);
      info.append(h('p', null, h('b', { text: 'Under test now: ' }), st.integrated.join(' + ')),
        h('p', null, h('b', { text: 'Stubs in use: ' }), st.stubs.length ? st.stubs.join(', ') : 'none', h('b', { text: '   Drivers in use: ' }), st.drivers.length ? st.drivers.join(', ') : 'none'),
        h('p', { class: 'w-prc-verdict' }, `Whole ${strategy} integration: ${plan.totalStubs} stub(s) and ${plan.totalDrivers} driver(s) to write. Order: ${plan.sequence.join(' → ')}`));
    });
  }
  draw();
}

export default defineWidget({
  type: 'prc-stubs-drivers',
  title: 'Stubs and drivers during integration',
  demo: { strategy: 'top-down' },
  impl,
});
