// Logic package — DNF criteria (IC, UTPC, CUTPNFP), unique true points, near false
// points and the DNF fault classes of Ammann & Offutt §3.6 (Table 3.8). DOM-free.
import {
  valsOfMinterm, minimalCovers, primeImplicants, termHas, termFromLits, termLits, termSize,
  combinations, flipBit,
} from './boolfn.js';

export class DnfError extends Error {}

/**
 * Parse a DNF written in book style: terms separated by + (or ∨ |), literals by
 * adjacency, space, middle dot, star, ∧ or &. Negation: prefix ! ¬ ~ or suffix ' (prime) or a combining overline.
 * Variables are single letters. Returns { vars, n, terms: [[{ j, pos }]] }.
 */
export function parseDnf(src, varsOpt) {
  if (typeof src !== 'string' || !src.trim()) throw new DnfError('Empty DNF');
  const termSrcs = src.split(/\+|∨|\|\|?/);
  const raw = [];
  const letters = new Set();
  for (const ts of termSrcs) {
    const lits = [];
    let negNext = false;
    const s = ts.replace(/[\s·*∧&]/g, '');
    if (!s) throw new DnfError('Empty term in "' + src + '"');
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === '!' || ch === '¬' || ch === '~') { negNext = !negNext; continue; }
      if (ch === "'" || ch === '̄' || ch === '̅') {
        if (!lits.length) throw new DnfError(`Stray "${ch}"`);
        lits[lits.length - 1].pos = !lits[lits.length - 1].pos; continue;
      }
      if (!/[A-Za-z]/.test(ch)) throw new DnfError(`Unexpected "${ch}" — use single-letter clauses, + for OR, adjacency for AND, ' or ! for NOT`);
      lits.push({ v: ch, pos: !negNext }); negNext = false; letters.add(ch);
    }
    if (negNext) throw new DnfError('Dangling negation');
    raw.push(lits);
  }
  const vars = varsOpt && varsOpt.length ? varsOpt.slice() : [...letters].sort();
  for (const l of letters) if (!vars.includes(l)) throw new DnfError(`Clause "${l}" is not in the variable list`);
  if (vars.length > 5) throw new DnfError('At most 5 clauses');
  const terms = raw.map((lits) => {
    const seen = new Map();
    const out = [];
    for (const { v, pos } of lits) {
      const j = vars.indexOf(v);
      if (seen.has(j)) { if (seen.get(j) !== pos) out.contradiction = true; continue; }
      seen.set(j, pos); out.push({ j, pos });
    }
    return out;
  });
  return { vars, n: vars.length, terms };
}

const litTrue = (m, { j, pos }, n) => (((m >> (n - 1 - j)) & 1) === 1) === pos;
export const termTrueAt = (lits, m, n) => lits.every((l) => litTrue(m, l, n)) && !lits.contradiction;

/** Truth function of a DNF (Uint8Array over minterms). */
export function dnfFn(d) {
  const f = new Uint8Array(1 << d.n);
  for (let m = 0; m < f.length; m++) f[m] = d.terms.some((t) => termTrueAt(t, m, d.n)) ? 1 : 0;
  return f;
}

const litsFromTerm = (t, n) => termLits(t, n);

/** Minimal DNF (prime, irredundant, fewest terms) of a function f. Alternative covers in .alternatives. */
export function minimalDnfOf(f, n, vars) {
  const on = []; for (let m = 0; m < f.length; m++) if (f[m]) on.push(m);
  if (on.length === f.length) return { vars, n, terms: [[]], alternatives: [] };
  const covers = minimalCovers(on, n);
  const mk = (c) => ({ vars, n, terms: c.map((t) => litsFromTerm(t, n)) });
  const out = mk(covers[0]);
  out.alternatives = covers.slice(1).map(mk);
  return out;
}

/** The negation f̄ as a minimal DNF. */
export function negationDnf(d) {
  const f = dnfFn(d);
  return minimalDnfOf(f.map((v) => 1 - v), d.n, d.vars);
}

