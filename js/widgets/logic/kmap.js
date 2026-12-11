// lg-kmap — 2–4 clause Karnaugh map: edit cells, see prime implicants, minimal DNFs of
// f and f̄, unique true points, near false points, and check IC / UTPC / CUTPNFP test sets.
import { h, s, clear, tryLine, challenge, errorBox, safeMount, seg, btn, litsNode, dnfNode } from './dom.js';
import { parse } from './expr.js';
import { fnOf, primeImplicants, minimalCovers, termLits, termHas } from './boolfn.js';
import { parseDnf, dnfFn, uniqueTruePoints, nearFalsePoints, dnfCheck, dnfMinimalSet, pointText } from './dnf.js';

const GRAY = { 1: [0, 1], 2: [0, 1, 3, 2] };
const COLORS = ['var(--accent)', 'var(--ok)', 'var(--warn)', 'var(--bad)', 'var(--accent-2)', 'var(--muted)'];

function layout(n) {
  const colVars = n === 2 ? 1 : 2; const rowVars = n - colVars;
  const cols = GRAY[colVars]; const rows = GRAY[rowVars];
  const cell = (ci, ri) => (cols[ci] << rowVars) | rows[ri];
  return { colVars, rowVars, cols, rows, cell };
}
const bin = (x, w) => x.toString(2).padStart(w, '0');

function runs(idxs, len) {
  const set = new Set(idxs); const out = []; let cur = null;
  for (let i = 0; i < len; i++) {
    if (set.has(i)) { if (!cur) { cur = [i, i]; out.push(cur); } else cur[1] = i; } else cur = null;
  }
  return out;
}

