// lg-code-predicates — run a small Java-like method on your inputs, see which predicates
// are reached (reachability), the internal variables at each decision, which clauses
// determine each predicate, and build a test set that is checked against PC/CC/CACC/RACC.
import { h, clear, tryLine, challenge, safeMount, seg, btn, tf } from './dom.js';
import { PROGRAMS, reachableRows } from './programs.js';
import { makeModel, check, determination } from './criteria.js';
import { shortNames } from './expr.js';

const rowOf = (vals) => vals.reduce((m, v) => (m << 1) | (v ? 0 : 1), 0) + 1;
const cache = new Map();
function reach(prog) { if (!cache.has(prog.id)) cache.set(prog.id, reachableRows(prog)); return cache.get(prog.id); }

function mountCode(el, cfg, ctx) {
  const compact = !!ctx.inDrawer;
  const prog = PROGRAMS[cfg.program || 'tritype'];
  if (!prog) throw new Error(`Unknown program "${cfg.program}" (use ${Object.keys(PROGRAMS).join(', ')})`);
  const st = {
    input: Object.fromEntries(prog.inputs.map((i) => [i.name, cfg.input && cfg.input[i.name] !== undefined ? cfg.input[i.name] : i.def])),
    tests: Array.isArray(cfg.tests) ? cfg.tests.map((t) => ({ ...t })) : [],
    crit: ['PC', 'CC', 'CACC', 'RACC'].includes(cfg.criterion) ? cfg.criterion : 'CACC',
    focus: cfg.focus && prog.preds[cfg.focus] ? cfg.focus : null,
  };
  const models = Object.fromEntries(prog.predList.map((p) => [p.id, makeModel(p.expr)]));
  const R = reach(prog);
  for (const p of prog.predList) {
    const m = models[p.id];
    for (const row of m.rows) row.feasible = R[p.id].has(row.r);
    m.feasibleRows = m.rows.filter((x) => x.feasible).map((x) => x.r);
  }

  clear(el);
  el.appendChild(tryLine(cfg.try || 'enter inputs and run. Reached predicates light up (green = true, red = false). Add runs to your test set and watch the coverage table; aim for the criterion shown.'));
  if (cfg.challenge) { const ch = challenge(cfg.challenge); if (ch) el.appendChild(ch); }
  const top = h('div', { class: 'w-lg-split' });
  const codeBox = h('div', { class: 'w-lg-code' });
  const panel = h('div', { class: 'w-lg-cpanel' });
  top.appendChild(codeBox); top.appendChild(panel);
  el.appendChild(top);
  const below = h('div', { class: 'w-lg-body' });
  el.appendChild(below);

  let last = prog.run(st.input);

  function renderCode() {
    clear(codeBox);
    const byLine = new Map(last.trace.map((t) => [t.line, t]));
    const pre = h('pre', { class: 'w-lg-pre' });
    prog.listing.forEach((ln, i) => {
      const lineNo = i + 1;
      const t = byLine.get(lineNo);
      const isPred = prog.predList.some((p) => p.line === lineNo);
      const cls = t ? (t.value ? 'w-lg-lt' : 'w-lg-lf') : isPred ? 'w-lg-lun' : '';
      pre.appendChild(h('div', { class: 'w-lg-line ' + cls }, h('span', { class: 'w-lg-ln' }, String(lineNo).padStart(2, ' ')), ' ', ln));
    });
    codeBox.appendChild(h('div', { class: 'w-lg-scroll' }, pre));
  }

  function renderPanel() {
    clear(panel);
    const form = h('div', { class: 'w-lg-inputs' });
    for (const inp of prog.inputs) {
      let field;
      if (inp.kind === 'bool') {
        field = h('input', { type: 'checkbox', checked: !!st.input[inp.name] });
        field.addEventListener('change', () => { st.input[inp.name] = field.checked; });
      } else {
        field = h('input', { type: 'number', class: 'w-lg-num', value: String(st.input[inp.name]), min: inp.min, max: inp.max, step: 1 });
        field.addEventListener('input', () => { const v = parseInt(field.value, 10); if (Number.isFinite(v)) st.input[inp.name] = v; });
        field.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
      }
      form.appendChild(h('label', { class: 'w-lg-field' }, h('code', null, inp.name), field));
    }
    panel.appendChild(form);
    panel.appendChild(h('div', { class: 'w-lg-tools' }, btn('Run', run, { primary: true }), btn('Add run to test set', addTest)));
    panel.appendChild(h('div', { class: 'w-lg-out' }, 'returns ', h('b', null, last.outputText)));
    // trace
    const t = h('table', { class: 'w-lg-table w-lg-trace' });
    t.appendChild(h('thead', null, h('tr', null, h('th', null, 'pred'), h('th', null, 'clauses (✱ = determines p now)'), h('th', null, 'p'), h('th', null, 'internal'))));
    const tb = h('tbody');
    for (const tr of last.trace) {
      const m = models[tr.id];
      const r = rowOf(tr.clauses);
      tb.appendChild(h('tr', { class: st.focus === tr.id ? 'w-lg-picked' : null },
        h('td', null, h('b', null, tr.id)),
        h('td', { class: 'w-lg-left' }, tr.clauses.map((v, k) => h('span', { class: 'w-lg-cl' + (tr.evaluated.has(k) ? '' : ' w-lg-skipped'), title: (tr.evaluated.has(k) ? '' : 'not evaluated (short circuit) — ') + m.clauses[k] },
          h('code', null, m.names[k]), '=', tf(v, true), m.n > 1 && m.det(r, k) ? h('span', { class: 'w-lg-ok' }, '✱') : ''))),
        h('td', null, tf(tr.value)),
        h('td', { class: 'w-lg-muted w-lg-small' }, Object.entries(tr.locals).map(([k, v]) => `${k}=${v}`).join(' '))));
    }
    t.appendChild(tb);
    panel.appendChild(h('div', { class: 'w-lg-scroll' }, t));
    const unreached = prog.predList.filter((p) => !last.trace.some((x) => x.id === p.id)).map((p) => p.id);
    if (unreached.length) panel.appendChild(h('div', { class: 'w-lg-small w-lg-muted' }, 'Not reached by this run: ' + unreached.join(', ')));
  }

  function renderBelow() {
    clear(below);
    // legend of clause letters
    const legend = h('details', { class: 'w-lg-details', open: !compact && !!st.focus });
    legend.appendChild(h('summary', null, 'Clause names per predicate'));
    for (const p of prog.predList) {
      const m = models[p.id];
      if (m.n === 1 && m.names[0] === m.clauses[0]) continue;
      legend.appendChild(h('div', { class: 'w-lg-small' }, h('b', null, p.id + (p.book ? ` (book line ${p.book})` : '') + ': '), m.names.map((nm, i) => h('span', { class: 'w-lg-chip' }, h('b', null, nm), ' = ', h('code', null, m.clauses[i])))));
    }
    below.appendChild(legend);

    below.appendChild(h('div', { class: 'w-lg-ctl' }, h('span', { class: 'w-lg-lbl' }, 'Criterion'),
      seg(['PC', 'CC', 'CACC', 'RACC'].map((c) => ({ value: c, label: c })), st.crit, (v) => { st.crit = v; renderBelow(); }, 'Criterion')));
    // test list
    const list = h('div', { class: 'w-lg-tests' }, h('span', { class: 'w-lg-lbl' }, `Test set (${st.tests.length}): `),
      st.tests.length ? st.tests.map((t, i) => h('span', { class: 'w-lg-chip' }, prog.inputs.map((x) => (x.kind === 'bool' ? (t[x.name] ? x.name : '!' + x.name) : t[x.name])).join(', '),
        h('button', { type: 'button', class: 'w-lg-x', 'aria-label': 'remove test', on: { click: () => { st.tests.splice(i, 1); renderBelow(); } } }, '×'))) : h('span', { class: 'w-lg-muted' }, 'empty — run something and add it'));
    below.appendChild(list);
    // coverage table
    const runs = st.tests.map((t) => prog.run(t));
    const t = h('table', { class: 'w-lg-table' });
    t.appendChild(h('thead', null, h('tr', null, h('th', null, 'pred'), h('th', null, 'clauses'), h('th', null, 'rows reached'), h('th', null, st.crit), h('th', { class: 'w-lg-left' }, 'still missing'))));
    const tb = h('tbody');
    for (const p of prog.predList) {
      const m = models[p.id];
      const rows = []; for (const r of runs) for (const x of r.trace) if (x.id === p.id) rows.push(rowOf(x.clauses));
      const res = check(m, st.crit, rows);
      const missing = res.trs.filter((x) => x.status === 'unmet').map((x) => x.label.replace(/,.*$/, '') + (x.arity === 2 ? '' : ''));
      const inf = res.trs.filter((x) => x.status === 'infeasible').length;
      tb.appendChild(h('tr', { class: res.satisfied && rows.length ? 'w-lg-okrow' : null, on: { click: () => { st.focus = p.id; renderPanel(); } } },
        h('td', null, h('b', null, p.id)), h('td', null, String(m.n)),
        h('td', { class: 'w-lg-small' }, [...new Set(rows)].sort((a, b) => a - b).join(',') || '—'),
        h('td', null, `${res.metCount}/${res.feasibleCount}`, res.satisfied && rows.length ? h('span', { class: 'w-lg-ok' }, ' ✓') : '', inf ? h('span', { class: 'w-lg-muted', title: 'No input in the search domain makes these requirements true: they look infeasible.' }, ` (+${inf} infeasible)`) : ''),
        h('td', { class: 'w-lg-left w-lg-small' }, missing.slice(0, 3).join('; ') + (missing.length > 3 ? ' …' : ''))));
    }
    t.appendChild(tb);
    below.appendChild(h('div', { class: 'w-lg-scroll' }, t));
    if (st.focus) {
      const m = models[st.focus];
      if (m.n > 1) {
        below.appendChild(h('div', { class: 'w-lg-small' }, h('b', null, `${st.focus}: `), m.names.map((nm, j) => h('span', { class: 'w-lg-chip' }, `${nm} determines p when ${determination(m, j).text}`))));
      }
    }
    below.appendChild(h('div', { class: 'w-lg-small w-lg-muted' }, 'Rows use the book’s numbering (row 1 = all clauses true). “Infeasible” = no input in a small search domain reaches that combination at that predicate.'));
  }

  function run() { last = prog.run(st.input); renderCode(); renderPanel(); }
  function addTest() { run(); st.tests.push({ ...st.input }); renderBelow(); }

  renderCode(); renderPanel(); renderBelow();
  return { destroy() { clear(el); } };
}
void shortNames;

export default {
  type: 'lg-code-predicates',
  title: 'Logic coverage on code: reachability, internal variables, determination',
  demo: { program: 'tritype', criterion: 'CACC', focus: 'P6' },
  mount(el, config, ctx) { return safeMount(el, () => mountCode(el, config || {}, ctx || {})); },
};
