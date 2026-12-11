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
  const set = new Set(ids);
  const nodes = [];
  for (const id of ids) {
    const c = model.concept(id);
    if (!c) continue;
    const m = mastery(id);
    nodes.push({ id, group: c.module || '', title: c.title, cls: `m-${m}`, color: moduleColor(c.module), href: href('concept', id), dataC: id, aria: `${c.title} (${MASTERY_LABEL[m]})` });
  }
  const edges = [];
  for (const id of ids) for (const p of model.concept(id)?.prereqs || []) if (set.has(p)) edges.push({ from: p, to: id });
  return drawGraph(nodes, edges, { focusId, faded, compact });
}

/**
 * Module overview for the knowledge map: one node per module, an edge A → B when some concept
 * in B builds directly on a concept in A. Nodes link to the module's own map.
 */
export function moduleGraph({ modules, label = (m) => m.title, cls = () => 'm-unseen', aria = () => null }) {
  const model = app.model;
  const ids = new Set(modules.map((m) => m.id));
  const nodes = modules.map((m) => ({ id: m.id, group: m.part, title: label(m), cls: cls(m), color: moduleColor(m.id), href: href('map', null, { m: m.id }), aria: aria(m) || `${m.title}: open its part of the map` }));
  const seen = new Set();
  const edges = [];
  for (const m of modules) for (const cid of m.concepts) for (const p of model.concept(cid)?.prereqs || []) {
    const pm = model.concept(p)?.module;
    if (!pm || pm === m.id || !ids.has(pm)) continue;
    const key = `${pm}>${m.id}`;
    if (!seen.has(key)) { seen.add(key); edges.push({ from: pm, to: m.id }); }
  }
  return drawGraph(nodes, edges, { wide: true });
}

function drawGraph(nodes, edgesIn, { focusId = null, faded = new Set(), compact = false, wide = false } = {}) {
  const W = compact ? 150 : wide ? 210 : 176;
  const H = compact ? 28 : 32;
  const PAD = 18;
  const L = layeredLayout(nodes.map((n) => ({ id: n.id, group: n.group })), edgesIn, { direction: 'LR', layerGap: W + (compact ? 44 : 64), nodeGap: H + (compact ? 10 : 14) });
  const width = L.width + W + PAD * 2;
  const height = L.height + PAD * 2;
  const ox = PAD + W / 2;
  const oy = PAD;
  const markerId = `garrow-${++gid}`;
  const svg = s('svg', { class: `cgraph${compact ? ' compact' : ''}`, viewBox: `0 0 ${width} ${height}`, width, height, role: 'group', 'aria-label': wide ? 'Module graph' : 'Prerequisite graph' });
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
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const maxChars = Math.floor((W - 24) / (compact ? 6.4 : 6.9));
  for (const ln of L.nodes) {
    const n = byId.get(ln.id);
    if (!n) continue;
    const p = pos.get(n.id);
    const label = n.title.length > maxChars ? n.title.slice(0, maxChars - 1).trimEnd() + '…' : n.title;
    const a = s('a', {
      class: `gnode ${n.cls || ''}${n.id === focusId ? ' focus' : ''}${faded.has(n.id) ? ' faded' : ''}`,
      'data-c': n.dataC || null, 'data-id': n.id, href: n.href, 'aria-label': n.aria || n.title,
      transform: `translate(${(p.x - W / 2).toFixed(1)},${(p.y - H / 2).toFixed(1)})`,
    },
    s('title', null, n.title),
    s('rect', { class: 'gbox', width: W, height: H, rx: H / 2 }),
    s('circle', { class: 'gband', cx: H / 2, cy: H / 2, r: compact ? 4.5 : 5, style: `fill:${n.color}` }),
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
  svg.addEventListener('pointerover', (e) => { const a = e.target.closest('.gnode'); if (a) { off(); on(a.getAttribute('data-id')); } });
  svg.addEventListener('pointerout', (e) => { const a = e.target.closest('.gnode'); if (a && !(e.relatedTarget && a.contains(e.relatedTarget))) off(); });
  svg.addEventListener('focusin', (e) => { const a = e.target.closest('.gnode'); if (a) { off(); on(a.getAttribute('data-id')); } });
  svg.addEventListener('focusout', off);
}
