import { h, clear, tryLine, defineWidget, safely } from './dom.js';
import { bindingTriples, couplingCriteria } from './logic/coupling.js';
import { COUPLING_DEMO } from './logic/demos.js';

function impl(root, config) {
  const cfg = config.classes ? config : { ...COUPLING_DEMO, ...config };
  const triples = bindingTriples(cfg); // validates
  const tested = new Set(Array.isArray(config.tested) ? config.tested : []);
  const { declared: D, antecedent: m, consequent: n } = cfg;

  root.append(tryLine(`The coupling method f() calls o.${m}() and then o.${n}() on the same object. Tick the actual types you will test with. Which methods really run, which state variables couple them, and when are ACS and APC satisfied?`));
  root.append(h('pre', { class: 'w-prc-code' },
    h('span', { class: 'w-prc-line' }, `void f(${D} o) {          // o's declared type is ${D}\n`),
    h('span', { class: 'w-prc-line' }, '  ...                    // o is bound to an instance of some type in the family\n'),
    h('span', { class: 'w-prc-line is-probe' }, `  o.${m}();               // node j: antecedent call (indirect defs)\n`),
    h('span', { class: 'w-prc-line' }, '  ...                    // transmission: neither o nor its state is redefined\n'),
    h('span', { class: 'w-prc-line is-probe' }, `  o.${n}();               // node k: consequent call (indirect uses)\n`),
    h('span', { class: 'w-prc-line' }, '}\n')));
  const table = h('div', { class: 'w-prc-scroll' });
  const verdict = h('div');
  root.append(table, verdict);

  function draw() {
    safely(table, () => {
      const crit = couplingCriteria(cfg, [...tested]);
      clear(table);
      table.append(h('table', { class: 'w-prc-table' },
        h('thead', null, h('tr', null, ['Test with actual type t', `${m}() that runs (p)`, 'its i-defs', `${n}() that runs (q)`, 'its i-uses', 'Coupling set', 'Needed for APC?'].map((x) => h('th', { text: x })))),
        h('tbody', null, triples.map((b) => {
          const cb = h('input', { type: 'checkbox', checked: tested.has(b.t), 'aria-label': `test with ${b.t}`, on: { change: () => { cb.checked ? tested.add(b.t) : tested.delete(b.t); draw(); } } });
          return h('tr', { class: tested.has(b.t) ? 'is-good' : '' },
            h('td', null, h('label', { class: 'w-prc-check' }, cb, ` new ${b.t}()`)),
            h('td', { class: 'w-prc-mono', text: b.p }), h('td', { class: 'w-prc-mono', text: `{${b.defs.join(', ')}}` }),
            h('td', { class: 'w-prc-mono', text: b.q }), h('td', { class: 'w-prc-mono', text: `{${b.uses.join(', ')}}` }),
            h('td', { class: 'w-prc-mono' + (b.couplingSet.length ? ' is-hot' : ''), text: `{${b.couplingSet.join(', ')}}` }),
            h('td', { text: b.feasible ? (b.t === D ? 'yes (declared type)' : `yes (overrides ${m}() or ${n}())`) : 'no: overrides neither, behaves like its parent' }));
        }))));
      clear(verdict);
      verdict.append(
        h('p', { class: 'w-prc-verdict ' + (crit.acs ? 'is-good' : 'is-bad'), text: `All-Coupling-Sequences: ${crit.acs ? 'satisfied (some test drives a definition through to a use)' : 'not yet: no ticked type couples a def to a use'}` }),
        h('p', { class: 'w-prc-verdict ' + (crit.apc ? 'is-good' : 'is-bad'), text: `All-Poly-Classes: ${crit.apc ? 'satisfied (every type that can change the binding was tried)' : `missing ${crit.missing.join(', ')}`}` }));
    });
  }
  draw();
}

export default defineWidget({
  type: 'prc-coupling',
  title: 'Polymorphic coupling: binding triples',
  demo: {},
  impl,
});
