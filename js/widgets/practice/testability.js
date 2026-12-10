import { h, clear, tryLine, segmented, pct, defineWidget, safely } from './dom.js';
import { estimate, LOCATIONS } from './logic/sensitivity.js';

const DESIGNS = [
  { value: 'bool', label: 'return m > 3  (boolean)' },
  { value: 'num', label: 'return m  (number)' },
  { value: 'state', label: 'return s and m  (more outputs)' },
];

function impl(root, config) {
  let design = DESIGNS.some((d) => d.value === config.design) ? config.design : 'bool';
  let aMin = Number.isInteger(config.aMin) ? config.aMin : 0;

  root.append(tryLine('A fault is planted at each location in turn and 2000 random inputs are run. Find the weakest location, then raise its sensitivity two ways: steer the inputs toward it (controllability) and expose more of the state (observability).'));
  const code = h('pre', { class: 'w-prc-code' });
  const aIn = h('input', { type: 'range', min: 0, max: 95, value: aMin, 'aria-label': 'smallest value of a', on: { input: () => { aMin = +aIn.value; draw(); } } });
  const aLbl = h('span', { class: 'w-prc-mono' });
  root.append(h('div', { class: 'w-prc-row' }, h('span', { class: 'w-prc-label', text: 'Output:' }), segmented(DESIGNS, design, (v) => { design = v; draw(); }, 'output design')),
    h('div', { class: 'w-prc-row' }, h('span', { class: 'w-prc-label', text: 'Input profile:' }), h('span', { class: 'w-prc-inline' }, 'a uniform in [', aLbl, ', 99] ', aIn, ' , b uniform in [0, 99]')),
    code);
  const out = h('div', { class: 'w-prc-scroll' });
  root.append(out);

  const bar = (x, cls) => h('span', { class: 'w-prc-bar' }, h('span', { class: 'w-prc-bar-fill ' + (cls || ''), style: { width: `${Math.round(x * 100)}%` } }), h('span', { class: 'w-prc-bar-t', text: pct(x) }));

  function draw() {
    safely(out, () => {
      aLbl.textContent = String(aMin);
      const res = estimate({ design, aMin });
      clear(code);
      const outLine = design === 'bool' ? 'return m > 3;' : design === 'num' ? 'return m;' : 'return new Pair(s, m);';
      code.append(h('span', { class: 'w-prc-line' }, 'classify(int a, int b) {\n'));
      LOCATIONS.forEach((l) => code.append(h('span', { class: 'w-prc-line' + (l.id === res.weakest ? ' is-probe' : '') }, `  ${l.code.padEnd(26)} // ${l.id}: planted fault  ${l.mutant}\n`)));
      code.append(h('span', { class: 'w-prc-line' }, `  ${outLine}\n}\n`));
      clear(out);
      out.append(h('table', { class: 'w-prc-table' },
        h('thead', null, h('tr', null, ['Location', 'Reach', 'Infect | reached', 'Propagate | infected', 'Sensitivity'].map((t) => h('th', { text: t })))),
        h('tbody', null, res.rows.map((r) => h('tr', { class: r.id === res.weakest ? 'is-bad' : '' }, h('td', { text: r.id }), h('td', null, bar(r.reach)), h('td', null, bar(r.infect)), h('td', null, bar(r.propagate)), h('td', null, bar(r.sensitivity, 'is-strong')))))),
      h('p', { class: 'w-prc-verdict ' + (res.testability < 0.05 ? 'is-bad' : 'is-good') }, `Testability (minimum sensitivity) = ${(res.testability * 100).toFixed(1)}%, set by ${res.weakest}. A fault there escapes about ${Math.round((1 - res.testability) * 100)}% of random tests.`));
    });
  }
  draw();
}

export default defineWidget({
  type: 'prc-testability',
  title: 'Testability as RIP sensitivity',
  demo: { design: 'bool' },
  impl,
});
