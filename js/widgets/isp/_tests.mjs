// Node checks for the isp package's pure logic:  node js/widgets/isp/_tests.mjs
import assert from 'node:assert/strict';
import {
  normalizeModel, generate, formula, satisfies, requirementCount, pairCounts, baseChoice, greedyTWise, allCombinations,
  normalizeFault, faultHits, faultCatch, normalizeTests, goalStatus,
} from './combinatorics.js';
import { PRESETS } from './presets.js';
import { numericSamples, classify, numBlockHas, compilePredicate } from './partition.js';
import { buildFaults, killers, normalizeSpec, boundaryPoints } from './boundary.js';
import { IDM_EXAMPLES, bugMatrix } from './idmExamples.js';
import widgets from './index.js';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok', n, '-', name); };
const key = (model, tests) => tests.map((t) => t.map((b, c) => model.chars[c].blocks[b].label).join(','));

const abc = normalizeModel(PRESETS.abc);
const tri = normalizeModel(PRESETS.triangle);

test('ACoC = product of block counts (book: 12 for [A,B]x[1,2,3]x[x,y]; 64 for TriTyp)', () => {
  assert.equal(generate(abc, 'ACoC').tests.length, 12);
  assert.equal(formula(abc, 'ACoC').value, 12);
  assert.equal(generate(tri, 'ACoC').tests.length, 64);
  assert.equal(formula(tri, 'ACoC').value, 64);
});

test('ECC = max Bi; reproduces the book example (A,1,x),(B,2,y),(A,3,x)', () => {
  const r = generate(abc, 'ECC');
  assert.deepEqual(key(abc, r.tests), ['A,1,x', 'B,2,y', 'A,3,x']);
  assert.equal(formula(abc, 'ECC').value, 3);
  const t = generate(tri, 'ECC');
  assert.equal(t.tests.length, 4);
  assert.ok(satisfies(tri, t.tests, 'ECC').ok);
});

test('PWC covers every pair; 16 required pairs for abc; 6 tests reachable (two largest: 3x2)', () => {
  assert.equal(requirementCount(abc, 'PWC'), 16);
  const r = generate(abc, 'PWC');
  assert.ok(satisfies(abc, r.tests, 'PWC').ok);
  assert.equal(formula(abc, 'PWC').value, 6);
  assert.ok(r.tests.length >= 6 && r.tests.length <= 8, `abc PWC size ${r.tests.length}`);
  console.log('   abc PWC greedy size:', r.tests.length);
});

test('PWC on TriTyp (4x4x4): lower bound 16, greedy covers all 48 pairs', () => {
  assert.equal(requirementCount(tri, 'PWC'), 48);
  const r = generate(tri, 'PWC');
  assert.ok(satisfies(tri, r.tests, 'PWC').ok);
  assert.equal(formula(tri, 'PWC').value, 16);
  assert.ok(r.tests.length >= 16 && r.tests.length <= 20, `tri PWC size ${r.tests.length}`);
  console.log('   TriTyp PWC greedy size:', r.tests.length);
});

test('TWC with t = Q is All Combinations', () => {
  const r = generate(tri, 'TWC', 3);
  assert.equal(r.tests.length, 64);
  assert.ok(satisfies(tri, r.tests, 'ACoC').ok);
});

test('BCC = 1 + Σ(Bi − 1); book TriTyp base (2,2,2) gives 10 tests and the listed variations', () => {
  const r = generate(tri, 'BCC');
  assert.equal(r.tests.length, 10);
  assert.equal(formula(tri, 'BCC').value, 10);
  const vals = r.tests.map((t) => t.map((b, c) => tri.chars[c].blocks[b].value).join(','));
  const book = ['2,2,2', '2,2,1', '2,2,0', '2,2,-1', '2,1,2', '2,0,2', '2,-1,2', '1,2,2', '0,2,2', '-1,2,2'];
  assert.deepEqual(vals.slice().sort(), book.slice().sort());
  const r2 = generate(abc, 'BCC');
  assert.deepEqual(key(abc, r2.tests).sort(), ['A,1,x', 'B,1,x', 'A,2,x', 'A,3,x', 'A,1,y'].sort());
});

