// SVG graph view shared by all graphs widgets (and, via gr-graph, by other packages).
import { h, s, uid } from './dom.js';
import { layeredLayout } from './layout.js';

const UNIT_X = 92;
const UNIT_Y = 78;
const MARGIN = 34;
const R = 17;

const nodeSize = (label) => {
  const len = String(label).length;
  if (len <= 3) return { w: 2 * R, h: 2 * R, circle: true };
  return { w: Math.min(170, 8.2 * len + 20), h: 30, circle: false };
};

/**
 * createGraphView(spec, opts)
 *  spec: { nodes:[{id,label,initial,final,defs,uses,note,x,y}], edges:[{from,to,label,html?,uses,defs}] } (multi-edges allowed)
 *  opts: { height, compact, showDefUse, onNodeClick(id), onNodeHover(id|null), onEdgeClick(index), clickable, ariaLabel }
 * Returns { el, nodeEl(id), edgeEls(from,to), setNodeClass, setEdgeClass, clearClasses, highlightPath, destroy }.
 */
export function createGraphView(spec, opts = {}) {
  const nodes = spec.nodes;
  const edges = spec.edges || [];
  const ids = nodes.map((n) => n.id);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const showDU = opts.showDefUse !== undefined ? !!opts.showDefUse
    : nodes.some((n) => (n.defs && n.defs.length) || (n.uses && n.uses.length));

  // ---- positions
  const roots = nodes.filter((n) => n.initial).map((n) => n.id);
  const allFixed = nodes.every((n) => typeof n.x === 'number' && typeof n.y === 'number');
  let L = null;
  if (!allFixed) L = layeredLayout(ids, edges, roots.length ? roots : [ids[0]]);
  const slotsX = allFixed ? 5 : Math.max(1, L.width);
  const slotsY = allFixed ? 4 : Math.max(1, L.layers);
  const maxLabel = Math.max(...nodes.map((n) => nodeSize(n.label).w));
  const unitX = Math.max(UNIT_X, maxLabel + 24);
  const unitY = UNIT_Y + (showDU ? 18 : 0);
  const W = Math.max(240, (slotsX - 1) * unitX + 2 * MARGIN + (maxLabel > 2 * R ? maxLabel / 2 : 0));
  const H = Math.max(110, (slotsY - 1) * unitY + 2 * MARGIN + (showDU ? 18 : 0));
  const P = new Map();
  for (const n of nodes) {
    const p = (typeof n.x === 'number' && typeof n.y === 'number') ? { x: n.x, y: n.y } : L.pos.get(n.id);
    P.set(n.id, { x: MARGIN + (maxLabel / 2) * 0.5 + p.x * (W - 2 * MARGIN - maxLabel / 2), y: MARGIN + p.y * (H - 2 * MARGIN - (showDU ? 18 : 0)) });
  }
  const toPx = (p) => ({ x: MARGIN + (maxLabel / 2) * 0.5 + p.x * (W - 2 * MARGIN - maxLabel / 2), y: MARGIN + p.y * (H - 2 * MARGIN - (showDU ? 18 : 0)) });

  // ---- svg skeleton
  const id = uid('svg');
  const height = Math.max(120, opts.compact ? Math.min(opts.height || 300, 230) : (opts.height || 300));
  const svg = s('svg', { class: 'w-graphs-svg', viewBox: `0 0 ${W.toFixed(0)} ${H.toFixed(0)}`, preserveAspectRatio: 'xMidYMid meet', role: 'img', 'aria-label': opts.ariaLabel || 'graph', style: `height:${height}px;--gw:${W.toFixed(0)}px` });
  const defs = s('defs');
  for (const k of ['', 'on', 'hl', 'ok', 'warn', 'bad', 'dim']) {
    defs.appendChild(s('marker', { id: `${id}-m${k}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse', class: `w-graphs-mk ${k ? `w-graphs-mk-${k}` : ''}` },
      s('path', { d: 'M0,0 L10,5 L0,10 z' })));
  }
  svg.appendChild(defs);
  const gEdges = s('g', { class: 'w-graphs-edges' });
  const gLabels = s('g', { class: 'w-graphs-elabels' });
  const gNodes = s('g', { class: 'w-graphs-nodes' });
  svg.append(gEdges, gNodes, gLabels);

  // ---- geometry helpers
  const shapeOf = (nid) => nodeSize(byId.get(nid).label);
  const trim = (c, toward, nid, extra = 0) => {
    const sh = shapeOf(nid);
    const dx = toward.x - c.x; const dy = toward.y - c.y;
    const d = Math.hypot(dx, dy) || 1;
    if (sh.circle) return { x: c.x + (dx / d) * (R + extra), y: c.y + (dy / d) * (R + extra) };
    const tx = dx === 0 ? Infinity : (sh.w / 2) / Math.abs(dx);
    const ty = dy === 0 ? Infinity : (sh.h / 2) / Math.abs(dy);
    const t = Math.min(tx, ty);
    return { x: c.x + dx * t + (dx / d) * extra, y: c.y + dy * t + (dy / d) * extra };
  };

  const edgeRecs = [];
  const groupCount = new Map();
  edges.forEach((e) => { const k = `${e.from}\t${e.to}`; groupCount.set(k, (groupCount.get(k) || 0) + 1); });
  const groupSeen = new Map();
  edges.forEach((e, i) => {
    if (!P.has(e.from) || !P.has(e.to)) return;
    const k = `${e.from}\t${e.to}`;
    const nth = groupSeen.get(k) || 0; groupSeen.set(k, nth + 1);
    const total = groupCount.get(k);
    const a = P.get(e.from); const b = P.get(e.to);
    let d; let mid;
    if (e.from === e.to) {
      const sh = shapeOf(e.from);
      const rx = sh.circle ? R : sh.w / 2;
      const off = 10 + nth * 9;
      const p1 = { x: a.x + rx * 0.55, y: a.y - (sh.circle ? R * 0.83 : sh.h / 2) };
      const p2 = { x: a.x + rx, y: a.y - (sh.circle ? R * 0.3 : 4) };
      const c1 = { x: p1.x + 4, y: p1.y - 26 - off };
      const c2 = { x: p2.x + 28 + off, y: p2.y - 6 };
      d = `M${p1.x},${p1.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${p2.x},${p2.y}`;
      mid = { x: (p1.x + c1.x + c2.x + p2.x) / 4 + 6, y: (p1.y + c1.y + c2.y + p2.y) / 4 - 4 };
    } else {
      const route = L && L.routes.get(k) && !(typeof byId.get(e.from).x === 'number') ? L.routes.get(k).map(toPx) : null;
      const reverseExists = edges.some((f) => f.from === e.to && f.to === e.from);
      const isBack = L && L.back && L.back.has(k);
      let bend = 0;
      if (total > 1) bend = (nth - (total - 1) / 2) * 26;
      if (reverseExists) bend += 16;
      if (!route && isBack && !reverseExists && total === 1) bend = 30;
      if (!route && !bend) {
        // straight edge, but bend if it would pass through another node
        const blocker = nodes.some((n) => {
          if (n.id === e.from || n.id === e.to) return false;
          const c = P.get(n.id);
          const vx = b.x - a.x; const vy = b.y - a.y;
          const t = ((c.x - a.x) * vx + (c.y - a.y) * vy) / (vx * vx + vy * vy);
          if (t <= 0.05 || t >= 0.95) return false;
          const px = a.x + t * vx; const py = a.y + t * vy;
          return Math.hypot(c.x - px, c.y - py) < R + 6;
        });
        if (blocker) bend = 34;
      }
      if (route && route.length) {
        const pts = [a, ...route, b];
        const s0 = trim(a, pts[1], e.from);
        const sN = trim(b, pts[pts.length - 2], e.to, 2);
        pts[0] = s0; pts[pts.length - 1] = sN;
        let path = `M${pts[0].x},${pts[0].y}`;
        for (let j = 1; j < pts.length - 1; j++) {
          const m = { x: (pts[j].x + pts[j + 1].x) / 2, y: (pts[j].y + pts[j + 1].y) / 2 };
          path += ` Q${pts[j].x},${pts[j].y} ${j === pts.length - 2 ? `${pts[j + 1].x},${pts[j + 1].y}` : `${m.x},${m.y}`}`;
        }
        d = path;
        const mi = Math.floor(pts.length / 2);
        mid = pts.length % 2 ? pts[mi] : { x: (pts[mi - 1].x + pts[mi].x) / 2, y: (pts[mi - 1].y + pts[mi].y) / 2 };
      } else {
        const mx = (a.x + b.x) / 2; const my = (a.y + b.y) / 2;
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const nx = -(b.y - a.y) / len; const ny = (b.x - a.x) / len;
        const ctrl = { x: mx + nx * bend * 2, y: my + ny * bend * 2 };
        const s0 = trim(a, bend ? ctrl : b, e.from);
        const s1 = trim(b, bend ? ctrl : a, e.to, 2);
        d = bend ? `M${s0.x},${s0.y} Q${ctrl.x},${ctrl.y} ${s1.x},${s1.y}` : `M${s0.x},${s0.y} L${s1.x},${s1.y}`;
        mid = bend ? { x: 0.25 * s0.x + 0.5 * ctrl.x + 0.25 * s1.x, y: 0.25 * s0.y + 0.5 * ctrl.y + 0.25 * s1.y } : { x: mx, y: my };
      }
    }
    const pathEl = s('path', { d, class: 'w-graphs-edge', 'marker-end': `url(#${id}-m)` });
    const hit = s('path', { d, class: 'w-graphs-edgehit' });
    const g = s('g', { class: 'w-graphs-e' }, hit, pathEl);
    if (opts.onEdgeClick) { g.classList.add('is-click'); g.addEventListener('click', () => opts.onEdgeClick(i)); }
    gEdges.appendChild(g);
    let lab = null;
    const usesTxt = showDU && e.uses && e.uses.length ? `u: ${e.uses.join(',')}` : '';
    const text = [e.label || '', usesTxt].filter(Boolean).join('  ');
    if (text) {
      lab = s('text', { x: mid.x, y: mid.y - 3, class: 'w-graphs-elabel', 'text-anchor': 'middle' });
      if (e.label) lab.appendChild(s('tspan', { class: 'w-graphs-elabel-t', text: e.label }));
      if (usesTxt) lab.appendChild(s('tspan', { class: 'w-graphs-du', x: mid.x, dy: e.label ? 12 : 0, text: usesTxt }));
      gLabels.appendChild(lab);
    }
    edgeRecs.push({ i, e, g, pathEl, lab, k });
  });

  // ---- nodes
  const nodeRecs = new Map();
  for (const n of nodes) {
    const c = P.get(n.id);
    const sh = nodeSize(n.label);
    const g = s('g', { class: 'w-graphs-n', transform: `translate(${c.x},${c.y})`, 'data-node': n.id });
    if (n.initial) {
      const top = sh.circle ? R : sh.h / 2;
      g.appendChild(s('path', { d: `M${-22},${-top - 20} L${-4},${-top - 2}`, class: 'w-graphs-initarrow', 'marker-end': `url(#${id}-m)` }));
    }
    const shape = sh.circle ? s('circle', { r: R, class: 'w-graphs-shape' }) : s('rect', { x: -sh.w / 2, y: -sh.h / 2, width: sh.w, height: sh.h, rx: 10, class: 'w-graphs-shape' });
    g.appendChild(shape);
    if (n.final) g.appendChild(sh.circle ? s('circle', { r: R - 4, class: 'w-graphs-final' }) : s('rect', { x: -sh.w / 2 + 3.5, y: -sh.h / 2 + 3.5, width: sh.w - 7, height: sh.h - 7, rx: 7, class: 'w-graphs-final' }));
    g.appendChild(s('text', { class: 'w-graphs-nlabel', 'text-anchor': 'middle', dy: '0.35em', text: n.label }));
    if (showDU) {
      const parts = [];
      if (n.defs && n.defs.length) parts.push(`d: ${n.defs.join(',')}`);
      if (n.uses && n.uses.length) parts.push(`u: ${n.uses.join(',')}`);
      if (parts.length) {
        const t = s('text', { class: 'w-graphs-du', 'text-anchor': 'middle', y: (sh.circle ? R : sh.h / 2) + 13 });
        parts.forEach((p, j) => t.appendChild(s('tspan', { x: 0, dy: j ? 12 : 0, text: p })));
        g.appendChild(t);
      }
    }
    const tip = [n.label, n.note ? n.note.replace(/<[^>]+>/g, '') : '', n.defs && n.defs.length ? `def: ${n.defs.join(', ')}` : '', n.uses && n.uses.length ? `use: ${n.uses.join(', ')}` : ''].filter(Boolean).join(' — ');
    g.appendChild(s('title', { text: tip }));
    if (opts.clickable) {
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', `node ${n.label}`);
      g.classList.add('is-click');
      g.addEventListener('click', () => opts.onNodeClick && opts.onNodeClick(n.id));
      g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); opts.onNodeClick && opts.onNodeClick(n.id); } });
    }
    if (opts.onNodeHover) {
      g.addEventListener('mouseenter', () => opts.onNodeHover(n.id));
      g.addEventListener('mouseleave', () => opts.onNodeHover(null));
      g.addEventListener('focus', () => opts.onNodeHover(n.id));
      g.addEventListener('blur', () => opts.onNodeHover(null));
    }
    gNodes.appendChild(g);
    nodeRecs.set(n.id, g);
  }

  const el = h('div', { class: 'w-graphs-canvas' }, svg);
  const NODE_CLS = ['on', 'hl', 'ok', 'warn', 'bad', 'dim', 'cur', 'start'];
  const setMarker = (rec) => {
    const c = ['bad', 'warn', 'ok', 'hl', 'on', 'dim'].find((k) => rec.g.classList.contains(`is-${k}`));
    rec.pathEl.setAttribute('marker-end', `url(#${id}-m${c || ''})`);
  };
  const api = {
    el, svg, width: W, height: H,
    setNodeClass(nid, cls, on = true) { const g = nodeRecs.get(nid); if (g) g.classList.toggle(`is-${cls}`, on); },
    setEdgeClass(from, to, cls, on = true) {
      for (const r of edgeRecs) if (r.e.from === from && r.e.to === to) { r.g.classList.toggle(`is-${cls}`, on); if (r.lab) r.lab.classList.toggle(`is-${cls}`, on); setMarker(r); }
    },
    setEdgeClassAt(i, cls, on = true) { const r = edgeRecs.find((x) => x.i === i); if (r) { r.g.classList.toggle(`is-${cls}`, on); if (r.lab) r.lab.classList.toggle(`is-${cls}`, on); setMarker(r); } },
    clear(cls) {
      const list = cls ? [cls] : NODE_CLS;
      for (const g of nodeRecs.values()) list.forEach((c) => g.classList.remove(`is-${c}`));
      for (const r of edgeRecs) { list.forEach((c) => { r.g.classList.remove(`is-${c}`); if (r.lab) r.lab.classList.remove(`is-${c}`); }); setMarker(r); }
    },
    highlightPath(path, cls = 'hl') {
      if (!path) return;
      path.forEach((n) => api.setNodeClass(n, cls));
      for (let j = 0; j + 1 < path.length; j++) api.setEdgeClass(path[j], path[j + 1], cls);
    },
    flash(nid) { const g = nodeRecs.get(nid); if (!g) return; g.classList.remove('is-shake'); void g.getBoundingClientRect(); g.classList.add('is-shake'); },
    focusNode(nid) { const g = nodeRecs.get(nid); if (g && g.focus) g.focus(); },
    destroy() { el.remove(); },
  };
  return api;
}
