// Subsumption among graph coverage criteria (book Fig. 2.15) + automatic counterexample search. DOM-free.
import { makeGraph, requirements, evaluate, allTestPaths, isAcyclic, variables, duPaths, reach, DATAFLOW } from './core.js';

export const SUB_CRITERIA = ['CPC', 'PPC', 'ADUPC', 'EPC', 'CRTC', 'AUC', 'EC', 'SRTC', 'ADC', 'NC'];

/** Direct edges of the book's subsumption diagram, with the reason in plain words. */
export const SUB_EDGES = [
  ['CPC', 'PPC', 'Every prime path is a path. If you tour all paths, you tour every prime path.'],
  ['PPC', 'ADUPC', 'Every du-path is simple, so it is a subpath of some prime path; touring the prime path tours the du-path directly (and a direct tour of a def-clear path is def-clear).'],
  ['PPC', 'EPC', 'Every path of length ≤ 2 without a repeated node is a subpath of a prime path. (Strictly: a self-loop taken twice, [n, n, n], is not simple — see the lesson aside.)'],
  ['PPC', 'CRTC', 'Round trips are exactly the prime paths that start and end at the same node.'],
  ['ADUPC', 'AUC', 'All-du-Paths asks for every path of every def-pair set; All-Uses asks for one path per set. "Every" covers "at least one".'],
  ['AUC', 'ADC', 'Each def-path set is a union of def-pair sets. Covering one path per pair covers at least one path per def (assuming every def reaches some use).'],
  ['AUC', 'EC', 'Under the book\'s assumptions every branch edge carries a use, so reaching every use forces every branch to be taken.'],
  ['EPC', 'EC', 'Edge-Pair TRs are all paths of length up to 2 — which includes every edge.'],
  ['EC', 'NC', 'Edge TRs are all paths of length up to 1 — which includes every node (that is why the book says "up to").'],
  ['CRTC', 'SRTC', 'All round trips for each node includes at least one round trip for each node.'],
];

export function subsumes(a, b) {
  if (a === b) return true;
  const seen = new Set([a]);
  const stack = [a];
  while (stack.length) {
    const x = stack.pop();
    for (const [p, q] of SUB_EDGES) if (p === x && !seen.has(q)) { if (q === b) return true; seen.add(q); stack.push(q); }
  }
  return false;
}
/** Chain of direct edges explaining a ⇒ b (shortest). */
export function subsumptionChain(a, b) {
  const prev = new Map([[a, null]]);
  const q = [a];
  while (q.length) {
    const x = q.shift();
    if (x === b) break;
    for (const e of SUB_EDGES) if (e[0] === x && !prev.has(e[1])) { prev.set(e[1], e); q.push(e[1]); }
  }
  if (!prev.has(b)) return null;
  const chain = [];
  for (let x = b; prev.get(x); x = prev.get(x)[0]) chain.unshift(prev.get(x));
  return chain;
}

