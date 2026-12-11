// Pure (DOM-free) combination-strategy logic for Input Space Partitioning.
// Used by the isp-combinator widget and checked by _tests.mjs.
//
// Model shape (after normalizeModel):
//   { chars: [{ name, blocks: [{ label, value }], base: [blockIdx, ...] }],
//     constraints: [{ kind: 'never'|'requires', a: [ci, bi], b: [cj, bj] }] }
// A test is an array of block indices, one per characteristic.

export const CRITERIA = ['ACoC', 'ECC', 'PWC', 'TWC', 'BCC', 'MBCC'];
export const CRITERION_NAMES = {
  ACoC: 'All Combinations', ECC: 'Each Choice', PWC: 'Pair-Wise', TWC: 'T-Wise',
  BCC: 'Base Choice', MBCC: 'Multiple Base Choice',
};

const MAX_CHARS = 8;
const MAX_BLOCKS = 10;

/** Validate and normalise a raw model. Throws Error with a readable message. */
export function normalizeModel(raw) {
  if (!raw || !Array.isArray(raw.chars)) throw new Error('model needs a "chars" array');
  if (raw.chars.length < 1) throw new Error('add at least one characteristic');
  if (raw.chars.length > MAX_CHARS) throw new Error(`at most ${MAX_CHARS} characteristics`);
  const chars = raw.chars.map((c, ci) => {
    if (!c || !Array.isArray(c.blocks) || c.blocks.length < 1) throw new Error(`characteristic ${ci + 1} needs at least one block`);
    if (c.blocks.length > MAX_BLOCKS) throw new Error(`characteristic ${ci + 1}: at most ${MAX_BLOCKS} blocks`);
    const blocks = c.blocks.map((b, bi) => {
      if (b && typeof b === 'object') return { label: String(b.label ?? `b${bi + 1}`), value: b.value === undefined ? null : String(b.value) };
      return { label: String(b), value: null };
    });
    let base = Array.isArray(c.base) ? c.base : (Number.isInteger(c.base) ? [c.base] : [0]);
    base = [...new Set(base.filter((i) => Number.isInteger(i) && i >= 0 && i < blocks.length))];
    if (!base.length) base = [0];
    return { name: String(c.name ?? `C${ci + 1}`), blocks, base };
  });
  const constraints = [];
  for (const k of raw.constraints || []) {
    if (!k || !Array.isArray(k.a) || !Array.isArray(k.b)) continue;
    const [ci, bi] = k.a, [cj, bj] = k.b;
    const ok = (c, b) => Number.isInteger(c) && Number.isInteger(b) && c >= 0 && c < chars.length && b >= 0 && b < chars[c].blocks.length;
    if (!ok(ci, bi) || !ok(cj, bj) || ci === cj) continue;
    constraints.push({ kind: k.kind === 'requires' ? 'requires' : 'never', a: [ci, bi], b: [cj, bj] });
  }
  return { chars, constraints };
}

const pairKey = (ci, bi, cj, bj) => (ci < cj ? `${ci}.${bi}|${cj}.${bj}` : `${cj}.${bj}|${ci}.${bi}`);
export { pairKey };

/** All constraints reduce to a set of forbidden block pairs. */
export function forbiddenPairs(model) {
  const f = new Set();
  for (const k of model.constraints) {
    const [ci, bi] = k.a, [cj, bj] = k.b;
    if (k.kind === 'requires') {
      model.chars[cj].blocks.forEach((_, b) => { if (b !== bj) f.add(pairKey(ci, bi, cj, b)); });
    } else f.add(pairKey(ci, bi, cj, bj));
  }
  return f;
}

