// Node tests for the DOM-free logic of the foundations widgets.
// Run: node js/widgets/foundations/_tests.mjs
import assert from 'node:assert/strict';
import { parse, evaluate, evaluatedVars, format, truthTable, compareExprs, variables, subexpressions } from './logic-core.js';
import { PROGRAMS, analyse, parseValue, OUTCOMES } from './fault-core.js';
import { coverage, subsumed, choose, perm, product, pairCount, baseChoiceCount, cartesian, combinations, reach, pathInfo, fsmRun, parseGrammar, expand, generate, minDepths } from './core.js';
import widgets from './index.js';

let n = 0;
const test = (name, fn) => { fn(); n++; };

// ---------------- logic
test('precedence not > and > or > implies > xor > iff (book order)', () => {
  assert.equal(format(parse('a || b && c')), 'a ∨ b ∧ c');
  assert.equal(format(parse('(a || b) && c')), '(a ∨ b) ∧ c');
  assert.equal(format(parse('!a && b')), '¬a ∧ b');
  assert.equal(format(parse('!(a && b)')), '¬(a ∧ b)');
  assert.equal(format(parse('a -> b -> c')), 'a → b → c'); // right associative
  assert.equal(format(parse('(a -> b) -> c')), '(a → b) → c');
  assert.equal(format(parse('a xor b -> c')), 'a ⊕ b → c'); // -> binds tighter than xor
  assert.equal(format(parse('a and b or not c'), 'code'), 'a && b || !c');
});
test('implication truth table: false only when T -> F', () => {
  const rows = truthTable('p -> q');
  assert.deepEqual(rows.map((r) => [r.env.p, r.env.q, r.value]), [
    [true, true, true], [true, false, false], [false, true, true], [false, false, true]]);
});
test('xor and iff', () => {
  assert.deepEqual(truthTable('a ^ b').map((r) => r.value), [false, true, true, false]);
  assert.deepEqual(truthTable('a <-> b').map((r) => r.value), [true, false, false, true]);
});
test('classic equivalences hold, non-equivalences fail', () => {
  const eq = (a, b) => compareExprs(a, b).equivalent;
  assert.ok(eq('!(a && b)', '!a || !b'));        // De Morgan
  assert.ok(eq('!(a || b)', '!a && !b'));        // De Morgan
  assert.ok(eq('a && (b || c)', 'a && b || a && c')); // distribution
  assert.ok(eq('a || (b && c)', '(a || b) && (a || c)'));
  assert.ok(eq('a || a && b', 'a'));             // absorption
  assert.ok(eq('a && (a || b)', 'a'));
  assert.ok(eq('a -> b', '!a || b'));
  assert.ok(eq('a -> b', '!b -> !a'));           // contrapositive
  assert.ok(!eq('a -> b', 'b -> a'));            // converse is NOT equivalent
  assert.ok(eq('a ^ b', 'a && !b || !a && b'));
  assert.ok(eq('a ^ b', '!(a <-> b)'));
  assert.ok(eq('a <-> b', '(a -> b) && (b -> a)'));
  // book §3.1 example: ((a=b) ∨ C) ∧ p  ==  ((a=b) ∧ p) ∨ (C ∧ p)  (here x stands for a=b)
  assert.ok(eq('(x || C) && p', 'x && p || C && p'));
  assert.ok(!eq('(x || C) && p', '(x && p) || (C || p)'));
});
test('variables in order of appearance; constants; errors', () => {
  assert.deepEqual(variables(parse('b && (a || b) && c')), ['b', 'a', 'c']);
  assert.equal(evaluate(parse('true && !false'), {}), true);
  assert.throws(() => parse('a &&'), /ends too early/);
  assert.throws(() => parse('(a || b'), /Missing/);
  assert.throws(() => parse('a $ b'), /Unexpected character/);
  assert.throws(() => parse(''), /Type an expression/);
  assert.equal(subexpressions(parse('!(a && b) || c')).map((s) => s.text).join(' | '), 'a ∧ b | ¬(a ∧ b)');
});

