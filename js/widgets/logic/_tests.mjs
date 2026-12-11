// Node tests for the logic package's DOM-free engine. Run: node js/widgets/logic/_tests.mjs
// Asserts the worked examples of Ammann & Offutt, Ch. 3 (1st ed.).
import { parse, show, fold, subst } from './expr.js';
import { makeModel, check, determination, witnesses, requirements, minimalSet } from './criteria.js';
import { fnOf, minimalDnf, dnfText, primeImplicants, minimalCovers } from './boolfn.js';
import {
  parseDnf, negationDnf, dnfCheck, uniqueTruePoints, nearFalsePoints, minimality, generateFaults,
  FAULT_EDGES, FAULT_CLASSES, minimalDnfOf, dnfFn, pointText, dnfMinimalSet, primesOf,
} from './dnf.js';
import { tritype, thermostat, reachableRows, memorySeat } from './programs.js';
import widgets from './index.js';

let pass = 0; let fail = 0;
function ok(cond, msg) { if (cond) pass++; else { fail++; console.log('FAIL:', msg); } }
function eq(a, b, msg) { const A = JSON.stringify(a); const B = JSON.stringify(b); ok(A === B, `${msg}\n   got ${A}\n  want ${B}`); }
const P = (s) => s.split('').map((c) => c === 'T'); // 'TTF' → [true,true,false]
const pt = (s) => s.split('').reduce((m, c) => (m << 1) | (c === 'T' ? 1 : 0), 0); // point → minterm
const rowOf = (s) => s.split('').reduce((m, c) => (m << 1) | (c === 'T' ? 0 : 1), 0) + 1; // point → book row
void P;

// ---------------------------------------------------------------- §3.1 parsing
{
  const p = parse('((a > b) || C) && p(x)');
  eq(p.clauses, ['a > b', 'C', 'p(x)'], 'clauses of ((a > b) ∨ C) ∧ p(x)');
  eq(parse('(x < y && done) || list.contains(str)').clauses, ['x < y', 'done', 'list.contains(str)'], 'relational + call clauses');
  eq(parse('while_ok && a[i] != 0').clauses, ['while_ok', 'a[i] != 0'], '!= is relational, not negation');
  eq(parse('(S1 + S2) <= S3 || !done').clauses, ['(S1 + S2) <= S3', 'done'], 'parenthesised arithmetic inside a clause');
  eq(parse('a == b && a == b').clauses, ['a == b'], 'repeated clause is one clause');
  eq(show(parse('a and (b or c)').ast, ['a', 'b', 'c']), 'a ∧ (b ∨ c)', 'word operators + printing');
  eq(show(parse('a -> b -> c').ast, ['a', 'b', 'c']), 'a → b → c', 'implication right-assoc');
  eq(show(parse('(a -> b) -> c').ast, ['a', 'b', 'c']), '(a → b) → c', 'implication parens kept');
  let threw = false; try { parse('a b'); } catch { threw = true; } ok(threw, 'missing operator detected');
  threw = false; try { parse('(a || b'); } catch { threw = true; } ok(threw, 'unmatched paren detected');
  // precedence: ¬ > ∧ > ∨ > → > ⊕ > ↔
  const m = makeModel('a || b && c');
  eq(m.rows.map((r) => r.p), [true, true, true, true, true, false, false, false], 'and binds tighter than or');
  const e = makeModel('a <-> b ^ c'); // a ↔ (b ⊕ c)
  ok(e.p(1) === false && e.p(2) === true, 'xor binds tighter than equivalence');
}

// ---------------------------------------------------------------- §3.2 PC / CC / CoC
{
  const m = makeModel('a || b');
  eq(m.rows.map((r) => r.p), [true, true, true, false], 'a ∨ b truth table');
  ok(check(m, 'CC', [2, 3]).satisfied && !check(m, 'PC', [2, 3]).satisfied, 'T23 = {2,3}: CC but not PC');
  ok(check(m, 'PC', [2, 4]).satisfied && !check(m, 'CC', [2, 4]).satisfied, 'T24 = {2,4}: PC but not CC');
  ok(check(m, 'PC', [1, 4]).satisfied && check(m, 'CC', [1, 4]).satisfied && !check(m, 'GACC', [1, 4]).satisfied, 'T14 = {TT,FF}: PC and CC but tests neither clause');
  const c = makeModel('(a || b) && c');
  eq(c.rows.map((r) => (r.p ? 'T' : 'F')).join(''), 'TFTFTFFF', '(a ∨ b) ∧ c truth table (CoC table)');
  eq(requirements(c, 'CoC').length, 8, 'CoC: 2^3 requirements');
}

