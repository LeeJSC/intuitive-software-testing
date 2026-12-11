// lg-fault-hunter — inject a DNF fault (Table 3.8 classes), hunt it with test points, and
// compare how IC, UTPC and CUTPNFP test sets fare against every fault class.
import { h, s, clear, tryLine, challenge, safeMount, seg, btn, tf, dnfNode, uid } from './dom.js';
import {
  parseDnf, negationDnf, generateFaults, FAULT_CLASSES, FAULT_EDGES, dnfMinimalSet, detectionByClass,
  pointText, dnfFn, minimality,
} from './dnf.js';

const POS = {
  LIF: [0.16, 0.07], LRF: [0.5, 0.2], TOF: [0.16, 0.36], LOF: [0.84, 0.36], LNF: [0.5, 0.52],
  'ORF+': [0.16, 0.68], 'ORF*': [0.84, 0.68], TNF: [0.5, 0.8], ENF: [0.5, 0.95],
};

/** SVG of the detection hierarchy; status: { cls: 'all' | 'some' | 'none' | 'na' } */
export function hierarchySvg(status = {}, compact = false) {
  const W = compact ? 280 : 340; const H = compact ? 260 : 300;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'w-lg-hsvg', role: 'img', 'aria-label': 'Fault detection hierarchy: an arrow X → Y means detecting all X faults guarantees detecting all Y faults' });
  const mid = uid('lg-arrow');
  const defs = s('defs', null, s('marker', { id: mid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'w-lg-harrow' })));
  svg.appendChild(defs);
  const P = (c) => [POS[c][0] * (W - 60) + 30, POS[c][1] * (H - 30) + 14];
  for (const [a, b] of FAULT_EDGES) {
    const [x1, y1] = P(a); const [x2, y2] = P(b);
    const dx = x2 - x1; const dy = y2 - y1; const len = Math.hypot(dx, dy);
    const k1 = 14 / len; const k2 = 16 / len;
    svg.appendChild(s('line', { x1: x1 + dx * k1, y1: y1 + dy * k1, x2: x2 - dx * k2, y2: y2 - dy * k2, class: 'w-lg-hedge', 'marker-end': `url(#${mid})` }));
  }
  for (const c of Object.keys(POS)) {
    const [x, y] = P(c);
    const st = status[c] || 'na';
    svg.appendChild(s('g', null,
      s('rect', { x: x - 26, y: y - 11, width: 52, height: 22, rx: 6, class: `w-lg-hnode w-lg-h-${st}` }),
      s('text', { x, y: y + 4, 'text-anchor': 'middle', class: 'w-lg-htext' }, c),
      s('title', null, FAULT_CLASSES.find((f) => f.id === c).name)));
  }
  return svg;
}