// ---------------- fault / RIP engine
const out = (p, input) => analyse(p, input).outcome;
test('countZeros = book numZero behaviour', () => {
  const a = analyse('countZeros', { x: [2, 7, 0] });
  assert.equal(a.actual.result.value, 1); assert.equal(a.expected.result.value, 1);
  assert.equal(a.outcome, 'infected-not-propagated');
  // first error state is (x=[2,7,0], count=0, i=1, PC = loop test) — as in the book
  const s = a.actual.steps[a.firstError];
  assert.equal(s.line, 5); assert.equal(s.vars.i, 1); assert.equal(s.vars.count, 0);
  const b = analyse('countZeros', { x: [0, 7, 2] });
  assert.equal(b.actual.result.value, 0); assert.equal(b.expected.result.value, 1);
  assert.equal(b.outcome, 'failure');
  assert.equal(out('countZeros', { x: null }), 'infected-not-propagated'); // both throw NPE
  assert.equal(out('countZeros', { x: [] }), 'infected-not-propagated');
});
test('ticketPrice reaches all four outcomes', () => {
  assert.equal(out('ticketPrice', { age: -3, student: false }), 'not-reached');
  assert.equal(out('ticketPrice', { age: 30, student: false }), 'reached-not-infected');
  assert.equal(out('ticketPrice', { age: 12, student: true }), 'infected-not-propagated');
  assert.equal(out('ticketPrice', { age: 12, student: false }), 'failure');
});
test('maxOf masking', () => {
  assert.equal(out('maxOf', { a: [0, 4] }), 'reached-not-infected');
  assert.equal(out('maxOf', { a: [3, 5] }), 'infected-not-propagated');
  assert.equal(out('maxOf', { a: [-3, -5] }), 'failure');
  assert.equal(out('maxOf', { a: [] }), 'failure');
  assert.equal(out('maxOf', { a: null }), 'infected-not-propagated');
});
test('absDiff omission: PC is part of the state', () => {
  assert.equal(out('absDiff', { a: 7, b: 2 }), 'infected-not-propagated');
  assert.equal(out('absDiff', { a: 2, b: 7 }), 'failure');
  const r = analyse('absDiff', { a: 4, b: 4 });
  assert.equal(r.outcome, 'infected-not-propagated');
  assert.equal(r.actual.steps[r.firstError].line, 5); // faulty PC jumps to line 5, correct is at line 4
});
test('presets and "impossible" claims agree with brute force', () => {
  const ints = [-13, -12, -2, -1, 0, 1, 2, 3, 11, 12, 13, 30];
  const arrays = [null, [], [0], [1], [-1], [0, 0], [0, 1], [1, 0], [2, 7, 0], [0, 7, 2], [3, 5], [-3, -5], [0, -2], [-2, 0], [5, -1, 0]];
  const inputsFor = (p) => {
    const ps = PROGRAMS[p].params;
    if (ps.length === 1) return arrays.map((a) => ({ [ps[0].name]: a }));
    if (ps[1].type === 'boolean') return ints.flatMap((x) => [true, false].map((b) => ({ [ps[0].name]: x, [ps[1].name]: b })));
    return ints.flatMap((x) => ints.map((y) => ({ [ps[0].name]: x, [ps[1].name]: y })));
  };
  for (const [id, prog] of Object.entries(PROGRAMS)) {
    const seen = new Set(inputsFor(id).map((i) => out(id, i)));
    for (const o of OUTCOMES) {
      if (prog.impossible[o.id]) assert.ok(!seen.has(o.id), `${id}: ${o.id} claimed impossible but found`);
      else assert.ok(seen.has(o.id), `${id}: ${o.id} should be achievable`);
    }
    for (const pr of prog.presets) analyse(id, pr);
  }
});
test('input parsing', () => {
  assert.deepEqual(parseValue('int[]', '[2, 7, 0]'), [2, 7, 0]);
  assert.deepEqual(parseValue('int[]', '2 7 0'), [2, 7, 0]);
  assert.deepEqual(parseValue('int[]', '[]'), []);
  assert.equal(parseValue('int[]', 'null'), null);
  assert.equal(parseValue('int', ' -4 '), -4);
  assert.equal(parseValue('boolean', 'true'), true);
  assert.throws(() => parseValue('int', '1.5'));
  assert.throws(() => parseValue('int[]', '[1, x]'));
});