test('MBCC: book TriTyp, two base choices for side 1 → formula 18, 2 duplicates, 16 distinct tests', () => {
  const m = normalizeModel(PRESETS['triangle-mbcc']);
  const f = formula(m, 'MBCC');
  assert.equal(f.value, 18);
  const r = baseChoice(m, true);
  assert.equal(r.M, 2);
  assert.equal(r.duplicates, 2);
  assert.equal(r.tests.length, 16);
  const vals = r.tests.map((t) => t.map((b, c) => m.chars[c].blocks[b].value).join(','));
  assert.ok(vals.includes('2,2,2') && vals.includes('1,2,2'));
});

test('Subsumption: ACoC set satisfies all; PWC set satisfies ECC; BCC set satisfies ECC; MBCC set satisfies BCC', () => {
  for (const model of [abc, tri]) {
    const ac = generate(model, 'ACoC').tests;
    for (const c of ['ECC', 'PWC', 'BCC', 'MBCC']) assert.ok(satisfies(model, ac, c).ok, c);
    assert.ok(satisfies(model, generate(model, 'PWC').tests, 'ECC').ok);
    assert.ok(satisfies(model, generate(model, 'BCC').tests, 'ECC').ok);
    assert.ok(satisfies(model, generate(model, 'MBCC').tests, 'BCC').ok);
    assert.ok(satisfies(model, generate(model, 'TWC', 3).tests, 'PWC').ok);
  }
  // incomparability on TriTyp: BCC set misses pairs, PWC set (16 tests) is not the BCC set
  assert.equal(satisfies(tri, generate(tri, 'BCC').tests, 'PWC').ok, false);
  assert.equal(satisfies(tri, generate(tri, 'PWC').tests, 'BCC').ok, false);
});

test('Constraints: infeasible pairs dropped (search preset, completed with an "empty" block: 15 combinations, 11 feasible)', () => {
  const m = normalizeModel(PRESETS.search);
  const ac = generate(m, 'ACoC');
  assert.equal(ac.tests.length, 15 - 4);
  assert.equal(ac.infeasibleCount, 4);
  const pw = generate(m, 'PWC');
  assert.equal(pw.required, 11);
  assert.equal(pw.tests.length, 11);
  assert.ok(satisfies(m, pw.tests, 'PWC').ok);
});

test('Constraints: BCC repairs the base choice ("< 0" forces "invalid")', () => {
  const m = normalizeModel(PRESETS['triangle-geo']);
  const r = generate(m, 'BCC');
  const k = key(m, r.tests);
  assert.ok(k.includes('invalid,= 0') && k.includes('invalid,< 0'));
  assert.ok(!k.includes('scalene,= 0'));
  // base (scalene,>0) + 3 geo variations + 2 sign variations repaired to invalid
  assert.equal(r.tests.length, 6);
  assert.ok(r.notes.some((x) => x.kind === 'warn'));
});

test('Constraints: requires reduces to forbidden pairs, PWC respects them', () => {
  const m = normalizeModel(PRESETS['triangle-geo']);
  const r = generate(m, 'PWC');
  const k = key(m, r.tests);
  for (const t of k) assert.ok(!(/,= 0$|,< 0$/.test(t)) || t.startsWith('invalid'), t);
  assert.ok(satisfies(m, r.tests, 'PWC').ok);
});

test('Web preset: PWC far smaller than ACoC', () => {
  const m = normalizeModel(PRESETS.web);
  const ac = allCombinations(m);
  assert.equal(ac.total, 324);
  const pw = greedyTWise(m, 2);
  assert.equal(pw.uncovered.length, 0);
  assert.ok(pw.tests.length <= 20, `web PWC ${pw.tests.length}`);
  console.log('   web PWC greedy size:', pw.tests.length, 'vs ACoC feasible', ac.tests.length);
  const pc = pairCounts(m, pw.tests);
  assert.ok(pc.size > 0);
});

