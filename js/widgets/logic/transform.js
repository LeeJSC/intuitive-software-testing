// lg-transform — predicate transformation issues (book §3.3.1): rewrite a multi-clause
// `if` into nested single-clause ifs and compare branch coverage of the rewrite with CACC
// on the original.
import { h, clear, tryLine, challenge, safeMount, seg, btn, tf } from './dom.js';
import { makeModel, check, minimalSet } from './criteria.js';

/** Decision tree; mode 'simplified' stops when the rest is constant and skips irrelevant clauses. */
export function buildTree(model, mode) {
  const n = model.n; let ids = 0;
  const fnAt = (fixed) => {
    // values of p over all completions of fixed (array of true/false/undefined)
    const out = [];
    for (const row of model.rows) if (row.vals.every((v, j) => fixed[j] === undefined || fixed[j] === v)) out.push(row.p);
    return out;
  };
  const depends = (fixed, j) => model.rows.some((row) => row.vals.every((v, k) => k === j || fixed[k] === undefined || fixed[k] === v) && model.p(row.r) !== model.p(model.flip(row.r, j)));
  function go(fixed, depth) {
    const vals = fnAt(fixed);
    const constant = vals.every((v) => v === vals[0]);
    let next = -1;
    for (let j = 0; j < n; j++) if (fixed[j] === undefined && (mode === 'expanded' || depends(fixed, j))) { next = j; break; }
    if (next < 0 || (mode !== 'expanded' && constant)) return { leaf: true, p: vals[0], id: ids++, fixed: fixed.slice() };
    const node = { leaf: false, j: next, id: ids++, fixed: fixed.slice() };
    const ft = fixed.slice(); ft[next] = true; node.T = go(ft, depth + 1);
    const ff = fixed.slice(); ff[next] = false; node.F = go(ff, depth + 1);
    return node;
  }
  return go(Array(n).fill(undefined), 0);
}
function reaches(node, vals) { return node.fixed.every((v, j) => v === undefined || v === vals[j]); }

function mountTransform(el, cfg, ctx) {
  const m = makeModel(cfg.predicate || '(a && b) || c');
  const st = { mode: cfg.version === 'expanded' ? 'expanded' : 'simplified', picks: new Set(Array.isArray(cfg.picks) ? cfg.picks : []) };
  clear(el);
  el.appendChild(tryLine(cfg.try || 'tick rows until every branch of the rewritten (nested) version is covered. Then look at the CACC verdict for the original single <code>if</code>.'));
  if (cfg.challenge) { const ch = challenge(cfg.challenge); if (ch) el.appendChild(ch); }
  const body = h('div', { class: 'w-lg-body' });
  el.appendChild(body);
  function render() {
    clear(body);
    body.appendChild(h('div', { class: 'w-lg-ctl' }, h('span', { class: 'w-lg-lbl' }, 'Rewrite'),
      seg([{ value: 'simplified', label: 'tidy nested ifs' }, { value: 'expanded', label: 'fully expanded' }], st.mode, (v) => { st.mode = v; render(); }, 'Rewrite style')));
    const tree = buildTree(m, st.mode);
    const pickedVals = [...st.picks].map((r) => m.rows[r - 1].vals);
    let branches = 0; let covered = 0;
    const lines = [];
    const ind = (d) => '  '.repeat(d);
    function emit(node, d) {
      if (node.leaf) {
        const hit = pickedVals.some((v) => reaches(node, v));
        lines.push({ text: ind(d) + (node.p ? 'S1;' : 'S2;'), cls: hit ? 'w-lg-lt' : '' });
        return;
      }
      const tHit = pickedVals.some((v) => reaches(node.T, v)); const fHit = pickedVals.some((v) => reaches(node.F, v));
      branches += 2; covered += (tHit ? 1 : 0) + (fHit ? 1 : 0);
      lines.push({ text: `${ind(d)}if (${m.names[node.j]})`, cls: '', badge: [tHit, fHit] });
      emit(node.T, d + 1);
      lines.push({ text: `${ind(d)}else`, cls: '' });
      emit(node.F, d + 1);
    }
    emit(tree, 0);
    const orig = h('pre', { class: 'w-lg-pre' }, `if (${m.src.trim()})\n  S1;\nelse\n  S2;`);
    const pre = h('pre', { class: 'w-lg-pre' }, lines.map((l) => h('div', { class: 'w-lg-line ' + l.cls }, l.text,
      l.badge ? h('span', { class: 'w-lg-small' }, '   ', h('span', { class: l.badge[0] ? 'w-lg-ok' : 'w-lg-muted' }, l.badge[0] ? '✓T' : '·T'), ' ', h('span', { class: l.badge[1] ? 'w-lg-ok' : 'w-lg-muted' }, l.badge[1] ? '✓F' : '·F')) : null)));
    body.appendChild(h('div', { class: 'w-lg-split' }, h('div', null, h('div', { class: 'w-lg-small w-lg-muted' }, 'Original'), orig), h('div', null, h('div', { class: 'w-lg-small w-lg-muted' }, `Rewritten (${branches / 2} single-clause ifs)`), h('div', { class: 'w-lg-scroll' }, pre))));
    const t = h('table', { class: 'w-lg-table' });
    t.appendChild(h('thead', null, h('tr', null, h('th', null, 'test'), h('th', null, '#'), m.names.map((x) => h('th', null, x)), h('th', null, 'p'))));
    const tb = h('tbody');
    for (const row of m.rows) {
      const cb = h('input', { type: 'checkbox', checked: st.picks.has(row.r), 'aria-label': 'row ' + row.r });
      cb.addEventListener('change', () => { if (cb.checked) st.picks.add(row.r); else st.picks.delete(row.r); render(); });
      tb.appendChild(h('tr', { class: st.picks.has(row.r) ? 'w-lg-picked' : null }, h('td', null, cb), h('td', { class: 'w-lg-muted' }, row.r), row.vals.map((v) => h('td', null, tf(v))), h('td', null, tf(row.p))));
    }
    t.appendChild(tb);
    body.appendChild(h('div', { class: 'w-lg-scroll' }, t));
    const cacc = check(m, 'CACC', [...st.picks]);
    const allBranches = covered === branches;
    body.appendChild(h('div', { class: 'w-lg-verdict ' + (allBranches ? 'w-lg-good' : 'w-lg-pending'), 'aria-live': 'polite' },
      h('div', null, `Branch (predicate) coverage of the rewrite: ${covered}/${branches} outcomes ${allBranches ? '✓' : ''}`),
      h('div', { class: cacc.satisfied && st.picks.size ? 'w-lg-ok' : 'w-lg-bad' }, `CACC on the original predicate: ${cacc.metCount}/${cacc.feasibleCount} clauses ${cacc.satisfied && st.picks.size ? '✓' : '✗'}`),
      allBranches && !cacc.satisfied ? h('div', { class: 'w-lg-small' }, 'Every branch of the rewrite is covered, yet some clause was never shown to determine the original predicate.') : null));
    body.appendChild(h('div', { class: 'w-lg-tools' }, btn('A CACC set', () => { st.picks = new Set(minimalSet(m, 'CACC')); render(); }), btn('Clear', () => { st.picks.clear(); render(); })));
  }
  render();
  void ctx;
  return { destroy() { clear(el); } };
}

export default {
  type: 'lg-transform',
  title: 'Predicate transformation: nested ifs vs. CACC',
  demo: { predicate: '(a && b) || c', version: 'simplified', picks: [1, 3, 4, 5, 8] },
  mount(el, config, ctx) { return safeMount(el, () => mountTransform(el, config || {}, ctx || {})); },
};