// ---------------- coverage & subsumption (jelly beans, book §1.3)
const flavors = ['Lemon', 'Pistachio', 'Cantaloupe', 'Pear', 'Tangerine', 'Apricot'];
test('coverage level 5/6 when Tangerine is infeasible', () => {
  const trs = flavors.map((f) => ({ id: f, infeasible: f === 'Tangerine' }));
  const tests = flavors.filter((f) => f !== 'Tangerine').map((f) => ({ id: 't' + f, covers: [f] }));
  const c = coverage(trs, tests, tests.map((t) => t.id));
  assert.equal(c.satisfied.length, 5);
  assert.ok(Math.abs(c.level - 5 / 6) < 1e-9);
  assert.equal(c.feasibleLevel, 1);
  assert.ok(c.satisfiesFeasible && !c.satisfiesAll);
});
test('subsumption closure', () => {
  const edges = [{ from: 'flavor', to: 'color' }, { from: 'flavor', to: 'startsC' }, { from: 'interaction', to: 'flavor', conditional: true }];
  assert.deepEqual(subsumed(edges, 'interaction').sort(), ['color', 'flavor', 'startsC']);
  assert.deepEqual(subsumed(edges, 'interaction', { includeConditional: false }), []);
  // graph lattice (book Fig. 2.15)
  const g = [['CPC', 'PPC'], ['PPC', 'ADUPC'], ['PPC', 'EPC'], ['PPC', 'CRTC'], ['ADUPC', 'AUC'], ['AUC', 'ADC'], ['AUC', 'EC'], ['EPC', 'EC'], ['CRTC', 'SRTC'], ['EC', 'NC']].map(([from, to]) => ({ from, to }));
  assert.deepEqual(subsumed(g, 'PPC').sort(), ['ADC', 'ADUPC', 'AUC', 'CRTC', 'EC', 'EPC', 'NC', 'SRTC']);
  assert.deepEqual(subsumed(g, 'ADC'), []);
});

// ---------------- short-circuit (fnd-truth-table shortCircuit column; short-circuit-evaluation exercise)
test('short-circuit evaluated variables', () => {
  const read = (src, env) => [...evaluatedVars(parse(src), env)].sort().join(',');
  assert.equal(read('a && b', { a: false, b: true }), 'a');
  assert.equal(read('a && b', { a: true, b: false }), 'a,b');
  assert.equal(read('a || b', { a: true, b: false }), 'a');
  assert.equal(read('a ^ b', { a: true, b: true }), 'a,b');
  // lesson exercise: (i<n && a[i]!=0) || retry  with i=0,1,2 over a={5,0}, n=2
  const lt = [true, true, false]; const nz = [true, false, null];
  const r = [0, 1, 2].map((i) => read('lt && nz || retry', { lt: lt[i], nz: !!nz[i], retry: false }));
  assert.deepEqual(r, ['lt,nz', 'lt,nz,retry', 'lt,retry']);
});

// ---------------- counting
test('counting', () => {
  assert.equal(choose(5, 2), 10); assert.equal(choose(6, 0), 1); assert.equal(choose(52, 5), 2598960);
  assert.equal(perm(5, 2), 20);
  assert.equal(product([3, 2, 2]), 12);
  assert.equal(pairCount([3, 2, 2]), 16);
  // math-notation exercise / predict values for B = [3, 2, 4] and peek values for [2, 3, 2]
  assert.equal(baseChoiceCount([3, 2, 4]), 7); assert.equal(pairCount([3, 2, 4]), 26); assert.equal(product([3, 2, 4]), 24);
  assert.equal(baseChoiceCount([2, 3, 2]), 5); assert.equal(pairCount([2, 3, 2]), 16); assert.equal(product([2, 3, 2]), 12);
  assert.equal(cartesian([[1, 2], ['a', 'b', 'c']]).length, 6);
  assert.equal(combinations(['a', 'b', 'c', 'd'], 2).length, 6);
  assert.equal(cartesian([[1, 2, 3], [1, 2, 3], [1, 2, 3]], 10), null);
});

