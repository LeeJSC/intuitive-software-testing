// Stubs and drivers for incremental integration (book §6.2.1). Pure logic.
// config: { root: 'Main', components: [{ id, calls: [ids] }] } — a call hierarchy (DAG).

export function checkScaffoldConfig(cfg) {
  if (!cfg || !Array.isArray(cfg.components) || !cfg.components.length) throw new Error('config needs components[]');
  const ids = new Set(cfg.components.map((c) => c.id));
  if (!ids.has(cfg.root)) throw new Error('root must be one of the components');
  for (const c of cfg.components) for (const d of c.calls || []) if (!ids.has(d)) throw new Error(`${c.id} calls unknown ${d}`);
  return true;
}

const callsOf = (cfg, id) => (cfg.components.find((c) => c.id === id)?.calls) || [];
const callersOf = (cfg, id) => cfg.components.filter((c) => (c.calls || []).includes(id)).map((c) => c.id);

/** Integration order for a strategy. */
export function integrationSequence(cfg, strategy) {
  if (strategy === 'top-down') {
    const out = []; const queue = [cfg.root]; let guard = 0;
    while (queue.length && guard++ < 10000) {
      const n = queue.shift();
      if (out.includes(n)) continue;
      // a component joins only after all of its callers are in (it is "called from above")
      if (callersOf(cfg, n).some((p) => !out.includes(p))) { queue.push(n); continue; }
      out.push(n); queue.push(...callsOf(cfg, n));
    }
    return out;
  }
  if (strategy === 'bottom-up') {
    const out = [];
    const seen = new Set();
    const visit = (n) => { if (seen.has(n)) return; seen.add(n); callsOf(cfg, n).forEach(visit); out.push(n); };
    visit(cfg.root);
    return out;
  }
  throw new Error(`unknown strategy ${strategy}`);
}

/**
 * Scaffolding needed at each step of a strategy.
 * Returns [{ added, integrated:[...], stubs:[...], drivers:[...] }] plus totals of distinct stubs/drivers.
 */
export function scaffoldPlan(cfg, strategy) {
  const seq = integrationSequence(cfg, strategy);
  const steps = []; const stubSet = new Set(); const driverSet = new Set();
  seq.forEach((added, k) => {
    const integrated = seq.slice(0, k + 1);
    const inSet = new Set(integrated);
    const stubs = [...new Set(integrated.flatMap((n) => callsOf(cfg, n)).filter((c) => !inSet.has(c)))];
    // a driver is needed for each integrated component whose callers are not integrated yet
    const drivers = integrated.filter((n) => n !== cfg.root && callersOf(cfg, n).some((p) => !inSet.has(p)) && !callersOf(cfg, n).some((p) => inSet.has(p)));
    stubs.forEach((s) => stubSet.add(s)); drivers.forEach((d) => driverSet.add(d));
    steps.push({ added, integrated, stubs, drivers });
  });
  return { sequence: seq, steps, totalStubs: stubSet.size, totalDrivers: driverSet.size };
}