// ---------------------------------------------------------------- determination & ACC
{
  const m = makeModel('a || b');
  ok(m.det(rowOf('TF'), 0) && !m.det(rowOf('TT'), 0), 'a determines a ∨ b iff b false');
  const set = minimalSet(m, 'RACC');
  eq(set.length, 3, 'ACC on a ∨ b needs n+1 = 3 tests');
  eq(set, [2, 3, 4], 'ACC on a ∨ b: {TF, FT, FF}');
  // GACC does not subsume PC: a ↔ b with {TT, FF}
  const e = makeModel('a <-> b');
  ok(check(e, 'GACC', [1, 4]).satisfied && !check(e, 'PC', [1, 4]).satisfied, 'a ↔ b: {TT,FF} satisfies GACC but not PC');
  ok(!check(e, 'CACC', [1, 4]).satisfied, 'a ↔ b: {TT,FF} does not satisfy CACC');
  const and = makeModel('a && b');
  ok(check(and, 'CACC', [1, 2, 3]).satisfied, 'a ∧ b: CACC {TT, TF, FT}');
  // a ∧ (b ∨ c): CACC pairs for a = {1,2,3}×{5,6,7}; RACC pairs (1,5),(2,6),(3,7)
  const a = makeModel('a && (b || c)');
  const caccA = requirements(a, 'CACC').find((t) => t.clause === 0);
  eq(witnesses(a, caccA).length, 9, 'a ∧ (b ∨ c): nine CACC pairs for a');
  const raccA = requirements(a, 'RACC').find((t) => t.clause === 0);
  eq(witnesses(a, raccA), [[1, 5], [2, 6], [3, 7]], 'a ∧ (b ∨ c): RACC pairs for a');
}

// ---------------------------------------------------------------- valve example: RACC infeasible, CACC feasible
{
  const v = makeModel('a && (b || c)', { constraint: '(a <-> !b) && !(b && c)' });
  eq(v.feasibleRows, [3, 4, 6], 'valve constraints leave rows 3, 4, 6');
  const r = check(v, 'RACC', v.feasibleRows);
  ok(r.trs.find((t) => t.clause === 0).status === 'infeasible', 'valve: RACC infeasible for a');
  const c = check(v, 'CACC', v.feasibleRows);
  ok(c.trs.find((t) => t.clause === 0).status === 'met', 'valve: CACC feasible for a (rows 3 & 6)');
}

// ---------------------------------------------------------------- §3.2.4 xor method
{
  const d = (src, j) => determination(makeModel(src), j).text;
  eq(d('a || b', 0), '¬b', 'p_a for a ∨ b = ¬b');
  eq(d('a && b', 0), 'b', 'p_a for a ∧ b = b');
  eq(d('a <-> b', 0), 'true', 'p_a for a ↔ b = true');
  ok(determination(makeModel('a <-> b'), 0).always, 'a ↔ b: ICC infeasible for a');
  eq(d('a && b || a && !b', 1), 'false', 'p_b for ab ∨ a¬b = false (b redundant)');
  eq(d('a && (b || c)', 0), 'b ∨ c', 'p_a for a ∧ (b ∨ c)');
  eq(d('a && (b || c)', 1), 'a ∧ ¬c', 'p_b for a ∧ (b ∨ c)');
  eq(d('a && (b || c)', 2), 'a ∧ ¬b', 'p_c for a ∧ (b ∨ c)');
  eq(d('(a || b) && c', 0), '¬b ∧ c', 'p_a for (a ∨ b) ∧ c');
  eq(d('(a || b) && c', 1), '¬a ∧ c', 'p_b for (a ∨ b) ∧ c');
  eq(d('(a || b) && c', 2), 'a ∨ b', 'p_c for (a ∨ b) ∧ c');
  const steps = determination(makeModel('a || b'), 0).steps;
  eq([steps.pTrue, steps.pTrueFolded, steps.pFalse, steps.pFalseFolded], ['true ∨ b', 'true', 'false ∨ b', 'b'], 'xor derivation steps for a ∨ b');
  eq(show(fold(subst(parse('a <-> b').ast, 0, false)), ['a', 'b']), '¬b', 'fold: false ↔ b = ¬b');
  eq(determination(makeModel('(a && c) || (b && !c)', { clauses: ['a', 'b', 'c'] }), 2).text, '(a ∧ ¬b) ∨ (¬a ∧ b)', 'f_c of ac + b¬c is a ⊕ b');
}