/** Is every term prime and none redundant? Returns { minimal, nonPrime: [i], redundant: [i] }. */
export function minimality(d) {
  const f = dnfFn(d); const n = d.n;
  const isImplicant = (lits) => { for (let m = 0; m < f.length; m++) if (termTrueAt(lits, m, n) && !f[m]) return false; return true; };
  const nonPrime = []; const redundant = [];
  d.terms.forEach((t, i) => {
    if (t.length > 1 && t.some((_, k) => isImplicant(t.filter((__, q) => q !== k)))) nonPrime.push(i);
    const others = d.terms.filter((_, q) => q !== i);
    let red = true;
    for (let m = 0; m < f.length; m++) if (termTrueAt(t, m, n) && !others.some((o) => termTrueAt(o, m, n))) { red = false; break; }
    if (red) redundant.push(i);
  });
  return { minimal: !nonPrime.length && !redundant.length, nonPrime, redundant };
}

/** All prime implicants of the DNF's function, as literal lists. */
export function primesOf(d) {
  const f = dnfFn(d); const on = []; for (let m = 0; m < f.length; m++) if (f[m]) on.push(m);
  return primeImplicants(on, d.n).map((t) => litsFromTerm(t, d.n));
}

/** Unique true points of term i: term i true, every other term false. */
export function uniqueTruePoints(d, i) {
  const out = [];
  for (let m = 0; m < 1 << d.n; m++) {
    if (termTrueAt(d.terms[i], m, d.n) && d.terms.every((t, q) => q === i || !termTrueAt(t, m, d.n))) out.push(m);
  }
  return out;
}

/** Near false points for literal k of term i: f false, but flipping that clause makes term i true. */
export function nearFalsePoints(d, i, k) {
  const f = dnfFn(d); const t = d.terms[i]; const { j } = t[k];
  const out = [];
  for (let m = 0; m < 1 << d.n; m++) {
    if (f[m]) continue;
    const m2 = flipBit(m, j, d.n);
    if (termTrueAt(t, m2, d.n)) out.push(m);
  }
  return out;
}

/** Points that are a unique true point of SOME term of d. */
export function allUtps(d) { return [...new Set(d.terms.flatMap((_, i) => uniqueTruePoints(d, i)))].sort((a, b) => b - a); }

/** Test requirements of IC / UTPC / CUTPNFP. d = DNF of f, nd = DNF of f̄ (default: minimal negation). */
export function dnfRequirements(d, crit, nd = negationDnf(d)) {
  const n = d.n; const trs = [];
  const names = d.vars;
  const lt = (lits) => lits.map(({ j, pos }) => (pos ? '' : '¬') + names[j]).join('') || 'true';
  if (crit === 'IC') {
    d.terms.forEach((t, i) => trs.push({ id: `f${i}`, label: `implicant ${lt(t)} of f true`, side: 'f', term: i, arity: 1, test: (m) => termTrueAt(t, m, n) }));
    nd.terms.forEach((t, i) => trs.push({ id: `g${i}`, label: `implicant ${lt(t)} of f̄ true`, side: 'nf', term: i, arity: 1, test: (m) => termTrueAt(t, m, n) }));
  } else if (crit === 'UTPC') {
    d.terms.forEach((t, i) => { const u = new Set(uniqueTruePoints(d, i)); trs.push({ id: `f${i}`, label: `unique true point of ${lt(t)} (in f)`, side: 'f', term: i, arity: 1, test: (m) => u.has(m) }); });
    nd.terms.forEach((t, i) => { const u = new Set(uniqueTruePoints(nd, i)); trs.push({ id: `g${i}`, label: `unique true point of ${lt(t)} (in f̄)`, side: 'nf', term: i, arity: 1, test: (m) => u.has(m) }); });
  } else if (crit === 'CUTPNFP') {
    d.terms.forEach((t, i) => {
      const u = new Set(uniqueTruePoints(d, i));
      t.forEach((lit, k) => {
        const nf = new Set(nearFalsePoints(d, i, k));
        trs.push({
          id: `f${i}.${k}`, label: `UTP of ${lt(t)} + NFP for ${names[lit.j]}`, side: 'f', term: i, lit: k, arity: 2,
          test: (a, b) => u.has(a) && nf.has(b) && (a ^ b) === 1 << (n - 1 - lit.j),
        });
      });
    });
  } else throw new DnfError('Unknown DNF criterion ' + crit);
  return trs;
}

