// lg-predicate-lab — the centrepiece: truth table, determination, and live verdicts for
// PC, CC, CoC, GACC, CACC, RACC, GICC, RICC on a predicate of the learner's choice.
import { h, clear, tryLine, challenge, errorBox, safeMount, seg, btn, tf, safeStore, peekLink } from './dom.js';
import {
  makeModel, check, determination, requirements, witnesses, minimalSet, explainClause, bestEffortNotes,
  CRITERIA, CRITERION_NAMES,
} from './criteria.js';

const ACC = ['GACC', 'CACC', 'RACC'];
const ICC = ['GICC', 'RICC'];

function majorIndex(model, major) {
  if (major === undefined || major === null || major === '') return 0;
  if (typeof major === 'number') return major >= 0 && major < model.n ? major : 0;
  let i = model.names.indexOf(major);
  if (i < 0) i = model.clauses.indexOf(major);
  return i >= 0 ? i : 0;
}

function mountLab(el, cfg, ctx) {
  const store = safeStore(ctx);
  const compact = !!ctx.inDrawer;
  const allowed = Array.isArray(cfg.criteria) && cfg.criteria.length ? cfg.criteria.filter((c) => CRITERIA.includes(c)) : CRITERIA;
  const st = {
    src: (cfg.editable && store.get('src')) || cfg.predicate || 'a && (b || c)',
    constraint: cfg.constraint || '',
    crit: allowed.includes(cfg.criterion) ? cfg.criterion : allowed.includes('CACC') ? 'CACC' : allowed[0],
    major: cfg.major,
    picks: new Set(Array.isArray(cfg.picks) ? cfg.picks : []),
    model: null,
    error: '',
    showPairs: !!cfg.showPairs,
  };

  clear(el);
  el.appendChild(tryLine(cfg.try || (cfg.editable
    ? 'type any predicate (use <code>&amp;&amp;</code>, <code>||</code>, <code>!</code>, <code>-&gt;</code>, <code>^</code>, <code>&lt;-&gt;</code>), pick a criterion and a major clause, then tick rows until the verdict turns green.'
    : 'pick a criterion and a major clause, then tick rows of the truth table until every requirement is met.')));
  if (cfg.challenge) { const ch = challenge(cfg.challenge); if (ch) el.appendChild(ch); }

  // ---- editor
  let input; let cinput;
  if (cfg.editable && !compact) {
    input = h('input', { class: 'w-lg-input', type: 'text', value: st.src, 'aria-label': 'Predicate', spellcheck: 'false' });
    cinput = h('input', { class: 'w-lg-input w-lg-input-sm', type: 'text', value: st.constraint, placeholder: 'optional constraint, e.g. !(b && c)', 'aria-label': 'Constraint on clauses', spellcheck: 'false' });
    const apply = () => { st.src = input.value; st.constraint = cinput.value; st.picks.clear(); st.major = undefined; build(); store.set('src', st.src); };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') apply(); });
    cinput.addEventListener('keydown', (e) => { if (e.key === 'Enter') apply(); });
    const row = h('div', { class: 'w-lg-editor' },
      h('label', { class: 'w-lg-lbl' }, 'p = ', input), btn('Apply', apply, { primary: true }));
    const crow = h('div', { class: 'w-lg-editor' }, h('label', { class: 'w-lg-lbl w-lg-muted' }, 'constraint: ', cinput));
    el.appendChild(row); el.appendChild(crow);
    if (Array.isArray(cfg.presets) && cfg.presets.length) {
      const sel = h('select', { class: 'w-lg-select', 'aria-label': 'Example predicates' },
        h('option', { value: '' }, 'Examples…'),
        cfg.presets.map((p, i) => h('option', { value: String(i) }, p.label || p.predicate)));
      sel.addEventListener('change', () => {
        const p = cfg.presets[+sel.value]; if (!p) return;
        input.value = p.predicate; cinput.value = p.constraint || '';
        st.src = p.predicate; st.constraint = p.constraint || ''; st.picks.clear(); st.major = p.major; build();
        sel.value = '';
      });
      row.appendChild(sel);
    }
  }
  const body = h('div', { class: 'w-lg-body' });
  el.appendChild(body);

  function build() {
    try {
      // cfg.clauses fixes the column order (e.g. ['a','b','c']) — only for the configured predicate
      const order = Array.isArray(cfg.clauses) && st.src === cfg.predicate ? cfg.clauses : undefined;
      st.model = makeModel(st.src, { names: st.src === cfg.predicate ? cfg.names : undefined, clauses: order, constraint: st.constraint || undefined, infeasible: cfg.infeasible });
      st.error = '';
    } catch (e) {
      st.model = null; st.error = e.message;
    }
    if (st.model) st.majorIdx = majorIndex(st.model, st.major);
    render();
  }

  function render() {
    clear(body);
    if (!st.model) { body.appendChild(errorBox(st.error || 'Cannot read this predicate.')); return; }
    const m = st.model;
    if (!(st.majorIdx >= 0 && st.majorIdx < m.n)) st.majorIdx = 0;
    st.picks = new Set([...st.picks].filter((r) => r >= 1 && r <= m.size));
    const j = st.majorIdx;

    // legend for long clause texts
    const legendNeeded = m.names.some((nm, i) => nm !== m.clauses[i]);
    body.appendChild(h('div', { class: 'w-lg-pred' }, h('span', { class: 'w-lg-muted' }, 'p = '), h('code', null, displayPred(m))));
    if (legendNeeded) {
      body.appendChild(h('div', { class: 'w-lg-legend' }, m.names.map((nm, i) => h('span', { class: 'w-lg-chip' }, h('b', null, nm), ' : ', h('code', null, m.clauses[i])))));
    }

    // controls
    const controls = h('div', { class: 'w-lg-controls' });
    controls.appendChild(h('div', { class: 'w-lg-ctl' }, h('span', { class: 'w-lg-lbl' }, 'Criterion'),
      seg(allowed.map((c) => ({ value: c, label: c, title: CRITERION_NAMES[c] })), st.crit, (v) => { st.crit = v; render(); }, 'Criterion')));
    controls.appendChild(h('div', { class: 'w-lg-ctl' }, h('span', { class: 'w-lg-lbl' }, 'Major clause'),
      seg(m.names.map((nm, i) => ({ value: i, label: nm, title: m.clauses[i] })), j, (v) => { st.majorIdx = v; st.major = v; render(); }, 'Major clause')));
    body.appendChild(controls);

    // determination line
    const det = determination(m, j);
    const detLine = h('div', { class: 'w-lg-detline' },
      h('span', null, h('b', null, m.names[j]), ' determines p when ', h('code', { class: 'w-lg-pc' }, `p${sub(m.names[j])} = ${det.text}`)),
      det.always ? h('span', { class: 'w-lg-note' }, ' — always: inactive clause coverage is infeasible for ' + m.names[j]) : null,
      det.never ? h('span', { class: 'w-lg-note w-lg-warn' }, ` — never: ${m.names[j]} is redundant, so active clause coverage is infeasible (suspicious predicate!)`) : null,
      ' ', peekLink(ctx, 'finding-determination', 'how is this computed?'));
    body.appendChild(detLine);

    // truth table
    const isIcc = ICC.includes(st.crit);
    const table = h('table', { class: 'w-lg-table' });
    const head = h('tr', null,
      h('th', { title: 'Pick this row as a test' }, 'test'), h('th', null, '#'),
      m.names.map((nm, i) => h('th', { class: i === j ? 'w-lg-majorcol' : null, title: m.clauses[i] }, nm)),
      h('th', { class: 'w-lg-pcol' }, 'p'),
      h('th', { title: `Does ${m.names[j]} determine p in this row?` }, `p${sub(m.names[j])}`));
    table.appendChild(h('thead', null, head));
    const tb = h('tbody');
    for (const row of m.rows) {
      const isDet = m.det(row.r, j);
      const cls = [];
      if (!row.feasible) cls.push('w-lg-infeasible');
      else if (isIcc ? !isDet : isDet) cls.push(isIcc ? 'w-lg-inact' : 'w-lg-detrow');
      if (st.picks.has(row.r)) cls.push('w-lg-picked');
      const cb = h('input', { type: 'checkbox', checked: st.picks.has(row.r), disabled: !row.feasible, 'aria-label': `Use row ${row.r} as a test` });
      cb.addEventListener('change', () => { if (cb.checked) st.picks.add(row.r); else st.picks.delete(row.r); render(); });
      tb.appendChild(h('tr', { class: cls.join(' ') || null, title: row.feasible ? null : 'Infeasible: violates the constraint' },
        h('td', null, cb), h('td', { class: 'w-lg-muted' }, row.r),
        row.vals.map((v, i) => h('td', { class: i === j ? 'w-lg-majorcol' : null }, tf(v))),
        h('td', { class: 'w-lg-pcol' }, tf(row.p)),
        h('td', null, isDet ? h('span', { class: 'w-lg-ok', title: `${m.names[j]} determines p` }, '✓') : h('span', { class: 'w-lg-muted' }, '·'))));
    }
    table.appendChild(tb);
    body.appendChild(h('div', { class: 'w-lg-scroll' }, table));
    body.appendChild(h('div', { class: 'w-lg-key w-lg-muted' },
      isIcc ? h('span', null, h('span', { class: 'w-lg-sw w-lg-sw-inact' }), ` rows where ${m.names[j]} is inactive (does not determine p)`)
        : h('span', null, h('span', { class: 'w-lg-sw w-lg-sw-det' }), ` rows where ${m.names[j]} determines p`),
      m.feasibleRows.length < m.size ? h('span', null, ' · ', h('span', { class: 'w-lg-sw w-lg-sw-inf' }), ' infeasible rows') : null));

    // verdict
    const res = check(m, st.crit, [...st.picks]);
    const verdict = h('div', { class: 'w-lg-verdict ' + (res.satisfied && st.picks.size ? 'w-lg-good' : 'w-lg-pending'), 'aria-live': 'polite' });
    const summary = `${st.crit} (${CRITERION_NAMES[st.crit]}): ` + (res.satisfied && st.picks.size
      ? `satisfied with ${st.picks.size} test${st.picks.size === 1 ? '' : 's'} ✓`
      : `${res.metCount} of ${res.feasibleCount} requirements met`) + (res.infeasibleCount ? ` · ${res.infeasibleCount} infeasible` : '');
    verdict.appendChild(h('div', { class: 'w-lg-vsum' }, summary));
    if (ACC.includes(st.crit) || ICC.includes(st.crit)) {
      for (let k = 0; k < m.n; k++) {
        const ex = explainClause(m, st.crit, k, [...st.picks]);
        verdict.appendChild(h('div', { class: 'w-lg-vline ' + (ex.ok ? 'w-lg-ok' : ex.infeasible ? 'w-lg-muted' : 'w-lg-bad') }, (ex.ok ? '✓ ' : ex.infeasible ? '– ' : '✗ ') + ex.msg));
      }
    } else {
      verdict.appendChild(h('div', { class: 'w-lg-trs' }, res.trs.map((t) => h('span', { class: 'w-lg-chip ' + (t.status === 'met' ? 'w-lg-chip-ok' : t.status === 'infeasible' ? 'w-lg-chip-inf' : 'w-lg-chip-no') }, (t.status === 'met' ? '✓ ' : t.status === 'infeasible' ? '– ' : '✗ ') + t.label))));
    }
    if (res.infeasiblePicks.length) verdict.appendChild(h('div', { class: 'w-lg-vline w-lg-muted' }, `Rows ${res.infeasiblePicks.join(', ')} are infeasible and cannot be run.`));
    for (const note of bestEffortNotes(m, st.crit, [...st.picks])) verdict.appendChild(h('div', { class: 'w-lg-vline w-lg-note' }, note));
    body.appendChild(verdict);

    // pairs / witness helper
    if (!compact) {
      const tools = h('div', { class: 'w-lg-tools' },
        btn('Show a smallest test set', () => { st.picks = new Set(minimalSet(m, st.crit)); render(); }),
        btn('Clear', () => { st.picks.clear(); render(); }),
        (ACC.includes(st.crit) || ICC.includes(st.crit)) ? btn(st.showPairs ? 'Hide the options for ' + m.names[j] : 'Which rows work for ' + m.names[j] + '?', () => { st.showPairs = !st.showPairs; render(); }) : null);
      body.appendChild(tools);
      if (st.showPairs && (ACC.includes(st.crit) || ICC.includes(st.crit))) body.appendChild(pairPanel(m, j));
    }
  }

  function pairPanel(m, j) {
    const box = h('div', { class: 'w-lg-pairs' });
    const trs = requirements(m, st.crit).filter((t) => t.clause === j);
    const add = (rows) => { rows.forEach((r) => st.picks.add(r)); render(); };
    for (const tr of trs) {
      const w = witnesses(m, tr);
      const label = tr.arity === 2 ? `${tr.label}:` : `${tr.label}:`;
      box.appendChild(h('div', { class: 'w-lg-pairrow' }, h('span', { class: 'w-lg-muted' }, label + ' '),
        w.length ? w.map((x) => h('button', { type: 'button', class: 'w-lg-chip w-lg-chipbtn', title: 'Add to the test set', on: { click: () => add(x) } }, x.length === 2 ? `(${x[0]}, ${x[1]})` : `${x[0]}`))
          : h('span', { class: 'w-lg-bad' }, 'none — infeasible')));
    }
    if (st.crit === 'GACC') box.appendChild(h('div', { class: 'w-lg-muted w-lg-small' }, 'GACC treats the two rows independently: any true-row with any false-row.'));
    return box;
  }

  function displayPred(m) {
    // show with display names
    return showWith(m);
  }

  build();
  return { destroy() { clear(el); } };
}

import { show } from './expr.js';
function showWith(m) { return show(m.ast, m.names, 'math'); }
const sub = (x) => (x.length === 1 ? subscriptLetter(x) : '_' + x);
function subscriptLetter(c) {
  const map = { a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ' };
  return map[c] || '_' + c;
}
export { sub };

export default {
  type: 'lg-predicate-lab',
  title: 'Predicate lab: truth table, determination and clause criteria',
  demo: { predicate: 'a && (b || c)', criterion: 'CACC', major: 'a', editable: true,
    presets: [
      { label: 'a ∨ b', predicate: 'a || b' },
      { label: 'a ↔ b (GACC ≠ PC)', predicate: 'a <-> b', major: 'a' },
      { label: '(a ∨ b) ∧ c', predicate: '(a || b) && c' },
      { label: 'valve example (constraints)', predicate: 'a && (b || c)', constraint: '(a <-> !b) && !(b && c)' },
    ] },
  mount(el, config, ctx) { return safeMount(el, () => mountLab(el, config || {}, ctx || {})); },
};
