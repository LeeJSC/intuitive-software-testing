import { h, clear, tryLine, segmented, pct, defineWidget, safely } from './dom.js';
import { checkRegressionConfig, selectTests, uncoveredFunctions } from './logic/regression.js';
import { REGRESSION_DEMO } from './logic/demos.js';

const STRATS = [
  { value: 'all', label: 'Retest all' },
  { value: 'safe', label: 'Safe (traversal)' },
  { value: 'minimal', label: 'Minimal' },
  { value: 'random', label: 'Random k' },
];

function impl(root, config) {
  const cfg = { ...REGRESSION_DEMO, ...config };
  checkRegressionConfig(cfg);
  let strategy = STRATS.some((s) => s.value === config.strategy) ? config.strategy : 'safe';
  let chosen = new Set(Array.isArray(config.initialChanges) ? config.initialChanges : [0]);
  let k = Number.isInteger(config.k) ? config.k : 3;
  let seed = 7;

  root.append(tryLine('Pick a change, then switch strategies. Watch how many tests run, and whether the test that reveals the change is among them.'));
  if (cfg.title) root.append(h('p', { class: 'w-prc-sub' }, 'Program: ', h('code', { text: cfg.title })));

  const changeBox = h('fieldset', { class: 'w-prc-box' }, h('legend', { text: 'What did you change?' }));
  cfg.changes.forEach((c, i) => {
    const cb = h('input', { type: 'checkbox', checked: chosen.has(i), on: { change: () => { cb.checked ? chosen.add(i) : chosen.delete(i); update(); } } });
    changeBox.append(h('label', { class: 'w-prc-check' }, cb, ' ', c.label));
  });

  const kInput = h('input', { type: 'number', min: 0, max: cfg.tests.length, value: k, class: 'w-prc-num', 'aria-label': 'k', on: { input: () => { k = Math.max(0, Math.min(cfg.tests.length, parseInt(kInput.value, 10) || 0)); update(); } } });
  const reshuffle = h('button', { type: 'button', class: 'w-prc-btn', on: { click: () => { seed += 1; update(); } } }, 'Re-draw');
  const randomOpts = h('span', { class: 'w-prc-inline' }, ' k = ', kInput, ' ', reshuffle);
  const stratRow = h('div', { class: 'w-prc-row' }, h('span', { class: 'w-prc-label', text: 'Strategy:' }), segmented(STRATS, strategy, (v) => { strategy = v; update(); }, 'selection strategy'), randomOpts);

  const table = h('div', { class: 'w-prc-scroll' });
  const metrics = h('div', { class: 'w-prc-metrics' });
  const note = h('p', { class: 'w-prc-note' });
  root.append(changeBox, stratRow, metrics, table, note);

  function update() {
    safely(table, () => {
      randomOpts.style.display = strategy === 'random' ? '' : 'none';
      const idxs = [...chosen].sort();
      const r = selectTests(cfg, idxs, strategy, { k, seed });
      const changed = new Set(r.changedFns);
      clear(table);
      const tb = h('tbody');
      for (const t of cfg.tests) {
        const sel = r.selected.includes(t.id); const rev = r.revealing.includes(t.id);
        let status; let cls;
        if (sel && rev) { status = 'runs — FAILS: change revealed'; cls = 'is-good'; }
        else if (sel) { status = 'runs, passes'; cls = ''; }
        else if (rev) { status = 'skipped — would have revealed it!'; cls = 'is-bad'; }
        else { status = 'skipped'; cls = 'is-muted'; }
        tb.append(h('tr', { class: cls },
          h('td', null, h('b', { text: t.id }), ' ', t.label),
          h('td', null, t.covers.map((f) => h('span', { class: 'w-prc-chip' + (changed.has(f) ? ' is-hot' : ''), text: f }))),
          h('td', { class: 'w-prc-c', text: String(t.cost ?? 1) }),
          h('td', null, status)));
      }
      table.append(h('table', { class: 'w-prc-table' },
        h('thead', null, h('tr', null, h('th', { text: 'Test' }), h('th', { text: 'Functions it executes' }), h('th', { text: 'Cost' }), h('th', { text: 'Outcome' }))), tb));

      clear(metrics);
      const verdict = !idxs.length ? 'Pick at least one change.'
        : !r.revealing.length ? 'No test in the suite can reveal this change.'
          : r.faultDetected ? 'The regression run catches the change.' : 'The change slips through to the customer!';
      metrics.append(
        stat('Tests run', `${r.selected.length} / ${cfg.tests.length}`),
        stat('Cost', `${r.cost} / ${r.totalCost}`),
        stat('Inclusiveness', pct(r.inclusiveness), 'share of modification-revealing tests that were selected (100% = safe)'),
        stat('Precision', pct(r.precision), 'share of non-revealing tests that were left out'),
        h('div', { class: 'w-prc-verdict ' + (r.faultDetected || !r.revealing.length ? 'is-good' : 'is-bad'), text: verdict }));

      const gaps = uncoveredFunctions(cfg);
      note.textContent = gaps.length
        ? `Method-call coverage gap: no test ever calls ${gaps.join(', ')}. Either it is dead code for this application, or the suite needs a test that calls it.`
        : 'Every function is called by at least one test.';
    });
  }
  const stat = (label, value, title) => h('div', { class: 'w-prc-stat', title: title || '' }, h('span', { class: 'w-prc-stat-v', text: value }), h('span', { class: 'w-prc-stat-l', text: label }));
  update();
}

export default defineWidget({
  type: 'prc-regression-selector',
  title: 'Regression test selection',
  demo: { initialChanges: [0], strategy: 'safe' },
  impl,
});
