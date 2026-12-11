// Graph-coverage algorithms (DOM-free; imported by widgets and by _tests.mjs).
// Book: Ammann & Offutt, Introduction to Software Testing, ch. 2.
//
// Paths are arrays of node ids (strings). Edges are identified by "from\tto".

const SEP = '\t';
export const ekey = (a, b) => `${a}${SEP}${b}`;
const uniq = (arr) => [...new Set(arr)];
const asList = (v) => (Array.isArray(v) ? v.map(String) : v == null || v === '' ? [] : [String(v)]);

/** Normalise a SPEC §7 gr-graph config (nodes/edges) into an indexed graph. Throws Error on bad config. */
export function makeGraph(cfg) {
  if (!cfg || typeof cfg !== 'object') throw new Error('graph config must be an object');
  if (!Array.isArray(cfg.nodes) || cfg.nodes.length === 0) throw new Error('graph needs a non-empty "nodes" array');
  const edgesIn = cfg.edges == null ? [] : cfg.edges;
  if (!Array.isArray(edgesIn)) throw new Error('"edges" must be an array');
  const nodes = [];
  const byId = new Map();
  cfg.nodes.forEach((n, i) => {
    if (n == null || (typeof n !== 'object' && typeof n !== 'string' && typeof n !== 'number')) throw new Error(`node #${i + 1} is not an object`);
    const raw = typeof n === 'object' ? n : { id: n };
    if (raw.id === undefined || raw.id === null || raw.id === '') throw new Error(`node #${i + 1} has no id`);
    const id = String(raw.id);
    if (byId.has(id)) throw new Error(`duplicate node id "${id}"`);
    const node = {
      ...raw, id, label: raw.label != null ? String(raw.label) : id,
      initial: !!raw.initial, final: !!raw.final,
      defs: asList(raw.defs), uses: asList(raw.uses), index: i,
    };
    nodes.push(node); byId.set(id, node);
  });
  const edges = [];
  const edgeByKey = new Map();
  const multi = [];
  edgesIn.forEach((e, i) => {
    if (!e || typeof e !== 'object') throw new Error(`edge #${i + 1} is not an object`);
    const from = e.from != null ? String(e.from) : '';
    const to = e.to != null ? String(e.to) : '';
    if (!byId.has(from)) throw new Error(`edge #${i + 1}: unknown "from" node "${e.from}"`);
    if (!byId.has(to)) throw new Error(`edge #${i + 1}: unknown "to" node "${e.to}"`);
    const edge = { ...e, from, to, key: ekey(from, to), label: e.label != null ? String(e.label) : '', defs: asList(e.defs), uses: asList(e.uses), index: i };
    edges.push(edge);
    if (edgeByKey.has(edge.key)) multi.push(edge); else edgeByKey.set(edge.key, edge);
  });
  const succ = new Map(nodes.map((n) => [n.id, []]));
  const pred = new Map(nodes.map((n) => [n.id, []]));
  for (const e of edgeByKey.values()) { succ.get(e.from).push(e.to); pred.get(e.to).push(e.from); }
  let init = nodes.filter((n) => n.initial).map((n) => n.id);
  let initInferred = false;
  if (!init.length) {
    initInferred = true;
    init = nodes.filter((n) => pred.get(n.id).length === 0).map((n) => n.id);
    if (!init.length) init = [nodes[0].id];
  }
  let fin = nodes.filter((n) => n.final).map((n) => n.id);
  let finInferred = false;
  if (!fin.length) {
    finInferred = true;
    fin = nodes.filter((n) => succ.get(n.id).length === 0).map((n) => n.id);
    if (!fin.length) fin = [nodes[nodes.length - 1].id];
  }
  return {
    nodes, edges, byId, edgeByKey, succ, pred, multi,
    ids: nodes.map((n) => n.id),
    init, fin, initSet: new Set(init), finSet: new Set(fin), initInferred, finInferred,
    has: (a, b) => edgeByKey.has(ekey(a, b)),
  };
}