// ---------------------------------------------------------------- §3.2.5 finding satisfying values for (a ∨ b) ∧ c
{
  const m = makeModel('(a || b) && c');
  const pairs = (crit, j) => witnesses(m, requirements(m, crit).find((t) => t.clause === j));
  // GACC requirements are separate single rows; build pairs from them
  const g = requirements(m, 'GACC');
  const gp = (j) => { const T = witnesses(m, g.find((t) => t.id === `${j}T`)).map((x) => x[0]); const F = witnesses(m, g.find((t) => t.id === `${j}F`)).map((x) => x[0]); return T.flatMap((x) => F.map((y) => [x, y])); };
  eq(gp(0), [[3, 7]], 'GACC for a: only (3,7)');
  eq(gp(1), [[5, 7]], 'GACC for b: only (5,7)');
  eq(gp(2), [[1, 2], [1, 4], [1, 6], [3, 2], [3, 4], [3, 6], [5, 2], [5, 4], [5, 6]], 'GACC for c: nine pairs');
  eq(pairs('CACC', 2).length, 9, 'CACC = GACC for c here');
  eq(pairs('RACC', 2), [[1, 2], [3, 4], [5, 6]], 'RACC for c: (1,2),(3,4),(5,6)');
  eq(minimalSet(m, 'GACC').length, 4, 'GACC for (a ∨ b) ∧ c needs four tests');
  // "rows 2, 3 and 6 eliminated": RACC for c infeasible, CACC still feasible
  const m2 = makeModel('(a || b) && c', { infeasible: [2, 3, 6] });
  const r = check(m2, 'RACC', m2.feasibleRows); const c = check(m2, 'CACC', m2.feasibleRows);
  ok(r.trs.find((t) => t.clause === 2).status === 'infeasible' && c.trs.find((t) => t.clause === 2).status === 'met', 'rows 2,3,6 removed: RACC infeasible for c, CACC feasible');
}

// ---------------------------------------------------------------- §3.3.1 predicate transformation
{
  const m = makeModel('(a && b) || c');
  ok(check(m, 'CACC', [2, 3, 4, 6]).satisfied, '(a ∧ b) ∨ c: CACC with rows {2,3,4,6}');
  ok(!check(m, 'CACC', [1, 3, 4, 5, 8]).satisfied, 'branch coverage of the nested version need not give CACC');
}

// ---------------------------------------------------------------- ICC
{
  const m = makeModel('a || b');
  const r = check(m, 'GICC', [1, 2, 3, 4]);
  ok(r.trs.filter((t) => t.clause === 0 && t.status === 'infeasible').length === 2, 'a ∨ b: GICC for a with p = F is infeasible');
  const e = makeModel('a <-> b');
  ok(check(e, 'GICC', [1, 2, 3, 4]).trs.every((t) => t.status === 'infeasible'), 'a ↔ b: every ICC TR infeasible');
  const x = makeModel('a && (b || c)');
  ok(check(x, 'RICC', [1, 2, 3, 4, 5, 6, 7, 8]).satisfied, 'a ∧ (b ∨ c): RICC with all rows (feasible ones)');
}

