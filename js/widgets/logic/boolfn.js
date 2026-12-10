// Logic package — boolean functions, Quine–McCluskey minimisation, terms. DOM-free.
//
// Conventions
//  * A "minterm" m (0 … 2^n−1) encodes clause j in bit (n−1−j); bit 1 = true.
//  * The book numbers truth-table rows from 1 with row 1 = all clauses TRUE,
//    so row r ↔ minterm 2^n − r.
//  * A term (product of literals) is { mask, bits }: bit set in mask = clause
//    present; the matching bit in bits = its polarity (1 = positive literal).
import { evaluate } from './expr.js';

export const rowToMinterm = (r, n) => (1 << n) - r;
export const mintermToRow = (m, n) => (1 << n) - m;
export const bitOf = (m, j, n) => ((m >> (n - 1 - j)) & 1) === 1;
export const valsOfMinterm = (m, n) => Array.from({ length: n }, (_, j) => bitOf(m, j, n));
export const mintermOfVals = (vals) => vals.reduce((m, v) => (m << 1) | (v ? 1 : 0), 0);
export const flipBit = (m, j, n) => m ^ (1 << (n - 1 - j));

/** Truth function of an AST over n clauses: Uint8Array indexed by minterm. */
export function fnOf(ast, n) {
  const f = new Uint8Array(1 << n);
  for (let m = 0; m < 1 << n; m++) f[m] = evaluate(ast, valsOfMinterm(m, n)) ? 1 : 0;
  return f;
}

export const termHas = (term, m) => (m & term.mask) === (term.bits & term.mask);
export const termSize = (term) => { let c = 0; for (let x = term.mask; x; x &= x - 1) c++; return c; };
export const sameFn = (f, g) => f.length === g.length && f.every((v, i) => v === g[i]);

/** Prime implicants of the function whose ON-set is `on` (array of minterms), dc = don't cares. */
export function primeImplicants(on, n, dc = []) {
  const full = (1 << n) - 1;
  let cur = new Map();
  for (const m of [...on, ...dc]) cur.set(`${full}:${m}`, { mask: full, bits: m });
  const primes = new Map();
  while (cur.size) {
    const next = new Map();
    const used = new Set();
    const list = [...cur.values()];
    for (let i = 0; i < list.length; i++) {
      for (let k = i + 1; k < list.length; k++) {
        const A = list[i]; const B = list[k];
        if (A.mask !== B.mask) continue;
        const diff = (A.bits ^ B.bits) & A.mask;
        if (diff && (diff & (diff - 1)) === 0) {
          const t = { mask: A.mask & ~diff, bits: A.bits & ~diff & A.mask };
          next.set(`${t.mask}:${t.bits}`, t);
          used.add(`${A.mask}:${A.bits}`); used.add(`${B.mask}:${B.bits}`);
        }
      }
    }
    for (const [k, t] of cur) if (!used.has(k)) primes.set(k, t);
    cur = next;
  }
  // drop primes that cover only don't-cares
  const onSet = new Set(on);
  const out = [...primes.values()].filter((t) => {
    for (let m = 0; m < 1 << n; m++) if (termHas(t, m) && onSet.has(m)) return true;
    return false;
  });
  out.sort(termOrder(n));
  return out;
}

/** Sort terms: fewer literals first, then by the book-style left-to-right order. */
export function termOrder(n) {
  return (x, y) => termSize(x) - termSize(y) || keyOf(x, n).localeCompare(keyOf(y, n));
}
function keyOf(t, n) {
  let s = '';
  for (let j = 0; j < n; j++) {
    const b = 1 << (n - 1 - j);
    s += t.mask & b ? (t.bits & b ? 'a' : 'b') : 'c';
  }
  return s;
}

function* combinations(arr, k, start = 0, acc = []) {
  if (acc.length === k) { yield acc.slice(); return; }
  for (let i = start; i <= arr.length - (k - acc.length); i++) {
    acc.push(arr[i]); yield* combinations(arr, k, i + 1, acc); acc.pop();
  }
}
export { combinations };