export const label = (g, id) => (g.byId.get(id) ? g.byId.get(id).label : id);
export const fmtPath = (g, p) => `[${p.map((id) => label(g, id)).join(', ')}]`;
export const sameList = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// ---------------------------------------------------------------- basic path predicates
export function pathError(g, p) {
  if (!Array.isArray(p) || p.length === 0) return 'empty sequence';
  for (const id of p) if (!g.byId.has(id)) return `unknown node "${id}"`;
  for (let i = 0; i + 1 < p.length; i++) if (!g.has(p[i], p[i + 1])) return `no edge (${label(g, p[i])}, ${label(g, p[i + 1])})`;
  return null;
}
export const isPath = (g, p) => pathError(g, p) === null;
export const isCycle = (p) => p.length > 1 && p[0] === p[p.length - 1];

/** Simple: no node appears more than once, except that the first and last node may be the same. */
export function isSimple(p) {
  const seen = new Set();
  for (let i = 0; i < p.length; i++) {
    if (seen.has(p[i])) return i === p.length - 1 && p[i] === p[0];
    seen.add(p[i]);
  }
  return true;
}

export function canExtendEnd(g, p) {
  if (isCycle(p)) return false;
  return g.succ.get(p[p.length - 1]).some((s) => isSimple([...p, s]));
}
export function canExtendStart(g, p) {
  if (isCycle(p)) return false;
  return g.pred.get(p[0]).some((s) => isSimple([s, ...p]));
}
/** Prime: simple and not a proper subpath of any other simple path (= cannot be extended at either end). */
export const isPrime = (g, p) => isPath(g, p) && isSimple(p) && !canExtendEnd(g, p) && !canExtendStart(g, p);
export const isTestPath = (g, p) => isPath(g, p) && g.initSet.has(p[0]) && g.finSet.has(p[p.length - 1]);
export const isRoundTrip = (g, p) => isPrime(g, p) && isCycle(p);

/** Describe a candidate path: everything path-mode needs. */
export function classify(g, p) {
  const err = pathError(g, p);
  if (err) return { valid: false, error: err };
  const simple = isSimple(p);
  const prime = simple && !canExtendEnd(g, p) && !canExtendStart(g, p);
  return {
    valid: true, length: p.length - 1, simple, prime, cycle: isCycle(p),
    roundTrip: prime && isCycle(p),
    test: g.initSet.has(p[0]) && g.finSet.has(p[p.length - 1]),
    startsInitial: g.initSet.has(p[0]), endsFinal: g.finSet.has(p[p.length - 1]),
    extendEnd: simple ? g.succ.get(p[p.length - 1]).filter((s) => isSimple([...p, s])) : [],
    extendStart: simple ? g.pred.get(p[0]).filter((s) => isSimple([s, ...p])) : [],
  };
}

// ---------------------------------------------------------------- reachability
/** Nodes syntactically reachable from the given start nodes (inclusive). */
export function reach(g, starts) {
  const seen = new Set();
  const stack = [...starts].filter((s) => g.byId.has(s));
  while (stack.length) {
    const n = stack.pop();
    if (seen.has(n)) continue;
    seen.add(n);
    for (const s of g.succ.get(n)) if (!seen.has(s)) stack.push(s);
  }
  return seen;
}
/** Nodes from which some final node is reachable. */
export function coReach(g) {
  const seen = new Set();
  const stack = [...g.fin];
  while (stack.length) {
    const n = stack.pop();
    if (seen.has(n)) continue;
    seen.add(n);
    for (const p of g.pred.get(n)) if (!seen.has(p)) stack.push(p);
  }
  return seen;
}
export function isAcyclic(g) {
  const state = new Map();
  const visit = (n) => {
    state.set(n, 1);
    for (const s of g.succ.get(n)) {
      if (state.get(s) === 1) return false;
      if (!state.has(s) && !visit(s)) return false;
    }
    state.set(n, 2);
    return true;
  };
  for (const n of g.ids) if (!state.has(n) && !visit(n)) return false;
  return true;
}