/** Helper bundle bound to one model (forbidden pairs precomputed). */
export function makeChecker(model) {
  const forb = forbiddenPairs(model);
  const Q = model.chars.length;
  const sizes = model.chars.map((c) => c.blocks.length);
  // assign: array, -1 = unassigned
  function consistent(assign) {
    if (!forb.size) return true;
    for (let i = 0; i < Q; i++) {
      if (assign[i] < 0) continue;
      for (let j = i + 1; j < Q; j++) {
        if (assign[j] < 0) continue;
        if (forb.has(pairKey(i, assign[i], j, assign[j]))) return false;
      }
    }
    return true;
  }
  function okWith(assign, c, b) {
    if (!forb.size) return true;
    for (let j = 0; j < Q; j++) {
      if (j === c || assign[j] < 0) continue;
      if (forb.has(pairKey(c, b, j, assign[j]))) return false;
    }
    return true;
  }
  /** Return a full feasible completion of a partial assignment, or null. */
  function complete(assign) {
    if (!consistent(assign)) return null;
    const a = assign.slice();
    const free = [];
    for (let i = 0; i < Q; i++) if (a[i] < 0) free.push(i);
    const dfs = (k) => {
      if (k === free.length) return true;
      const c = free[k];
      for (let b = 0; b < sizes[c]; b++) {
        if (!okWith(a, c, b)) continue;
        a[c] = b;
        if (dfs(k + 1)) return true;
        a[c] = -1;
      }
      return false;
    };
    return dfs(0) ? a : null;
  }
  const feasible = (test) => consistent(test);
  return { forb, Q, sizes, consistent, okWith, complete, feasible };
}

/** k-subsets of [0..n-1] */
export function subsets(n, k) {
  const out = [];
  const rec = (start, acc) => {
    if (acc.length === k) { out.push(acc.slice()); return; }
    for (let i = start; i < n; i++) { acc.push(i); rec(i + 1, acc); acc.pop(); }
  };
  rec(0, []);
  return out;
}

const tupleKey = (chars, blocks) => chars.map((c, i) => `${c}.${blocks[i]}`).join('|');

/** All t-tuples of blocks (one block from each of t distinct characteristics), split into feasible / infeasible. */
export function tTuples(model, t, checker = makeChecker(model)) {
  const Q = model.chars.length;
  const feasible = [], infeasible = [];
  for (const cs of subsets(Q, t)) {
    const rec = (k, bs) => {
      if (k === cs.length) {
        const assign = new Array(Q).fill(-1);
        cs.forEach((c, i) => { assign[c] = bs[i]; });
        const tuple = { chars: cs, blocks: bs.slice(), key: tupleKey(cs, bs) };
        (checker.complete(assign) ? feasible : infeasible).push(tuple);
        return;
      }
      for (let b = 0; b < model.chars[cs[k]].blocks.length; b++) { bs.push(b); rec(k + 1, bs); bs.pop(); }
    };
    rec(0, []);
  }
  return { feasible, infeasible };
}

/** Keys of all t-tuples a full test covers. */
function tupleKeysOfTest(test, t, subs) {
  return subs.map((cs) => tupleKey(cs, cs.map((c) => test[c])));
}

/**
 * Greedy t-wise covering (t = 1 gives Each Choice, t = 2 Pair-Wise, t = Q All Combinations).
 * AETG-style: each round tries several seeds (uncovered tuples), fills the other characteristics one
 * at a time with the block that covers the most still-uncovered tuples, and keeps the best test.
 * Not guaranteed minimal; always covers every feasible tuple.
 */
