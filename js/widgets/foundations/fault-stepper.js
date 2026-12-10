import { h, clear, frame, store, btn, defineWidget } from './util.js';
import { PROGRAMS, analyse, parseValue, showValue, OUTCOMES } from './fault-core.js';

const VERDICT = {
  'not-reached': 'The faulty code never ran. No test can fail because of a fault it does not reach.',
  'reached-not-infected': 'The fault ran, but this input happened to produce exactly the expected state. The fault is “asleep”.',
  'infected-not-propagated': 'The internal state went wrong (an <b>error</b>), but the wrongness was overwritten or ignored before the output. No failure — the test passes even though the code is wrong.',
  failure: 'The bad state reached the output: the program’s observable result differs from the expected one. That is a <b>failure</b> — the test catches the fault.',
};

function mount(el, config, ctx) {
  const ids = Array.isArray(config.programs) && config.programs.length ? config.programs : [config.program || 'countZeros'];
  for (const id of ids) if (!PROGRAMS[id]) throw new Error(`Unknown program "${id}". Known: ${Object.keys(PROGRAMS).join(', ')}`);
  const st = store(ctx);
  const root = frame(el, 'fault', config.try || 'type an input (or pick a preset), press <b>Run</b>, then step through. Find inputs for each of the four outcomes below — some are impossible for some programs. Why?', ctx);
  let progId = ids[0];
  let analysis = null;
  let k = 0;
  let showFix = false;

  const top = h('div', { class: 'w-fnd-row' });
  const codeBox = h('div', { class: 'w-fnd-code' });
  const inputs = h('div', { class: 'w-fnd-inputs' });
  const presets = h('div', { class: 'w-fnd-presets' });
  const msg = h('div', { class: 'w-fnd-msg', 'aria-live': 'polite' });
  const lights = h('div', { class: 'w-fnd-lights' });
  const nav = h('div', { class: 'w-fnd-row w-fnd-nav' });
  const stateBox = h('div', { class: 'w-fnd-state' });
  const verdict = h('div', { class: 'w-fnd-verdict', 'aria-live': 'polite' });
  const chall = h('div', { class: 'w-fnd-challenges' });
  root.append(top, codeBox, inputs, presets, msg, nav, lights, stateBox, verdict, chall);

  if (ids.length > 1) {
    const sel = h('select', { class: 'w-fnd-select', 'aria-label': 'Program', on: { change: (e) => { progId = e.target.value; setup(); } } },
      ids.map((id) => h('option', { value: id, text: PROGRAMS[id].title })));
    top.append(h('label', { class: 'w-fnd-label' }, 'Program: ', sel));
  } else top.append(h('b', { text: PROGRAMS[progId].title }));
  const fixBtn = btn('Show the fix', () => { showFix = !showFix; fixBtn.textContent = showFix ? 'Hide the fix' : 'Show the fix'; renderCode(); });
  top.append(fixBtn);

  const fields = {};
  function setup() {
    const p = PROGRAMS[progId];
    clear(inputs); clear(presets);
    for (const prm of p.params) {
      const init = config.input && config.input[prm.name] !== undefined && progId === ids[0] ? config.input[prm.name] : p.presets[0][prm.name];
      let f;
      if (prm.type === 'boolean') f = h('input', { type: 'checkbox', checked: !!init, 'aria-label': prm.name });
      else f = h('input', { type: 'text', value: showValue(init), size: prm.type === 'int[]' ? 14 : 5, 'aria-label': `${prm.name} (${prm.type})`, spellcheck: 'false', on: { keydown: (e) => { if (e.key === 'Enter') runIt(); } } });
      fields[prm.name] = { f, prm };
      inputs.append(h('label', { class: 'w-fnd-label' }, h('code', { text: `${prm.type} ${prm.name} = ` }), f));
    }
    inputs.append(btn('Run', runIt, 'w-fnd-primary'));
    presets.append(h('span', { class: 'w-fnd-muted', text: 'Presets: ' }));
    for (const pr of p.presets) {
      const label = p.params.map((x) => (p.params.length > 1 ? x.name + '=' : '') + showValue(pr[x.name])).join(', ');
      presets.append(btn(label, () => {
        for (const prm of p.params) {
          const fl = fields[prm.name].f;
          if (prm.type === 'boolean') fl.checked = !!pr[prm.name]; else fl.value = showValue(pr[prm.name]);
        }
        runIt();
      }, 'w-fnd-chip'));
    }
    runIt();
    renderChallenges();
  }

  function readInput() {
    const p = PROGRAMS[progId];
    const input = {};
    for (const prm of p.params) {
      const { f } = fields[prm.name];
      input[prm.name] = prm.type === 'boolean' ? f.checked : parseValue(prm.type, f.value);
    }
    return input;
  }

  function runIt() {
    msg.textContent = '';
    try {
      analysis = analyse(progId, readInput());
    } catch (e) {
      analysis = null;
      msg.textContent = e.message;
      msg.className = 'w-fnd-msg w-fnd-bad-text';
      renderAll();
      return;
    }
    msg.className = 'w-fnd-msg';
    k = 0;
    renderAll();
  }

  function renderCode() {
    const p = PROGRAMS[progId];
    clear(codeBox);
    const cur = analysis && (analysis.actual.steps[k] || null);
    const pre = h('pre', { class: 'w-fnd-pre' });
    p.src.forEach((line, i) => {
      const no = i + 1;
      const isFault = no === p.faultLine;
      const text = showFix && isFault ? p.fixed[no] : line;
      const cls = ['w-fnd-line'];
      if (isFault) cls.push(showFix ? 'w-fnd-line-fixed' : 'w-fnd-line-fault');
      if (cur && cur.line === no) cls.push('w-fnd-line-pc');
      pre.append(h('span', { class: cls.join(' ') },
        h('span', { class: 'w-fnd-ln', text: String(no).padStart(2, ' ') }), ' ', text,
        isFault ? h('span', { class: 'w-fnd-tag', text: showFix ? ' ✓ fixed' : ' ◀ fault' }) : null));
    });
    codeBox.append(pre);
    if (!showFix) codeBox.append(h('p', { class: 'w-fnd-note', html: p.faultNote }));
  }

  function light(label, on, title, cls) {
    return h('span', { class: 'w-fnd-light ' + (on ? cls : 'w-fnd-off'), title }, h('b', { text: label }), ' ', title);
  }

  function renderAll() {
    renderCode();
    clear(nav); clear(lights); clear(stateBox); clear(verdict);
    if (!analysis) return;
    const a = analysis;
    const n = Math.max(a.actual.steps.length, a.expected.steps.length);
    const atEnd = k >= n;
    nav.append(
      btn('◀ Back', () => { if (k > 0) { k--; renderAll(); } }),
      btn('Next ▶', () => { if (k < n) { k++; renderAll(); } }, 'w-fnd-primary'),
      btn('Run to end ⏭', () => { k = n; renderAll(); }),
      btn('Restart', () => { k = 0; renderAll(); }),
      h('span', { class: 'w-fnd-muted', text: atEnd ? `finished (${n} states)` : `state ${k + 1} of ${n}` }),
    );
    const R = a.reached && a.actual.reachIndex >= 0 && k >= a.actual.reachIndex;
    const firstBad = a.firstError >= 0 ? a.firstError : (a.propagated ? n : Infinity);
    const I = k >= firstBad;
    const P = atEnd && a.propagated;
    lights.append(
      light('R', R, R ? 'fault reached' : 'reachability', 'w-fnd-on-warn'),
      light('I', I, I ? 'state infected (error)' : 'infection', 'w-fnd-on-bad'),
      light('P', P, P ? 'propagated: failure' : (atEnd ? 'no propagation' : 'propagation'), 'w-fnd-on-bad'),
    );
    // state table
    if (!atEnd) {
      const s = a.actual.steps[k];
      const e = a.expected.steps[k];
      const names = [...new Set([...Object.keys(s ? s.vars : {}), ...Object.keys(e ? e.vars : {})])];
      const pc = (x) => (x ? `line ${x.line}${x.part ? ` (${x.part})` : ''}` : '(already finished)');
      const row = (name, av, ev) => {
        const diff = av !== ev;
        return h('tr', { class: diff ? 'w-fnd-diff' : '' }, h('th', { scope: 'row', text: name }), h('td', { text: av }), h('td', { text: ev }));
      };
      const tbl = h('table', { class: 'w-fnd-table' },
        h('thead', {}, h('tr', {}, h('th', { text: 'state' }), h('th', { text: 'actual (faulty code)' }), h('th', { text: 'expected (correct code)' }))),
        h('tbody', {}, row('PC', pc(s), pc(e)), names.map((nm) => row(nm, s && nm in s.vars ? showValue(s.vars[nm]) : '—', e && nm in e.vars ? showValue(e.vars[nm]) : '—'))));
      stateBox.append(tbl);
      if (a.stepError[k]) stateBox.append(h('p', { class: 'w-fnd-bad-text', html: k === a.firstError ? '⚠ <b>First error state</b>: this state differs from the state the correct program would be in.' : 'This state is still in error.' }));
      else if (k > a.firstError && a.firstError >= 0) stateBox.append(h('p', { class: 'w-fnd-ok-text', text: 'The states agree again — the error has been masked.' }));
    } else {
      const fmt = (r) => (r.kind === 'throw' ? `throws ${r.value}` : `returns ${showValue(r.value)}`);
      stateBox.append(h('table', { class: 'w-fnd-table' },
        h('tbody', {}, h('tr', { class: a.propagated ? 'w-fnd-diff' : '' }, h('th', { scope: 'row', text: 'output' }), h('td', { text: fmt(a.actual.result) }), h('td', { text: fmt(a.expected.result) })))));
      const o = OUTCOMES.find((x) => x.id === a.outcome);
      verdict.append(h('p', { class: a.outcome === 'failure' ? 'w-fnd-bad-text' : 'w-fnd-ok-text' }, h('b', { text: o.label + '. ' })), h('p', { html: VERDICT[a.outcome] }));
      const key = 'done:' + progId;
      const done = st.get(key, []);
      if (!done.includes(a.outcome)) { done.push(a.outcome); st.set(key, done); }
      renderChallenges();
    }
  }

  function renderChallenges() {
    if (config.challenges === false) return;
    clear(chall);
    const p = PROGRAMS[progId];
    const done = st.get('done:' + progId, []);
    chall.append(h('p', { class: 'w-fnd-muted', text: 'Challenge — find an input for each outcome:' }));
    const ul = h('ul', { class: 'w-fnd-checklist' });
    for (const o of OUTCOMES) {
      const imp = p.impossible[o.id];
      const ok = done.includes(o.id);
      const li = h('li', { class: ok ? 'w-fnd-done' : '' }, h('span', { class: 'w-fnd-check', text: ok ? '✓' : (imp ? '∅' : '○') }), ' ', o.label, ` (${o.short})`);
      if (imp) {
        const det = h('details', { class: 'w-fnd-why' }, h('summary', { text: 'impossible here — why?' }), h('span', { html: imp }));
        li.append(' ', det);
      }
      ul.append(li);
    }
    chall.append(ul);
  }

  setup();
  return { destroy() { clear(el); } };
}

export default defineWidget({
  type: 'fnd-fault-stepper',
  title: 'Fault → error → failure stepper (RIP)',
  demo: { programs: ['countZeros', 'ticketPrice', 'maxOf', 'absDiff'] },
  mount,
});