/** Shortest path (BFS) from any node in `from` to any node satisfying `isGoal`. Returns array or null. */
export function shortestPath(g, from, isGoal, avoid) {
  const parent = new Map();
  const queue = [];
  for (const s of from) if (!parent.has(s) && !(avoid && avoid(s))) { parent.set(s, null); queue.push(s); }
  while (queue.length) {
    const n = queue.shift();
    if (isGoal(n)) {
      const path = [];
      for (let x = n; x !== null; x = parent.get(x)) path.unshift(x);
      return path;
    }
    for (const s of g.succ.get(n)) if (!parent.has(s) && !(avoid && avoid(s))) { parent.set(s, n); queue.push(s); }
  }
  return null;
}

/** Extend a (sub)path to a full test path: shortest prefix from an initial node, shortest suffix to a final node. */
export function extendToTestPath(g, q) {
  const pre = shortestPath(g, g.init, (n) => n === q[0]);
  const post = shortestPath(g, [q[q.length - 1]], (n) => g.finSet.has(n));
  if (!pre || !post) return null;
  return [...pre.slice(0, -1), ...q, ...post.slice(1)];
}

// ---------------------------------------------------------------- simple & prime paths (book §2.2.1 algorithm)
/**
 * The book's enumeration: start with length-0 paths, extend each non-terminated path by every successor
 * that keeps it simple. Marks: '*' = cycle (cannot extend), '!' = cannot be extended (last node has no usable successor).
 * Returns { levels: [{ length, paths: [{ path, mark, prime }] }], simple: [...], primes: [...] }.
 */
export function enumerateSimplePaths(g, { maxPaths = 5000 } = {}) {
  const levels = [];
  let current = g.ids.map((id) => [id]);
  let count = 0;
  let truncated = false;
  for (let len = 0; current.length; len++) {
    const entries = current.map((path) => {
      let mark = '';
      if (isCycle(path)) mark = '*';
      else if (!g.succ.get(path[path.length - 1]).some((s) => isSimple([...path, s]))) mark = '!';
      return { path, mark, prime: false };
    });
    levels.push({ length: len, paths: entries });
    count += entries.length;
    if (count > maxPaths) { truncated = true; break; }
    const next = [];
    for (const e of entries) {
      if (e.mark) continue;
      for (const s of g.succ.get(e.path[e.path.length - 1])) {
        const cand = [...e.path, s];
        if (isSimple(cand)) next.push(cand);
      }
    }
    current = next;
  }
  const simple = [];
  for (const lv of levels) for (const e of lv.paths) {
    e.prime = !canExtendEnd(g, e.path) && !canExtendStart(g, e.path);
    simple.push(e.path);
  }
  const primes = [];
  for (const lv of levels) for (const e of lv.paths) if (e.prime) primes.push(e.path);
  return { levels, simple, primes, truncated };
}
export const primePaths = (g) => enumerateSimplePaths(g).primes;
export const roundTrips = (g) => primePaths(g).filter(isCycle);

/** All paths of exactly length k (k edges) starting at nodes in `starts`. */
export function pathsOfLength(g, k, starts = g.ids) {
  let cur = [...starts].map((s) => [s]);
  for (let i = 0; i < k; i++) {
    const nxt = [];
    for (const p of cur) for (const s of g.succ.get(p[p.length - 1])) nxt.push([...p, s]);
    cur = nxt;
  }
  return cur;
}

/** All test paths (acyclic graphs; bounded otherwise). */
export function allTestPaths(g, { maxLen = 40, maxCount = 2000, maxVisits = 1 } = {}) {
  const out = [];
  const walk = (p, visits) => {
    if (out.length >= maxCount) return;
    const last = p[p.length - 1];
    if (g.finSet.has(last)) out.push([...p]);
    if (p.length > maxLen) return;
    for (const s of g.succ.get(last)) {
      const v = visits.get(s) || 0;
      if (v >= maxVisits) continue;
      visits.set(s, v + 1); p.push(s);
      walk(p, visits);
      p.pop(); visits.set(s, v);
    }
  };
  for (const s of g.init) walk([s], new Map([[s, 1]]));
  return out;
}

