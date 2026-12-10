import { h, s, clear, tryLine, defineWidget, safely } from './dom.js';
import { simulate, mutateTasks, checkTasks, releases } from './logic/scheduler.js';
import { RT_DEMO } from './logic/demos.js';

const OPS = [
  { value: 'none', label: 'Original task set' },
  { value: 'exec', label: 'Execution-time mutant (+Δ on one task)' },
  { value: 'interarrival', label: 'Inter-arrival-time mutant (−Δ on one task)' },
  { value: 'offset', label: 'Pattern-offset mutant (shift one task)' },
  { value: 'probe', label: 'Probe effect (+Δ on EVERY task: logging left in)' },
];

function impl(root, config) {
  const tasks = Array.isArray(config.tasks) ? config.tasks : RT_DEMO.tasks;
  checkTasks(tasks);
  const horizon = Number.isInteger(config.horizon) ? Math.max(6, Math.min(60, config.horizon)) : RT_DEMO.horizon;
  let op = { kind: config.op || 'none', task: tasks[tasks.length - 1].id, delta: 1 };

  root.append(tryLine('Each task is released periodically and must finish before its next release (its deadline). Apply a timing mutant and raise Δ until a deadline is missed: the smallest Δ that breaks the schedule tells you how much timing slack the design has.'));
  const opSel = h('select', { 'aria-label': 'mutation operator', on: { change: () => { op.kind = opSel.value; draw(); } } }, OPS.map((o) => h('option', { value: o.value, text: o.label })));
  opSel.value = op.kind;
  const taskSel = h('select', { 'aria-label': 'task', on: { change: () => { op.task = taskSel.value; draw(); } } }, tasks.map((t) => h('option', { value: t.id, text: t.id })));
  taskSel.value = op.task;
  const dIn = h('input', { type: 'range', min: 1, max: 8, value: 1, 'aria-label': 'delta', on: { input: () => { op.delta = +dIn.value; draw(); } } });
  const dLbl = h('span', { class: 'w-prc-mono' });
  root.append(h('div', { class: 'w-prc-row' }, opSel, h('span', { class: 'w-prc-inline' }, ' task ', taskSel), h('span', { class: 'w-prc-inline' }, ' Δ = ', dIn, dLbl)));
  const table = h('div', { class: 'w-prc-scroll' });
  const chart = h('div', { class: 'w-prc-svgwrap' });
  const verdict = h('div');
  root.append(table, chart, verdict);

  function draw() {
    safely(chart, () => {
      dLbl.textContent = ` ${op.delta}`;
      taskSel.disabled = op.kind === 'none' || op.kind === 'probe';
      dIn.disabled = op.kind === 'none';
      const mt = mutateTasks(tasks, op);
      const sim = simulate(mt, horizon);
      clear(table);
      table.append(h('table', { class: 'w-prc-table' },
        h('thead', null, h('tr', null, ['Task', 'Priority', 'Period / min inter-arrival', 'Offset', 'Exec time', 'Deadline', 'Worst response'].map((x) => h('th', { text: x })))),
        h('tbody', null, sim.tasks.map((t) => {
          const orig = tasks.find((o) => o.id === t.id);
          const ch = (k) => (orig[k] ?? (k === 'offset' ? 0 : k === 'deadline' ? orig.period : undefined)) !== t[k];
          const late = sim.misses.some((j) => j.task === t.id);
          return h('tr', { class: late ? 'is-bad' : '' }, h('td', { text: t.id }), h('td', { class: 'w-prc-c', text: String(t.priority) }),
            h('td', { class: 'w-prc-c' + (ch('period') ? ' is-hot' : ''), text: String(t.period) }), h('td', { class: 'w-prc-c' + (ch('offset') ? ' is-hot' : ''), text: String(t.offset || 0) }),
            h('td', { class: 'w-prc-c' + (ch('exec') ? ' is-hot' : ''), text: String(t.exec) }), h('td', { class: 'w-prc-c', text: String(t.deadline) }),
            h('td', { class: 'w-prc-c', text: sim.worst[t.id] === null ? 'never finished' : String(sim.worst[t.id]) }));
        }))));

      const CW = 18; const RH = 26; const L = 34; const W = L + horizon * CW + 6; const Ht = 18 + sim.tasks.length * RH + 16;
      clear(chart);
      const svg = s('svg', { viewBox: `0 0 ${W} ${Ht}`, class: 'w-prc-svg w-prc-gantt', role: 'img', 'aria-label': 'schedule timeline' });
      sim.tasks.forEach((t, r) => {
        const y = 14 + r * RH;
        svg.append(s('text', { x: 4, y: y + 15, class: 'w-prc-yy-cls' }, t.id));
        svg.append(s('line', { x1: L, x2: L + horizon * CW, y1: y + RH - 4, y2: y + RH - 4, class: 'w-prc-yy-sep' }));
        sim.slots.forEach((who, i) => { if (who === t.id) svg.append(s('rect', { x: L + i * CW + 1, y: y + 3, width: CW - 2, height: RH - 9, rx: 3, class: `w-prc-run r${r % 4}` })); });
        for (const rel of releases(t, horizon)) svg.append(s('path', { d: `M${L + rel * CW},${y + RH - 4} l0,-${RH - 6}`, class: 'w-prc-rel' }));
        for (const j of sim.jobs.filter((x) => x.task === t.id && x.missed)) {
          const xd = L + Math.min(j.absDeadline, horizon) * CW;
          svg.append(s('text', { x: xd - 2, y: y + 14, class: 'w-prc-miss', 'text-anchor': 'end' }, '✖'));
        }
      });
      for (let i = 0; i <= horizon; i += 2) svg.append(s('text', { x: L + i * CW, y: Ht - 2, class: 'w-prc-tick', 'text-anchor': 'middle' }, String(i)));
      chart.append(svg);

      clear(verdict);
      const n = sim.misses.length;
      verdict.append(h('p', { class: 'w-prc-verdict ' + (n ? 'is-bad' : 'is-good') }, n
        ? `Timeliness failure: ${n} job(s) miss their deadline (${[...new Set(sim.misses.map((j) => j.task))].join(', ')}). This test kills the mutant.`
        : op.kind === 'none' ? 'Every job meets its deadline.' : 'All deadlines still met: this execution order does not kill the mutant (try a bigger Δ or another task).'),
      h('p', { class: 'w-prc-note', text: 'Bars = CPU time, ticks = releases, ✖ = a deadline missed. Scheduling: preemptive, fixed priority (shorter period = higher priority), all tasks released together at t = 0 (the worst case).' }));
    });
  }
  draw();
}

export default defineWidget({
  type: 'prc-realtime',
  title: 'Timeliness mutants on a task schedule',
  demo: {},
  impl,
});
