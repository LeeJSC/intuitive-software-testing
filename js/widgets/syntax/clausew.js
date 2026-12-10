// syn-clause-mutants — why mutation subsumes clause coverage and GACC (book Figure 5.3):
// replace each clause by true and by false; a row of the truth table kills a mutant exactly when
// the clause has the opposite value AND determines the predicate.
import { h, clear, tryLine, errorBox, safeMount } from './dom.js';
import { clauseMutants } from './smv.js';

export const clauseMutantsWidget = {
  type: 'syn-clause-mutants',
  title: 'Clause mutants vs logic coverage',
  demo: { predicate: 'a && b' },
  mount(el, config, ctx) { return safeMount(el, () => build(el, config || {}, ctx || {})); },
};

function build(el, cfg) {
  const state = { pred: typeof cfg.predicate === 'string' ? cfg.predicate : 'a && b', picked: new Set(), err: null };
  const choices = Array.isArray(cfg.choices) ? cfg.choices : ['a && b', 'a || b', 'a ^ b', 'a && (b || c)'];

  function render() {
    clear(el);
    el.appendChild(tryLine('click rows of the truth table to build a test set. Kill all “clause → true/false” mutants and look at what that does to clause coverage.'));
    const bar = h('div', { class: 'w-syn-toolbar' }, h('span', { class: 'w-syn-label' }, 'Predicate: '),
      h('select', { 'aria-label': 'predicate', on: { change: (e) => { state.pred = e.target.value; state.picked.clear(); render(); } } },
        [...new Set([state.pred, ...choices])].map((c) => h('option', { value: c, selected: c === state.pred ? 'selected' : null }, c))));
    el.appendChild(bar);
    let d;
    try { d = clauseMutants(state.pred); } catch (e) { el.appendChild(errorBox('Cannot read the predicate: ' + e.message)); return; }
    const tbl = h('table', { class: 'w-syn-table w-syn-truth' });
    tbl.appendChild(h('thead', null, h('tr', null, h('th', null, 'test?'), d.clauses.map((c) => h('th', null, c)), h('th', null, 'p'), d.mutants.map((m) => h('th', { class: 'w-syn-mono' }, m.label)))));
    const tb = h('tbody');
    d.rows.forEach((r, i) => {
      const on = state.picked.has(i);
      const cb = h('input', { type: 'checkbox', checked: on, 'aria-label': `use row ${i + 1} as a test`, on: { change: () => { if (on) state.picked.delete(i); else state.picked.add(i); render(); } } });
      tb.appendChild(h('tr', { class: on ? 'is-sel' : '' }, h('td', null, cb), d.clauses.map((c) => h('td', null, r.env[c] ? 'T' : 'F')), h('td', null, h('b', null, r.p ? 'T' : 'F')),
        d.mutants.map((m) => h('td', { class: m.kills[i] ? 'w-syn-killcell' : 'w-syn-muted', title: m.kills[i] ? 'this row kills the mutant' : '' }, m.kills[i] ? 'kills' : '·'))));
    });
    tbl.appendChild(tb);
    el.appendChild(h('div', { class: 'w-syn-scroll' }, tbl));
    const killed = d.mutants.filter((m) => m.kills.some((k, i) => k && state.picked.has(i)));
    const cc = d.clauses.every((c) => [true, false].every((v) => [...state.picked].some((i) => d.rows[i].env[c] === v)));
    const gacc = d.clauses.every((c) => [true, false].every((v) => [...state.picked].some((i) => {
      const r = d.rows[i]; if (r.env[c] !== v) return false;
      const m = d.mutants.find((mm) => mm.clause === c && mm.value !== v);
      return m.kills[i];
    })));
    el.appendChild(h('p', null,
      h('b', null, `Mutants killed: ${killed.length}/${d.mutants.length}. `),
      h('span', { class: cc ? 'w-syn-ok' : 'w-syn-muted' }, `Clause coverage: ${cc ? 'yes' : 'no'}. `),
      h('span', { class: gacc ? 'w-syn-ok' : 'w-syn-muted' }, `GACC (each clause true & false while determining p): ${gacc ? 'yes' : 'no'}.`)));
    el.appendChild(h('p', { class: 'w-syn-note' }, 'A row kills “c → true” only if c is false there and flipping c flips p — i.e. c is false and determines p. So killing every clause mutant forces each clause to be true and false while it determines p.'));
  }
  render();
  return { destroy() { clear(el); } };
}