// ---------------------------------------------------------------- touring (Defs 2.36–2.39)
/** Index of a direct tour of q in p (q a contiguous subpath), or -1. */
export function directTourAt(p, q) {
  outer: for (let i = 0; i + q.length <= p.length; i++) {
    for (let j = 0; j < q.length; j++) if (p[i + j] !== q[j]) continue outer;
    return i;
  }
  return -1;
}
/**
 * Find how p tours q. mode: 'direct' | 'sidetrip' | 'detour'.
 * Returns { start, end, positions } (indices in p) or null.  `ok(start,end)` can veto a match (def-clear check).
 * For sidetrips, every edge of q appears in p in order (p may leave q at a node and return to that same node).
 * For detours, every node of q appears in p in order.
 */
export function tourMatch(p, q, mode = 'direct', ok = null) {
  if (!q.length) return null;
  if (q.length === 1) {
    for (let i = 0; i < p.length; i++) if (p[i] === q[0] && (!ok || ok(i, i))) return { start: i, end: i, positions: [i] };
    return null;
  }
  for (let i = 0; i < p.length; i++) {
    if (p[i] !== q[0]) continue;
    let positions = null;
    if (mode === 'direct') {
      if (i + q.length <= p.length && q.every((x, j) => p[i + j] === x)) positions = q.map((_, j) => i + j);
    } else if (mode === 'sidetrip') {
      // every edge of q must appear in p, in order; between two consecutive q-edges p may wander off
      // and come back to the same node (a sidetrip). The first q-edge starts exactly at index i.
      if (i + 1 < p.length && p[i + 1] === q[1]) {
        const pos = [i, i + 1];
        let at = i + 1;
        let good = true;
        for (let j = 1; j + 1 < q.length; j++) {
          let found = -1;
          for (let k = at; k + 1 < p.length; k++) if (p[k] === q[j] && p[k + 1] === q[j + 1]) { found = k; break; }
          if (found < 0) { good = false; break; }
          pos.push(found + 1); at = found + 1;
        }
        if (good) positions = pos;
      }
    } else {
      const pos = [i];
      let at = i + 1;
      for (let j = 1; j < q.length; j++) {
        while (at < p.length && p[at] !== q[j]) at++;
        if (at >= p.length) break;
        pos.push(at); at++;
      }
      if (pos.length === q.length) positions = pos;
    }
    if (positions && (!ok || ok(positions[0], positions[positions.length - 1]))) {
      return { start: positions[0], end: positions[positions.length - 1], positions };
    }
  }
  return null;
}
export const toursDirect = (p, q) => tourMatch(p, q, 'direct') !== null;
export const toursSidetrip = (p, q) => tourMatch(p, q, 'sidetrip') !== null;
export const toursDetour = (p, q) => tourMatch(p, q, 'detour') !== null;

/** Is p[start..end] def-clear for v (no interior node defines v; edge defs inside the portion also count)? */
export function defClearPortion(g, p, start, end, v) {
  for (let k = start + 1; k < end; k++) if (g.byId.get(p[k]).defs.includes(v)) return false;
  for (let k = start + 1; k < end - 1; k++) { const e = g.edgeByKey.get(ekey(p[k], p[k + 1])); if (e && e.defs.includes(v)) return false; }
  return true;
}