export function greedyTWise(model, t, opts = {}) {
  const checker = makeChecker(model);
  const Q = model.chars.length;
  t = Math.max(1, Math.min(Q, t | 0 || 1));
  const nTuples = subsets(Q, t).reduce((s, cs) => s + cs.reduce((p, c) => p * model.chars[c].blocks.length, 1), 0);
  if (nTuples > (opts.maxTuples || 20000)) throw new Error(`${nTuples} ${t}-tuples are too many for this in-browser generator — use fewer characteristics, fewer blocks or a smaller t.`);
  const { feasible, infeasible } = tTuples(model, t, checker);
  const uncovered = new Map(feasible.map((x) => [x.key, x]));
  const subs = subsets(Q, t);
  const subsByChar = Array.from({ length: Q }, (_, c) => subs.filter((cs) => cs.includes(c)));
  const maxSeeds = opts.maxSeeds || (nTuples > 3000 ? 15 : 60);
  const use = model.chars.map((c) => new Array(c.blocks.length).fill(0));
  const tests = [];
  let guard = 0;
  while (uncovered.size && guard++ < 5000) {
    let best = null, bestGain = -1, bestBal = Infinity;
    let n = 0;
    for (const seed of uncovered.values()) {
      if (n++ >= maxSeeds) break;
      const a = new Array(Q).fill(-1);
      seed.chars.forEach((c, i) => { a[c] = seed.blocks[i]; });
      for (let c = 0; c < Q; c++) {
        if (a[c] >= 0) continue;
        let bb = -1, bg = -1, bu = Infinity;
        for (let b = 0; b < model.chars[c].blocks.length; b++) {
          if (!checker.okWith(a, c, b)) continue;
          a[c] = b;
          if (!checker.complete(a)) { a[c] = -1; continue; }
          // gain: uncovered tuples containing c whose other chars are all assigned
          let g = 0;
          for (const cs of subsByChar[c]) {
            if (cs.some((x) => a[x] < 0)) continue;
            if (uncovered.has(tupleKey(cs, cs.map((x) => a[x])))) g++;
          }
          const u = use[c][b];
          if (g > bg || (g === bg && u < bu)) { bg = g; bb = b; bu = u; }
          a[c] = -1;
        }
        a[c] = bb;
      }
      if (a.some((x) => x < 0)) continue;
      let gain = 0, bal = 0;
      for (const k of tupleKeysOfTest(a, t, subs)) if (uncovered.has(k)) gain++;
      a.forEach((b, c) => { bal += use[c][b]; });
      if (gain > bestGain || (gain === bestGain && bal < bestBal)) { best = a; bestGain = gain; bestBal = bal; }
    }
    if (!best || bestGain <= 0) break; // should not happen
    tests.push(best);
    best.forEach((b, c) => { use[c][b]++; });
    for (const k of tupleKeysOfTest(best, t, subs)) uncovered.delete(k);
  }
  return { tests, t, required: feasible.length, infeasible: infeasible.map((x) => x.key), uncovered: [...uncovered.keys()] };
}

/** All combinations. Lists tests if the product is small enough. */
export function allCombinations(model, limit = 20000) {
  const checker = makeChecker(model);
  const sizes = model.chars.map((c) => c.blocks.length);
  const total = sizes.reduce((x, y) => x * y, 1);
  if (total > limit) return { tests: null, total, infeasibleCount: null, tooMany: true };
  const tests = [];
  let infeasibleCount = 0;
  const a = new Array(sizes.length).fill(0);
  for (let n = 0; n < total; n++) {
    let r = n;
    for (let i = sizes.length - 1; i >= 0; i--) { a[i] = r % sizes[i]; r = Math.floor(r / sizes[i]); }
    if (checker.feasible(a)) tests.push(a.slice()); else infeasibleCount++;
  }
  return { tests, total, infeasibleCount, tooMany: false };
}

/**
 * Base choice (BCC, multi = false: first base choice of each char only) and
 * Multiple Base Choice (MBCC, multi = true).
 * Base tests: M = max m_i; base test k uses base choice (k mod m_i) of characteristic i.
 * Variations: for every base test, every characteristic, every NON-base block.
 * Constraint conflicts are repaired by changing as few *other* characteristics as possible
 * (the book: change the offending base choice so the variation becomes feasible).
 */
