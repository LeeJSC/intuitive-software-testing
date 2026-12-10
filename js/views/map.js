// #/map — the knowledge map: prerequisite DAG with pan/zoom, module filter,
// mastery colouring. Click a node to open its refresher.
import { h, s, icon } from '../dom.js';
import { icons } from '../icons.js';
import { app } from '../state.js';
import { href } from '../router.js';
import { conceptGraph, wireHover } from '../graphview.js';
import { moduleColor } from '../links.js';
import { MASTERY_LABEL } from '../store.js';
import { clamp } from '../util.js';

export function mapView(main, route, scope) {
  const model = app.model;
  document.title = 'Knowledge map · Intuitive Software Testing';
  const filter = route.params.m && model.module(route.params.m) ? route.params.m : '';
  const focusId = route.params.c && model.concept(route.params.c) ? route.params.c : null;

  const select = h('select', { class: 'select', 'aria-label': 'Filter by module' },
    h('option', { value: '' }, 'All modules'),
    model.modules.map((m) => h('option', { value: m.id, selected: m.id === filter }, `${m.part === 'toolkit' ? 'Toolkit · ' : ''}${m.title}`)));
  select.addEventListener('change', () => app.navigate(href('map', null, { m: select.value, c: focusId || '' }), { replace: true }));

  const canvas = h('div', { class: 'map-canvas', tabindex: '0', 'aria-label': 'Knowledge map. Drag to pan, scroll or +/- to zoom.' });
  const zoomBtn = (ic, label, fn) => h('button', { class: 'icon-btn', type: 'button', 'aria-label': label, title: label, onclick: fn }, icon(ic));
  const legend = h('div', { class: 'map-legend' },
    ['unseen', 'seen', 'new', 'shaky', 'got'].map((m) => h('span', { class: `lg-item m-${m}` }, h('span', { class: 'lg-sw' }), MASTERY_LABEL[m])));

  const page = h('section', { class: 'map-page' },
    h('header', { class: 'map-head' },
      h('div', null, h('h1', { tabindex: '-1' }, 'Knowledge map'),
        h('p', { class: 'muted small' }, 'Arrows point from a prerequisite to what builds on it. Colour = how well you know it. Click a node to refresh it.')),
      h('div', { class: 'map-tools' }, select,
        zoomBtn(icons.minus, 'Zoom out', () => zoomBy(1 / 1.25)),
        zoomBtn(icons.plus, 'Zoom in', () => zoomBy(1.25)),
        zoomBtn(icons.fit, 'Fit to screen', () => fit()))),
    legend,
    canvas);
  main.append(page);

  // which concepts?
  let ids; const faded = new Set();
  if (filter) {
    const m = model.module(filter);
    ids = [...m.concepts];
    const inside = new Set(ids);
    for (const id of m.concepts) for (const p of model.concept(id).prereqs) if (model.concept(p) && !inside.has(p)) { inside.add(p); ids.unshift(p); faded.add(p); }
  } else ids = model.concepts.map((c) => c.id);

  if (!ids.length) { canvas.append(h('p', { class: 'muted map-empty' }, 'No concepts loaded yet.')); return; }

  const g = conceptGraph({ ids, focusId, faded });
  const svg = s('svg', { class: 'map-svg', width: '100%', height: '100%' });
  const view = s('g', { class: 'viewport' });
  // move graph content into the viewport group
  for (const child of [...g.svg.childNodes]) view.append(child);
  svg.append(view);
  g.svg = svg;
  svg.classList.add('cgraph');
  canvas.append(svg);
  wireHover(svg, g.edgeEls, g.nodeEls);

  // module key (only modules present)
  const present = [...new Set(ids.map((id) => model.concept(id).module))];
  if (present.length > 1) {
    legend.append(h('span', { class: 'lg-sep' }), ...present.map((mid) => h('a', { class: 'lg-mod', href: href('map', null, { m: mid }), style: { '--mc': moduleColor(mid) } }, h('span', { class: 'swatch' }), model.module(mid).title)));
  } else if (filter) {
    legend.append(h('span', { class: 'lg-sep' }), h('a', { class: 'lg-mod', href: '#/map' }, 'Show all modules'));
  }

  // ---- pan / zoom
  let k = 1; let tx = 0; let ty = 0;
  const apply = () => view.setAttribute('transform', `translate(${tx.toFixed(1)},${ty.toFixed(1)}) scale(${k.toFixed(4)})`);
  const size = () => { const r = canvas.getBoundingClientRect(); return { w: r.width || 800, h: r.height || 500 }; };
  function fit() {
    const { w, h: hh } = size();
    k = clamp(Math.min(w / g.width, hh / g.height) * 0.96, 0.15, 1.4);
    tx = (w - g.width * k) / 2; ty = (hh - g.height * k) / 2;
    apply();
  }
  function zoomAt(f, cx, cy) {
    const nk = clamp(k * f, 0.15, 3);
    tx = cx - (cx - tx) * (nk / k); ty = cy - (cy - ty) * (nk / k); k = nk; apply();
  }
  function zoomBy(f) { const { w, h: hh } = size(); zoomAt(f, w / 2, hh / 2); }
  function centerOn(id) {
    const p = g.pos.get(id); if (!p) return;
    const { w, h: hh } = size();
    k = 1; tx = w / 2 - p.x; ty = hh / 2 - p.y; apply();
  }
  requestAnimationFrame(() => { if (focusId) centerOn(focusId); else fit(); });

  scope.on(canvas, 'wheel', (e) => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    zoomAt(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015)), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });

  const pointers = new Map();
  let dragged = false; let start = null; let pinch = null;
  scope.on(canvas, 'pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragged = false;
    start = { x: e.clientX, y: e.clientY, tx, ty };
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), k };
    }
  });
  scope.on(canvas, 'pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && pinch) {
      const [a, b] = [...pointers.values()];
      const r = canvas.getBoundingClientRect();
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAt((pinch.k * d / pinch.d) / k, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      dragged = true;
      return;
    }
    const dx = e.clientX - start.x; const dy = e.clientY - start.y;
    if (!dragged && Math.hypot(dx, dy) < 5) return;
    if (!dragged) { dragged = true; try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ } canvas.classList.add('dragging'); }
    tx = start.tx + dx; ty = start.ty + dy; apply();
  });
  const up = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    canvas.classList.remove('dragging');
    if (pointers.size === 1) { const [p] = [...pointers.values()]; start = { x: p.x, y: p.y, tx, ty }; }
  };
  scope.on(canvas, 'pointerup', up);
  scope.on(canvas, 'pointercancel', up);
  // a drag must not count as a click on a node
  scope.on(canvas, 'click', (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
  scope.on(canvas, 'keydown', (e) => {
    if (e.target !== canvas) return;
    const step = 60;
    if (e.key === '+' || e.key === '=') zoomBy(1.2);
    else if (e.key === '-') zoomBy(1 / 1.2);
    else if (e.key === '0') fit();
    else if (e.key === 'ArrowLeft') { tx += step; apply(); }
    else if (e.key === 'ArrowRight') { tx -= step; apply(); }
    else if (e.key === 'ArrowUp') { ty += step; apply(); }
    else if (e.key === 'ArrowDown') { ty -= step; apply(); }
    else return;
    e.preventDefault();
  });
  let rt = 0;
  scope.on(window, 'resize', () => { clearTimeout(rt); rt = setTimeout(fit, 150); });
  scope.add(() => clearTimeout(rt));
}