test('Partition check: integer vs real domain for {>1, =1, =0, <0}', () => {
  const blocks = [{ op: '>', a: 1 }, { op: '==', a: 1 }, { op: '==', a: 0 }, { op: '<', a: 0 }];
  const ints = classify(numericSamples(-3, 4, false), 4, (i, p) => numBlockHas(blocks[i], p.x));
  assert.ok(ints.complete && ints.disjoint);
  const reals = classify(numericSamples(-3, 4, true), 4, (i, p) => numBlockHas(blocks[i], p.x));
  assert.equal(reals.complete, false);
  assert.deepEqual(reals.gaps.map((g) => g.point.x), [0.5]);
});

test('Partition check: sorted asc/desc/arbitrary overlap on short lists', () => {
  const asc = compilePredicate('v.every((x,i)=>i===0||v[i-1]<=x)');
  const desc = compilePredicate('v.every((x,i)=>i===0||v[i-1]>=x)');
  const arb = compilePredicate('true');
  const preds = [asc, desc, arb];
  const r = classify([[], [7], [1, 2], [3, 1, 2]].map((v) => ({ v })), 3, (i, p) => preds[i](p.v));
  assert.equal(r.disjoint, false);
  assert.equal(r.overlaps.length, 3); // [], [7] in all three; [1,2] in asc + arbitrary
});

test('Boundary faults for x >= 50: {49,50,51} kill every non-equivalent fault; {50} does not', () => {
  const spec = normalizeSpec({ op: '>=', k: 50 });
  const { faults, equivalent } = buildFaults(spec, 40, 60);
  assert.equal(faults.length + equivalent.length + faults.reduce((s, f) => s + f.aliases.length, 0), 7);
  assert.equal(faults.length, 6); // ">= 51" behaves exactly like "> 50" and is merged
  assert.equal(equivalent.length, 0);
  assert.ok(faults.every((f) => killers(spec, f, [49, 50, 51]).length > 0));
  assert.ok(faults.some((f) => killers(spec, f, [50]).length === 0));
  assert.ok(faults.some((f) => killers(spec, f, [20, 80]).length === 0));
  assert.deepEqual(boundaryPoints(spec), [49, 50, 51]);
});

test('Boundary faults for a range 18 <= x < 65: boundary points catch all', () => {
  const spec = normalizeSpec([{ op: '>=', k: 18 }, { op: '<', k: 65 }]);
  const { faults } = buildFaults(spec, 0, 100);
  const pts = boundaryPoints(spec);
  assert.ok(faults.every((f) => killers(spec, f, pts).length > 0));
});

test('IDM compare: each IDM catches bugs the other misses; one bug escapes both', () => {
  const m = bugMatrix(IDM_EXAMPLES.indexOf);
  const g = Object.fromEntries(m.map((r) => [r.id, [r.interface, r.functionality]]));
  assert.deepEqual(g.start1, [false, true]);
  assert.deepEqual(g.last, [false, true]);
  assert.deepEqual(g.empty, [true, false]);
  assert.deepEqual(g.nullx, [true, false]);
  assert.deepEqual(g.end, [false, false]);
  const t = Object.fromEntries(bugMatrix(IDM_EXAMPLES.triangle).map((r) => [r.id, [r.interface, r.functionality]]));
  assert.deepEqual(t.noineq, [false, true]);
  assert.deepEqual(t.bc, [true, false]);
  assert.deepEqual(t.eq, [true, true]);
  assert.deepEqual(t.degenerate, [false, false]);
});

test('Widget definitions: prefix, title, demo, mount', () => {
  assert.ok(Array.isArray(widgets) && widgets.length >= 4);
  for (const w of widgets) {
    assert.ok(w.type.startsWith('isp-'));
    assert.equal(typeof w.mount, 'function');
    assert.ok(w.title && w.demo);
  }
});