/** Small graphs that satisfy the book's data-flow assumptions; used to hunt for counterexamples. */
export const LIBRARY = [
  {
    name: 'double diamond (two if-elses in a row)',
    nodes: [{ id: '0', defs: ['x'] }, { id: '1', defs: ['y'] }, { id: '2', defs: ['y'] }, { id: '3' }, { id: '4', uses: ['x'] }, { id: '5', uses: ['x'] }, { id: '6', uses: ['y'] }],
    edges: [{ from: '0', to: '1', uses: ['x'] }, { from: '0', to: '2', uses: ['x'] }, { from: '1', to: '3' }, { from: '2', to: '3' },
      { from: '3', to: '4', uses: ['y'] }, { from: '3', to: '5', uses: ['y'] }, { from: '4', to: '6' }, { from: '5', to: '6' }],
  },
  {
    name: 'diamond with one def and two uses below',
    nodes: [{ id: '0', defs: ['x', 'c'] }, { id: '1' }, { id: '2' }, { id: '3', defs: ['d'] }, { id: '4', uses: ['x'] }, { id: '5', uses: ['x'] }, { id: '6' }],
    edges: [{ from: '0', to: '1', uses: ['c'] }, { from: '0', to: '2', uses: ['c'] }, { from: '1', to: '3' }, { from: '2', to: '3' },
      { from: '3', to: '4', uses: ['d'] }, { from: '3', to: '5', uses: ['d'] }, { from: '4', to: '6' }, { from: '5', to: '6' }],
  },
  {
    name: 'while loop',
    nodes: [{ id: '0', defs: ['i', 's'] }, { id: '1' }, { id: '2', defs: ['i', 's'], uses: ['i', 's'] }, { id: '3', uses: ['s'] }],
    edges: [{ from: '0', to: '1' }, { from: '1', to: '2', uses: ['i'] }, { from: '2', to: '1' }, { from: '1', to: '3', uses: ['i'] }],
  },
  {
    name: 'loop with an if inside',
    nodes: [{ id: '0', defs: ['i', 'm'] }, { id: '1' }, { id: '2' }, { id: '3', defs: ['m'] }, { id: '4', defs: ['i'], uses: ['i'] }, { id: '5', uses: ['m'] }],
    edges: [{ from: '0', to: '1' }, { from: '1', to: '2', uses: ['i'] }, { from: '1', to: '5', uses: ['i'] }, { from: '2', to: '3', uses: ['i', 'm'] },
      { from: '2', to: '4', uses: ['i', 'm'] }, { from: '3', to: '4' }, { from: '4', to: '1' }],
  },
  {
    name: 'loop between n1, n3, n4 (book Fig. 2.7b)',
    nodes: [{ id: '0', defs: ['k'] }, { id: '1' }, { id: '2', uses: ['k'] }, { id: '3', defs: ['k'], uses: ['k'] }, { id: '4' }],
    edges: [{ from: '0', to: '1' }, { from: '1', to: '2', uses: ['k'] }, { from: '1', to: '3', uses: ['k'] }, { from: '3', to: '4' }, { from: '4', to: '1' }],
  },
  {
    name: 'a final node that can still go on',
    structuralOnly: true, // stopping at node 2 is a hidden "decision" without uses (breaks assumption 3)
    nodes: [{ id: '0', initial: true, defs: ['x'] }, { id: '1' }, { id: '2', final: true, uses: ['x'] }],
    edges: [{ from: '0', to: '1' }, { from: '1', to: '2' }, { from: '2', to: '0' }],
  },
  {
    name: 'loop whose body does not feed itself',
    nodes: [{ id: '0', defs: ['x', 'n', 'y'] }, { id: '1' }, { id: '2', defs: ['y'], uses: ['x'] }, { id: '3', uses: ['x', 'y'] }],
    edges: [{ from: '0', to: '1' }, { from: '1', to: '2', uses: ['n'] }, { from: '1', to: '3', uses: ['n'] }, { from: '2', to: '1' }],
  },
  {
    name: 'two nested decisions',
    nodes: [{ id: '0', defs: ['a', 'b'] }, { id: '1' }, { id: '2', defs: ['r'], uses: ['b'] }, { id: '3', defs: ['r'] }, { id: '4', uses: ['r'] }],
    edges: [{ from: '0', to: '1', uses: ['a'] }, { from: '0', to: '3', uses: ['a'] }, { from: '1', to: '2', uses: ['b'] }, { from: '1', to: '4', uses: ['b'] }, { from: '2', to: '4' }, { from: '3', to: '4' }],
  },
];
/** Library graph with a self-loop (book Fig. 2.10) — kept apart: it breaks PPC ⇒ EPC (see lesson aside). */
export const SELF_LOOP_GRAPH = {
  name: 'graph with a self-loop (book Fig. 2.10)',
  nodes: ['0', '1', '2', '3', '4', '5', '6'].map((id) => ({ id })),
  edges: [['0', '1'], ['0', '4'], ['1', '2'], ['1', '5'], ['2', '3'], ['3', '1'], ['4', '4'], ['4', '6'], ['5', '6']].map(([from, to]) => ({ from, to })),
};

