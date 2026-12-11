import { h, clear, frame, btn, pct, defineWidget } from './util.js';
import { coverage } from './core.js';

const PRESETS = {
  jellybeans: {
    criterion: 'Flavor criterion: taste one bean of every flavor',
    trs: [
      { id: 'Lemon', label: 'flavor = Lemon' }, { id: 'Pistachio', label: 'flavor = Pistachio' },
      { id: 'Cantaloupe', label: 'flavor = Cantaloupe' }, { id: 'Pear', label: 'flavor = Pear' },
      { id: 'Tangerine', label: 'flavor = Tangerine', infeasible: true, why: 'This bag contains no Tangerine beans at all — no test can ever satisfy this requirement.' },
      { id: 'Apricot', label: 'flavor = Apricot' },
    ],
    tests: [
      // Colour only until tasted (selected): you cannot tell Lemon from Apricot by looking (controllability).
      { id: 'b1', label: 'yellow bean #1', hidden: 'Lemon', covers: ['Lemon'] },
      { id: 'b2', label: 'green bean', hidden: 'Pistachio', covers: ['Pistachio'] },
      { id: 'b3', label: 'yellow bean #2', hidden: 'Lemon', covers: ['Lemon'] },
      { id: 'b4', label: 'orange bean', hidden: 'Cantaloupe', covers: ['Cantaloupe'] },
      { id: 'b5', label: 'white bean', hidden: 'Pear', covers: ['Pear'] },
      { id: 'b6', label: 'yellow bean #3', hidden: 'Apricot', covers: ['Apricot'] },
    ],
    note: 'You only learn a bean’s flavor by tasting it (ticking it). The three yellow beans look alike: which one is Apricot?',
  },
  branches: {
    criterion: 'Branch coverage of classify(int n): every decision must go both ways',
    code: 'static String classify(int n) {\n  if (n < 0)            // D1\n    return "negative";\n  if (n % 2 == 0)       // D2\n    return "even";\n  if (n < 0)            // D3 (dead: n < 0 already returned)\n    return "impossible";\n  return "odd";\n}',
    trs: [
      { id: 'D1T', label: 'D1 true (n < 0)' }, { id: 'D1F', label: 'D1 false' },
      { id: 'D2T', label: 'D2 true (even)' }, { id: 'D2F', label: 'D2 false (odd)' },
      { id: 'D3T', label: 'D3 true', infeasible: true, why: 'To reach D3, n must be ≥ 0 (D1 was false), so n < 0 can never be true there. Dead code ⇒ infeasible test requirement.' },
      { id: 'D3F', label: 'D3 false' },
    ],
    tests: [
      { id: 't1', label: 'n = -5', covers: ['D1T'] },
      { id: 't2', label: 'n = 4', covers: ['D1F', 'D2T'] },
      { id: 't3', label: 'n = 7', covers: ['D1F', 'D2F', 'D3F'] },
      { id: 't4', label: 'n = 0', covers: ['D1F', 'D2T'] },
    ],
  },
};

