// Class Integration Test Order (book §6.2.2). Pure logic.
// Edge {from:'A', to:'B'} means "A depends on B" (uses / inherits / aggregates), so B should
// be integrated before A. Breaking an edge means: test A with a STUB standing in for B.

export function checkCitoConfig(cfg) {
  if (!cfg || !Array.isArray(cfg.classes) || !Array.isArray(cfg.deps)) throw new Error('config needs classes[] and deps[]');
  const ids = new Set(cfg.classes.map((c) => (typeof c === 'string' ? c : c.id)));
  for (const d of cfg.deps) {
    if (!ids.has(d.from) || !ids.has(d.to)) throw new Error(`dependency ${d.from}->${d.to} names an unknown class`);
    if (d.from === d.to) throw new Error('self-dependencies are not allowed');
  }
  return true;
}

export const classIds = (cfg) => cfg.classes.map((c) => (typeof c === 'string' ? c : c.id));
export const edgeKey = (d) => `${d.from}->${d.to}`;
export const stubCost = (d) => d.cost ?? ({ inherit: 3, aggregate: 2 }[d.kind] || 1);

/** Tarjan's strongly connected components. Returns array of arrays (node ids). */
export function sccs(nodes, edges) {
  const adj = new Map(nodes.map((n) => [n, []]));
  for (const e of edges) adj.get(e.from).push(e.to);
  let index = 0; const stack = []; const on = new Set();
  const idx = new Map(); const low = new Map(); const out = [];
  function strong(v) {
    idx.set(v, index); low.set(v, index); index++; stack.push(v); on.add(v);
    for (const w of adj.get(v)) {
      if (!idx.has(w)) { strong(w); low.set(v, Math.min(low.get(v), low.get(w))); }
      else if (on.has(w)) low.set(v, Math.min(low.get(v), idx.get(w)));
    }
    if (low.get(v) === idx.get(v)) {
      const comp = []; let w;
      do { w = stack.pop(); on.delete(w); comp.push(w); } while (w !== v);
      out.push(comp.sort());
    }
  }
  for (const n of nodes) if (!idx.has(n)) strong(n);
  return out;
}

/** Cycles remain iff some SCC has more than one class. */
export function cyclicComponents(nodes, edges) {
  return sccs(nodes, edges).filter((c) => c.length > 1);
}

/**
 * Integration order for the dependency graph minus the broken edges.
 * Dependencies first (reverse topological order), ties broken alphabetically.
 * Returns { order: [...], ok: bool, blocked: [...] } — blocked = classes stuck on a cycle.
 */
export function integrationOrder(nodes, edges, brokenKeys = []) {
  const broken = new Set(brokenKeys);
  const live = edges.filter((e) => !broken.has(edgeKey(e)));
  const pending = new Map(nodes.map((n) => [n, new Set()]));
  for (const e of live) pending.get(e.from).add(e.to);
  const order = []; const done = new Set();
  while (order.length < nodes.length) {
    const ready = nodes.filter((n) => !done.has(n) && [...pending.get(n)].every((d) => done.has(d))).sort();
    if (!ready.length) break;
    // take one at a time so the order is a single, readable sequence
    order.push(ready[0]); done.add(ready[0]);
  }
  return { order, ok: order.length === nodes.length, blocked: nodes.filter((n) => !done.has(n)) };
}

/** Stubs needed when the given edges are broken: one per broken edge (class A tested with a stub of B). */
export function stubsFor(edges, brokenKeys) {
  const broken = new Set(brokenKeys);
  return edges.filter((e) => broken.has(edgeKey(e))).map((e) => ({ tested: e.from, stubbed: e.to, cost: stubCost(e) }));
}

/**
 * Cheapest set of edges whose removal makes the graph acyclic (minimum-cost feedback arc set),
 * by exhaustive search over edges that lie inside cyclic SCCs. Fine for classroom-size graphs
 * (≤ 18 candidate edges). Returns { keys, cost, count } or null if too large.
 */
export function cheapestBreaks(nodes, edges, { by = 'cost', limit = 18 } = {}) {
  const comps = cyclicComponents(nodes, edges);
  const inComp = new Map();
  comps.forEach((c, i) => c.forEach((n) => inComp.set(n, i)));
  const cand = edges.filter((e) => inComp.has(e.from) && inComp.get(e.from) === inComp.get(e.to));
  if (!cand.length) return { keys: [], cost: 0, count: 0 };
  if (cand.length > limit) return null;
  const weight = (e) => (by === 'count' ? 1 : stubCost(e));
  let best = null;
  const total = 1 << cand.length;
  for (let mask = 1; mask < total; mask++) {
    let w = 0; const keys = [];
    for (let i = 0; i < cand.length; i++) if (mask & (1 << i)) { w += weight(cand[i]); keys.push(edgeKey(cand[i])); }
    if (best && (w > best.cost || (w === best.cost && keys.length >= best.count))) continue;
    if (integrationOrder(nodes, edges, keys).ok) best = { keys, cost: w, count: keys.length };
  }
  return best;
}
