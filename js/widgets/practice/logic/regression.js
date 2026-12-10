// Regression test selection (book §6.1). Pure logic, no DOM.
// A test "traverses" the functions listed in `covers`. A change to function f can only
// alter the behaviour of tests that traverse f — that is why traversal-based selection is safe.
import { rng, shuffle } from './rng.js';

export function checkRegressionConfig(cfg) {
  if (!cfg || !Array.isArray(cfg.functions) || !Array.isArray(cfg.tests) || !Array.isArray(cfg.changes)) {
    throw new Error('config needs functions[], tests[] and changes[]');
  }
  const fnIds = new Set(cfg.functions.map((f) => f.id));
  for (const t of cfg.tests) {
    if (!t.id || !Array.isArray(t.covers)) throw new Error('every test needs id and covers[]');
    for (const f of t.covers) if (!fnIds.has(f)) throw new Error(`test ${t.id} covers unknown function ${f}`);
  }
  for (const c of cfg.changes) {
    if (!fnIds.has(c.fn)) throw new Error(`change refers to unknown function ${c.fn}`);
    for (const r of c.reveals || []) {
      const t = cfg.tests.find((x) => x.id === r);
      if (!t) throw new Error(`change on ${c.fn} reveals unknown test ${r}`);
      if (!t.covers.includes(c.fn)) throw new Error(`test ${r} cannot reveal a change to ${c.fn}: it never executes it`);
    }
  }
  return true;
}

/** Functions never executed by any test (method-call coverage gaps). */
export function uncoveredFunctions(cfg) {
  const hit = new Set(cfg.tests.flatMap((t) => t.covers));
  return cfg.functions.map((f) => f.id).filter((f) => !hit.has(f));
}

/** Tests that a modification of the given functions could make behave differently. */
export function traversing(cfg, changedFns) {
  const set = new Set(changedFns);
  return cfg.tests.filter((t) => t.covers.some((f) => set.has(f))).map((t) => t.id);
}

/**
 * strategy: 'all' | 'safe' | 'random' | 'minimal'
 *  - all: retest everything
 *  - safe: every test that traverses a changed function (modification-traversing)
 *  - random: k tests chosen uniformly (seeded)
 *  - minimal: greedy — fewest tests that still execute each changed function once (unsafe)
 */
export function selectTests(cfg, changeIdxs, strategy, opts = {}) {
  const changes = changeIdxs.map((i) => cfg.changes[i]).filter(Boolean);
  const changedFns = [...new Set(changes.map((c) => c.fn))];
  const all = cfg.tests.map((t) => t.id);
  let selected;
  if (strategy === 'all') selected = all.slice();
  else if (strategy === 'safe') selected = traversing(cfg, changedFns);
  else if (strategy === 'random') {
    const k = Math.max(0, Math.min(all.length, opts.k ?? Math.ceil(all.length / 3)));
    selected = shuffle(rng(opts.seed ?? 7), all).slice(0, k);
  } else if (strategy === 'minimal') {
    selected = [];
    const need = new Set(changedFns);
    while (need.size) {
      let best = null; let bestGain = 0;
      for (const t of cfg.tests) {
        if (selected.includes(t.id)) continue;
        const gain = t.covers.filter((f) => need.has(f)).length;
        const better = gain > bestGain || (gain === bestGain && gain > 0 && (t.cost ?? 1) < (best.cost ?? 1));
        if (better) { best = t; bestGain = gain; }
      }
      if (!best) break; // some changed function is executed by no test at all
      selected.push(best.id);
      best.covers.forEach((f) => need.delete(f));
    }
  } else throw new Error(`unknown strategy ${strategy}`);
  selected = all.filter((id) => selected.includes(id)); // keep suite order

  const revealing = [...new Set(changes.flatMap((c) => c.reveals || []))];
  const omitted = all.filter((id) => !selected.includes(id));
  const nonRevealing = all.filter((id) => !revealing.includes(id));
  const caught = revealing.filter((id) => selected.includes(id));
  const costOf = (ids) => ids.reduce((s, id) => s + (cfg.tests.find((t) => t.id === id).cost ?? 1), 0);
  return {
    changedFns,
    selected,
    omitted,
    revealing,
    caught,
    // Rothermel & Harrold's measures
    inclusiveness: revealing.length ? caught.length / revealing.length : 1,
    precision: nonRevealing.length ? nonRevealing.filter((id) => omitted.includes(id)).length / nonRevealing.length : 1,
    cost: costOf(selected),
    totalCost: costOf(all),
    faultDetected: caught.length > 0,
  };
}
