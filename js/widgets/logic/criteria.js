// Logic package — truth-table model and the clause/predicate coverage criteria of
// Ammann & Offutt Ch. 3 (PC, CC, CoC, GACC, CACC, RACC, GICC, RICC). DOM-free.
import { parse, evaluate, shortNames, subst, fold, show } from './expr.js';
import { fnOf, minimalDnf, dnfText, combinations } from './boolfn.js';

export const CRITERIA = ['PC', 'CC', 'CoC', 'GACC', 'CACC', 'RACC', 'GICC', 'RICC'];
export const CRITERION_NAMES = {
  PC: 'Predicate Coverage', CC: 'Clause Coverage', CoC: 'Combinatorial Coverage',
  GACC: 'General Active Clause Coverage', CACC: 'Correlated Active Clause Coverage',
  RACC: 'Restricted Active Clause Coverage', GICC: 'General Inactive Clause Coverage',
  RICC: 'Restricted Inactive Clause Coverage',
};
export const MAX_CLAUSES = 6;

/** Value of clause j in book row r (row 1 = all true). */
export const rowVal = (r, j, n) => (((r - 1) >> (n - 1 - j)) & 1) === 0;
export const rowVals = (r, n) => Array.from({ length: n }, (_, j) => rowVal(r, j, n));
export const flipRow = (r, j, n) => (((r - 1) ^ (1 << (n - 1 - j))) + 1);
export const rowOfVals = (vals) => vals.reduce((m, v) => (m << 1) | (v ? 0 : 1), 0) + 1;

/**
 * Build a truth-table model.
 * opts: { names?: [display names], constraint?: 'expr over same clauses', infeasible?: [rows], clauses?: [order] }
 */
export function makeModel(src, opts = {}) {
  const parsed = typeof src === 'string' ? parse(src, { clauses: opts.clauses }) : src;
  const n = parsed.clauses.length;
  if (n === 0) throw new Error('The predicate has no clauses');
  if (n > MAX_CLAUSES) throw new Error(`Too many clauses (${n}); at most ${MAX_CLAUSES}`);
  const names = opts.names && opts.names.length === n ? opts.names.slice() : shortNames(parsed.clauses);
  let constraintAst = null;
  if (opts.constraint) {
    const c = parse(opts.constraint, { clauses: parsed.clauses });
    if (c.clauses.length !== n) {
      // constraint may use display names instead of clause texts
      const c2 = parse(opts.constraint, { clauses: names });
      if (c2.clauses.length !== n) throw new Error('The constraint mentions clauses that are not in the predicate');
      constraintAst = c2.ast;
    } else constraintAst = c.ast;
  }
  const bad = new Set(opts.infeasible || []);
  const rows = [];
  for (let r = 1; r <= 1 << n; r++) {
    const vals = rowVals(r, n);
    const feasible = !bad.has(r) && (!constraintAst || evaluate(constraintAst, vals));
    rows.push({ r, vals, p: evaluate(parsed.ast, vals), feasible });
  }
  const model = {
    ...parsed, n, names, rows,
    size: 1 << n,
    p: (r) => rows[r - 1].p,
    val: (r, j) => rows[r - 1].vals[j],
    feasible: (r) => rows[r - 1].feasible,
    flip: (r, j) => flipRow(r, j, n),
    det: (r, j) => rows[r - 1].p !== rows[flipRow(r, j, n) - 1].p,
    sameMinors: (r1, r2, j) => (((r1 - 1) ^ (r2 - 1)) & ~(1 << (n - 1 - j))) === 0,
  };
  model.feasibleRows = rows.filter((x) => x.feasible).map((x) => x.r);
  return model;
}