// ---------------------------------------------------------------- data flow (§2.2.2)
/** Locations where v is defined / used. Uses on edges are "p-uses" (decisions). */
export function variables(g) {
  const vs = new Set();
  for (const n of g.nodes) { n.defs.forEach((v) => vs.add(v)); n.uses.forEach((v) => vs.add(v)); }
  for (const e of g.edgeByKey.values()) { e.defs.forEach((v) => vs.add(v)); e.uses.forEach((v) => vs.add(v)); }
  return [...vs];
}
export const useLocKey = (u) => (u.edge ? `(${u.edge[0]},${u.edge[1]})` : u.node);

/**
 * All du-paths: simple, def-clear paths from a def of v to a use of v (node use, or use on an edge — the
 * path then ends with that edge). Length-0 paths are excluded (a use before a def in the same node is a use
 * of an *earlier* def). Returns [{ v, def, use: {node}|{edge:[a,b]}, path }].
 */
export function duPaths(g, onlyVar = null) {
  const out = [];
  const vars = onlyVar ? [onlyVar] : variables(g);
  for (const v of vars) {
    const defSites = [];
    for (const n of g.nodes) if (n.defs.includes(v)) defSites.push({ def: n.id, start: [n.id] });
    for (const e of g.edgeByKey.values()) if (e.defs.includes(v)) defSites.push({ def: `(${e.from},${e.to})`, start: [e.from, e.to], edgeDef: true });
    for (const site of defSites) {
      const seen = new Set();
      const record = (path, use) => {
        const k = path.join(SEP) + '|' + useLocKey(use);
        if (seen.has(k)) return;
        seen.add(k);
        out.push({ v, def: site.def, use, path: [...path] });
      };
      const walk = (path) => {
        const last = path[path.length - 1];
        for (const s of g.succ.get(last)) {
          const cand = [...path, s];
          if (!isSimple(cand)) continue;
          const e = g.edgeByKey.get(ekey(last, s));
          if (e.uses.includes(v)) record(cand, { edge: [last, s] });
          if (g.byId.get(s).uses.includes(v)) record(cand, { node: s });
          // cannot continue past a redefinition, past the edge def, or once the path has closed a cycle
          if (e.defs.includes(v) || g.byId.get(s).defs.includes(v) || isCycle(cand)) continue;
          walk(cand);
        }
      };
      if (site.edgeDef) {
        const [a, b] = site.start;
        if (g.byId.get(b).uses.includes(v)) record([a, b], { node: b });
        if (!g.byId.get(b).defs.includes(v) && a !== b) walk([a, b]);
      } else {
        walk(site.start);
      }
    }
  }
  return out;
}

/** Group du-paths into def-path sets du(n, v) and def-pair sets du(n, use, v). */
export function duGroups(g, list = duPaths(g)) {
  const defPath = new Map();
  const defPair = new Map();
  const distinct = new Map();
  for (const d of list) {
    const k1 = `${d.v}@${d.def}`;
    if (!defPath.has(k1)) defPath.set(k1, { v: d.v, def: d.def, paths: [] });
    const dp = defPath.get(k1);
    if (!dp.paths.some((p) => sameList(p, d.path))) dp.paths.push(d.path);
    const k2 = `${k1}>${useLocKey(d.use)}`;
    if (!defPair.has(k2)) defPair.set(k2, { v: d.v, def: d.def, use: d.use, paths: [] });
    defPair.get(k2).paths.push(d.path);
    const k3 = `${d.v}:${d.path.join(SEP)}`;
    if (!distinct.has(k3)) distinct.set(k3, { v: d.v, def: d.def, path: d.path, uses: [] });
    distinct.get(k3).uses.push(d.use);
  }
  return { defPathSets: [...defPath.values()], defPairSets: [...defPair.values()], distinct: [...distinct.values()] };
}