function mountKmap(el, cfg, ctx) {
  const compact = !!ctx.inDrawer;
  // ---- initial function
  let vars; let f;
  if (cfg.dnf) {
    const d = parseDnf(cfg.dnf, cfg.vars);
    vars = d.vars; f = dnfFn(d);
  } else if (cfg.predicate) {
    vars = Array.isArray(cfg.vars) ? cfg.vars : null;
    const p = parse(cfg.predicate, { clauses: vars || undefined });
    vars = p.clauses; f = fnOf(p.ast, vars.length);
  } else {
    vars = Array.isArray(cfg.vars) ? cfg.vars : 'abcd'.slice(0, typeof cfg.vars === 'number' ? cfg.vars : 3).split('');
    f = new Uint8Array(1 << vars.length);
    for (const m of cfg.cells || []) if (m >= 0 && m < f.length) f[m] = 1;
  }
  const n = vars.length;
  if (n < 2 || n > 4) throw new Error('A Karnaugh map here needs 2 to 4 clauses');
  if (vars.some((v) => v.length > 3)) throw new Error('Use short clause names (single letters) for the Karnaugh map');
  const L = layout(n);
  const st = { f, view: cfg.show === 'nf' ? 'nf' : 'f', cover: 0, sel: -1, mode: cfg.mode === 'tests' ? 'tests' : 'explore', picks: new Set(), crit: cfg.criterion || 'UTPC', editable: cfg.editable !== false };

  clear(el);
  el.appendChild(tryLine(cfg.try || (st.editable
    ? 'click cells to switch them between 0 and 1. Rectangles are the prime implicants of the minimal DNF; click an implicant in the list to see its unique true points (U) and near false points (N).'
    : 'click an implicant in the list to see its unique true points (U) and near false points (N); switch to “pick tests” to build a test set.')));
  if (cfg.challenge) { const ch = challenge(cfg.challenge); if (ch) el.appendChild(ch); }
  const top = h('div', { class: 'w-lg-controls' });
  el.appendChild(top);
  const main = h('div', { class: 'w-lg-kwrap' });
  el.appendChild(main);

  const viewFn = () => (st.view === 'f' ? st.f : st.f.map((v) => 1 - v));
  const onOf = (g) => { const o = []; for (let m = 0; m < g.length; m++) if (g[m]) o.push(m); return o; };
  const coverOf = (g) => {
    const on = onOf(g);
    if (!on.length) return { covers: [[]], primes: [] };
    if (on.length === g.length) return { covers: [[{ mask: 0, bits: 0 }]], primes: [{ mask: 0, bits: 0 }] };
    return { covers: minimalCovers(on, n), primes: primeImplicants(on, n) };
  };
  const toDnf = (terms) => ({ vars, n, terms: terms.map((t) => termLits(t, n)) });

  function render() {
    clear(top); clear(main);
    top.appendChild(h('div', { class: 'w-lg-ctl' }, h('span', { class: 'w-lg-lbl' }, 'Show'),
      seg([{ value: 'f', label: 'f' }, { value: 'nf', label: 'f̄ (negation)' }], st.view, (v) => { st.view = v; st.cover = 0; st.sel = -1; render(); }, 'Function shown')));
    if (!compact) top.appendChild(h('div', { class: 'w-lg-ctl' }, h('span', { class: 'w-lg-lbl' }, 'Clicking a cell'),
      seg([{ value: 'explore', label: st.editable ? 'edits f' : 'does nothing' }, { value: 'tests', label: 'picks a test' }], st.mode, (v) => { st.mode = v; render(); }, 'Cell click mode')));

    const g = viewFn();
    const { covers, primes } = coverOf(g);
    if (st.cover >= covers.length) st.cover = 0;
    const cover = covers[st.cover];
    const D = toDnf(cover);
    const coverKeys = new Set(cover.map((t) => `${t.mask}:${t.bits}`));
    const selTerm = st.sel >= 0 ? cover[st.sel] : null;
    const utp = new Set(selTerm ? uniqueTruePoints(D, st.sel) : []);
    const nfp = new Map();
    if (selTerm) termLits(selTerm, n).forEach((l, k) => { for (const m of nearFalsePoints(D, st.sel, k)) nfp.set(m, (nfp.get(m) || []).concat(vars[l.j])); });

    // ---- SVG map
    const C = compact ? 38 : 46; const ox = 58; const oy = 46;
    const W = ox + C * L.cols.length + 8; const H = oy + C * L.rows.length + 8;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'w-lg-ksvg', role: 'img', 'aria-label': 'Karnaugh map' });
    const colName = vars.slice(0, L.colVars).join(''); const rowName = vars.slice(L.colVars).join('');
    svg.appendChild(s('text', { x: 6, y: 16, class: 'w-lg-ktext w-lg-kaxis' }, `${rowName} \\ ${colName}`));
    L.cols.forEach((cb, ci) => svg.appendChild(s('text', { x: ox + ci * C + C / 2, y: oy - 10, 'text-anchor': 'middle', class: 'w-lg-ktext' }, bin(cb, L.colVars))));
    L.rows.forEach((rb, ri) => svg.appendChild(s('text', { x: ox - 10, y: oy + ri * C + C / 2 + 4, 'text-anchor': 'end', class: 'w-lg-ktext' }, bin(rb, L.rowVars))));
    for (let ci = 0; ci < L.cols.length; ci++) for (let ri = 0; ri < L.rows.length; ri++) {
      const m = L.cell(ci, ri);
      const picked = st.picks.has(m);
      const rect = s('rect', { x: ox + ci * C, y: oy + ri * C, width: C, height: C, class: 'w-lg-kcell' + (g[m] ? ' w-lg-kon' : '') + (picked ? ' w-lg-kpick' : ''), tabindex: 0, role: 'button', 'aria-label': `cell ${pointText(m, n)} = ${g[m]}` });
      const act = () => {
        if (st.mode === 'tests') { if (picked) st.picks.delete(m); else st.picks.add(m); }
        else if (st.editable) { st.f[m] = st.f[m] ? 0 : 1; st.sel = -1; st.cover = 0; }
        render();
      };
      rect.addEventListener('click', act);
      rect.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
      svg.appendChild(rect);
      svg.appendChild(s('text', { x: ox + ci * C + C / 2, y: oy + ri * C + C / 2 + 5, 'text-anchor': 'middle', class: 'w-lg-ktext w-lg-kval', 'pointer-events': 'none' }, g[m] ? '1' : '0'));
      if (utp.has(m)) svg.appendChild(s('text', { x: ox + ci * C + 4, y: oy + ri * C + 12, class: 'w-lg-ktext w-lg-kmark', 'pointer-events': 'none' }, 'U'));
      if (nfp.has(m)) svg.appendChild(s('text', { x: ox + ci * C + 4, y: oy + ri * C + C - 5, class: 'w-lg-ktext w-lg-kmark w-lg-knfp', 'pointer-events': 'none' }, 'N:' + nfp.get(m).join(',')));
      if (picked) svg.appendChild(s('circle', { cx: ox + ci * C + C - 9, cy: oy + ri * C + 9, r: 4, class: 'w-lg-kdot', 'pointer-events': 'none' }));
    }
    // implicant rectangles
    const drawn = st.showAll ? primes : cover;
    drawn.forEach((t, idx) => {
      if (t.mask === 0) return;
      const ci = []; const ri = [];
      L.cols.forEach((_, i) => { if (L.rows.some((__, r) => termHas(t, L.cell(i, r)))) ci.push(i); });
      L.rows.forEach((_, r) => { if (L.cols.some((__, i) => termHas(t, L.cell(i, r)))) ri.push(r); });
      const inCover = coverKeys.has(`${t.mask}:${t.bits}`);
      const ci2 = cover.findIndex((u) => u.mask === t.mask && u.bits === t.bits);
      const color = COLORS[(inCover ? ci2 : idx) % COLORS.length];
      const pad = 3 + (idx % 4) * 3;
      const selected = inCover && ci2 === st.sel;
      for (const [c0, c1] of runs(ci, L.cols.length)) for (const [r0, r1] of runs(ri, L.rows.length)) {
        svg.appendChild(s('rect', {
          x: ox + c0 * C + pad, y: oy + r0 * C + pad, width: (c1 - c0 + 1) * C - 2 * pad, height: (r1 - r0 + 1) * C - 2 * pad, rx: 8,
          class: 'w-lg-kimp' + (selected ? ' w-lg-ksel' : '') + (inCover ? '' : ' w-lg-kred'), style: `stroke:${color}`, 'pointer-events': 'none',
        }));
      }
    });
    main.appendChild(h('div', { class: 'w-lg-scroll' }, svg));

    // ---- side panel
    const side = h('div', { class: 'w-lg-kside' });
    const fname = st.view === 'f' ? 'f' : 'f̄';
    side.appendChild(h('div', null, h('b', null, `Minimal DNF of ${fname}: `), dnfNode(D.terms, vars)));
    if (covers.length > 1) {
      side.appendChild(h('div', { class: 'w-lg-small' }, `${covers.length} different minimal DNFs exist — `,
        seg(covers.map((_, i) => ({ value: i, label: `#${i + 1}` })), st.cover, (v) => { st.cover = v; st.sel = -1; render(); }, 'Choose minimal DNF')));
    }
    const list = h('ul', { class: 'w-lg-implist' });
    cover.forEach((t, i) => {
      if (t.mask === 0) return;
      list.appendChild(h('li', null, h('button', { type: 'button', class: 'w-lg-chip w-lg-chipbtn' + (i === st.sel ? ' w-lg-chip-sel' : ''), style: { borderColor: COLORS[i % COLORS.length] }, 'aria-pressed': String(i === st.sel), on: { click: () => { st.sel = i === st.sel ? -1 : i; render(); } } }, litsNode(termLits(t, n), vars))));
    });
    side.appendChild(h('div', { class: 'w-lg-small w-lg-muted' }, 'Implicants (click one):'));
    side.appendChild(list);
    const red = primes.filter((t) => !coverKeys.has(`${t.mask}:${t.bits}`));
    if (red.length) {
      side.appendChild(h('div', { class: 'w-lg-small' }, 'Other prime implicants, redundant here: ', red.map((t) => h('span', { class: 'w-lg-chip' }, litsNode(termLits(t, n), vars))), ' ',
        btn(st.showAll ? 'hide' : 'draw them', () => { st.showAll = !st.showAll; render(); })));
    }
    if (selTerm) {
      const pts = (arr) => arr.map((m) => pointText(m, n)).join(', ') || 'none';
      side.appendChild(h('div', { class: 'w-lg-small w-lg-detail' },
        h('div', null, h('b', null, 'Unique true points: '), pts([...utp])),
        termLits(selTerm, n).map((l, k) => h('div', null, h('b', null, `Near false points for ${vars[l.j]}: `), pts(nearFalsePoints(D, st.sel, k)))),
        h('div', { class: 'w-lg-muted' }, 'Points are written in clause order ' + vars.join('') + '.')));
    }
    if (st.mode === 'tests') {
      const fD = st.view === 'f' ? D : toDnf(coverOf(st.f).covers[0]);
      const nD = toDnf(coverOf(st.f.map((v) => 1 - v)).covers[0]);
      side.appendChild(h('div', { class: 'w-lg-ctl' }, seg(['IC', 'UTPC', 'CUTPNFP'].map((c) => ({ value: c, label: c })), st.crit, (v) => { st.crit = v; render(); }, 'DNF criterion')));
      const res = dnfCheck(fD, st.crit, [...st.picks], nD);
      side.appendChild(h('div', { class: 'w-lg-verdict ' + (res.satisfied && st.picks.size ? 'w-lg-good' : 'w-lg-pending') },
        h('div', { class: 'w-lg-vsum' }, `${st.crit}: ${res.metCount}/${res.feasibleCount} requirements met` + (res.satisfied && st.picks.size ? ' ✓' : '')),
        res.trs.map((t) => h('div', { class: 'w-lg-vline ' + (t.status === 'met' ? 'w-lg-ok' : 'w-lg-bad') }, (t.status === 'met' ? '✓ ' : '✗ ') + t.label))));
      side.appendChild(h('div', { class: 'w-lg-tools' },
        btn('Smallest set', () => { st.picks = new Set(dnfMinimalSet(fD, st.crit, nD)); render(); }), btn('Clear', () => { st.picks.clear(); render(); })));
      side.appendChild(h('div', { class: 'w-lg-small w-lg-muted' }, 'Tests: ' + ([...st.picks].map((m) => pointText(m, n)).join(', ') || 'none yet')));
    }
    main.appendChild(side);
  }
  render();
  return { destroy() { clear(el); } };
}

export default {
  type: 'lg-kmap',
  title: 'Karnaugh map: prime implicants, unique true points, near false points',
  demo: { dnf: "bc' + ab + ac + b'c", vars: ['a', 'b', 'c'], editable: true },
  mount(el, config, ctx) { return safeMount(el, () => mountKmap(el, config || {}, ctx || {})); },
};
void errorBox;