/** Determination condition p_c for clause j: minimal DNF over the minor clauses, plus the xor derivation. */
export function determination(model, j) {
  const { ast, n, names } = model;
  const pT = subst(ast, j, true);
  const pF = subst(ast, j, false);
  const pTf = fold(pT); const pFf = fold(pF);
  const xorAst = { t: 'xor', a: pTf, b: pFf };
  const f = fnOf(xorAst, n); // does not depend on clause j
  // restrict to minor clauses
  const minors = names.map((_, k) => k).filter((k) => k !== j);
  const m = minors.length;
  const g = new Uint8Array(1 << m);
  for (let x = 0; x < 1 << m; x++) {
    let full = 0;
    minors.forEach((k, idx) => { if ((x >> (m - 1 - idx)) & 1) full |= 1 << (n - 1 - k); });
    g[x] = f[full];
  }
  const terms = m ? minimalDnf(g, m) : (g[0] ? [{ mask: 0, bits: 0 }] : []);
  const minorNames = minors.map((k) => names[k]);
  const always = g.every((v) => v === 1); const never = g.every((v) => v === 0);
  return {
    clause: j, minors, minorNames, terms,
    text: m ? dnfText(terms, minorNames, m, 'math') : (g[0] ? 'true' : 'false'),
    always, never,
    steps: {
      pTrue: show(pT, names), pTrueFolded: show(pTf, names),
      pFalse: show(pF, names), pFalseFolded: show(pFf, names),
      xor: show(xorAst, names),
    },
  };
}

/**
 * Test requirements for a criterion. Each TR: { id, clause, label, arity, test }.
 * arity 1: test(r); arity 2: test(r1, r2) with r1 = major clause true, r2 = major clause false.
 */
export function requirements(model, crit) {
  const { n, names } = model;
  const trs = [];
  const nm = (j) => names[j];
  const each = (fn) => { for (let j = 0; j < n; j++) fn(j); };
  switch (crit) {
    case 'PC':
      trs.push({ id: 'p=T', clause: null, label: 'p = true', arity: 1, test: (r) => model.p(r) });
      trs.push({ id: 'p=F', clause: null, label: 'p = false', arity: 1, test: (r) => !model.p(r) });
      break;
    case 'CC':
      each((j) => {
        trs.push({ id: `${j}T`, clause: j, label: `${nm(j)} = true`, arity: 1, test: (r) => model.val(r, j) });
        trs.push({ id: `${j}F`, clause: j, label: `${nm(j)} = false`, arity: 1, test: (r) => !model.val(r, j) });
      });
      break;
    case 'CoC':
      for (const row of model.rows) trs.push({ id: `row${row.r}`, clause: null, label: `row ${row.r}`, arity: 1, test: (r) => r === row.r });
      break;
    case 'GACC':
      each((j) => {
        trs.push({ id: `${j}T`, clause: j, label: `${nm(j)} = true, ${nm(j)} determines p`, arity: 1, test: (r) => model.val(r, j) && model.det(r, j) });
        trs.push({ id: `${j}F`, clause: j, label: `${nm(j)} = false, ${nm(j)} determines p`, arity: 1, test: (r) => !model.val(r, j) && model.det(r, j) });
      });
      break;
    case 'CACC':
      each((j) => trs.push({
        id: `${j}`, clause: j, label: `${nm(j)} true & false, determining p, p differs`, arity: 2,
        test: (r1, r2) => model.val(r1, j) && !model.val(r2, j) && model.det(r1, j) && model.det(r2, j) && model.p(r1) !== model.p(r2),
      }));
      break;
    case 'RACC':
      each((j) => trs.push({
        id: `${j}`, clause: j, label: `${nm(j)} true & false, determining p, same minor clauses`, arity: 2,
        test: (r1, r2) => model.val(r1, j) && !model.val(r2, j) && model.det(r1, j) && model.sameMinors(r1, r2, j),
      }));
      break;
    case 'GICC':
      each((j) => {
        for (const [cv, pv] of [[true, true], [false, true], [true, false], [false, false]]) {
          trs.push({
            id: `${j}${cv ? 'T' : 'F'}${pv ? 'T' : 'F'}`, clause: j,
            label: `${nm(j)} = ${cv ? 'T' : 'F'}, p = ${pv ? 'T' : 'F'}, ${nm(j)} inactive`, arity: 1,
            short: `${nm(j)}=${cv ? 'T' : 'F'} & p=${pv ? 'T' : 'F'}`,
            test: (r) => model.val(r, j) === cv && model.p(r) === pv && !model.det(r, j),
          });
        }
      });
      break;
    case 'RICC':
      each((j) => {
        for (const pv of [true, false]) {
          trs.push({
            id: `${j}${pv ? 'T' : 'F'}`, clause: j,
            label: `${nm(j)} = T and F with p = ${pv ? 'T' : 'F'}, same minor clauses, ${nm(j)} inactive`, arity: 2,
            short: `pair with p=${pv ? 'T' : 'F'}`,
            test: (r1, r2) => model.val(r1, j) && !model.val(r2, j) && model.sameMinors(r1, r2, j) && !model.det(r1, j) && model.p(r1) === pv,
          });
        }
      });
      break;
    default:
      throw new Error('Unknown criterion ' + crit);
  }
  return trs;
}