export function baseChoice(model, multi = false) {
  const checker = makeChecker(model);
  const Q = model.chars.length;
  const bases = model.chars.map((c) => (multi ? c.base : [c.base[0]]));
  const M = Math.max(...bases.map((b) => b.length));
  const notes = [];
  const raw = []; // {test, role, baseIndex, varied, repaired}
  const baseTests = [];
  for (let k = 0; k < M; k++) {
    const bt = bases.map((b) => b[k % b.length]);
    baseTests.push(bt);
    if (!checker.feasible(bt)) notes.push({ kind: 'bad', text: `Base test ${k + 1} itself breaks a constraint — pick different base choices.`, test: bt });
    raw.push({ test: bt, role: 'base', baseIndex: k, varied: -1 });
  }
  for (let k = 0; k < M; k++) {
    const bt = baseTests[k];
    for (let i = 0; i < Q; i++) {
      for (let b = 0; b < model.chars[i].blocks.length; b++) {
        if (bases[i].includes(b)) continue;
        const test = bt.slice(); test[i] = b;
        if (checker.feasible(test)) { raw.push({ test, role: 'variation', baseIndex: k, varied: i }); continue; }
        const fixed = repair(model, checker, test, i);
        if (fixed) {
          const changed = fixed.map((x, c) => (x !== test[c] ? c : -1)).filter((c) => c >= 0);
          raw.push({ test: fixed, role: 'variation', baseIndex: k, varied: i, repaired: changed });
          notes.push({ kind: 'warn', text: `Varying ${model.chars[i].name} to "${model.chars[i].blocks[b].label}" broke a constraint, so ${changed.map((c) => `${model.chars[c].name} was changed to "${model.chars[c].blocks[fixed[c]].label}"`).join(' and ')}.`, test: fixed });
        } else {
          notes.push({ kind: 'bad', text: `"${model.chars[i].blocks[b].label}" of ${model.chars[i].name} cannot appear in any feasible test — dropped.`, test });
        }
      }
    }
  }
  const seen = new Set();
  const tests = [], meta = [];
  let duplicates = 0;
  for (const r of raw) {
    const key = r.test.join(',');
    if (seen.has(key)) { duplicates++; continue; }
    seen.add(key);
    if (r.role === 'base' && !checker.feasible(r.test)) continue;
    tests.push(r.test); meta.push(r);
  }
  return { tests, meta, M, baseTests, duplicates, notes };
}

/** Repair an infeasible test by changing the fewest characteristics other than `keep`. */
function repair(model, checker, test, keep) {
  const Q = model.chars.length;
  const others = [];
  for (let c = 0; c < Q; c++) if (c !== keep) others.push(c);
  for (let k = 1; k <= others.length; k++) {
    for (const idx of subsets(others.length, k)) {
      const cs = idx.map((i) => others[i]);
      const a = test.slice();
      cs.forEach((c) => { a[c] = -1; });
      // try completions where every changed char really changes, smallest block indices first
      const rec = (j) => {
        if (j === cs.length) return checker.consistent(a);
        const c = cs[j];
        for (let b = 0; b < model.chars[c].blocks.length; b++) {
          if (b === test[c]) continue;
          if (!checker.okWith(a, c, b)) continue;
          a[c] = b;
          if (rec(j + 1)) return true;
          a[c] = -1;
        }
        return false;
      };
      if (rec(0)) return a;
    }
  }
  return null;
}

/** Generate tests for a criterion. Returns { tests, info, notes, ... }. */
export function generate(model, crit, t = 2) {
  const Q = model.chars.length;
  switch (crit) {
    case 'ACoC': {
      const r = allCombinations(model);
      return { ...r, notes: r.tooMany ? [{ kind: 'warn', text: `${r.total} combinations — too many to list.` }] : (r.infeasibleCount ? [{ kind: 'warn', text: `${r.infeasibleCount} combination(s) dropped as infeasible.` }] : []) };
    }
    case 'ECC': return withNotes(greedyTWise(model, 1));
    case 'PWC': return withNotes(Q < 2 ? greedyTWise(model, 1) : greedyTWise(model, 2));
    case 'TWC': return withNotes(greedyTWise(model, Math.min(Math.max(1, t), Q)));
    case 'BCC': return baseChoice(model, false);
    case 'MBCC': return baseChoice(model, true);
    default: throw new Error(`unknown criterion ${crit}`);
  }
}
function withNotes(r) {
  const notes = [];
  if (r.infeasible.length) notes.push({ kind: 'warn', text: `${r.infeasible.length} infeasible ${r.t === 1 ? 'block(s)' : `${r.t}-tuple(s)`} dropped from the requirements.` });
  return { ...r, notes };
}