function mount(el, config, ctx) {
  const base = config.preset ? PRESETS[config.preset] : null;
  if (config.preset && !base) throw new Error(`Unknown preset "${config.preset}" (use ${Object.keys(PRESETS).join(' / ')})`);
  const cfg = { ...(base || {}), ...config };
  const trs = cfg.trs; const tests = cfg.tests;
  if (!Array.isArray(trs) || !trs.length || !Array.isArray(tests) || !tests.length) throw new Error('Config needs trs:[{id,label}] and tests:[{id,label,covers:[]}] (or preset).');
  const trIds = new Set(trs.map((t) => t.id));
  for (const t of tests) for (const c of t.covers || []) if (!trIds.has(c)) throw new Error(`Test "${t.id}" covers unknown requirement "${c}"`);
  const root = frame(el, 'cov', cfg.try || 'switch tests on and off. Watch which test requirements (TR) get satisfied and how the coverage level moves. Can you reach 100%? If not, why not?', ctx);
  const selected = new Set(cfg.selected || []);
  let reveal = false;

  if (cfg.criterion) root.append(h('p', { class: 'w-fnd-crit', html: '<b>Criterion:</b> ' + cfg.criterion }));
  if (cfg.note) root.append(h('p', { class: 'w-fnd-muted', text: cfg.note }));
  if (cfg.code) root.append(h('pre', { class: 'w-fnd-pre w-fnd-small', text: cfg.code }));
  const cols = h('div', { class: 'w-fnd-cols' });
  const testCol = h('div', { class: 'w-fnd-col' });
  const trCol = h('div', { class: 'w-fnd-col' });
  cols.append(testCol, trCol);
  const meter = h('div', { class: 'w-fnd-meter' });
  const note = h('p', { class: 'w-fnd-summary', 'aria-live': 'polite' });
  const tools = h('div', { class: 'w-fnd-row' });
  root.append(cols, meter, note, tools);
  const revealBtn = btn('', () => { reveal = !reveal; render(); }, 'w-fnd-chip');
  tools.append(btn('All tests', () => { tests.forEach((t) => selected.add(t.id)); render(); }, 'w-fnd-chip'), btn('No tests', () => { selected.clear(); render(); }, 'w-fnd-chip'), revealBtn);

  // a test with `hidden` shows that detail only once it is selected (e.g. a bean's flavor after tasting)
  const shown = (t) => (t.hidden ? (selected.has(t.id) ? `${t.label}: ${t.hidden}` : `${t.label} (not tasted yet)`) : t.label);
  function render() {
    const c = coverage(trs, tests, [...selected]);
    revealBtn.textContent = reveal ? 'Hide infeasible TRs' : 'Reveal infeasible TRs';
    clear(testCol); clear(trCol); clear(meter);
    testCol.append(h('h4', { class: 'w-fnd-h', text: `Test set T (${selected.size} of ${tests.length} chosen)` }));
    for (const t of tests) {
      const on = selected.has(t.id);
      testCol.append(h('label', { class: 'w-fnd-toggle' + (on ? ' w-fnd-on' : '') },
        h('input', { type: 'checkbox', checked: on, on: { change: () => { if (on) selected.delete(t.id); else selected.add(t.id); render(); } } }),
        ' ', shown(t)));
    }
    trCol.append(h('h4', { class: 'w-fnd-h', text: `Test requirements TR (${trs.length})` }));
    const ul = h('ul', { class: 'w-fnd-checklist' });
    for (const tr of trs) {
      const by = c.coveredBy[tr.id];
      const ok = by.length > 0;
      const li = h('li', { class: ok ? 'w-fnd-done' : (reveal && tr.infeasible ? 'w-fnd-infeasible' : '') },
        h('span', { class: 'w-fnd-check', text: ok ? '✓' : (reveal && tr.infeasible ? '∅' : '○') }), ' ', tr.label,
        ok ? h('span', { class: 'w-fnd-muted', text: '  ← ' + by.map((id) => shown(tests.find((t) => t.id === id))).join(', ') }) : null);
      if (reveal && tr.infeasible) li.append(h('div', { class: 'w-fnd-note', text: 'Infeasible: ' + (tr.why || 'no input can satisfy it.') }));
      ul.append(li);
    }
    trCol.append(ul);
    const bar = (frac, cls, text) => h('div', { class: 'w-fnd-bar' }, h('div', { class: 'w-fnd-bar-fill ' + cls, style: { width: Math.round(frac * 100) + '%' } }), h('span', { class: 'w-fnd-bar-text', text }));
    meter.append(bar(c.level, c.satisfiesAll ? 'w-fnd-fill-ok' : 'w-fnd-fill', `coverage level = ${c.satisfied.length}/${trs.length} = ${pct(c.level)}`));
    if (reveal && c.maxLevel < 1) meter.append(bar(c.feasibleLevel, c.satisfiesFeasible ? 'w-fnd-fill-ok' : 'w-fnd-fill', `of the feasible TRs: ${pct(c.feasibleLevel)} (best possible overall: ${pct(c.maxLevel)})`));
    if (c.satisfiesAll) note.innerHTML = 'T <b>satisfies</b> the criterion: every TR is met by at least one test.';
    else if (reveal && c.satisfiesFeasible) note.innerHTML = 'Every <b>feasible</b> TR is satisfied. 100% is impossible here — the usual practice is to drop (or replace) the infeasible TRs and report that.';
    else note.innerHTML = 'Not yet satisfied. Notice that extra tests for an already-satisfied TR do not raise the level.';
  }
  render();
  return { destroy() { clear(el); } };
}

export default defineWidget({
  type: 'fnd-coverage-meter',
  title: 'Coverage meter (TRs, coverage level, infeasibility)',
  demo: { preset: 'jellybeans' },
  mount,
});