/** All witnesses (rows or [r1, r2] pairs) for a TR among the given rows (default: feasible rows). */
export function witnesses(model, tr, rows = model.feasibleRows) {
  const out = [];
  if (tr.arity === 1) { for (const r of rows) if (tr.test(r)) out.push([r]); }
  else for (const r1 of rows) for (const r2 of rows) if (tr.test(r1, r2)) out.push([r1, r2]);
  return out;
}

/** Check a set of picked rows against a criterion. */
export function check(model, crit, picks) {
  const set = [...new Set(picks)].filter((r) => r >= 1 && r <= model.size);
  const usable = set.filter((r) => model.feasible(r));
  const trs = requirements(model, crit).map((tr) => {
    const feasibleW = witnesses(model, tr);
    if (!feasibleW.length) return { ...tr, status: 'infeasible', witness: null };
    const w = witnesses(model, tr, usable);
    return { ...tr, status: w.length ? 'met' : 'unmet', witness: w[0] || null };
  });
  const feasibleCount = trs.filter((t) => t.status !== 'infeasible').length;
  const metCount = trs.filter((t) => t.status === 'met').length;
  return {
    crit, trs, feasibleCount, metCount,
    infeasibleCount: trs.length - feasibleCount,
    satisfied: metCount === feasibleCount,
    infeasiblePicks: set.filter((r) => !model.feasible(r)),
  };
}

/** A smallest set of feasible rows that meets every feasible TR (exact for ≤ 16 feasible rows, else greedy). */
export function minimalSet(model, crit) {
  const F = model.feasibleRows;
  if (crit === 'CoC') return F.slice();
  const trs = requirements(model, crit).filter((tr) => witnesses(model, tr).length);
  const ok = (rows) => trs.every((tr) => witnesses(model, tr, rows).length > 0);
  if (F.length <= 16) {
    for (let k = 1; k <= F.length; k++) {
      for (const combo of combinations(F, k)) if (ok(combo)) return combo;
    }
    return F.slice();
  }
  // greedy fallback
  const chosen = [];
  let guard = 0;
  while (!ok(chosen) && guard++ < 64) {
    let best = null; let bestScore = -1;
    for (const r of F) {
      if (chosen.includes(r)) continue;
      const trial = [...chosen, r];
      const score = trs.filter((tr) => witnesses(model, tr, trial).length).length;
      if (score > bestScore) { best = r; bestScore = score; }
    }
    if (best == null) break;
    chosen.push(best);
  }
  return chosen.sort((a, b) => a - b);
}

/**
 * Best-effort hints (book §3.2.3): when a criterion's requirement is infeasible, its counterpart in a
 * subsumed criterion should be used instead. Returns plain-text notes for the picked rows:
 *  - ICC satisfied (feasible part) but PC not: the infeasible "p = T/F" cases fall back to PC.
 *  - RACC infeasible for a clause whose CACC requirement is feasible: use a CACC pair.
 */
