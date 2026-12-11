import { h, s, clear, tryLine, segmented, defineWidget, safely } from './dom.js';
import { checkYoyoConfig, chain, trace, methodColumns } from './logic/yoyo.js';
import { YOYO_DEMO, ACB_DEMO, SDA_DEMO, SDIH_DEMO } from './logic/demos.js';

// config.preset: 'acb' (constructor calls an overridden method), 'sda' (override skips a definition),
// 'sdih' (override defines a hiding variable instead); otherwise the book's A/B/C hierarchy or config.classes.
const PRESETS = { acb: ACB_DEMO, sda: SDA_DEMO, sdih: SDIH_DEMO };

let uid = 0;

function impl(root, config, ctx) {
  const preset = Object.prototype.hasOwnProperty.call(PRESETS, config.preset) ? PRESETS[config.preset] : null;
  const cfg = preset ? { ...preset, ...config, classes: preset.classes } : config.classes ? config : { ...YOYO_DEMO, ...config };
  checkYoyoConfig(cfg);
  const names = cfg.classes.map((c) => c.name);
  let actual = names.includes(config.actual) ? config.actual : names[names.length - 1];
  // Constructor presets start at the chosen actual type's own constructor (choosing C runs C(), not D()).
  const startFor = (t) => (cfg.ctor ? `${t}()` : cfg.start || methodColumns(cfg)[0]);
  let start = startFor(actual);
  let shown = 0; let timer = null;
  const mid = `w-prc-yy-${++uid}`;

  root.append(tryLine(`Choose the actual type of the object, then step through the call ${cfg.ctor ? 'new T() (the constructor of the actual type T)' : `${start}${start.endsWith(')') ? '' : '()'}`}. Watch execution bounce between levels of the hierarchy, and look for uses of state that nobody defined.`));
  const controls = h('div', { class: 'w-prc-row' },
    h('span', { class: 'w-prc-label', text: 'Actual type:' }),
    segmented(names, actual, (v) => { actual = v; start = startFor(v); shown = 0; stop(); update(); }, 'actual type'));
  const stepBtn = h('button', { type: 'button', class: 'w-prc-btn', on: { click: () => { stop(); shown = Math.min(shown + 1, total()); update(); } } }, 'Step ▶');
  const playBtn = h('button', { type: 'button', class: 'w-prc-btn', on: { click: () => (timer ? stop() : play()) } }, 'Play');
  const allBtn = h('button', { type: 'button', class: 'w-prc-btn', on: { click: () => { stop(); shown = total(); update(); } } }, 'Show all');
  const resetBtn = h('button', { type: 'button', class: 'w-prc-btn', on: { click: () => { stop(); shown = 0; update(); } } }, 'Reset');
  const svgWrap = h('div', { class: 'w-prc-svgwrap' });
  const log = h('ol', { class: 'w-prc-log', 'aria-live': 'polite' });
  root.append(controls, h('div', { class: 'w-prc-row' }, stepBtn, playBtn, allBtn, resetBtn), svgWrap, log);

  let cur = null;
  const total = () => (cur ? cur.events.length : 0);
  function play() { if (shown >= total()) shown = 0; playBtn.textContent = 'Pause'; timer = setInterval(() => { shown++; update(); if (shown >= total()) stop(); }, ctx && ctx.inDrawer ? 700 : 900); }
  function stop() { if (timer) clearInterval(timer); timer = null; playBtn.textContent = 'Play'; }

  function update() {
    safely(svgWrap, () => {
      cur = trace(cfg, actual, start, { initiallyDefined: cfg.initiallyDefined || [] });
      if (cur.error) throw new Error(cur.error);
      const rows = chain(cfg, actual);
      const cols = methodColumns(cfg);
      const CW = 64; const RH = 74; const PADL = 34; const PADT = 14;
      const W = PADL + cols.length * CW + 8; const H = PADT + rows.length * RH;
      const box = (cls, m) => ({ x: PADL + cols.indexOf(m) * CW + 6, y: PADT + rows.indexOf(cls) * RH + 14, w: CW - 12, h: 30 });
      const evs = cur.events.slice(0, shown);
      const visited = new Map(); evs.forEach((e) => { const k = `${e.cls}::${e.method}`; if (!visited.has(k)) visited.set(k, e.step + 1); });
      const bad = new Set(evs.filter((e) => e.undefinedUses.length).map((e) => `${e.cls}::${e.method}`));
      clear(svgWrap);
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'w-prc-svg', role: 'img', 'aria-label': `yo-yo graph for actual type ${actual}: ${shown} of ${cur.events.length} calls shown${cur.anomalies.length && shown >= cur.events.length ? `, ${cur.anomalies.length} anomal${cur.anomalies.length > 1 ? 'ies' : 'y'}` : ''}` },
        s('defs', null,
          s('marker', { id: mid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', fill: 'currentColor' }))));
      rows.forEach((cls, r) => {
        svg.append(s('text', { x: 4, y: PADT + r * RH + 34, class: 'w-prc-yy-cls' }, cls));
        if (r) svg.append(s('line', { x1: PADL, x2: W - 4, y1: PADT + r * RH + 2, y2: PADT + r * RH + 2, class: 'w-prc-yy-sep' }));
        const c = cfg.classes.find((x) => x.name === cls);
        for (const m of Object.keys(c.methods)) {
          const b = box(cls, m); const k = `${cls}::${m}`;
          svg.append(s('g', { class: 'w-prc-yy-m' + (visited.has(k) ? ' is-on' : '') + (bad.has(k) ? ' is-bad' : '') },
            s('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 6 }),
            s('text', { x: b.x + b.w / 2, y: b.y + 19, 'text-anchor': 'middle' }, m.endsWith(')') ? m : `${m}()`)));
        }
      });
      const arrow = (from, to, cls, i) => {
        const a = box(from.cls, from.method); const b = box(to.cls, to.method);
        const ax = a.x + a.w / 2 + (i % 3 - 1) * 6; const bx = b.x + b.w / 2 + (i % 3 - 1) * 6;
        let ay; let by;
        if (to.row > from.row) { ay = a.y + a.h; by = b.y; } else if (to.row < from.row) { ay = a.y; by = b.y + b.h; } else { ay = a.y + a.h / 2; by = b.y + b.h / 2; }
        const sameRow = to.row === from.row;
        const x1 = sameRow ? a.x + a.w : ax; const x2 = sameRow ? b.x : bx;
        return s('line', { x1, y1: ay, x2: sameRow && b.x < a.x ? b.x + b.w : x2, y2: by, class: cls, 'marker-end': `url(#${mid})` });
      };
      evs.forEach((e, i) => {
        if (e.caller === null) return;
        const p = cur.events[e.caller];
        const from = { cls: p.cls, method: p.method, row: rows.indexOf(p.cls) };
        if (e.staticCls && rows.includes(e.staticCls)) svg.append(arrow(from, { cls: e.staticCls, method: e.method, row: rows.indexOf(e.staticCls) }, 'w-prc-yy-ghost', i));
        svg.append(arrow(from, { cls: e.cls, method: e.method, row: rows.indexOf(e.cls) }, 'w-prc-yy-call' + (i === shown - 1 ? ' is-cur' : ''), i));
      });
      evs.forEach((e) => { const b = box(e.cls, e.method); svg.append(s('text', { x: b.x + b.w - 2, y: b.y - 3, class: 'w-prc-yy-step', 'text-anchor': 'end' }, String(e.step + 1))); });
      svgWrap.append(svg);

      clear(log);
      evs.forEach((e) => {
        const caller = e.caller === null ? 'client calls' : `${cur.events[e.caller].cls}::${cur.events[e.caller].method} calls`;
        const parts = [h('b', { text: `${e.cls}::${e.method}` }), ` — ${caller} ${e.method}`];
        if (e.staticCls) parts.push(h('span', { class: 'w-prc-chip', text: `source names ${e.staticCls}::${e.method}, but ${e.cls} overrides it` }));
        if (e.defs.length) parts.push(h('span', { class: 'w-prc-chip is-ok', text: `defines ${e.defs.join(', ')}` }));
        e.uses.forEach((u) => parts.push(h('span', { class: 'w-prc-chip' + (e.undefinedUses.includes(u) ? ' is-bad' : ' is-ok'), text: e.undefinedUses.includes(u) ? `uses ${u} — never defined on this path!` : `uses ${u}` })));
        log.append(h('li', { class: e.undefinedUses.length ? 'is-bad' : '' }, parts));
      });
      if (shown >= total() && total()) {
        const n = cur.anomalies.length;
        log.append(h('li', { class: 'w-prc-verdict ' + (n ? 'is-bad' : 'is-good'), text: n ? `${n} data flow anomal${n > 1 ? 'ies' : 'y'} for actual type ${actual}: ${cur.anomalies.map((a) => `${a.variable} in ${a.at}`).join('; ')}.` : `No anomaly for actual type ${actual}: every use is preceded by a definition.` }));
      }
      stepBtn.disabled = shown >= total();
    });
  }
  update();
  return { destroy: stop };
}

export default defineWidget({
  type: 'prc-yoyo',
  title: 'Yo-yo graph',
  demo: { actual: 'C' },
  impl,
});
