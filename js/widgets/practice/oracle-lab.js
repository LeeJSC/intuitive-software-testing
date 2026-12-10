import { h, clear, tryLine, segmented, defineWidget, safely } from './dom.js';
import { runLab, SCENARIOS } from './logic/oracles.js';

const FAMILY = { direct: 'direct verification', redundant: 'redundant computation', consistency: 'consistency check', data: 'data redundancy' };

function impl(root, config) {
  let scen = SCENARIOS[config.scenario] ? config.scenario : 'sort';
  const fixed = !!config.fixedScenario;
  let count = Number.isInteger(config.count) ? Math.max(1, Math.min(30, config.count)) : 8;
  let seed = 3;
  let picked = null;

  root.append(tryLine('Each row is an implementation (one correct, the rest faulty); each column is a way to decide whether an output is right. Find the oracle that catches everything, and the faults each cheap oracle misses. Click a cell for details.'));
  const top = h('div', { class: 'w-prc-row' });
  if (!fixed) top.append(h('span', { class: 'w-prc-label', text: 'Function:' }), segmented(Object.keys(SCENARIOS).map((k) => ({ value: k, label: SCENARIOS[k].title })), scen, (v) => { scen = v; picked = null; update(); }, 'function under test'));
  const countIn = h('input', { type: 'range', min: 1, max: 30, value: count, 'aria-label': 'number of test inputs', on: { input: () => { count = +countIn.value; update(); } } });
  const countLbl = h('span', { class: 'w-prc-mono' });
  top.append(h('span', { class: 'w-prc-inline' }, ' tests: ', countIn, countLbl, ' ', h('button', { type: 'button', class: 'w-prc-btn', on: { click: () => { seed++; update(); } } }, 'New random inputs')));
  const inputsP = h('p', { class: 'w-prc-note' });
  const grid = h('div', { class: 'w-prc-scroll' });
  const detail = h('div', { class: 'w-prc-detail', 'aria-live': 'polite' });
  root.append(top, inputsP, grid, detail);

  function update() {
    safely(grid, () => {
      countLbl.textContent = ` ${count}`;
      const { inputs, result, scenario } = runLab(scen, { seed, count });
      inputsP.textContent = `Test inputs: ${inputs.map(scenario.show).join('  ')}`;
      clear(grid);
      const head = h('tr', null, h('th', { text: 'Implementation' }), scenario.oracles.map((o) => h('th', { title: FAMILY[o.family] }, h('span', { class: `w-prc-fam f-${o.family}`, text: FAMILY[o.family] }), h('br'), o.label)));
      const body = h('tbody');
      for (const im of scenario.impls) {
        const tr = h('tr', null, h('th', { scope: 'row' }, im.label, im.correct ? h('span', { class: 'w-prc-chip is-ok', text: 'correct' }) : null));
        for (const o of scenario.oracles) {
          const r = result[im.id][o.id];
          let txt; let cls;
          if (im.correct) { txt = r.flagged ? `false alarm (${r.flagged})` : 'accepts'; cls = r.flagged ? 'is-warn' : 'is-muted'; }
          else { txt = r.flagged ? `caught (${r.flagged}/${inputs.length})` : 'MISSED'; cls = r.flagged ? 'is-good' : 'is-bad'; }
          tr.append(h('td', { class: 'w-prc-cell ' + cls }, h('button', { type: 'button', class: 'w-prc-cellbtn', on: { click: () => { picked = { im, o, r, scenario }; showDetail(); } } }, txt)));
        }
        body.append(tr);
      }
      const faulty = scenario.impls.filter((i) => !i.correct);
      const foot = h('tr', { class: 'w-prc-foot' }, h('th', { text: 'Faults caught' }), scenario.oracles.map((o) => h('td', { class: 'w-prc-c', text: `${faulty.filter((i) => result[i.id][o.id].flagged).length} / ${faulty.length}` })));
      grid.append(h('table', { class: 'w-prc-table w-prc-matrix' }, h('thead', null, head), body, h('tfoot', null, foot)));
      if (picked && picked.scenario === scenario) { picked.r = result[picked.im.id][picked.o.id]; showDetail(); } else clear(detail);
    });
  }
  function showDetail() {
    clear(detail);
    const { im, o, r, scenario } = picked;
    if (!r.flagged) {
      detail.append(h('p', null, h('b', { text: o.label }), im.correct ? ' accepts every output of the correct implementation.' : ` never noticed "${im.label}" on these inputs.`));
      return;
    }
    const inp = r.firstInput; let out;
    try { out = im.fn(inp); } catch (e) { out = `exception: ${e.message}`; }
    detail.append(h('p', null, h('b', { text: o.label }), ` rejected ${r.flagged} output(s) of "${im.label}". First one: input `, h('code', { text: scenario.show(inp) }), ' → output ', h('code', { text: typeof out === 'string' ? out : scenario.show(out) }), im.correct ? ' — here the oracle itself is wrong.' : '.'));
  }
  update();
}

export default defineWidget({
  type: 'prc-oracle-lab',
  title: 'Oracle lab',
  demo: { scenario: 'sort' },
  impl,
});
