// Small DOM helpers shared by the foundations widgets. No DOM access at module top level.

// h('div', { class: 'x', text: 'hi', on: { click: fn }, attrs... }, ...children)
export function h(tag, props = {}, ...children) {
  const svg = tag.startsWith('svg:');
  const el = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag.slice(4)) : document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.setAttribute('class', v);
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'style' && typeof v === 'object') for (const [sk, sv] of Object.entries(v)) el.style.setProperty(sk.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()), sv);
    else if (k in el && !svg && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  return el;
}

export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }

export function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function showError(el, msg) {
  try {
    clear(el);
    el.appendChild(h('div', { class: 'w-fnd w-fnd-error', role: 'alert' }, h('b', { text: 'Widget error: ' }), String(msg)));
  } catch { /* ignore */ }
}

// Wrap a widget so that a bad config (or a bug) renders a message instead of throwing.
export function defineWidget(def) {
  const inner = def.mount;
  return {
    ...def,
    mount(el, config, ctx) {
      try {
        const res = inner(el, config && typeof config === 'object' ? config : {}, ctx || {});
        return res && typeof res.destroy === 'function' ? res : { destroy() {} };
      } catch (e) {
        showError(el, e && e.message ? e.message : e);
        return { destroy() {} };
      }
    },
  };
}

// Standard frame: root with class names, "Try this" line, returns root.
export function frame(el, name, tryHtml, ctx) {
  clear(el);
  const root = h('div', { class: `w-fnd w-fnd-${name}${ctx && ctx.inDrawer ? ' w-fnd-compact' : ''}` });
  if (tryHtml) root.appendChild(h('p', { class: 'w-fnd-try', html: '<b>Try this:</b> ' + tryHtml }));
  el.appendChild(root);
  return root;
}

// Storage wrapper tolerant of a missing ctx.storage
export function store(ctx) {
  const s = ctx && ctx.storage;
  return {
    get(k, d) { try { const v = s && s.get(k); return v === undefined || v === null ? d : v; } catch { return d; } },
    set(k, v) { try { if (s) s.set(k, v); } catch { /* ignore */ } },
  };
}

let uid = 0;
export function nextId(prefix = 'fnd') { uid += 1; return `${prefix}-${uid}-${Math.random().toString(36).slice(2, 7)}`; }

export function btn(label, onClick, cls = '') {
  return h('button', { type: 'button', class: 'w-fnd-btn' + (cls ? ' ' + cls : ''), on: { click: onClick } }, label);
}

export function pct(x) { return Math.round(x * 1000) / 10 + '%'; }

// open a concept refresher or lesson if the shell provides ctx
export function conceptLink(ctx, id, label, mode = 'peek') {
  return h('button', {
    type: 'button', class: 'w-fnd-link',
    on: { click: () => { try { if (ctx && typeof ctx[mode] === 'function') ctx[mode](id); } catch { /* ignore */ } } },
  }, label);
}

// --------- tiny SVG graph renderer shared by graph-play, fsm-sim and subsumption
// nodes: [{id,label,x,y (0..1)}], edges: [{from,to,label,dashed}]
export function drawGraph(svgW, svgH, nodes, edges, opts = {}) {
  const r = opts.r || 18;
  const markerId = nextId('arrow');
  const pad = opts.pad || 30;
  const pos = {};
  nodes.forEach((n) => {
    pos[n.id] = { x: pad + (n.x ?? 0.5) * (svgW - 2 * pad), y: pad + (n.y ?? 0.5) * (svgH - 2 * pad) };
  });
  const svg = h('svg:svg', { viewBox: `0 0 ${svgW} ${svgH}`, class: 'w-fnd-svg', role: 'img', 'aria-label': opts.label || 'graph' });
  const defs = h('svg:defs');
  const marker = h('svg:marker', { id: markerId, viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' },
    h('svg:path', { d: 'M0,0 L10,5 L0,10 z', class: 'w-fnd-arrowhead' }));
  defs.appendChild(marker);
  svg.appendChild(defs);
  const edgeEls = [];
  const gEdges = h('svg:g');
  const gNodes = h('svg:g');
  svg.appendChild(gEdges);
  svg.appendChild(gNodes);
  const hasRev = (e) => edges.some((f) => f.from === e.to && f.to === e.from && f !== e);
  for (const e of edges) {
    const a = pos[e.from]; const b = pos[e.to];
    if (!a || !b) continue;
    let d; let lx; let ly;
    if (e.from === e.to) {
      d = `M ${a.x - 8} ${a.y - r + 2} C ${a.x - 30} ${a.y - r - 34}, ${a.x + 30} ${a.y - r - 34}, ${a.x + 8} ${a.y - r + 2}`;
      lx = a.x; ly = a.y - r - 30;
    } else {
      const dx = b.x - a.x; const dy = b.y - a.y; const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len; const uy = dy / len;
      const sx = a.x + ux * r; const sy = a.y + uy * r; const ex = b.x - ux * (r + 2); const ey = b.y - uy * (r + 2);
      const bend = hasRev(e) ? 18 : (e.bend || 0);
      const mx = (sx + ex) / 2 - uy * bend; const my = (sy + ey) / 2 + ux * bend;
      d = `M ${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}`;
      // label: midpoint of the quadratic curve, nudged sideways
      const side = bend >= 0 ? 1 : -1;
      lx = 0.25 * sx + 0.5 * mx + 0.25 * ex - uy * 10 * side;
      ly = 0.25 * sy + 0.5 * my + 0.25 * ey + ux * 10 * side;
    }
    const path = h('svg:path', { d, class: 'w-fnd-edge' + (e.dashed ? ' w-fnd-edge-dashed' : ''), 'marker-end': `url(#${markerId})` });
    const g = h('svg:g', { class: 'w-fnd-edge-g' }, path);
    if (e.label) g.appendChild(h('svg:text', { x: lx, y: ly + 4, 'text-anchor': 'middle', class: 'w-fnd-edge-label' }, e.label));
    gEdges.appendChild(g);
    edgeEls.push({ e, g });
  }
  const nodeEls = {};
  for (const n of nodes) {
    const p = pos[n.id];
    const w = opts.box ? Math.max(2 * r, 9 * String(n.label ?? n.id).length + 16) : 0;
    const shape = opts.box
      ? h('svg:rect', { x: p.x - w / 2, y: p.y - r * 0.8, width: w, height: r * 1.6, rx: 6, class: 'w-fnd-node-shape' })
      : h('svg:circle', { cx: p.x, cy: p.y, r, class: 'w-fnd-node-shape' });
    const g = h('svg:g', { class: 'w-fnd-node', tabindex: opts.clickable ? '0' : null, role: opts.clickable ? 'button' : null, 'aria-label': String(n.label ?? n.id) }, shape);
    if (n.final && !opts.box) g.appendChild(h('svg:circle', { cx: p.x, cy: p.y, r: r - 4, class: 'w-fnd-node-ring' }));
    if (n.initial && !opts.box) g.appendChild(h('svg:path', { d: `M ${p.x - r - 16} ${p.y} L ${p.x - r - 2} ${p.y}`, class: 'w-fnd-edge', 'marker-end': `url(#${markerId})` }));
    g.appendChild(h('svg:text', { x: p.x, y: p.y + 4, 'text-anchor': 'middle', class: 'w-fnd-node-label' }, String(n.label ?? n.id)));
    gNodes.appendChild(g);
    nodeEls[n.id] = g;
  }
  return { svg, nodeEls, edgeEls, pos };
}