/** Number of test requirements (TRs) for a criterion, ignoring constraints. */
export function requirementCount(model, crit, t = 2) {
  const B = model.chars.map((c) => c.blocks.length);
  const Q = B.length;
  const tuplesCount = (k) => subsets(Q, Math.min(k, Q)).reduce((s, cs) => s + cs.reduce((p, c) => p * B[c], 1), 0);
  switch (crit) {
    case 'ACoC': return B.reduce((x, y) => x * y, 1);
    case 'ECC': return tuplesCount(1);
    case 'PWC': return tuplesCount(Math.min(2, Q));
    case 'TWC': return tuplesCount(t);
    case 'BCC': return 1 + B.reduce((s, b) => s + b - 1, 0);
    case 'MBCC': {
      const m = model.chars.map((c) => c.base.length);
      const M = Math.max(...m);
      return M + B.reduce((s, b, i) => s + M * (b - m[i]), 0);
    }
    default: return 0;
  }
}

/** Formula for the size of a test set, as in the book (§4.2). */
export function formula(model, crit, t = 2) {
  const B = model.chars.map((c) => c.blocks.length);
  const Q = B.length;
  const sorted = B.slice().sort((x, y) => y - x);
  const prodTop = (k) => sorted.slice(0, Math.min(k, Q)).reduce((p, x) => p * x, 1);
  switch (crit) {
    case 'ACoC': return { symbolic: '∏ Bᵢ', expr: `${B.join(' × ')}`, value: B.reduce((x, y) => x * y, 1), bound: 'exact', note: 'One test per combination of blocks.' };
    case 'ECC': return { symbolic: 'max Bᵢ', expr: `max(${B.join(', ')})`, value: sorted[0], bound: 'min', note: 'No test set can be smaller: every block of the largest characteristic needs its own test. Without constraints this size is always reachable.' };
    case 'PWC': {
      const k = Math.min(2, Q);
      return { symbolic: 'B₍₁₎ × B₍₂₎', expr: sorted.slice(0, k).join(' × '), value: prodTop(k), bound: 'min', book: `(max Bᵢ)² = ${sorted[0] ** 2}`, note: 'Every pair of blocks from the two largest characteristics needs its own test. The book writes (max Bᵢ)², which is the same when the two largest characteristics are equally big.' };
    }
    case 'TWC': {
      const k = Math.min(Math.max(1, t), Q);
      return { symbolic: `product of the ${k} largest Bᵢ`, expr: sorted.slice(0, k).join(' × '), value: prodTop(k), bound: 'min', book: `(max Bᵢ)^${k} = ${sorted[0] ** k}`, note: 'Every t-tuple from the t largest characteristics needs its own test.' };
    }
    case 'BCC': return { symbolic: '1 + Σ (Bᵢ − 1)', expr: `1 + ${B.map((b) => `(${b} − 1)`).join(' + ')}`, value: 1 + B.reduce((s, b) => s + b - 1, 0), bound: 'exact', note: 'One base test, plus one test per non-base block.' };
    case 'MBCC': {
      const m = model.chars.map((c) => c.base.length);
      const M = Math.max(...m);
      return { symbolic: 'M + Σ M·(Bᵢ − mᵢ)', expr: `${M} + ${B.map((b, i) => `${M}·(${b} − ${m[i]})`).join(' + ')}`, value: M + B.reduce((s, b, i) => s + M * (b - m[i]), 0), bound: 'max', note: 'M base tests, each varied through every non-base block. Duplicates are removed, so this is an upper bound.' };
    }
    default: return { symbolic: '', expr: '', value: 0, bound: 'exact', note: '' };
  }
}

/** Count how many tests cover each pair of blocks. Returns Map pairKey -> count. */
export function pairCounts(model, tests) {
  const m = new Map();
  const Q = model.chars.length;
  for (const test of tests || []) {
    for (let i = 0; i < Q; i++) for (let j = i + 1; j < Q; j++) {
      const k = pairKey(i, test[i], j, test[j]);
      m.set(k, (m.get(k) || 0) + 1);
    }
  }
  return m;
}