// ---------------------------------------------------------------- §3.6 DNF
{
  const f = parseDnf("ab + bc'");
  const nf = negationDnf(f);
  const lt = (d) => d.terms.map((t) => t.map((l) => (l.pos ? '' : '¬') + d.vars[l.j]).join('')).join(' + ');
  eq(lt(nf), '¬b + ¬ac', 'negation of ab + b¬c is ¬b + ¬ac');
  ok(dnfCheck(f, 'IC', [pt('TTF'), pt('FFT')], nf).satisfied, 'IC: T1 = {TTF, FFT}');
  ok(dnfCheck(f, 'UTPC', ['TTT', 'FTF', 'FFF', 'FTT'].map(pt), nf).satisfied, 'UTPC: T2 = {TTT, FTF, FFF, FTT}');
  eq(uniqueTruePoints(nf, 0).map((m) => pointText(m, 3)), ['FFF', 'TFF', 'TFT'], 'UTPs of ¬b in f̄: FFF, TFF, TFT');
  eq(uniqueTruePoints(f, 0).map((m) => pointText(m, 3)), ['TTT'], 'UTP of ab: TTT only');
  ok(!dnfCheck(f, 'UTPC', [pt('TTF'), pt('FFT')], nf).satisfied, 'IC set is not UTPC');

  // prime / redundant implicants
  const np = minimality(parseDnf("abc + abc' + bc'"));
  eq(np.nonPrime, [0, 1], 'abc and ab¬c are not prime');
  const red = minimality(parseDnf("ab + ac + bc'"));
  ok(red.nonPrime.length === 0 && red.redundant.join() === '0', 'ab + ac + b¬c: all prime, ab redundant');

  // UTPC does not subsume GACC: f = ac + b¬c
  const g = parseDnf("ac + bc'");
  const ng = negationDnf(g);
  eq(lt(ng), '¬ac + ¬b¬c', 'negation of ac + b¬c');
  const T3 = ['TTT', 'TTF', 'FFT', 'FFF'].map(pt);
  ok(dnfCheck(g, 'UTPC', T3, ng).satisfied, 'T3 satisfies UTPC');
  const gm = makeModel('(a && c) || (b && !c)', { clauses: ['a', 'b', 'c'] });
  ok(!check(gm, 'GACC', ['TTT', 'TTF', 'FFT', 'FFF'].map(rowOf)).satisfied, 'T3 does not satisfy GACC (c never determines f)');

  // near false points for ab + cd
  const h = parseDnf('ab + cd');
  eq(nearFalsePoints(h, 0, 0).map((m) => pointText(m, 4)).sort(), ['FTFF', 'FTFT', 'FTTF'], 'NFPs for a in ab (book: FTFF, FTFT, FTTF)');
  eq(nearFalsePoints(h, 0, 1).map((m) => pointText(m, 4)).sort(), ['TFFF', 'TFFT', 'TFTF'], 'NFPs for b in ab');
  ok(dnfCheck(h, 'CUTPNFP', ['TTFF', 'FFTT', 'FTFF', 'TFFF', 'FFFT', 'FFTF'].map(pt)).satisfied, 'CUTPNFP set for ab + cd');
  // unique true points of ab + cd: all true points but TTTT
  const allTrue = []; const hf = dnfFn(h); for (let m = 0; m < 16; m++) if (hf[m]) allTrue.push(m);
  const utps = new Set([...uniqueTruePoints(h, 0), ...uniqueTruePoints(h, 1)]);
  eq(allTrue.filter((m) => !utps.has(m)).map((m) => pointText(m, 4)), ['TTTT'], 'ab + cd: every true point except TTTT is unique');
  eq(dnfMinimalSet(h, 'CUTPNFP').length, 5, 'CUTPNFP for ab + cd: 5 tests suffice (book shows a valid 6)');
  ok(dnfCheck(h, 'CUTPNFP', ['TTFT', 'FTFT', 'FTTT', 'TFFT', 'FTTF'].map(pt)).satisfied, 'a 5-test CUTPNFP set for ab + cd');
}

