// Pure helpers for syn-mutation-lab (no DOM; tested in _tests.mjs).
import { formatValue } from './minijava.js';
import { PROGRAM_OPERATORS } from './mutate.js';

/**
 * The book's mutation process (Fig. 5.2): run tests in order; a mutant that is already dead is
 * not run again. kills[m][t] = does test t kill mutant m (under the chosen criterion).
 * Returns per test: newKills (mutants it kills that were still alive at its turn) and total
 * (every mutant it would kill on its own); per mutant: firstKiller (test index or -1).
 */
export function processOrder(kills, nTests) {
  const newKills = Array(nTests).fill(0);
  const total = Array(nTests).fill(0);
  const firstKiller = kills.map((row) => {
    let f = -1;
    for (let t = 0; t < nTests; t++) if (row[t]) { total[t]++; if (f < 0) f = t; }
    if (f >= 0) newKills[f]++;
    return f;
  });
  return { newKills, total, firstKiller };
}

const unaryContext = (str, k) => { // is position k (an operator) in a unary position?
  let j = k - 1;
  while (j >= 0 && /\s/.test(str[j])) j--;
  if (j < 0) return true;
  if (/\w/.test(str[j])) return /(^|[^\w])(return|case)$/.test(str.slice(0, j + 1)); // keyword before it
  return !/[)\].]/.test(str[j]);
};

/**
 * Syntactically obvious equivalents on ints: a unary + inserted before an operand (+e), or a
 * literal 0 negated (-0). Evidence from the syntax alone; anything else needs analysis.
 */
export function isObviousEquivalent(m) {
  if (!m || typeof m.before !== 'string' || typeof m.after !== 'string') return false;
  const b = m.before; const a = m.after;
  if (a.length !== b.length + 1) return false;
  for (let k = 0; k < a.length; k++) {
    if (a[k] !== '+' && a[k] !== '-') continue;
    if (a.slice(0, k) + a.slice(k + 1) !== b) continue;
    if (!unaryContext(a, k) || a[k + 1] === a[k]) continue; // skip binary ops and ++ / --
    if (a[k] === '+') return true;
    // '-' only when it negates a literal 0 token
    const rest = a.slice(k + 1);
    if (/^0(?![\w.])/.test(rest)) return true;
  }
  return false;
}

// small input domains for the "search small inputs" helper
const DOMAINS = {
  int: [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5],
  boolean: [false, true],
};
function arrayDomain() {
  const el = [-2, -1, 0, 1, 2];
  const out = [[]];
  for (const a of el) out.push([a]);
  for (const a of el) for (const b of el) out.push([a, b]);
  for (const a of el) for (const b of el) for (const c of el) out.push([a, b, c]);
  return out; // 156 arrays
}
export const SMALL_DOMAIN_TEXT = 'ints −5…5, booleans, arrays of length ≤ 3 over −2…2';

/** All argument lists of the small domain (deterministically thinned to at most `limit`). */
export function smallInputs(params, limit = 2500) {
  const doms = params.map((p) => (p.type === 'int[]' ? arrayDomain() : DOMAINS[p.type] || null));
  if (doms.some((d) => !d)) return { inputs: [], exhaustive: false };
  const size = doms.reduce((n, d) => n * d.length, 1);
  const stride = Math.max(1, Math.ceil(size / limit));
  const inputs = [];
  for (let idx = 0; idx < size; idx += stride) {
    let r = idx; const args = [];
    for (let p = doms.length - 1; p >= 0; p--) { args[p] = doms[p][r % doms[p].length]; r = Math.floor(r / doms[p].length); }
    inputs.push(args);
  }
  return { inputs, exhaustive: stride === 1 };
}

/** Look for a killing input in the small domain. mode: 'strong' | 'weak'. */
export function searchSmallInputs(an, m, params, mode = 'strong', limit = 2500) {
  const { inputs, exhaustive } = smallInputs(params, limit);
  for (let i = 0; i < inputs.length; i++) {
    const x = an.analyse(m, inputs[i]);
    if (mode === 'weak' ? x.weak : x.strong) return { found: inputs[i], tried: i + 1, exhaustive };
  }
  return { found: null, tried: inputs.length, exhaustive };
}

export const argsText = (args) => args.map((v) => formatValue(v)).join(', ');

/** Operator id → "Name: rule" for tooltips and the legend. */
export function opGloss(id) {
  const o = PROGRAM_OPERATORS.find((x) => x.id === id);
  return o ? `${o.name}: ${o.short}` : '';
}