/** Check the book's three data-flow assumptions (§2.2.3) on a graph. Returns list of problems. */
export function dataflowAssumptionProblems(g) {
  const problems = [];
  const reachableUse = new Map();
  for (const d of duPaths(g)) reachableUse.set(`${d.v}@${d.def}`, true);
  for (const n of g.nodes) for (const v of n.defs) if (!reachableUse.has(`${v}@${n.id}`)) problems.push(`def of ${v} at ${n.id} reaches no use`);
  const usedLocs = [];
  for (const n of g.nodes) for (const v of n.uses) usedLocs.push({ v, ok: duPaths(g, v).some((d) => d.use.node === n.id), where: n.id });
  for (const e of g.edgeByKey.values()) for (const v of e.uses) usedLocs.push({ v, ok: duPaths(g, v).some((d) => d.use.edge && d.use.edge[0] === e.from && d.use.edge[1] === e.to), where: `(${e.from},${e.to})` });
  for (const u of usedLocs) if (!u.ok) problems.push(`use of ${u.v} at ${u.where} is reached by no def`);
  for (const n of g.nodes) {
    const outs = g.succ.get(n.id);
    if (outs.length < 2) continue;
    const sets = outs.map((s) => [...g.edgeByKey.get(`${n.id}\t${s}`).uses].sort().join(','));
    if (!sets[0] || sets.some((x) => x !== sets[0])) problems.push(`decision ${n.id}: out-edges do not all use the same variables`);
  }
  return problems;
}

function trsFor(g, c, asB, pool) {
  if (c === 'CPC' && !isAcyclic(g)) {
    if (!asB) return null; // infinitely many TRs: no finite test set satisfies CPC
    // as the weaker side: a finite sample of the infinitely many complete paths is enough to find one missed
    return pool.map((p, i) => ({ id: `CPC${i}`, label: `[${p.join(', ')}] (one of infinitely many paths)`, alts: [p] }));
  }
  return requirements(g, c);
}
const meets = (g, tr, path) => !!evaluate(g, tr, [path], 'direct');

/**
 * Look for a graph G and test set T such that T satisfies criterion a but not criterion b.
 * Exact within a pool of candidate test paths: T exists iff, for some TR β of b, the paths that do not meet β
 * can still meet every TR of a. Returns { graph(cfg), tests, missed(TR), aTRs, bTRs } or null.
 */
export function findCounterexample(a, b, library = LIBRARY) {
  for (const cfg of library) {
    const g = makeGraph(cfg);
    if ((DATAFLOW.has(a) || DATAFLOW.has(b)) && (!variables(g).length || cfg.structuralOnly)) continue;
    const pool = allTestPaths(g, { maxVisits: 3, maxLen: 14, maxCount: 3000 });
    if (!pool.length) continue;
    const A = trsFor(g, a, false, pool); const B = trsFor(g, b, true, pool);
    if (!A || !B || !B.length) continue;
    const aHits = pool.map((p) => new Set(A.map((tr, i) => (meets(g, tr, p) ? i : -1)).filter((i) => i >= 0)));
    for (const beta of B) {
      const keep = pool.map((p, i) => i).filter((i) => !meets(g, beta, pool[i]));
      if (!keep.length) continue;
      const union = new Set();
      keep.forEach((i) => aHits[i].forEach((x) => union.add(x)));
      if (union.size < A.length) continue;
      // greedy cover of A from the kept paths (shortest paths first on ties)
      const need = new Set(A.map((_, i) => i));
      const chosen = [];
      while (need.size) {
        let bestI = -1; let bestGain = 0;
        for (const i of keep) {
          const gain = [...aHits[i]].filter((x) => need.has(x)).length;
          if (gain > bestGain || (gain === bestGain && gain > 0 && pool[i].length < pool[bestI].length)) { bestGain = gain; bestI = i; }
        }
        if (bestI < 0) break;
        chosen.push(pool[bestI]);
        aHits[bestI].forEach((x) => need.delete(x));
      }
      if (!chosen.length) chosen.push(pool[keep.sort((x, y) => pool[x].length - pool[y].length)[0]]);
      return { graph: cfg, tests: chosen, missed: beta, aTRs: A, bTRs: B };
    }
  }
  return null;
}

export const reachableAll = (g) => reach(g, g.init).size === g.ids.length;
