// Oracle lab (book §6.5): several implementations (one correct, several faulty) of a function
// whose output is hard to judge, and several oracle strategies. Pure logic.
import { rng, randInt } from './rng.js';

const close = (a, b, tol = 1e-9) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const numAsc = (a, b) => a - b;

// ---------------------------------------------------------------- sort
const sortImpls = [
  { id: 'ok', label: 'Correct sort', correct: true, fn: (xs) => xs.slice().sort(numAsc) },
  { id: 'dedupe', label: 'Drops duplicates', fn: (xs) => [...new Set(xs)].sort(numAsc) },
  { id: 'lastStuck', label: 'Never moves the last element', fn: (xs) => (xs.length ? [...xs.slice(0, -1).sort(numAsc), xs[xs.length - 1]] : []) },
  { id: 'lexi', label: 'Compares as text ("10" < "9")', fn: (xs) => xs.slice().sort() },
  { id: 'clobber', label: 'Ordered, but last item overwritten', fn: (xs) => { const s = xs.slice().sort(numAsc); if (s.length > 1) s[s.length - 1] = s[s.length - 2]; return s; } },
  { id: 'desc', label: 'Sorts descending', fn: (xs) => xs.slice().sort((a, b) => b - a) },
];
function isPermutation(a, b) {
  if (a.length !== b.length) return false;
  const count = new Map();
  for (const x of a) count.set(x, (count.get(x) || 0) + 1);
  for (const x of b) { const c = count.get(x); if (!c) return false; count.set(x, c - 1); }
  return true;
}
const ordered = (s) => s.every((x, i) => i === 0 || s[i - 1] <= x);
const sortOracles = [
  { id: 'direct', family: 'direct', label: 'Direct verification: permutation + ordered', check: (inp, out) => isPermutation(inp, out) && ordered(out) },
  { id: 'gold', family: 'redundant', label: 'Redundant: compare with a trusted (gold) sort', check: (inp, out) => { const g = inp.slice().sort(numAsc); return g.length === out.length && g.every((x, i) => x === out[i]); } },
  { id: 'twin', family: 'redundant', label: 'Redundant: compare with a 2nd team’s sort (shares a mistake)', check: (inp, out) => { const g = inp.slice().sort(); return g.length === out.length && g.every((x, i) => x === out[i]); } },
  { id: 'orderedOnly', family: 'consistency', label: 'Consistency: output is non-decreasing', check: (inp, out) => ordered(out) },
  { id: 'size', family: 'consistency', label: 'Consistency: same length as input', check: (inp, out) => out.length === inp.length },
  { id: 'shuffle', family: 'data', label: 'Data redundancy: sort(reversed input) = sort(input)', check: (inp, out, run) => { const o2 = run(inp.slice().reverse()); return o2.length === out.length && o2.every((x, i) => x === out[i]); } },
];
function sortInputs(seed, n) {
  const r = rng(seed);
  const fixed = [[3, 1, 2], [5, 5, 1], [9, 10, 2], [1, 2, 3, 0]];
  const out = fixed.slice();
  while (out.length < n) out.push(Array.from({ length: randInt(r, 2, 7) }, () => randInt(r, 0, 30)));
  return out.slice(0, Math.max(1, n));
}

// ---------------------------------------------------------------- sqrt
function newton(x, iters = 60) { if (x === 0) return 0; let g = x > 1 ? x / 2 : 1; for (let i = 0; i < iters; i++) g = (g + x / g) / 2; return g; }
const sqrtImpls = [
  { id: 'ok', label: 'Correct (Newton’s method)', correct: true, fn: (x) => newton(x) },
  { id: 'neg', label: 'Returns the negative root', fn: (x) => -newton(x) },
  { id: 'floor', label: 'Rounds down to an integer', fn: (x) => Math.floor(newton(x)) },
  { id: 'few', label: 'Stops after 3 iterations', fn: (x) => newton(x, 3) },
  { id: 'big', label: 'Wrong branch for x > 1000', fn: (x) => (x > 1000 ? newton(x) * 1.01 : newton(x)) },
];
const sqrtOracles = [
  { id: 'direct', family: 'direct', label: 'Direct verification: r ≥ 0 and r·r = x', check: (x, r) => r >= 0 && close(r * r, x, 1e-9) },
  { id: 'gold', family: 'redundant', label: 'Redundant: compare with Math.sqrt', check: (x, r) => close(r, Math.sqrt(x)) },
  { id: 'range', family: 'consistency', label: 'Consistency: 0 ≤ r ≤ max(1, x)', check: (x, r) => r >= 0 && r <= Math.max(1, x) },
  { id: 'scale', family: 'data', label: 'Data redundancy: sqrt(4x) = 2·sqrt(x)', check: (x, r, run) => close(run(4 * x), 2 * r, 1e-9) },
];
function sqrtInputs(seed, n) {
  const r = rng(seed);
  const out = [16, 2, 0.25, 250];
  while (out.length < n) out.push(Math.round(r() * 3000 * 100) / 100);
  return out.slice(0, Math.max(1, n));
}