export function dnfCheck(d, crit, points, nd) {
  const pts = [...new Set(points)];
  const trs = dnfRequirements(d, crit, nd).map((tr) => {
    let w = null;
    if (tr.arity === 1) { const r = pts.find((m) => tr.test(m)); if (r !== undefined) w = [r]; }
    else for (const a of pts) { for (const b of pts) if (tr.test(a, b)) { w = [a, b]; break; } if (w) break; }
    let feasible = true;
    if (tr.arity === 1) { feasible = false; for (let m = 0; m < 1 << d.n; m++) if (tr.test(m)) { feasible = true; break; } }
    return { ...tr, status: w ? 'met' : feasible ? 'unmet' : 'infeasible', witness: w };
  });
  const feasible = trs.filter((t) => t.status !== 'infeasible');
  return { trs, satisfied: feasible.every((t) => t.status === 'met'), metCount: trs.filter((t) => t.status === 'met').length, feasibleCount: feasible.length };
}

/** A smallest point set satisfying a DNF criterion (exact search, n ≤ 4; greedy otherwise). */
export function dnfMinimalSet(d, crit, nd = negationDnf(d)) {
  const all = Array.from({ length: 1 << d.n }, (_, m) => (1 << d.n) - 1 - m); // book order: TT.. first
  const ok = (pts) => dnfCheck(d, crit, pts, nd).satisfied;
  if (d.n <= 4) {
    for (let k = 1; k <= all.length; k++) for (const c of combinations(all, k)) if (ok(c)) return c;
  }
  const chosen = [];
  while (!ok(chosen) && chosen.length < all.length) {
    let best = null; let bestScore = -1;
    for (const m of all) {
      if (chosen.includes(m)) continue;
      const s = dnfCheck(d, crit, [...chosen, m], nd).metCount;
      if (s > bestScore) { bestScore = s; best = m; }
    }
    chosen.push(best);
  }
  return chosen;
}

// ---------------------------------------------------------------- fault classes (Table 3.8)
export const FAULT_CLASSES = [
  { id: 'ENF', name: 'Expression Negation Fault', what: 'the whole expression is negated' },
  { id: 'TNF', name: 'Term Negation Fault', what: 'one term is negated' },
  { id: 'TOF', name: 'Term Omission Fault', what: 'one term is left out' },
  { id: 'LNF', name: 'Literal Negation Fault', what: 'one literal is negated' },
  { id: 'LRF', name: 'Literal Reference Fault', what: 'one literal is replaced by a literal of another clause' },
  { id: 'LOF', name: 'Literal Omission Fault', what: 'one literal is left out' },
  { id: 'LIF', name: 'Literal Insertion Fault', what: 'an extra literal is added to a term' },
  { id: 'ORF+', name: 'Operator Reference Fault (+)', what: 'an OR (+) is written as AND' },
  { id: 'ORF*', name: 'Operator Reference Fault (·)', what: 'an AND (·) is written as OR' },
];

/**
 * Detection relationships of the book's Figure 3.6 (after Lau & Yu): an edge X → Y means a
 * test set guaranteed to detect every fault of class X also detects every fault of class Y.
 * (Each edge is checked by brute force over many predicates in _tests.mjs.)
 */
export const FAULT_EDGES = [
  ['LIF', 'TOF'], ['LIF', 'LRF'], ['LRF', 'LNF'],
  ['TOF', 'LNF'], ['TOF', 'ORF+'], ['LOF', 'LNF'], ['LOF', 'ORF*'],
  ['LNF', 'TNF'], ['ORF*', 'TNF'], ['TNF', 'ENF'], ['ORF+', 'ENF'],
];

