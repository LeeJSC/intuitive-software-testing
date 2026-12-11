import { h, clear, tryLine, defineWidget, safely } from './dom.js';
import { bindingTriples, couplingCriteria, testOptions, minimumTests } from './logic/coupling.js';
import { COUPLING_DEMO, DEFUSE_DEMO } from './logic/demos.js';

// config: { preset?: 'book' | 'defuse', tested?: [type | 'T|branch'], goal?: 'acs'|'apc'|'acdu'|'apcdu' } or a full hierarchy.
const NAMES = { acs: 'All-Coupling-Sequences (ACS)', apc: 'All-Poly-Classes (APC)', acdu: 'All-Coupling-Defs-Uses (ACDU)', apcdu: 'All-Poly-Coupling-Defs-Uses (APCDU)' };

function impl(root, config) {
  const base = config.preset === 'defuse' ? DEFUSE_DEMO : COUPLING_DEMO;
  const cfg = config.classes ? config : { ...base, ...config };
  const triples = bindingTriples(cfg); // validates
  const opts = testOptions(cfg);
  const branched = opts.some((o) => o.branch);
  const tested = new Set();
  for (const k of Array.isArray(config.tested) ? config.tested : []) {
    const o = opts.find((x) => x.key === k) || opts.find((x) => x.t === k);
    if (o) tested.add(o.key);
  }
  const { declared: D, antecedent: m, consequent: n } = cfg;
  const goal = NAMES[config.goal] ? config.goal : (branched ? 'apcdu' : 'apc');
  const best = minimumTests(cfg, goal);

  root.append(tryLine(`The coupling method f() calls o.${m}() and then o.${n}() on the same object. Tick the tests you would run${branched ? ' (an actual type plus the branch taken inside ' + m + '())' : ' (one per actual type)'}. Which methods really run, which variables couple them, and which criteria are satisfied?`));
  root.append(h('p', { class: 'w-prc-sub' }, h('b', { text: 'Goal: ' }), `satisfy ${NAMES[goal]} with ${best ? best.length : '?'} test${best && best.length === 1 ? '' : 's'}.`));
  root.append(h('pre', { class: 'w-prc-code' },
    h('span', { class: 'w-prc-line' }, `void f(${D} o) {          // o's declared type is ${D}\n`),
    h('span', { class: 'w-prc-line' }, '  ...                    // o is bound to an instance of some type in the family\n'),
    h('span', { class: 'w-prc-line is-probe' }, `  o.${m}();               // node j: antecedent call (indirect defs)\n`),
    h('span', { class: 'w-prc-line' }, '  ...                    // transmission: neither o nor its state is redefined\n'),
    h('span', { class: 'w-prc-line is-probe' }, `  o.${n}();               // node k: consequent call (indirect uses)\n`),
    h('span', { class: 'w-prc-line' }, '}\n')));
  const table = h('div', { class: 'w-prc-scroll' });
  const duTable = h('div', { class: 'w-prc-scroll' });
  const verdict = h('div', { 'aria-live': 'polite' });
  const resetBtn = h('button', { type: 'button', class: 'w-prc-btn', on: { click: () => { tested.clear(); draw(); } } }, 'Clear tests');
  root.append(h('p', { class: 'w-prc-label', text: 'Binding triples: one row per test you could run' }), table,
    h('p', { class: 'w-prc-label', text: 'Def-use requirements: one row per (actual type, coupling variable, last def, first use)' }), duTable,
    h('div', { class: 'w-prc-row' }, resetBtn), verdict);

  function draw() {
    safely(table, () => {
      const crit = couplingCriteria(cfg, [...tested]);
      clear(table);
      const head = ['Test', `${m}() that runs (p)`, 'its i-defs', `${n}() that runs (q)`, 'its i-uses', 'Coupling set', 'Needed for APC?'];
      table.append(h('table', { class: 'w-prc-table w-prc-stack' },
        h('thead', null, h('tr', null, head.map((x) => h('th', { text: x })))),
        h('tbody', null, opts.map((o) => {
          const b = triples.find((x) => x.t === o.t);
          const label = ` new ${o.t}()${o.branch ? `, ${o.branch}` : ''}`;
          const cb = h('input', { type: 'checkbox', checked: tested.has(o.key), 'aria-label': `test with${label}`, on: { change: () => { cb.checked ? tested.add(o.key) : tested.delete(o.key); draw(); } } });
          return h('tr', { class: tested.has(o.key) ? 'is-good' : '' },
            h('td', { 'data-th': head[0] }, h('label', { class: 'w-prc-check' }, cb, label)),
            h('td', { class: 'w-prc-mono', 'data-th': head[1], text: b.p }), h('td', { class: 'w-prc-mono', 'data-th': head[2], text: `{${b.defs.join(', ')}}` }),
            h('td', { class: 'w-prc-mono', 'data-th': head[3], text: b.q }), h('td', { class: 'w-prc-mono', 'data-th': head[4], text: `{${b.uses.join(', ')}}` }),
            h('td', { class: 'w-prc-mono' + (b.couplingSet.length ? ' is-hot' : ''), 'data-th': head[5], text: `{${b.couplingSet.join(', ')}}` }),
            h('td', { 'data-th': head[6], text: b.feasible ? (b.t === D ? 'yes (declared type)' : `yes (overrides ${m}() or ${n}())`) : 'no: overrides neither, behaves like its parent' }));
        }))));

      clear(duTable);
      const dh = ['Type', 'Variable', 'Last def', 'First use', 'Counts for', 'Covered?'];
      duTable.append(h('table', { class: 'w-prc-table w-prc-stack' },
        h('thead', null, h('tr', null, dh.map((x) => h('th', { text: x })))),
        h('tbody', null, crit.rows.map((r) => h('tr', { class: r.covered ? 'is-good' : '' },
          h('td', { 'data-th': dh[0], text: r.t }), h('td', { class: 'w-prc-mono', 'data-th': dh[1], text: r.v }),
          h('td', { class: 'w-prc-mono', 'data-th': dh[2], text: r.def }), h('td', { class: 'w-prc-mono', 'data-th': dh[3], text: r.use }),
          h('td', { 'data-th': dh[4], text: r.t === D ? 'ACDU and APCDU' : r.feasible ? 'APCDU' : 'neither (type not feasible)' }),
          h('td', { 'data-th': dh[5], text: r.covered ? 'yes' : 'not yet' }))))));

      clear(verdict);
      const line = (key, ok, extra) => h('p', { class: 'w-prc-verdict ' + (ok ? 'is-good' : 'is-bad'), text: `${NAMES[key]}: ${ok ? 'satisfied' : 'not yet'}${extra ? ` (${extra})` : ''}` });
      const openRows = (pred) => crit.rows.filter((r) => pred(r) && !r.covered).length;
      verdict.append(
        line('acs', crit.acs, crit.acs ? 'some test drives a definition through to a use' : 'no ticked test couples a def to a use'),
        line('apc', crit.apc, crit.apc ? 'every type that can change the binding was tried' : `missing ${crit.missing.join(', ')}`),
        line('acdu', crit.acdu, crit.acdu ? 'every last def of the declared type reaches its first use' : `${openRows((r) => r.t === D)} def-use row(s) of ${D} open`),
        line('apcdu', crit.apcdu, crit.apcdu ? 'every feasible type, every variable, every last def' : `${openRows((r) => r.feasible)} def-use row(s) open`),
        h('p', { class: 'w-prc-note', text: crit[goal] ? (tested.size <= (best ? best.length : 0) ? `Goal met with ${tested.size} test${tested.size === 1 ? '' : 's'}: that is the minimum.` : `${NAMES[goal]} holds, but with ${tested.size} tests; it can be done with ${best.length}. Which test is redundant?`) : `Tests ticked: ${tested.size}.` }));
    });
  }
  draw();
}

export default defineWidget({
  type: 'prc-coupling',
  title: 'Polymorphic coupling: binding triples and def-use rows',
  demo: {},
  impl,
});