// ---------------------------------------------------------------- test requirements
export const CRITERIA = {
  NC: { name: 'Node Coverage', short: 'NC', concept: 'node-coverage' },
  EC: { name: 'Edge Coverage', short: 'EC', concept: 'edge-coverage' },
  EPC: { name: 'Edge-Pair Coverage', short: 'EPC', concept: 'edge-pair-coverage' },
  PPC: { name: 'Prime Path Coverage', short: 'PPC', concept: 'prime-path-coverage' },
  SRTC: { name: 'Simple Round Trip Coverage', short: 'SRTC', concept: 'round-trip-coverage' },
  CRTC: { name: 'Complete Round Trip Coverage', short: 'CRTC', concept: 'round-trip-coverage' },
  CPC: { name: 'Complete Path Coverage', short: 'CPC', concept: 'complete-path-coverage' },
  SPC: { name: 'Specified Path Coverage', short: 'SPC', concept: 'specified-path-coverage' },
  ADC: { name: 'All-Defs Coverage', short: 'ADC', concept: 'all-defs-coverage' },
  AUC: { name: 'All-Uses Coverage', short: 'AUC', concept: 'all-uses-coverage' },
  ADUPC: { name: 'All-du-Paths Coverage', short: 'ADUPC', concept: 'all-du-paths-coverage' },
};
export const DATAFLOW = new Set(['ADC', 'AUC', 'ADUPC']);

/** Paths of length exactly k from reachable nodes, plus shorter "maximal" leftovers (book: list only maximal). */
function upToLength(g, k, reachable) {
  const starts = g.ids.filter((n) => reachable.has(n));
  const all = [];
  for (let len = 0; len <= k; len++) all.push(...pathsOfLength(g, len, starts));
  const longer = (p) => all.some((q) => q.length > p.length && directTourAt(q, p) >= 0);
  return all.filter((p) => !longer(p));
}

/**
 * Test requirements for a criterion. Each TR: { id, label, alts: [path, ...], v?: variable, note? }.
 * A TR is met when some test path tours (du-tours, for data flow) at least one of its alternatives.
 */
export function requirements(g, criterion, opts = {}) {
  const reachable = reach(g, g.init);
  const fp = (p) => fmtPath(g, p);
  const mk = (p, i, extra = {}) => ({ id: `${criterion}${i}`, label: p.length === 1 ? label(g, p[0]) : fp(p), alts: [p], ...extra });
  switch (criterion) {
    case 'NC': return g.ids.filter((n) => reachable.has(n)).map((n, i) => mk([n], i));
    case 'EC': return upToLength(g, 1, reachable).map((p, i) => mk(p, i));
    case 'EPC': return upToLength(g, 2, reachable).map((p, i) => mk(p, i));
    case 'PPC': return primePaths(g).filter((p) => reachable.has(p[0])).map((p, i) => mk(p, i));
    case 'CRTC': return roundTrips(g).filter((p) => reachable.has(p[0])).map((p, i) => mk(p, i));
    case 'SRTC': {
      const byNode = new Map();
      for (const p of roundTrips(g)) if (reachable.has(p[0])) {
        // one TR per node that begins a round trip: met by ANY round trip through that node as start
        if (!byNode.has(p[0])) byNode.set(p[0], []);
        byNode.get(p[0]).push(p);
      }
      return [...byNode.entries()].map(([n, alts], i) => ({ id: `SRTC${i}`, label: `a round trip from ${label(g, n)}`, alts }));
    }
    case 'CPC': {
      if (!isAcyclic(g)) return null; // infinite
      return allTestPaths(g).map((p, i) => mk(p, i));
    }
    case 'SPC': return (opts.specified || []).map((p, i) => mk(p.map(String), i));
    case 'ADC': case 'AUC': case 'ADUPC': {
      const groups = duGroups(g, duPaths(g, opts.v || null));
      if (criterion === 'ADC') {
        return groups.defPathSets.map((s, i) => ({
          id: `ADC${i}`, v: s.v, alts: s.paths, def: s.def,
          label: `du(${label(g, s.def)}, ${s.v})`,
        }));
      }
      if (criterion === 'AUC') {
        return groups.defPairSets.map((s, i) => ({
          id: `AUC${i}`, v: s.v, alts: s.paths, def: s.def, use: s.use,
          label: `du(${label(g, s.def)}, ${s.use.edge ? `(${label(g, s.use.edge[0])},${label(g, s.use.edge[1])})` : label(g, s.use.node)}, ${s.v})`,
        }));
      }
      return groups.distinct.map((d, i) => ({ id: `ADUPC${i}`, v: d.v, alts: [d.path], def: d.def, label: `${fp(d.path)} (${d.v})` }));
    }
    default: throw new Error(`unknown criterion "${criterion}"`);
  }
}