/** Generate all single faults of the given classes for DNF d. */
export function generateFaults(d, classes = FAULT_CLASSES.map((c) => c.id)) {
  const n = d.n; const T = d.terms;
  const f = dnfFn(d);
  const out = [];
  const mk = (cls, desc, form) => {
    const g = formFn(form, n);
    const diff = []; for (let m = 0; m < g.length; m++) if (g[m] !== f[m]) diff.push(m);
    out.push({ cls, desc, form, fn: g, diff, equivalent: diff.length === 0 });
  };
  const base = () => ({ terms: T.map((t) => t.slice()), negTerm: -1, negAll: false });
  const inTerm = (t) => new Set(t.map((l) => l.j));
  const want = new Set(classes);
  const ln = (l) => (l.pos ? '' : '¬') + d.vars[l.j];
  if (want.has('ENF')) { const b = base(); b.negAll = true; mk('ENF', 'negate the whole predicate', b); }
  T.forEach((t, i) => {
    const tn = t.map(ln).join('');
    if (want.has('TNF')) { const b = base(); b.negTerm = i; mk('TNF', `negate term ${tn}`, b); }
    if (want.has('TOF') && T.length > 0) { const b = base(); b.terms.splice(i, 1); mk('TOF', `omit term ${tn}`, b); }
    t.forEach((l, k) => {
      if (want.has('LNF')) { const b = base(); b.terms[i][k] = { j: l.j, pos: !l.pos }; mk('LNF', `negate ${ln(l)} in ${tn}`, b); }
      if (want.has('LOF') && t.length > 1) { const b = base(); b.terms[i].splice(k, 1); mk('LOF', `omit ${ln(l)} from ${tn}`, b); }
      if (want.has('LRF')) {
        for (let j = 0; j < n; j++) {
          if (inTerm(t).has(j)) continue;
          for (const pos of [true, false]) { const b = base(); b.terms[i][k] = { j, pos }; mk('LRF', `replace ${ln(l)} by ${ln({ j, pos })} in ${tn}`, b); }
        }
      }
      if (want.has('ORF*') && k < t.length - 1) {
        const b = base(); const left = t.slice(0, k + 1); const right = t.slice(k + 1);
        b.terms.splice(i, 1, left, right); mk('ORF*', `split ${tn} into ${left.map(ln).join('')} + ${right.map(ln).join('')}`, b);
      }
    });
    if (want.has('LIF')) {
      for (let j = 0; j < n; j++) {
        if (inTerm(t).has(j)) continue;
        for (const pos of [true, false]) { const b = base(); b.terms[i] = [...t, { j, pos }]; mk('LIF', `insert ${ln({ j, pos })} into ${tn}`, b); }
      }
    }
    if (want.has('ORF+') && i < T.length - 1) {
      const b = base(); const merged = [...t, ...T[i + 1]];
      b.terms.splice(i, 2, merged); mk('ORF+', `merge ${tn} + ${T[i + 1].map(ln).join('')} into one term`, b);
    }
  });
  return out;
}

/** Evaluate a fault form { terms, negTerm, negAll }. */
export function formFn(form, n) {
  const g = new Uint8Array(1 << n);
  for (let m = 0; m < g.length; m++) {
    let v = form.terms.some((t, i) => {
      const tv = t.every((l) => litTrue(m, l, n)) && !hasContradiction(t);
      return i === form.negTerm ? !tv : tv;
    });
    if (form.negAll) v = !v;
    g[m] = v ? 1 : 0;
  }
  return g;
}
function hasContradiction(t) {
  const s = new Map();
  for (const { j, pos } of t) { if (s.has(j) && s.get(j) !== pos) return true; s.set(j, pos); }
  return false;
}

/** Text of a fault form in compact DNF notation (¬ for negation). */
export function formText(form, vars) {
  const lt = (t) => t.map((l) => (l.pos ? '' : '¬') + vars[l.j]).join('') || 'true';
  let s = form.terms.map((t, i) => (i === form.negTerm ? `¬(${lt(t)})` : lt(t))).join(' + ') || 'false';
  if (form.negAll) s = `¬(${s})`;
  return s;
}

/** For a point set, how many (non-equivalent) faults of each class are detected. */
export function detectionByClass(faults, points) {
  const set = new Set(points);
  const res = {};
  for (const ft of faults) {
    const r = res[ft.cls] || (res[ft.cls] = { total: 0, detected: 0, equivalent: 0 });
    if (ft.equivalent) { r.equivalent++; continue; }
    r.total++;
    if (ft.diff.some((m) => set.has(m))) r.detected++;
  }
  return res;
}

export const dnfVals = (m, n) => valsOfMinterm(m, n);
export const pointText = (m, n) => valsOfMinterm(m, n).map((v) => (v ? 'T' : 'F')).join('');
export { termHas, termFromLits, termSize };