function mountFaults(el, cfg, ctx) {
  const compact = !!ctx.inDrawer;
  const d = parseDnf(cfg.dnf || 'ab + cd', cfg.vars);
  const n = d.n;
  const vars = d.vars;
  const minim = minimality(d);
  const nd = negationDnf(d);
  const faults = generateFaults(d);
  const classes = (Array.isArray(cfg.classes) && cfg.classes.length ? cfg.classes : FAULT_CLASSES.map((c) => c.id)).filter((c) => FAULT_CLASSES.some((f) => f.id === c));
  const fv = dnfFn(d);
  const points = Array.from({ length: 1 << n }, (_, i) => (1 << n) - 1 - i); // TT…T first
  const st = { cls: cfg.faultClass && classes.includes(cfg.faultClass) ? cfg.faultClass : classes[0], fault: null, revealed: false, picks: new Set(), set: 'mine', hunts: 0 };
  const mode = cfg.mode || 'both';

  clear(el);
  el.appendChild(tryLine(cfg.try || 'inject a hidden fault, then tick test points until one exposes it (the faulty output differs from f). Then compare which criterion guarantees catching which fault class.'));
  if (cfg.challenge) { const ch = challenge(cfg.challenge); if (ch) el.appendChild(ch); }
  el.appendChild(h('div', { class: 'w-lg-pred' }, h('span', { class: 'w-lg-muted' }, 'f = '), dnfNode(d.terms, vars),
    minim.minimal ? null : h('span', { class: 'w-lg-note w-lg-warn' }, ' (not minimal DNF — results may surprise)')));
  const hunt = h('div', { class: 'w-lg-section' });
  const crit = h('div', { class: 'w-lg-section' });
  if (mode !== 'criteria') el.appendChild(hunt);
  if (mode !== 'hunt') el.appendChild(crit);

  function inject() {
    const pool = faults.filter((f) => f.cls === st.cls && !f.equivalent);
    st.fault = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    st.revealed = false; st.picks.clear(); st.hunts++;
    renderHunt(); renderCrit();
  }

  function renderHunt() {
    clear(hunt);
    hunt.appendChild(h('h4', { class: 'w-lg-h' }, '1 · Hunt a hidden fault'));
    const sel = h('select', { class: 'w-lg-select', 'aria-label': 'Fault class' }, classes.map((c) => {
      const fc = FAULT_CLASSES.find((x) => x.id === c);
      return h('option', { value: c, selected: c === st.cls }, `${c} — ${fc.what}`);
    }));
    sel.addEventListener('change', () => { st.cls = sel.value; inject(); });
    hunt.appendChild(h('div', { class: 'w-lg-tools' }, sel, btn(st.fault ? 'Inject another' : 'Inject a hidden fault', inject, { primary: true })));
    if (!st.fault) {
      const pool = faults.filter((f) => f.cls === st.cls);
      if (pool.length && pool.every((f) => f.equivalent)) hunt.appendChild(h('p', { class: 'w-lg-muted' }, `Every ${st.cls} fault of this predicate is equivalent to f — no test can reveal it.`));
      else if (!pool.length) hunt.appendChild(h('p', { class: 'w-lg-muted' }, `This predicate has no ${st.cls} faults.`));
      return;
    }
    const g = st.fault.fn;
    const caught = [...st.picks].filter((m) => g[m] !== fv[m]);
    const t = h('table', { class: 'w-lg-table' });
    t.appendChild(h('thead', null, h('tr', null, h('th', null, 'test'), vars.map((v) => h('th', null, v)), h('th', null, 'f (expected)'), h('th', null, 'faulty program'))));
    const tb = h('tbody');
    for (const m of points) {
      const picked = st.picks.has(m);
      const cb = h('input', { type: 'checkbox', checked: picked, 'aria-label': 'test ' + pointText(m, n) });
      cb.addEventListener('change', () => { if (cb.checked) st.picks.add(m); else st.picks.delete(m); renderHunt(); renderCrit(); });
      const diff = g[m] !== fv[m];
      tb.appendChild(h('tr', { class: picked ? (diff ? 'w-lg-caught' : 'w-lg-picked') : null },
        h('td', null, cb), pointText(m, n).split('').map((c) => h('td', null, tf(c === 'T'))), h('td', null, tf(!!fv[m])),
        h('td', null, picked || st.revealed ? h('span', null, tf(!!g[m]), diff ? h('b', { class: 'w-lg-bad' }, ' ≠ caught!') : '') : h('span', { class: 'w-lg-muted' }, '?'))));
    }
    t.appendChild(tb);
    hunt.appendChild(h('div', { class: 'w-lg-scroll' }, t));
    hunt.appendChild(h('div', { class: 'w-lg-verdict ' + (caught.length ? 'w-lg-good' : 'w-lg-pending'), 'aria-live': 'polite' },
      caught.length ? `Fault revealed by ${caught.map((m) => pointText(m, n)).join(', ')} after ${st.picks.size} test${st.picks.size === 1 ? '' : 's'}.` : `${st.picks.size} test${st.picks.size === 1 ? '' : 's'} so far — not revealed yet.`,
      ' ', st.revealed ? h('span', null, ' The fault: ', dnfNode(st.fault.form.terms, vars, st.fault.form), ` (${st.fault.desc}).`) : btn('Reveal the fault', () => { st.revealed = true; renderHunt(); })));
  }

  function renderCrit() {
    clear(crit);
    crit.appendChild(h('h4', { class: 'w-lg-h' }, mode === 'criteria' ? 'Which criterion catches which faults?' : '2 · Which criterion catches which faults?'));
    const opts = [{ value: 'IC', label: 'IC' }, { value: 'UTPC', label: 'UTPC' }, { value: 'CUTPNFP', label: 'CUTPNFP' }];
    if (mode !== 'criteria') opts.push({ value: 'mine', label: 'my tests' });
    if (st.set === 'mine' && mode === 'criteria') st.set = 'UTPC';
    crit.appendChild(seg(opts, st.set, (v) => { st.set = v; renderCrit(); }, 'Test set'));
    const pts = st.set === 'mine' ? [...st.picks] : dnfMinimalSet(d, st.set, nd);
    crit.appendChild(h('div', { class: 'w-lg-small' }, h('b', null, st.set === 'mine' ? 'Your tests: ' : `A smallest ${st.set} set: `), pts.map((m) => pointText(m, n)).join(', ') || 'none', ` (${pts.length})`));
    const res = detectionByClass(faults, pts);
    const status = {};
    const t = h('table', { class: 'w-lg-table' });
    t.appendChild(h('thead', null, h('tr', null, h('th', null, 'class'), h('th', null, 'detected'), h('th', null, 'equivalent'))));
    const tb = h('tbody');
    for (const fc of FAULT_CLASSES) {
      const r = res[fc.id];
      if (!r || !r.total) { status[fc.id] = 'na'; tb.appendChild(h('tr', null, h('td', { title: fc.name }, fc.id), h('td', { class: 'w-lg-muted' }, '—'), h('td', { class: 'w-lg-muted' }, r ? String(r.equivalent) : '0'))); continue; }
      status[fc.id] = r.detected === r.total ? 'all' : r.detected ? 'some' : 'none';
      tb.appendChild(h('tr', { class: r.detected === r.total ? 'w-lg-okrow' : null }, h('td', { title: fc.name }, fc.id),
        h('td', null, `${r.detected} / ${r.total}`, r.detected === r.total ? h('span', { class: 'w-lg-ok' }, ' ✓') : ''), h('td', { class: 'w-lg-muted' }, String(r.equivalent))));
    }
    t.appendChild(tb);
    const wrap = h('div', { class: 'w-lg-split' }, h('div', { class: 'w-lg-scroll' }, t), h('div', null, hierarchySvg(status, compact),
      h('div', { class: 'w-lg-small w-lg-muted' }, h('span', { class: 'w-lg-sw w-lg-sw-all' }), ' all caught ', h('span', { class: 'w-lg-sw w-lg-sw-some' }), ' some ', h('span', { class: 'w-lg-sw w-lg-sw-none' }), ' none')));
    crit.appendChild(wrap);
  }

  renderHunt(); renderCrit();
  return { destroy() { clear(el); } };
}

function mountHierarchy(el, cfg, ctx) {
  clear(el);
  el.appendChild(tryLine('hover a box for its full name. Follow the arrows: a test set guaranteed to catch every fault of a class also catches every fault downstream.'));
  const status = {};
  const todo = [...(Array.isArray(cfg.highlight) ? cfg.highlight : [])];
  while (todo.length) { const c = todo.pop(); if (status[c]) continue; status[c] = 'all'; for (const [a, b] of FAULT_EDGES) if (a === c) todo.push(b); }
  el.appendChild(hierarchySvg(status, !!ctx.inDrawer));
  return { destroy() { clear(el); } };
}

export const hierarchyWidget = {
  type: 'lg-fault-hierarchy',
  title: 'DNF fault detection hierarchy',
  demo: { highlight: ['TOF'] },
  mount(el, config, ctx) { return safeMount(el, () => mountHierarchy(el, config || {}, ctx || {})); },
};

export default {
  type: 'lg-fault-hunter',
  title: 'Fault hunter: DNF fault classes vs. IC, UTPC, CUTPNFP',
  demo: { dnf: 'ab + cd' },
  mount(el, config, ctx) { return safeMount(el, () => mountFaults(el, config || {}, ctx || {})); },
};