const RANK = { direct: 3, sidetrip: 2, detour: 1 };
/**
 * Evaluate one TR against test paths. touring: 'direct' | 'sidetrip' | 'detour' (the most permissive allowed).
 * Returns best { how: 'direct'|'sidetrip'|'detour', test, alt, match } or null.
 * For data-flow TRs (tr.v set) the toured portion must be def-clear for v (du-tour).
 */
export function evaluate(g, tr, tests, touring = 'direct') {
  const modes = touring === 'detour' ? ['direct', 'sidetrip', 'detour'] : touring === 'sidetrip' ? ['direct', 'sidetrip'] : ['direct'];
  let best = null;
  for (const mode of modes) {
    for (let t = 0; t < tests.length; t++) {
      for (const alt of tr.alts) {
        const ok = tr.v ? (s, e) => defClearPortion(g, tests[t], s, e, tr.v) : null;
        const m = tourMatch(tests[t], alt, mode, ok);
        if (m && (!best || RANK[mode] > RANK[best.how])) best = { how: mode, test: t, alt, match: m };
      }
    }
    if (best) return best;
  }
  return best;
}

export function coverage(g, trs, tests, touring = 'direct') {
  const results = trs.map((tr) => ({ tr, hit: evaluate(g, tr, tests, touring) }));
  const met = results.filter((r) => r.hit).length;
  return { results, met, total: trs.length, complete: met === trs.length };
}

/**
 * Generate test paths for a TR set (the book's mechanical method for prime paths, generalised):
 * take the longest unmet requirement (ties: work backwards), extend it to a test path with shortest
 * prefix/suffix, repeat; finally drop test paths whose requirements are all met by the others.
 */
export function suggestTests(g, trs, { prune = true } = {}) {
  const order = trs.map((tr, i) => ({ tr, i, len: Math.max(...tr.alts.map((a) => a.length)) }))
    .sort((a, b) => b.len - a.len || b.i - a.i);
  const tests = [];
  const unreachable = [];
  for (const { tr } of order) {
    if (evaluate(g, tr, tests, 'direct')) continue;
    let made = null;
    const alts = [...tr.alts].sort((a, b) => b.length - a.length);
    for (const alt of alts) { made = extendToTestPath(g, alt); if (made) break; }
    if (made) tests.push(made); else unreachable.push(tr);
  }
  let final = tests;
  if (prune) {
    final = [...tests];
    for (let i = 0; i < final.length; i++) {
      const others = final.filter((_, j) => j !== i);
      const needed = trs.some((tr) => {
        const mine = evaluate(g, tr, [final[i]], 'direct');
        return mine && !evaluate(g, tr, others, 'direct');
      });
      if (!needed) { final.splice(i, 1); i--; }
    }
  }
  return { tests: final, unextended: tests, unreachable };
}

/**
 * A path of length >= 1 from some node in `starts` to a node satisfying isGoal whose interior nodes avoid
 * isBlocked (used for sequencing-constraint checks: e.g. close() ... write() with no open() between).
 */
export function pathAvoiding(g, starts, isGoal, isBlocked) {
  const queue = [];
  const seen = new Set();
  for (const s of starts) queue.push([s]);
  while (queue.length) {
    const p = queue.shift();
    const last = p[p.length - 1];
    for (const t of g.succ.get(last)) {
      const np = [...p, t];
      if (isGoal(t)) return np;
      if (isBlocked(t) || seen.has(t)) continue;
      seen.add(t);
      queue.push(np);
    }
  }
  return null;
}