// ---------------- graphs
test('reach and path facts', () => {
  const E = [['1', '2'], ['2', '3'], ['3', '2'], ['3', '4'], ['5', '4']];
  assert.deepEqual([...reach(E, ['1'])].sort(), ['1', '2', '3', '4']);
  assert.deepEqual([...reach(E, ['4'])], ['4']);
  assert.deepEqual([...reach(E, ['5'])].sort(), ['4', '5']);
  const p = pathInfo(E, ['1', '2', '3', '4'], ['1'], ['4']);
  assert.ok(p.valid && p.simple && p.testPath && !p.cycle); assert.equal(p.length, 3);
  const c = pathInfo(E, ['2', '3', '2'], ['1'], ['4']);
  assert.ok(c.valid && c.cycle && c.simple && !c.testPath);
  const q = pathInfo(E, ['1', '2', '3', '2', '3'], ['1'], ['4']);
  assert.ok(q.valid && !q.simple);
  assert.equal(pathInfo(E, ['1', '3'], [], []).valid, false);
  assert.equal(pathInfo(E, ['4'], ['4'], ['4']).length, 0);
});

// ---------------- FSM
test('fsm run', () => {
  const fsm = { states: [{ id: 'Locked', initial: true, final: true }, { id: 'Open' }], transitions: [
    { from: 'Locked', to: 'Open', event: 'coin' }, { from: 'Open', to: 'Locked', event: 'push' },
    { from: 'Open', to: 'Open', event: 'coin' }] };
  const r = fsmRun(fsm, ['coin', 'coin', 'push']);
  assert.ok(r.ok && r.accepted); assert.deepEqual(r.trace, ['Locked', 'Open', 'Open', 'Locked']);
  const s = fsmRun(fsm, ['push']);
  assert.ok(!s.ok); assert.equal(s.event, 'push');
  assert.equal(fsmRun(fsm, ['coin']).accepted, false);
});

// ---------------- BNF
test('bnf parse / derive / generate', () => {
  const g = parseGrammar('expr ::= term | term "+" expr\nterm ::= digit | "(" expr ")"\ndigit ::= "0" | "1" | "2"');
  assert.equal(g.start, 'expr');
  assert.equal(g.rules.expr.length, 2);
  let f = [{ t: false, v: 'expr' }];
  f = expand(f, g, 1); // term + expr
  f = expand(f, g, 0); // digit + expr
  f = expand(f, g, 2); // 2 + expr
  assert.equal(f.map((s) => s.v).join(' '), '2 + expr');
  assert.deepEqual(minDepths(g), { expr: 3, term: 2, digit: 1 });
  let rs = 1;
  const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
  for (let i = 0; i < 200; i++) {
    const s = generate(g, rnd);
    assert.ok(s !== null && /^[()+012]+$/.test(s), s);
  }
  const e = parseGrammar('list ::= ε | "x" list');
  assert.deepEqual(e.rules.list[0], []);
  assert.throws(() => parseGrammar('a ::= b'), /no rule/);
});

// ---------------- widget registry shape
test('widget registry', () => {
  assert.ok(Array.isArray(widgets) && widgets.length >= 10);
  for (const w of widgets) {
    assert.ok(w.type.startsWith('fnd-'), w.type);
    assert.equal(typeof w.mount, 'function');
    assert.ok(w.demo && typeof w.demo === 'object', w.type + ' demo');
  }
  assert.equal(new Set(widgets.map((w) => w.type)).size, widgets.length);
});

console.log(`foundations _tests: ${n} tests passed`);
