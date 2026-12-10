// Discrete-time, preemptive fixed-priority scheduler (book §7.4). Pure logic.
// task: { id, period, exec, deadline?, offset?, priority?, arrivals? }
//   period = activation period (periodic) or minimum inter-arrival time (sporadic, worst case)
//   priority: smaller number = more urgent (default: rate-monotonic, shorter period first)
//   arrivals: optional explicit activation times (overrides period/offset)

export function checkTasks(tasks) {
  if (!Array.isArray(tasks) || !tasks.length) throw new Error('config needs tasks[]');
  for (const t of tasks) {
    if (!t.id) throw new Error('every task needs an id');
    if (!(t.exec > 0)) throw new Error(`task ${t.id}: exec must be > 0`);
    if (!t.arrivals && !(t.period > 0)) throw new Error(`task ${t.id}: period must be > 0`);
  }
  return true;
}

function withDefaults(tasks) {
  const sorted = tasks.slice().sort((a, b) => (a.period || 1e9) - (b.period || 1e9) || String(a.id).localeCompare(String(b.id)));
  return tasks.map((t) => ({
    offset: 0,
    deadline: t.period,
    priority: sorted.indexOf(t) + 1,
    ...t,
  }));
}

export function releases(t, horizon) {
  if (Array.isArray(t.arrivals)) return t.arrivals.filter((x) => x >= 0 && x < horizon).sort((a, b) => a - b);
  const out = [];
  for (let r = t.offset || 0; r < horizon; r += t.period) out.push(r);
  return out;
}

export function simulate(tasksIn, horizon = 24) {
  checkTasks(tasksIn);
  const tasks = withDefaults(tasksIn);
  const jobs = [];
  for (const t of tasks) releases(t, horizon).forEach((r, k) => jobs.push({ task: t.id, k, release: r, absDeadline: r + (t.deadline ?? t.period ?? Infinity), remaining: t.exec, finish: null, start: null, prio: t.priority }));
  const slots = [];
  for (let time = 0; time < horizon; time++) {
    const ready = jobs.filter((j) => j.release <= time && j.remaining > 0);
    ready.sort((a, b) => a.prio - b.prio || a.release - b.release);
    const j = ready[0];
    if (!j) { slots.push(null); continue; }
    if (j.start === null) j.start = time;
    j.remaining -= 1;
    slots.push(j.task);
    if (j.remaining === 0) j.finish = time + 1;
  }
  for (const j of jobs) {
    j.response = j.finish === null ? null : j.finish - j.release;
    // a job misses if it finished late, or is still unfinished when its deadline has passed inside the horizon
    j.missed = j.finish !== null ? j.finish > j.absDeadline : j.absDeadline <= horizon;
    j.unfinished = j.finish === null;
  }
  const worst = {};
  for (const t of tasks) {
    const rs = jobs.filter((j) => j.task === t.id && j.response !== null).map((j) => j.response);
    worst[t.id] = rs.length ? Math.max(...rs) : null;
  }
  return { tasks, slots, jobs, worst, misses: jobs.filter((j) => j.missed) };
}

/** Classic response-time analysis for synchronous periodic tasks (used to cross-check the simulator). */
export function responseTimeAnalysis(tasksIn) {
  const tasks = withDefaults(tasksIn);
  const out = {};
  for (const t of tasks) {
    const hp = tasks.filter((o) => o.priority < t.priority);
    let R = t.exec; let prev = -1; let guard = 0;
    while (R !== prev && guard++ < 1000) {
      prev = R;
      R = t.exec + hp.reduce((s, o) => s + Math.ceil(prev / o.period) * o.exec, 0);
      if (R > 10 * (t.deadline ?? t.period)) break;
    }
    out[t.id] = R;
  }
  return out;
}

/** Timeliness mutation operators (Nilsson): returns a mutated copy of the task set. */
export function mutateTasks(tasks, op) {
  // freeze priorities first so that changing a period does not silently re-rank the tasks
  const base = withDefaults(tasks);
  if (!op || op.kind === 'none') return base;
  return base.map((t) => {
    const m = { ...t };
    if (op.kind === 'probe') m.exec = t.exec + (op.delta ?? 1);
    if (t.id !== op.task) return m;
    if (op.kind === 'exec') m.exec = Math.max(1, t.exec + (op.delta ?? 1));
    if (op.kind === 'interarrival') { m.deadline = t.deadline ?? t.period; m.period = Math.max(1, t.period - (op.delta ?? 1)); }
    if (op.kind === 'offset') m.offset = Math.max(0, (t.offset || 0) + (op.delta ?? 1));
    return m;
  });
}