// ---------------------------------------------------------------- sine
// Every oracle may only use the implementation under test (cos(x) is computed as sin(pi/2 - x)).
const sineImpls = [
  { id: 'ok', label: 'Correct', correct: true, fn: (x) => Math.sin(x) },
  { id: 'scaled', label: 'Off by 1% everywhere', fn: (x) => 0.99 * Math.sin(x) },
  { id: 'degrees', label: 'Treats x as degrees', fn: (x) => Math.sin((x * Math.PI) / 180) },
  { id: 'sign', label: 'Wrong sign when x > π', fn: (x) => (x > Math.PI ? -Math.sin(x) : Math.sin(x)) },
  { id: 'taylor', label: 'Uses x − x³/6 (fine near 0 only)', fn: (x) => x - (x ** 3) / 6 },
];
const sineOracles = [
  { id: 'gold', family: 'redundant', label: 'Redundant: compare with Math.sin', check: (x, s) => close(s, Math.sin(x), 1e-9) },
  { id: 'range', family: 'consistency', label: 'Consistency: −1 ≤ sin x ≤ 1', check: (x, s) => s >= -1 && s <= 1 },
  { id: 'pyth', family: 'data', label: 'Identity: sin²x + cos²x = 1', check: (x, s, run) => close(s * s + run(Math.PI / 2 - x) ** 2, 1, 1e-6) },
  { id: 'addition', family: 'data', label: 'Identity on other inputs: sin(a+b) = sin a cos b + cos a sin b', check: (x, s, run, r) => {
    for (let k = 0; k < 3; k++) {
      const a = r() * 6; const b = x - a;
      const cos = (t) => run(Math.PI / 2 - t);
      if (!close(s, run(a) * cos(b) + cos(a) * run(b), 1e-6)) return false;
    }
    return true;
  } },
];
function sineInputs(seed, n) {
  const r = rng(seed);
  const out = [0.1, 1, 2.5, 4];
  while (out.length < n) out.push(Math.round(r() * 2 * Math.PI * 1000) / 1000);
  return out.slice(0, Math.max(1, n));
}

export const SCENARIOS = {
  sort: { title: 'sort(list of numbers)', impls: sortImpls, oracles: sortOracles, inputs: sortInputs, show: (v) => `[${v.join(', ')}]` },
  sqrt: { title: 'sqrt(x)', impls: sqrtImpls, oracles: sqrtOracles, inputs: sqrtInputs, show: (v) => String(+Number(v).toPrecision(8)) },
  sine: { title: 'sin(x)', impls: sineImpls, oracles: sineOracles, inputs: sineInputs, show: (v) => String(+Number(v).toPrecision(8)) },
};

/**
 * Run every oracle against every implementation on the inputs.
 * result[implId][oracleId] = { flagged: number of inputs the oracle rejected, firstInput }
 */
export function runLab(scenarioId, { seed = 3, count = 8 } = {}) {
  const sc = SCENARIOS[scenarioId];
  if (!sc) throw new Error(`unknown scenario "${scenarioId}" (use sort, sqrt or sine)`);
  const inputs = sc.inputs(seed, count);
  const result = {};
  for (const impl of sc.impls) {
    result[impl.id] = {};
    for (const o of sc.oracles) {
      const r = rng(seed * 31 + 7);
      let flagged = 0; let firstInput = null;
      for (const inp of inputs) {
        let pass;
        try { pass = !!o.check(inp, impl.fn(inp), impl.fn, r); } catch { pass = false; }
        if (!pass) { flagged++; if (firstInput === null) firstInput = inp; }
      }
      result[impl.id][o.id] = { flagged, firstInput };
    }
  }
  return { inputs, result, scenario: sc };
}