/**
 * All minimum-size covers of `on` by prime implicants (each cover is an array of terms),
 * sorted by total literal count. Limited to `limit` results.
 */
export function minimalCovers(on, n, dc = [], limit = 12) {
  if (!on.length) return [[]];
  const primes = primeImplicants(on, n, dc);
  const covers = primes.map((t) => on.filter((m) => termHas(t, m)));
  const need = new Set(on);
  const out = [];
  for (let k = 1; k <= primes.length && !out.length; k++) {
    for (const idx of combinations(primes.map((_, i) => i), k)) {
      const got = new Set();
      for (const i of idx) for (const m of covers[i]) got.add(m);
      if (got.size === need.size) {
        out.push(idx.map((i) => primes[i]));
        if (out.length >= 200) break;
      }
    }
  }
  const lits = (c) => c.reduce((s, t) => s + termSize(t), 0);
  out.sort((x, y) => lits(x) - lits(y));
  return out.slice(0, limit);
}

/** Minimal DNF of a truth function f (Uint8Array over minterms). Returns array of terms ([] = false). */
export function minimalDnf(f, n) {
  const on = [];
  for (let m = 0; m < f.length; m++) if (f[m]) on.push(m);
  if (on.length === f.length) return [{ mask: 0, bits: 0 }]; // constant true
  return minimalCovers(on, n)[0];
}

/**
 * Text of a term. style 'math' → "a ∧ ¬c", 'code' → "a && !c", 'dnf' → "a b ¬c" compact ("ab¬c" if all names 1 char).
 * names: display name per clause index (length n).
 */
export function termText(term, names, n, style = 'math') {
  const parts = [];
  for (let j = 0; j < n; j++) {
    const b = 1 << (n - 1 - j);
    if (!(term.mask & b)) continue;
    const pos = !!(term.bits & b);
    const nm = names[j];
    if (style === 'code') parts.push((pos ? '' : '!') + nm);
    else parts.push((pos ? '' : '¬') + nm);
  }
  if (!parts.length) return 'true';
  if (style === 'code') return parts.join(' && ');
  if (style === 'dnf') return names.every((x) => x.length === 1) ? parts.join('') : parts.join('·');
  return parts.join(' ∧ ');
}

/** Text of a DNF (array of terms). */
export function dnfText(terms, names, n, style = 'math') {
  if (!terms.length) return 'false';
  if (terms.length === 1 && terms[0].mask === 0) return 'true';
  const sep = style === 'code' ? ' || ' : style === 'dnf' ? ' + ' : ' ∨ ';
  const many = terms.length > 1;
  return terms.map((t) => {
    const s = termText(t, names, n, style);
    return many && style !== 'dnf' && termSize(t) > 1 ? '(' + s + ')' : s;
  }).join(sep);
}

/** Literal list of a term: [{ j, pos }] in clause order. */
export function termLits(term, n) {
  const out = [];
  for (let j = 0; j < n; j++) {
    const b = 1 << (n - 1 - j);
    if (term.mask & b) out.push({ j, pos: !!(term.bits & b) });
  }
  return out;
}

/** Build a term from literals [{ j, pos }]. */
export function termFromLits(lits, n) {
  let mask = 0; let bits = 0;
  for (const { j, pos } of lits) { const b = 1 << (n - 1 - j); mask |= b; if (pos) bits |= b; }
  return { mask, bits };
}

/** Plain-language rendering of a DNF condition, e.g. "b is false and c is true, or a is true". */
export function dnfWords(terms, names, n) {
  if (!terms.length) return 'never';
  if (terms.length === 1 && terms[0].mask === 0) return 'always, whatever the other clauses are';
  const one = (t) => termLits(t, n).map(({ j, pos }) => `${names[j]} is ${pos ? 'true' : 'false'}`).join(' and ');
  if (terms.length === 1) return 'exactly when ' + one(terms[0]);
  return 'exactly when ' + terms.map((t, i) => (i === 0 ? 'either ' : 'or ') + one(t)).join(', ');
}