/** Does a test set satisfy a criterion (w.r.t. feasible requirements)? */
export function satisfies(model, tests, crit, t = 2) {
  tests = tests || [];
  const Q = model.chars.length;
  if (crit === 'BCC' || crit === 'MBCC') {
    const req = baseChoice(model, crit === 'MBCC').tests;
    const have = new Set(tests.map((x) => x.join(',')));
    const covered = req.filter((x) => have.has(x.join(','))).length;
    return { ok: covered === req.length, covered, required: req.length };
  }
  const tt = crit === 'ECC' ? 1 : crit === 'PWC' ? Math.min(2, Q) : crit === 'ACoC' ? Q : Math.min(Math.max(1, t), Q);
  const { feasible } = tTuples(model, tt);
  const subs = subsets(Q, tt);
  const have = new Set();
  for (const test of tests) for (const k of tupleKeysOfTest(test, tt, subs)) have.add(k);
  const covered = feasible.filter((x) => have.has(x.key)).length;
  return { ok: covered === feasible.length, covered, required: feasible.length };
}

// ---------------------------------------------------------------------------------------------
// Build-it-yourself mode and planted interaction faults (review-fix round, F-isp-02).

/**
 * Validate a planted fault against a model.
 * Config: { when: [[ci, bi], ...] (≥ 1 distinct characteristics), label?: string, hidden?: bool }.
 * The fault fails a test exactly when the test uses every listed block.
 */
export function normalizeFault(model, fault) {
  if (!fault) return null;
  if (!Array.isArray(fault.when) || !fault.when.length) throw new Error('fault needs a "when" list of [characteristic, block] pairs');
  const seen = new Set();
  const when = fault.when.map((p) => {
    if (!Array.isArray(p) || p.length !== 2) throw new Error('each fault condition is [characteristic, block]');
    const [c, b] = p;
    if (!Number.isInteger(c) || c < 0 || c >= model.chars.length) throw new Error(`fault: no characteristic ${c}`);
    if (!Number.isInteger(b) || b < 0 || b >= model.chars[c].blocks.length) throw new Error(`fault: characteristic ${model.chars[c].name} has no block ${b}`);
    if (seen.has(c)) throw new Error('fault: each characteristic may appear only once');
    seen.add(c);
    return [c, b];
  });
  const describe = when.map(([c, b]) => `${model.chars[c].name} = ${model.chars[c].blocks[b].label}`).join(' and ');
  return { when, label: fault.label ? String(fault.label) : `fails only when ${describe}`, describe, hidden: !!fault.hidden };
}

/** Does this test trigger the fault? */
export function faultHits(test, fault) {
  return !!fault && Array.isArray(test) && fault.when.every(([c, b]) => test[c] === b);
}

/** For each criterion, generate its test set and report whether it triggers the fault. */
export function faultCatch(model, fault, crits, t = 2) {
  const out = [];
  for (const crit of crits) {
    let r;
    try { r = generate(model, crit, t); } catch { continue; }
    if (!r.tests) continue; // too many to list
    const failing = r.tests.map((x, i) => (faultHits(x, fault) ? i : -1)).filter((i) => i >= 0);
    out.push({ crit, caught: failing.length > 0, failing, size: r.tests.length });
  }
  return out;
}

/** Clean a learner-built list of tests: keep only complete, in-range rows; drop duplicates. */
export function normalizeTests(model, rows) {
  const Q = model.chars.length;
  const seen = new Set();
  const out = [];
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!Array.isArray(r) || r.length !== Q) continue;
    if (!r.every((b, c) => Number.isInteger(b) && b >= 0 && b < model.chars[c].blocks.length)) continue;
    const k = r.join(',');
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(r.slice());
  }
  return out;
}

/**
 * Goal check for build mode. goal = { criterion, t?, max? }.
 * ok = the tests satisfy the criterion, every test is feasible, and (if max is set) there are at most max tests.
 */
export function goalStatus(model, tests, goal) {
  const crit = CRITERIA.includes(goal && goal.criterion) ? goal.criterion : 'PWC';
  const s = satisfies(model, tests, crit, (goal && goal.t) || 2);
  const checker = makeChecker(model);
  const infeasible = tests.filter((x) => !checker.feasible(x)).length;
  const max = goal && Number.isInteger(goal.max) && goal.max > 0 ? goal.max : null;
  const within = max === null || tests.length <= max;
  return { crit, ok: s.ok && within && infeasible === 0, satisfied: s.ok, within, max, infeasible, covered: s.covered, required: s.required };
}