// ---------------------------------------------------------------- finite state machines (§2.5.2)
/** fsm: { states:[{id}], transitions:[{from,to,event,blocked?}] }; tests: arrays of transition indices.
 *  A transition with a truthy `blocked` (its guard can never hold there) is drawn but can never fire, so it
 *  forms no transition pairs and does not count towards `live`. */
export function fsmCoverage(fsm, tests) {
  const T = fsm.transitions;
  const init = (fsm.states.find((s) => s.initial) || fsm.states[0]).id;
  const pairs = [];
  const live = T.map((t, i) => i).filter((i) => !T[i].blocked);
  live.forEach((i) => live.forEach((j) => { if (T[i].to === T[j].from) pairs.push([i, j]); }));
  const states = new Set(); const trans = new Set(); const prs = new Set();
  for (const t of tests) {
    if (t.length === 0) states.add(init);
    t.forEach((ti, k) => {
      states.add(T[ti].from); states.add(T[ti].to); trans.add(ti);
      if (k > 0) prs.add(`${t[k - 1]},${ti}`);
    });
  }
  return { pairs, states, trans, prs, live };
}

// ---------------------------------------------------------------- complementary operations on a graph (§2.7.6)
/**
 * Edges carry an operation: 'C' (creator, e.g. open/push), 'D' (destructor, e.g. close/pop) or '1' (neither).
 * Find the shortest test paths where (a) a destructor runs with nothing to destroy (balance < 0), and
 * (b) the path ends with creations left over (balance > 0). BFS over (node, balance) states.
 */
export function opAnomalies(g, opOf, { maxBal = 4, maxLen = 30 } = {}) {
  const found = { underflow: null, leftover: null };
  const seen = new Set();
  const queue = g.init.map((n) => ({ path: [n], bal: 0, under: false }));
  while (queue.length && (!found.underflow || !found.leftover)) {
    const st = queue.shift();
    const last = st.path[st.path.length - 1];
    if (g.finSet.has(last)) {
      if (st.under && !found.underflow) found.underflow = st.path;
      if (!st.under && st.bal > 0 && !found.leftover) found.leftover = st.path;
    }
    if (st.path.length > maxLen) continue;
    for (const s2 of g.succ.get(last)) {
      const op = opOf(last, s2);
      const bal = st.bal + (op === 'C' ? 1 : op === 'D' ? -1 : 0);
      const under = st.under || bal < 0;
      const nb = Math.max(-1, Math.min(maxBal, bal));
      const key = `${s2}|${nb}|${under}`;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ path: [...st.path, s2], bal: under ? Math.max(bal, 0) : bal, under });
    }
  }
  return found;
}

// ---------------------------------------------------------------- widget challenge goals (pure, testable)
/** goal: { var?, criterion?, maxTests? }; state: { v, crit, nTests, met: {ADC:[bool], AUC:[bool], ADUPC:[bool]} }.
 *  True when the learner is on the goal's variable and criterion, uses at most maxTests tests, and every
 *  requirement of that criterion is met. */
export function dataflowGoalMet(goal, state) {
  if (!goal || !state) return false;
  if (goal.var && goal.var !== state.v) return false;
  const crit = goal.criterion || state.crit;
  if (goal.criterion && goal.criterion !== state.crit) return false;
  if (Number.isInteger(goal.maxTests) && state.nTests > goal.maxTests) return false;
  const arr = state.met && state.met[crit];
  return Array.isArray(arr) && arr.length > 0 && arr.every(Boolean);
}

/** Grade a prediction: truth and guess are equal-length arrays of values; returns { right, total, wrong: [indices] }. */
export function gradePrediction(truth, guess) {
  const wrong = [];
  truth.forEach((t, i) => { if ((guess[i] ?? '') !== (t ?? '')) wrong.push(i); });
  return { right: truth.length - wrong.length, total: truth.length, wrong };
}