export function bestEffortNotes(model, crit, picks) {
  const notes = [];
  const rows = [...new Set(picks)].filter((r) => r >= 1 && r <= model.size && model.feasible(r));
  if ((crit === 'GICC' || crit === 'RICC') && rows.length) {
    const res = check(model, crit, rows);
    const pc = check(model, 'PC', rows);
    if (res.satisfied && res.infeasibleCount && !pc.satisfied) {
      const miss = pc.trs.filter((t) => t.status === 'unmet').map((t) => t.label);
      notes.push(`Best effort: ${crit} is met only because its infeasible requirements are skipped, and PC is not met. ` +
        `Replace them by their PC counterpart — add a row with ${miss.join(' and ')}. (${crit} → PC holds only with this repair.)`);
    }
  }
  if (crit === 'RACC') {
    const racc = check(model, 'RACC', rows); const cacc = check(model, 'CACC', rows);
    for (let j = 0; j < model.n; j++) {
      const r = racc.trs.find((t) => t.clause === j); const c = cacc.trs.find((t) => t.clause === j);
      if (r && c && r.status === 'infeasible' && c.status !== 'infeasible') {
        notes.push(`Best effort: RACC is infeasible for ${model.names[j]}, but CACC is not — use a CACC pair for ${model.names[j]} instead` +
          (c.status === 'met' ? ` (rows ${c.witness[0]} & ${c.witness[1]} do).` : '.'));
      }
    }
  }
  return notes;
}

/** Human explanation of the status of clause j under an ACC/ICC criterion for the picked rows. */
export function explainClause(model, crit, j, picks) {
  const nm = model.names[j];
  const rows = [...new Set(picks)].filter((r) => r >= 1 && r <= model.size && model.feasible(r));
  const detT = rows.filter((r) => model.val(r, j) && model.det(r, j));
  const detF = rows.filter((r) => !model.val(r, j) && model.det(r, j));
  const res = check(model, crit, rows);
  const mine = res.trs.filter((t) => t.clause === j);
  if (mine.length && mine.every((t) => t.status === 'infeasible')) return { ok: false, infeasible: true, msg: `${crit} is infeasible for ${nm}: no feasible rows can meet it.` };
  const allOk = mine.every((t) => t.status !== 'unmet');
  if (crit === 'GACC' || crit === 'CACC' || crit === 'RACC') {
    if (allOk) {
      const met = mine.filter((t) => t.status === 'met' && Array.isArray(t.witness));
      const someInf = mine.some((t) => t.status === 'infeasible');
      const tail = someInf ? ' (the rest is infeasible)' : '';
      if (crit === 'GACC') {
        const a = detT[0]; const b = detF[0];
        const parts = [a != null ? `row ${a} (${nm} = T)` : null, b != null ? `row ${b} (${nm} = F)` : null].filter(Boolean);
        return { ok: true, msg: parts.length ? `${nm}: ${parts.join(' and ')} let ${nm} determine p${tail}.` : `${nm}: requirements met${tail}.` };
      }
      const w = met.length ? met[0].witness : null;
      const pair = w && w.length === 2 ? `rows ${w[0]} & ${w[1]}` : 'your rows';
      return { ok: true, msg: `${nm}: ${pair} — ${nm} flips, determines p, ${crit === 'RACC' ? 'and nothing else changes' : 'and p takes both values'}${tail}.` };
    }
    if (!detT.length && !detF.length) return { ok: false, msg: `${nm}: none of your rows lets ${nm} determine p.` };
    if (!detT.length) return { ok: false, msg: `${nm}: you still need a row with ${nm} = T where ${nm} determines p.` };
    if (!detF.length) return { ok: false, msg: `${nm}: you still need a row with ${nm} = F where ${nm} determines p.` };
    if (crit === 'CACC') return { ok: false, msg: `${nm}: your rows where ${nm} determines p all give p the same value — GACC yes, CACC not yet (p must differ).` };
    // RACC
    const cacc = detT.some((r1) => detF.some((r2) => model.p(r1) !== model.p(r2)));
    const a = detT[0]; const b = detF[0];
    const diff = model.names.filter((_, k) => k !== j && model.val(a, k) !== model.val(b, k));
    return { ok: false, msg: `${nm}: ${cacc ? 'CACC holds, but ' : ''}the minor clauses differ between your rows (e.g. rows ${a} & ${b} differ in ${diff.join(', ')}) — RACC needs them identical.` };
  }
  if (crit === 'GICC' || crit === 'RICC') {
    const parts = mine.map((t) => `${t.short}: ${t.status === 'met' ? '✓' : t.status === 'infeasible' ? 'infeasible' : '✗'}`);
    return { ok: allOk, msg: `${nm}: ` + parts.join(' · ') };
  }
  return { ok: allOk, msg: '' };
}