// ---------------------------------------------------------------- Karnaugh / QM
{
  // f = b¬c + ab + ac + ¬bc  (book 3-clause K-map example)
  const f = fnOf(parse('(b && !c) || (a && b) || (a && c) || (!b && c)', { clauses: ['a', 'b', 'c'] }).ast, 3);
  const on = []; for (let m = 0; m < 8; m++) if (f[m]) on.push(m);
  const names = ['a', 'b', 'c'];
  eq(primeImplicants(on, 3).map((t) => dnfText([t], names, 3, 'dnf')).sort(), ['ab', 'ac', 'b¬c', '¬bc'].sort(), 'four prime implicants');
  const covers = minimalCovers(on, 3).map((c) => c.map((t) => dnfText([t], names, 3, 'dnf')).sort().join(' + ')).sort();
  eq(covers, ['ab + b¬c + ¬bc', 'ac + b¬c + ¬bc'], 'two minimal DNFs');
  eq(dnfText(minimalDnf(f.map((v) => 1 - v), 3), names, 3, 'dnf'), '¬b¬c + ¬abc', 'negation ¬b¬c + ¬abc');
  // ab + cd from its expanded form
  const g = fnOf(parse('a&&b&&!c&&!d || a&&b&&!c&&d || a&&b&&c&&d || a&&b&&c&&!d || !a&&!b&&c&&d || !a&&b&&c&&d || a&&!b&&c&&d').ast, 4);
  eq(dnfText(minimalDnf(g, 4), ['a', 'b', 'c', 'd'], 4, 'dnf'), 'ab + cd', 'K-map simplification to ab + cd');
  eq(primesOf(parseDnf('ab + cd')).length, 2, 'ab + cd has two prime implicants');
}

// ---------------------------------------------------------------- fault classes (Table 3.8 examples)
{
  const d = parseDnf('ab + c');
  const F = generateFaults(d);
  const txt = (cls) => F.filter((x) => x.cls === cls).map((x) => x.desc);
  ok(txt('TOF').includes('omit term c'), 'TOF: ab + c → ab');
  ok(txt('ORF+').length === 1 && txt('ORF*').length === 1, 'one ORF+ (abc) and one ORF* (a + b + c)');
  ok(F.find((x) => x.cls === 'ENF').diff.length === 8, 'ENF: every test detects it');
  ok(txt('LOF').some((s) => s.startsWith('omit b')), 'LOF: ab + c → a + c');
  // detection guarantees: UTPC detects every TOF, CUTPNFP every LOF (when the sets exist)
  for (const src of ['ab + cd', "ab + bc'", "ac + bc'", "ab + a'c + bcd", "a'b + bc' + ac"]) {
    const dd = parseDnf(src); const ft = generateFaults(dd);
    const u = dnfMinimalSet(dd, 'UTPC'); const c = dnfMinimalSet(dd, 'CUTPNFP');
    const det = (pts, cls) => ft.filter((x) => x.cls === cls && !x.equivalent).every((x) => x.diff.some((m) => pts.includes(m)));
    ok(det(u, 'TOF') && det(u, 'LNF') && det(u, 'TNF') && det(u, 'ORF+'), `UTPC detects TOF/LNF/TNF/ORF+ for ${src}`);
    ok(det(c, 'LOF') && det(c, 'LNF') && det(c, 'ORF*') && det(c, 'TNF'), `CUTPNFP detects LOF/LNF/ORF*/TNF for ${src}`);
  }
}

// ---------------------------------------------------------------- detection hierarchy edges (brute force)
{
  const classes = FAULT_CLASSES.map((c) => c.id);
  let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  let tried = 0; const broken = new Set();
  for (let it = 0; it < 220; it++) {
    const n = it % 4 === 0 ? 4 : 3;
    const f = new Uint8Array(1 << n); for (let m = 0; m < f.length; m++) f[m] = rnd() < 0.45 ? 1 : 0;
    if (f.every((v) => v) || f.every((v) => !v)) continue;
    const d = minimalDnfOf(f, n, 'abcd'.slice(0, n).split(''));
    if (d.terms.some((t) => t.length === n)) continue; // degenerate: a term with every clause admits no LIF/LRF
    const faults = generateFaults(d);
    if (faults.some((x) => x.cls === 'LIF' && x.equivalent)) continue; // LIF→LRF needs every inserted literal to matter
    const masks = {}; for (const c of classes) masks[c] = [];
    for (const x of faults) if (!x.equivalent) masks[x.cls].push(x.diff.reduce((s, m) => s | (1 << m), 0));
    tried++;
    for (let T = 0; T < 1 << (1 << n); T++) {
      for (const [X, Y] of FAULT_EDGES) {
        if (!masks[X].length || !masks[Y].length) continue;
        if (masks[X].every((k) => k & T) && !masks[Y].every((k) => k & T)) broken.add(`${X}→${Y}`);
      }
    }
  }
  ok(tried > 30, `enough non-degenerate predicates tried (${tried})`);
  eq([...broken], [], 'every drawn detection edge holds');
}

