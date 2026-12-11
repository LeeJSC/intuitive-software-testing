// gr-fsm: fire events on a finite state machine, collect tests, watch state / transition / transition-pair coverage.
import * as C from './core.js';
import { createGraphView } from './render.js';
import { h, safeMount, tryLine, button } from './dom.js';

function mountFsm(el, config, ctx) {
  if (!Array.isArray(config.states) || !config.states.length) throw new Error('needs "states" (array)');
  if (!Array.isArray(config.transitions) || !config.transitions.length) throw new Error('needs "transitions" (array)');
  const states = config.states.map((s0) => (typeof s0 === 'object' ? { ...s0, id: String(s0.id) } : { id: String(s0) }));
  const ids = new Set(states.map((s0) => s0.id));
  const T = config.transitions.map((t, i) => {
    if (!ids.has(String(t.from)) || !ids.has(String(t.to))) throw new Error(`transition #${i + 1} uses an unknown state`);
    return { ...t, from: String(t.from), to: String(t.to), event: t.event || `t${i + 1}` };
  });
  const init = (states.find((s0) => s0.initial) || states[0]).id;
  const fsm = { states: states.map((s0) => ({ ...s0, initial: s0.id === init })), transitions: T };
  const lab = (id) => (states.find((s0) => s0.id === id).label || id);
  let cur = init;
  let seq = [];
  let tests = [];

  el.appendChild(tryLine(config.try || 'fire events to move between states. Press “End test” to save the sequence as one test and start again from the initial state. Try to reach 100% transition-pair coverage with as few tests as you can.'));
  const main = h('div', { class: 'w-graphs-main' });
  const view = createGraphView({
    nodes: fsm.states.map((s0) => ({ id: s0.id, label: s0.label || s0.id, initial: s0.initial, final: !!s0.final, note: s0.note })),
    edges: T.map((t) => ({ from: t.from, to: t.to, label: t.guard ? `${t.event} [${t.guard}]` : t.event })),
  }, { height: config.height || 300, compact: ctx.inDrawer, showDefUse: false });
  const side = h('div', { class: 'w-graphs-side' });
  main.append(view.el, side);
  el.appendChild(main);
  const where = h('div', { class: 'w-graphs-h', 'aria-live': 'polite' });
  const events = h('div', { class: 'w-graphs-toolbar' });
  const seqLine = h('div', { class: 'w-graphs-pathline' });
  const ctrl = h('div', { class: 'w-graphs-toolbar' },
    button('End test', () => { if (seq.length) tests.push(seq); seq = []; cur = init; update(); }),
    button('Undo', () => { seq = seq.slice(0, -1); cur = seq.length ? T[seq[seq.length - 1]].to : init; update(); }, { class: 'is-ghost' }),
    button('Clear all', () => { tests = []; seq = []; cur = init; update(); }, { class: 'is-ghost' }));
  const testsBox = h('div', { class: 'w-graphs-tests' });
  const covBox = h('div', { class: 'w-graphs-summary' });
  side.append(where, events, seqLine, ctrl, h('div', { class: 'w-graphs-h' }, 'Tests'), testsBox);
  el.appendChild(covBox);

  const bar = (title, got, total) => {
    const pct = total ? Math.round((100 * got) / total) : 100;
    return h('div', { class: 'w-graphs-covrow' }, h('span', { class: 'w-graphs-covname' }, title), h('div', { class: 'w-graphs-bar' }, h('span', { style: `width:${pct}%` })), h('span', null, `${got} / ${total}`));
  };
  const tname = (i) => `${lab(T[i].from)} –${T[i].event}→ ${lab(T[i].to)}`;

  function update() {
    const all = seq.length ? [...tests, seq] : tests;
    const cov = C.fsmCoverage(fsm, all.length ? all : [[]]);
    view.clear();
    cov.trans.forEach((i) => view.setEdgeClassAt(i, 'ok'));
    cov.states.forEach((sid) => view.setNodeClass(sid, 'ok'));
    seq.forEach((i) => view.setEdgeClassAt(i, 'on'));
    view.setNodeClass(cur, 'cur');
    where.textContent = `Current state: ${lab(cur)}`;
    events.innerHTML = '';
    T.forEach((t, i) => {
      if (t.from !== cur) return;
      if (t.blocked) {
        const b = button(t.guard ? `${t.event} [${t.guard}]` : t.event, () => {}, { title: `guard false here: ${t.blocked}`, class: 'is-ghost' });
        b.disabled = true;
        events.appendChild(b);
        events.appendChild(h('span', { class: 'w-graphs-muted' }, ` blocked: ${t.blocked}`));
        return;
      }
      events.appendChild(button(t.guard ? `${t.event} [${t.guard}]` : t.event, () => { seq = [...seq, i]; cur = t.to; update(); }, { title: tname(i) }));
    });
    if (!T.some((t) => t.from === cur)) events.appendChild(h('span', { class: 'w-graphs-muted' }, 'No transitions leave this state — end the test.'));
    seqLine.textContent = seq.length ? `This test: ${seq.map((i) => T[i].event).join(' → ')}` : 'This test: (empty)';
    testsBox.innerHTML = '';
    if (!tests.length) testsBox.appendChild(h('span', { class: 'w-graphs-muted' }, 'none yet'));
    tests.forEach((tt, j) => testsBox.appendChild(h('span', { class: 'w-graphs-chip' }, `t${j + 1}: ${tt.map((i) => T[i].event).join(', ')}`,
      h('button', { type: 'button', class: 'w-graphs-x', 'aria-label': `remove test ${j + 1}`, onclick: () => { tests = tests.filter((_, k) => k !== j); update(); } }, '×'))));
    covBox.innerHTML = '';
    covBox.append(
      bar('State coverage (NC)', cov.states.size, states.length),
      bar('Transition coverage (EC)', cov.trans.size, cov.live.length),
      bar('Transition-pair coverage (EPC)', cov.prs.size, cov.pairs.length));
    const missing = cov.pairs.filter(([x, y]) => !cov.prs.has(`${x},${y}`));
    if (missing.length && missing.length <= 14) covBox.appendChild(h('div', { class: 'w-graphs-muted' }, `Pairs still missing: ${missing.map(([x, y]) => `${T[x].event}·${T[y].event} (via ${lab(T[x].to)})`).join('; ')}`));
    else if (!missing.length) covBox.appendChild(h('div', { class: 'w-graphs-badge is-ok' }, 'Every transition pair covered!'));
  }
  update();
  return {};
}

export default {
  type: 'gr-fsm',
  title: 'FSM test builder (state / transition / transition-pair coverage)',
  demo: {
    states: [{ id: 'Stopped', initial: true, final: true }, { id: 'Playing' }, { id: 'Paused' }],
    transitions: [
      { from: 'Stopped', to: 'Playing', event: 'play', guard: 'has track' }, { from: 'Playing', to: 'Paused', event: 'pause' },
      { from: 'Paused', to: 'Playing', event: 'play' }, { from: 'Playing', to: 'Stopped', event: 'stop' }, { from: 'Paused', to: 'Stopped', event: 'stop' },
    ],
  },
  mount: safeMount(mountFsm),
};
