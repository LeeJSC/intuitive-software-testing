// Renders a concept prerequisite graph as SVG (used by #/map and the lesson mini-map).
import { s } from './dom.js';
import { app } from './state.js';
import { layeredLayout } from './graph-layout.js';
import { mastery, MASTERY_LABEL } from './store.js';
import { moduleColor } from './links.js';
import { href } from './router.js';

let gid = 0;

/**
 * opts: { ids: [conceptId], focusId?, faded?: Set, compact?: bool }
 * Edges are prereq → concept for every pair inside `ids`.
 */
export function conceptGraph({ ids, focusId = null, faded = new Set(), compact = false }) {
  const model = app.model;
  const W = compact ? 150 : 176;
  const H = compact ? 28 : 32;
  const PAD = 18;
  const set = new Set(ids);
  const nodes = ids.map((id) => ({ id, group: model.concept(id)?.module || '' }));
  const edges = [];
  for (const id of ids) for (const p of model.concept(id)?.prereqs || []) if (set.has(p)) edges.push({ from: p, to: id });
  const L = layeredLayout(nodes, edges, { direction: 'LR', layerGap: W + (compact ? 44 : 64), nodeGap: H + (compact ? 10 : 14) });
  const width = L.width + W + PAD * 2;
  const height = L.height + PAD * 2;
  const ox = PAD + W / 2;
  const oy = PAD;
  const markerId = `garrow-${++gid}`;
  const svg = s('svg', { class: `cgraph${compact ? ' compact' : ''}`, viewBox: `0 0 ${width} ${height}`, width, height, role: 'group', 'aria-label': 'Prerequisite graph' });
  svg.append(s('defs', null, s('marker', { id: markerId, viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' },
    s('path', { d: 'M0,1 L9,5 L0,9 z', class: 'arrowhead' }))));
  const gEdges = s('g', { class: 'edges' });
  const gNodes = s('g', { class: 'nodes' });
  const pos = new Map(L.nodes.map((n) => [n.id, { x: n.x + ox, y: n.y + oy }]));
  const edgeEls = [];
  for (const e of L.edges) {
    const pts = e.points.map((p) => ({ x: p.x + ox, y: p.y + oy }));
    if (pts.length < 2) continue;
    pts[0] = { x: pts[0].x + W / 2, y: pts[0].y };
    pts[pts.length - 1] = { x: pts[pts.length - 1].x - W / 2 - 3, y: pts[pts.length - 1].y };
    let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]; const b = pts[i];
      const dx = Math.max(12, (b.x - a.x) / 2);
      d += ` C${(a.x + dx).toFixed(1)},${a.y.toFixed(1)} ${(b.x - dx).toFixed(1)},${b.y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
    }
    const el = s('path', { d, class: `gedge${faded.has(e.from) || faded.has(e.to) ? ' faded' : ''}`, 'marker-end': `url(#${markerId})`, 'data-from': e.from, 'data-to': e.to });
    edgeEls.push(el);
    gEdges.append(el);
  }
  const nodeEls = new Map();
  const maxChars = Math.floor((W - 24) / (compact ? 6.4 : 6.9));
  for (const n of L.nodes) {
    const c = model.concept(n.id);
    if (!c) continue;
    const p = pos.get(n.id);
    const m = mastery(n.id);
    const label = c.title.length > maxChars ? c.title.slice(0, maxChars - 1).trimEnd() + '…' : c.title;
    const a = s('a', {
      class: `gnode m-${m}${n.id === focusId ? ' focus' : ''}${faded.has(n.id) ? ' faded' : ''}`,
      'data-c': n.id, href: href('concept', n.id), 'aria-label': `${c.title} (${MASTERY_LABEL[m]})`,
      transform: `translate(${(p.x - W / 2).toFixed(1)},${(p.y - H / 2).toFixed(1)})`,
    },
    s('rect', { class: 'gbox', width: W, height: H, rx: H / 2 }),
    s('circle', { class: 'gband', cx: H / 2, cy: H / 2, r: compact ? 4.5 : 5, style: `fill:${moduleColor(c.module)}` }),
    s('text', { class: 'glabel', x: H / 2 + 11, y: H / 2, 'dominant-baseline': 'central' }, label));
    nodeEls.set(n.id, a);
    gNodes.append(a);
  }
  svg.append(gEdges, gNodes);
  return { svg, width, height, nodeEls, edgeEls, layout: L, pos, W, H };
}

/** Highlight a node's direct prerequisites and dependents on hover. */
export function wireHover(svg, edgeEls, nodeEls) {
  const on = (id) => {
    svg.classList.add('hovering');
    nodeEls.get(id)?.classList.add('hot');
    for (const e of edgeEls) {
      const f = e.getAttribute('data-from'); const t = e.getAttribute('data-to');
      if (f === id || t === id) {
        e.classList.add('hot');
        nodeEls.get(f === id ? t : f)?.classList.add('near');
      }
    }
  };
  const off = () => {
    svg.classList.remove('hovering');
    svg.querySelectorAll('.hot, .near').forEach((el) => el.classList.remove('hot', 'near'));
  };
  svg.addEventListener('pointerover', (e) => { const a = e.target.closest('.gnode'); if (a) { off(); on(a.getAttribute('data-c')); } });
  svg.addEventListener('pointerout', (e) => { const a = e.target.closest('.gnode'); if (a && !(e.relatedTarget && a.contains(e.relatedTarget))) off(); });
  svg.addEventListener('focusin', (e) => { const a = e.target.closest('.gnode'); if (a) { off(); on(a.getAttribute('data-c')); } });
  svg.addEventListener('focusout', off);
}