// ---------------------------------------------------------------- programs: TriTyp (Tables 3.3 & 3.5)
{
  const out = (a, b, c) => tritype.run({ s1: a, s2: b, s3: c }).output;
  eq([out(0, 0, 0), out(1, 1, 1), out(1, 2, 3), out(2, 3, 4), out(2, 2, 3), out(2, 2, 4), out(2, 3, 2), out(3, 2, 2)], [4, 3, 4, 1, 2, 4, 2, 2], 'expected outputs from the book tables');
  eq([out(2, 3, 6), out(2, 3, 4), out(6, 2, 3), out(2, 6, 3), out(2, 2, 5), out(2, 5, 2), out(5, 2, 2)], [4, 1, 4, 4, 4, 4, 4], 'CACC table outputs');
  // triOut can never be 4 or 5 after the three equality checks
  const seen = new Set();
  for (const inp of tritype.domain()) { const t = tritype.run(inp).trace.find((x) => x.id === 'P5'); if (t) seen.add(t.locals.triOut); }
  eq([...seen].sort(), [0, 1, 2, 3, 6], 'triOut ∈ {0,1,2,3,6} at P5');
  const reach = reachableRows(tritype);
  // P6 (book p59): all three clauses true is impossible once P6 is reached
  ok(!reach.P6.has(1), 'P6: all clauses true unreachable');
  ok([4, 6, 7, 8].every((r) => reach.P6.has(r)), 'P6: CACC rows reachable');
  // P8: triOut == 1 with s1 + s2 <= s3 is reachable (2,2,4)
  ok(reach.P8.has(2) && reach.P8.has(1) && reach.P8.has(3), 'P8 rows for CACC reachable');
  // short circuit: (1,1,1) → P1 evaluates all three clauses; (0,1,1) evaluates only the first
  ok(tritype.run({ s1: 0, s2: 1, s3: 1 }).trace[0].evaluated.size === 1, 'short-circuit: only first clause evaluated');
  // thermostat
  const th = (o) => thermostat.run({ temp: 17, target: 21, boost: false, boostTarget: 25, now: 30, lastStop: 20, sensorOk: true, ...o }).output;
  ok(th({}) === true && th({ sensorOk: false }) === false && th({ lastStop: 28 }) === false, 'thermostat basics');
  ok(th({ temp: 20, boost: true }) === true, 'thermostat boost path');
}

// ---------------------------------------------------------------- memory seat FSM
{
  const ms = memorySeat;
  eq(ms.transitions.length, 24, 'Table 3.7 has 24 transitions');
  const t34 = ms.transitions.find((t) => t.id === '3-4');
  const inp = ms.inputFor(t34, [false, true, true]); // Reset false, Button1 true, ignition on; gear park by default
  const s = ms.step(3, inp);
  eq(s.next, 1, 'false case of 3→4 coincidentally fires 3→1 when gear = park');
  const amb = ms.step(3, ms.inputFor(t34, [true, true, true]));
  ok(amb.ambiguous, 'Reset+Button1 in Park: two transitions enabled (model ambiguity)');
}

// ---------------------------------------------------------------- transformation trees
{
  const { buildTree } = await import('./transform.js');
  const m = makeModel('(a && b) || c');
  const count = (t) => (t.leaf ? 0 : 1 + count(t.T) + count(t.F));
  eq(count(buildTree(m, 'simplified')), 4, 'tidy rewrite of (a ∧ b) ∨ c has four single-clause ifs');
  eq(count(buildTree(m, 'expanded')), 7, 'fully expanded rewrite has seven ifs');
}