// ---- review-fix round (F-isp-02): planted interaction faults and build-it-yourself mode
const web = normalizeModel(PRESETS.web);
test('Planted pair fault (Safari + voucher): PWC catches it, the generated ECC and BCC sets miss it', () => {
  const f = normalizeFault(web, { when: [[1, 2], [3, 1]] });
  assert.equal(f.describe, 'Browser = Safari and Payment = voucher');
  const r = Object.fromEntries(faultCatch(web, f, ['ECC', 'PWC', 'BCC', 'ACoC']).map((x) => [x.crit, x.caught]));
  assert.deepEqual(r, { ECC: false, PWC: true, BCC: false, ACoC: true });
});
test('Planted 3-way fault on the base test (Chrome + desktop + card): BCC catches it, the PWC set misses it', () => {
  const f = normalizeFault(web, { when: [[1, 0], [2, 2], [3, 0]] });
  const r = Object.fromEntries(faultCatch(web, f, ['ECC', 'PWC', 'BCC']).map((x) => [x.crit, x.caught]));
  assert.deepEqual(r, { ECC: false, PWC: false, BCC: true });
});
test('abc pair fault (B with 3): PWC set catches, ECC and BCC sets miss', () => {
  const f = normalizeFault(abc, { when: [[0, 1], [1, 2]] });
  const r = Object.fromEntries(faultCatch(abc, f, ['ECC', 'PWC', 'BCC']).map((x) => [x.crit, x.caught]));
  assert.deepEqual(r, { ECC: false, PWC: true, BCC: false });
  assert.ok(faultHits([1, 2, 0], f) && !faultHits([1, 1, 0], f));
});
test('normalizeFault rejects bad configs', () => {
  assert.throws(() => normalizeFault(abc, { when: [] }));
  assert.throws(() => normalizeFault(abc, { when: [[0, 5]] }));
  assert.throws(() => normalizeFault(abc, { when: [[0, 0], [0, 1]] }));
  assert.throws(() => normalizeFault(abc, { when: [[9, 0]] }));
  assert.equal(normalizeFault(abc, null), null);
});
test('Build mode: normalizeTests drops bad and duplicate rows', () => {
  assert.deepEqual(normalizeTests(abc, [[0, 0, 0], [0, 0, 0], [0, 3, 0], [1, 1], 'x', [1, 2, 1]]), [[0, 0, 0], [1, 2, 1]]);
});
test('Build mode goals: a hand-made 6-test PWC set for abc reaches "PWC in 6"; 5 tests cannot', () => {
  const six = [[0, 0, 0], [0, 1, 1], [0, 2, 0], [1, 0, 1], [1, 1, 0], [1, 2, 1]];
  const g = goalStatus(abc, six, { criterion: 'PWC', max: 6 });
  assert.ok(g.ok && g.covered === 16 && g.required === 16);
  assert.ok(!goalStatus(abc, six.slice(0, 5), { criterion: 'PWC', max: 6 }).ok);
  const seven = [...six, [1, 0, 0]];
  const g7 = goalStatus(abc, seven, { criterion: 'PWC', max: 6 });
  assert.ok(g7.satisfied && !g7.within && !g7.ok);
});
test('Build mode goals: the 10 TriTyp BCC tests written by hand satisfy BCC (and ECC), not PWC', () => {
  const own = [[0, 0, 0]];
  for (let i = 0; i < 3; i++) for (let b = 1; b < 4; b++) { const t = [0, 0, 0]; t[i] = b; own.push(t); }
  assert.ok(goalStatus(tri, own, { criterion: 'BCC', max: 10 }).ok);
  assert.ok(satisfies(tri, own, 'ECC').ok && !satisfies(tri, own, 'PWC').ok);
  assert.equal(satisfies(tri, own, 'PWC').covered, 21);
});
test('Build mode: a test that breaks a constraint does not reach the goal', () => {
  const s = normalizeModel(PRESETS.search);
  const all = generate(s, 'ACoC').tests;
  assert.ok(goalStatus(s, all, { criterion: 'PWC' }).ok);
  assert.ok(!goalStatus(s, [...all, [1, 2]], { criterion: 'PWC' }).ok); // (one element, more than 1)
});

console.log(`\nall ${n} isp checks passed`);
