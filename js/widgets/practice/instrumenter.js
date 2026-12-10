import { h, clear, tryLine, segmented, defineWidget, safely } from './dom.js';
import { PROGRAMS, makeRecorder, coerceArgs, coverageRows } from './logic/instrument.js';

const MODE_LABEL = { node: 'Node coverage', edge: 'Edge coverage', uses: 'All-uses', cacc: 'CACC' };
const ARRAY = { node: 'nodeCover', edge: 'edgeCover', uses: 'useCover', cacc: 'CACCCover' };

function impl(root, config) {
  const fixed = PROGRAMS[config.program] ? config.program : null;
  let progId = fixed || 'min';
  let mode = PROGRAMS[progId].modes.includes(config.mode) ? config.mode : PROGRAMS[progId].modes[0];
  const rec = makeRecorder();
  let runs = [];
  let args = {};

  root.append(tryLine('Set the inputs and press Run. The lines marked + are probes the coverage tool inserted; the counters persist across runs, so a few well-chosen tests drive every counter above zero.'));
  const top = h('div', { class: 'w-prc-row' });
  const listing = h('pre', { class: 'w-prc-code' });
  const inputs = h('div', { class: 'w-prc-row w-prc-inputs' });
  const cover = h('div');
  const hist = h('div', { class: 'w-prc-note' });
  root.append(top, h('div', { class: 'w-prc-split' }, listing, h('div', null, inputs, cover, hist)));

  function buildTop() {
    clear(top);
    if (!fixed) top.append(h('span', { class: 'w-prc-label', text: 'Program:' }), segmented(Object.keys(PROGRAMS).map((k) => ({ value: k, label: PROGRAMS[k].title })), progId, (v) => { progId = v; mode = PROGRAMS[v].modes[0]; rec.reset(); runs = []; args = {}; buildTop(); render(); }, 'program'));
    const modes = PROGRAMS[progId].modes;
    if (modes.length > 1) top.append(h('span', { class: 'w-prc-label', text: 'Instrument for:' }), segmented(modes.map((m) => ({ value: m, label: MODE_LABEL[m] })), mode, (v) => { mode = v; render(); }, 'criterion'));
  }

  function render() {
    safely(cover, () => {
      const p = PROGRAMS[progId];
      clear(listing);
      for (const line of p.listing[mode]) {
        const ins = line.startsWith('+');
        listing.append(h('span', { class: 'w-prc-line' + (ins ? ' is-probe' : '') }, line + '\n'));
      }
      clear(inputs);
      for (const prm of p.params) {
        const v = args[prm.name] ?? prm.value;
        if (prm.type === 'bool') {
          const cb = h('input', { type: 'checkbox', checked: v, on: { change: () => { args[prm.name] = cb.checked; } } });
          inputs.append(h('label', { class: 'w-prc-check' }, cb, ` ${prm.name}`));
        } else {
          const ni = h('input', { type: 'number', value: v, class: 'w-prc-num', 'aria-label': prm.name, on: { input: () => { args[prm.name] = ni.value; } } });
          inputs.append(h('label', { class: 'w-prc-inline' }, `${prm.name} = `, ni));
        }
      }
      inputs.append(
        h('button', { type: 'button', class: 'w-prc-btn is-primary', on: { click: run } }, 'Run test'),
        h('button', { type: 'button', class: 'w-prc-btn', on: { click: () => { rec.reset(); runs = []; render(); } } }, 'Reset arrays'));
      const rows = coverageRows(p, mode, rec);
      const done = rows.filter((r) => r.count > 0).length;
      clear(cover);
      cover.append(h('p', { class: 'w-prc-mono' }, `${ARRAY[mode]}[] after ${runs.length} run(s):`),
        h('table', { class: 'w-prc-table' }, h('tbody', null, rows.map((r) => h('tr', { class: r.count ? 'is-good' : 'is-muted' }, h('td', { text: r.label }), h('td', { class: 'w-prc-c w-prc-mono', text: String(r.count) }))))),
        h('p', { class: 'w-prc-verdict ' + (done === rows.length ? 'is-good' : '') , text: `${MODE_LABEL[mode]}: ${done} of ${rows.length} test requirements met${done === rows.length ? ' — complete!' : ''}` }));
      hist.textContent = runs.length ? `Tests so far: ${runs.join(';  ')}` : 'No tests run yet.';
    });
  }
  function run() {
    safely(cover, () => {
      const p = PROGRAMS[progId];
      const a = coerceArgs(p, args);
      const out = p.run(a, rec);
      runs.push(`(${p.params.map((x) => (x.type === 'bool' ? (a[x.name] ? 'T' : 'F') : a[x.name])).join(', ')}) → ${out}`);
      render();
    });
  }
  buildTop();
  render();
}

export default defineWidget({
  type: 'prc-instrumenter',
  title: 'Coverage instrumenter',
  demo: { program: 'min' },
  impl,
});