// ---------------------------------------------------------------- review-fix round (2026-12)
{
  const { bestEffortNotes } = await import('./criteria.js');
  // F-lg-02: a ∨ b — GICC met by {TT, TF, FT} yet PC not; the lab must say so
  const m = makeModel('a || b');
  const s = [rowOf('TT'), rowOf('TF'), rowOf('FT')];
  ok(check(m, 'GICC', s).satisfied && !check(m, 'PC', s).satisfied, 'a ∨ b: GICC without PC');
  const notes = bestEffortNotes(m, 'GICC', s);
  ok(notes.length === 1 && /p = false/.test(notes[0]), 'best-effort note asks for a p = false row');
  eq(bestEffortNotes(m, 'GICC', [...s, rowOf('FF')]), [], 'no note once PC holds');
  eq(bestEffortNotes(makeModel('a && b'), 'RICC', [rowOf('TF'), rowOf('FF'), rowOf('FT')]).length, 1, 'a ∧ b: RICC note');
  // RACC infeasible, CACC feasible (valve) → note for a
  const v = makeModel('a && (b || c)', { constraint: '(a <-> !b) && !(b && c)' });
  const vn = bestEffortNotes(v, 'RACC', [3, 6]);
  ok(vn.length === 1 && /RACC is infeasible for a/.test(vn[0]) && /rows 3 & 6/.test(vn[0]), 'valve: RACC → CACC best-effort note');
  eq(bestEffortNotes(makeModel('a && (b || c)'), 'RACC', []), [], 'no RACC note without infeasibility');
  // F-lg-09: clause order option
  const o = makeModel('(a && c) || (b && !c)', { clauses: ['a', 'b', 'c'] });
  eq(o.names, ['a', 'b', 'c'], 'clauses option fixes the column order');
  const T3 = ['TTT', 'TTF', 'FFT', 'FFF'].map(rowOf);
  eq(T3, [1, 2, 7, 8], 'T3 in book order = rows 1, 2, 7, 8');
  ok(check(o, 'GACC', T3).trs.filter((t) => t.clause === 2).every((t) => t.status === 'unmet'), 'T3: c never determines p (UTPC does not give GACC)');
  // F-lg-13: FSM predict mode data
  const { fsmRows } = await import('./fsm.js');
  const fr = fsmRows('3-4', 'CACC', true);
  ok(fr.rows.some((r) => !r.p && r.next === 1 && r.surprising), '3→4 with Reset false in Park fires 3→1 (surprising row)');
  ok(fr.rows.some((r) => r.ambiguous), '3→4 all-true in Park is ambiguous (3→1 also enabled)');
  ok(fsmRows('3-4', 'CACC', false).rows.every((r) => !r.ambiguous), 'gear in Drive: no ambiguity');
  // F-lg-15 / F-lg-19 numbers used in the lessons
  const mm = makeModel('a && (b || c)');
  ok(requirements(mm, 'CACC')[0].test(2, 7) && !requirements(mm, 'RACC')[0].test(2, 7), 'rows 2 & 7: masking (CACC) yes, unique-cause (RACC) no');
  const q = makeModel('(a || b) && (c || d)');
  eq([minimalSet(q, 'CACC').length, minimalSet(q, 'RACC').length], [4, 5], '(a ∨ b) ∧ (c ∨ d): CACC 4 < n + 1, RACC 5');
  // F-lg-01: CUTPNFP catches every LRF on ab' + bc and ab + cd; UTPC misses some on ab' + bc
  const { detectionByClass } = await import('./dnf.js');
  for (const src of ["ab' + bc", 'ab + cd']) {
    const d = parseDnf(src); const fl = generateFaults(d);
    const r = detectionByClass(fl, dnfMinimalSet(d, 'CUTPNFP'));
    ok(r.LRF.detected === r.LRF.total && r.LOF.detected === r.LOF.total, `${src}: CUTPNFP catches every LRF and LOF`);
  }
  { const d = parseDnf("ab' + bc"); const r = detectionByClass(generateFaults(d), dnfMinimalSet(d, 'UTPC')); ok(r.LRF.detected < r.LRF.total, "ab' + bc: a smallest UTPC set misses an LRF"); }
}

// ---------------------------------------------------------------- widgets registry sanity
{
  ok(Array.isArray(widgets) && widgets.length >= 6, 'widgets exported');
  ok(widgets.every((w) => w.type.startsWith('lg-') && typeof w.mount === 'function' && w.demo), 'widget shape');
}

console.log(`\nlogic _tests: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
