import { h, clear, tryLine, segmented, defineWidget, safely } from './dom.js';
import { AOR_MUTANTS, SOURCE, METAMUTANT, verdict, architectureCosts } from './logic/schema.js';

function impl(root, config) {
  let tab = config.tab === 'cost' ? 'cost' : 'meta';
  let x = Number.isFinite(config.x) ? config.x : 16;
  let live = 2;
  const p = { mutants: 300, tests: 40, compile: 3, run: 0.02 };

  root.append(tryLine('In "Metamutant", choose which mutant is live and run the ONE compiled program on a test input. In "Architectures", change the sizes and see why schema-based tools win.'));
  root.append(h('div', { class: 'w-prc-row' }, segmented([{ value: 'meta', label: 'Metamutant' }, { value: 'cost', label: 'Architectures' }], tab, (v) => { tab = v; draw(); }, 'view')));
  const body = h('div');
  root.append(body);

  function draw() { safely(body, () => { clear(body); tab === 'meta' ? drawMeta() : drawCost(); }); }

  function drawMeta() {
    const listing = (lines) => h('pre', { class: 'w-prc-code' }, lines.map((l) => h('span', { class: 'w-prc-line' + (/arithOp|liveMutant|location 44/.test(l) ? ' is-probe' : '') }, l + '\n')));
    const xIn = h('input', { type: 'number', step: 'any', value: x, class: 'w-prc-num', 'aria-label': 'test input x', on: { input: () => { const v = parseFloat(xIn.value); if (Number.isFinite(v) && v >= 0) { x = v; results(); } } } });
    const sel = h('select', { 'aria-label': 'live mutant', on: { change: () => { live = +sel.value; results(); } } }, AOR_MUTANTS.map((m) => h('option', { value: m.id, text: `${m.id}: ${m.label}` })));
    sel.value = String(live);
    const res = h('div', { class: 'w-prc-detail', 'aria-live': 'polite' });
    const all = h('div', { class: 'w-prc-scroll' });
    body.append(h('div', { class: 'w-prc-split' }, h('div', null, h('p', { class: 'w-prc-label', text: 'Program under test' }), listing(SOURCE)), h('div', null, h('p', { class: 'w-prc-label', text: 'Metamutant (compiled once)' }), listing(METAMUTANT))),
      h('div', { class: 'w-prc-row' }, h('span', { class: 'w-prc-inline' }, 'test input x = ', xIn), h('span', { class: 'w-prc-inline' }, ' liveMutant = ', sel)), res, all);
    function results() {
      safely(res, () => {
        const v = verdict(x, live);
        clear(res);
        res.append(h('p', { class: 'w-prc-mono', text: `original: ${v.orig.value} after ${v.orig.steps} loop iterations` }),
          h('p', { class: 'w-prc-mono', text: `mutant ${live}: ${v.mut.status === 'limit' ? `still looping after ${v.budget} iterations (10 × original)` : `${v.mut.value} after ${v.mut.steps} iterations`}` }),
          h('p', { class: 'w-prc-verdict ' + (v.killed ? 'is-good' : 'is-bad'), text: live === 0 ? 'Mutant 0 is the original program.' : v.outcome }));
        clear(all);
        all.append(h('table', { class: 'w-prc-table' }, h('thead', null, h('tr', null, h('th', { text: 'Mutant (same binary, different liveMutant)' }), h('th', { text: `Verdict for x = ${x}` }))),
          h('tbody', null, AOR_MUTANTS.slice(1).map((m) => { const vv = verdict(x, m.id); return h('tr', { class: vv.killed ? 'is-good' : 'is-bad' }, h('td', { class: 'w-prc-mono', text: `${m.id}: delta = ${m.label}` }), h('td', { text: vv.outcome })); }))));
      });
    }
    results();
  }

  function drawCost() {
    const out = h('div');
    const slider = (key, label, min, max, step) => {
      const lbl = h('span', { class: 'w-prc-mono' });
      const inp = h('input', { type: 'range', min, max, step, value: p[key], 'aria-label': label, on: { input: () => { p[key] = +inp.value; lbl.textContent = ` ${p[key]}`; bars(); } } });
      lbl.textContent = ` ${p[key]}`;
      return h('label', { class: 'w-prc-field' }, h('span', { text: label }), inp, lbl);
    };
    body.append(slider('mutants', 'mutants', 10, 2000, 10), slider('tests', 'tests', 1, 200, 1), slider('compile', 'compile + link one program (s)', 0.5, 20, 0.5), slider('run', 'one test run, compiled (s)', 0.001, 0.5, 0.001), out);
    function bars() {
      clear(out);
      const cs = architectureCosts(p);
      const max = Math.max(...cs.map((c) => c.seconds));
      const best = cs.reduce((a, b) => (b.seconds < a.seconds ? b : a));
      cs.forEach((c) => out.append(h('div', { class: 'w-prc-costrow' },
        h('span', { class: 'w-prc-costlbl' }, h('b', { text: c.label }), h('br'), h('small', { text: c.note })),
        h('span', { class: 'w-prc-bar' }, h('span', { class: 'w-prc-bar-fill' + (c === best ? ' is-strong' : ''), style: { width: `${Math.max(1, Math.round((c.seconds / max) * 100))}%` } }), h('span', { class: 'w-prc-bar-t', text: fmt(c.seconds) })))));
      out.append(h('p', { class: 'w-prc-note', text: 'Toy model: interpretation ≈ 10× slower per run; separate compilation pays compile + link per mutant; the metamutant is compiled once and pays ~15% per run for metamethod calls.' }));
    }
    bars();
  }
  const fmt = (sec) => (sec < 120 ? `${sec.toFixed(1)} s` : sec < 7200 ? `${(sec / 60).toFixed(1)} min` : `${(sec / 3600).toFixed(1)} h`);
  draw();
}

export default defineWidget({
  type: 'prc-schemata',
  title: 'Mutant schemata (MSG)',
  demo: { tab: 'meta' },
  impl,
});
