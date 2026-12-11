// Node tests for the practice package's pure logic. Run: node js/widgets/practice/_tests.mjs
import assert from 'node:assert/strict';
import { REGRESSION_DEMO, CITO_DEMO, YOYO_DEMO, ACB_DEMO, SCAFFOLD_DEMO, RT_DEMO } from './logic/demos.js';
import { checkRegressionConfig, selectTests, uncoveredFunctions, traversing } from './logic/regression.js';
import { checkCitoConfig, classIds, sccs, cyclicComponents, integrationOrder, cheapestBreaks, stubsFor } from './logic/cito.js';
import { checkYoyoConfig, resolve, trace, chain } from './logic/yoyo.js';
import { runLab, SCENARIOS } from './logic/oracles.js';
import { PROGRAMS, makeRecorder, coverageRows, coerceArgs } from './logic/instrument.js';
import { simulate, responseTimeAnalysis, mutateTasks } from './logic/scheduler.js';
import { estimate } from './logic/sensitivity.js';
import { runMeta, verdict, AOR_MUTANTS, architectureCosts } from './logic/schema.js';
import { clientValidate, serverHandle, defaultRequest, bypassTests } from './logic/bypass.js';
import { checkScaffoldConfig, integrationSequence, scaffoldPlan } from './logic/scaffold.js';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok', name); };

// ------------------------------------------------------------ regression
test('regression: demo config valid, legacyExport uncovered', () => {
  assert.ok(checkRegressionConfig(REGRESSION_DEMO));
  assert.deepEqual(uncoveredFunctions(REGRESSION_DEMO), ['legacyExport']);
});
test('regression: config rejects a revealing test that never runs the change', () => {
  const bad = structuredClone(REGRESSION_DEMO); bad.changes[3].reveals = ['t1'];
  assert.throws(() => checkRegressionConfig(bad), /never executes/);
});
test('regression: safe selection for computeTax change', () => {
  const r = selectTests(REGRESSION_DEMO, [0], 'safe');
  assert.deepEqual(r.selected, ['t2', 't3', 't4', 't5', 't7']);
  assert.equal(r.inclusiveness, 1);
  // non-revealing = 6 tests, omitted non-revealing = t1, t6, t8 => 3/6
  assert.equal(r.precision, 0.5);
  assert.equal(r.cost, 10);
  assert.equal(r.totalCost, 13);
});
test('regression: safe is always 100% inclusive; retest-all has precision 0', () => {
  for (let i = 0; i < REGRESSION_DEMO.changes.length; i++) {
    assert.equal(selectTests(REGRESSION_DEMO, [i], 'safe').inclusiveness, 1);
    const all = selectTests(REGRESSION_DEMO, [i], 'all');
    assert.equal(all.selected.length, 8);
    if (all.revealing.length < 8) assert.equal(all.precision, 0);
  }
});
test('regression: minimal (one test per changed function) can be unsafe', () => {
  const r = selectTests(REGRESSION_DEMO, [1], 'minimal'); // roundMoney: reveal only t3
  assert.equal(r.selected.length, 1);
  assert.deepEqual(r.selected, ['t1']); // first cheapest test running roundMoney
  assert.equal(r.inclusiveness, 0);
});
test('regression: untested function => safe selection is empty', () => {
  const r = selectTests(REGRESSION_DEMO, [4], 'safe');
  assert.deepEqual(r.selected, []);
  assert.deepEqual(traversing(REGRESSION_DEMO, ['legacyExport']), []);
});
test('regression: random selection deterministic and size k', () => {
  const a = selectTests(REGRESSION_DEMO, [0], 'random', { k: 3, seed: 5 });
  const b = selectTests(REGRESSION_DEMO, [0], 'random', { k: 3, seed: 5 });
  assert.deepEqual(a.selected, b.selected); assert.equal(a.selected.length, 3);
});

// ------------------------------------------------------------ CITO
test('cito: book cycle A->B->C->A needs exactly one stub', () => {
  const nodes = ['A', 'B', 'C'];
  const edges = [{ from: 'A', to: 'B' }, { from: 'B', to: 'C' }, { from: 'C', to: 'A', kind: 'aggregate' }];
  assert.equal(cyclicComponents(nodes, edges).length, 1);
  assert.equal(integrationOrder(nodes, edges).ok, false);
  const best = cheapestBreaks(nodes, edges, { by: 'count' });
  assert.equal(best.count, 1);
  const o = integrationOrder(nodes, edges, ['A->B']);
  assert.ok(o.ok);
  // after breaking A->B: B depends on C, C on A => A first (with stub for B), then C, then B
  assert.deepEqual(o.order, ['A', 'C', 'B']);
});
test('cito: acyclic graph = topological order, dependencies first', () => {
  const nodes = ['A', 'B', 'C'];
  const edges = [{ from: 'A', to: 'B' }, { from: 'B', to: 'C' }];
  assert.deepEqual(integrationOrder(nodes, edges).order, ['C', 'B', 'A']);
  assert.deepEqual(cheapestBreaks(nodes, edges), { keys: [], cost: 0, count: 0 });
});
test('cito: demo graph SCCs and cheapest breaks', () => {
  assert.ok(checkCitoConfig(CITO_DEMO));
  const nodes = classIds(CITO_DEMO);
  const comps = cyclicComponents(nodes, CITO_DEMO.deps).map((c) => c.join(''));
  assert.deepEqual(comps.sort(), ['ABC', 'DEFG']);
  assert.equal(sccs(nodes, CITO_DEMO.deps).length, 3); // {A,B,C}, {D,E,F,G}, {H}
  const best = cheapestBreaks(nodes, CITO_DEMO.deps);
  assert.equal(best.cost, 2);
  assert.equal(best.count, 2);
  assert.ok(best.keys.includes('E->F'));
  const o = integrationOrder(nodes, CITO_DEMO.deps, best.keys);
  assert.ok(o.ok);
  assert.equal(stubsFor(CITO_DEMO.deps, best.keys).length, 2);
});

// ------------------------------------------------------------ yo-yo
test('yoyo: resolution follows overriding', () => {
  assert.ok(checkYoyoConfig(YOYO_DEMO));
  assert.equal(resolve(YOYO_DEMO, 'C', 'h'), 'B');
  assert.equal(resolve(YOYO_DEMO, 'C', 'g'), 'A');
  assert.equal(resolve(YOYO_DEMO, 'B', 'l'), 'A');
  assert.deepEqual(chain(YOYO_DEMO, 'C'), ['A', 'B', 'C']);
});
const seq = (t) => t.events.map((e) => `${e.cls}::${e.method}`).join(' ');
test('yoyo: actual type A — simple chain, no anomaly', () => {
  const t = trace(YOYO_DEMO, 'A', 'd');
  assert.equal(seq(t), 'A::d A::g A::h A::i A::j');
  assert.equal(t.anomalies.length, 0);
});
test('yoyo: actual type B — A::u and A::w never defined (book)', () => {
  const t = trace(YOYO_DEMO, 'B', 'd');
  assert.equal(seq(t), 'A::d A::g B::h B::i A::i A::j');
  assert.deepEqual(t.anomalies.map((a) => `${a.at}:${a.variable}`), ['A::i:A.u', 'A::j:A.w']);
  assert.equal(t.events[2].staticCls, 'A'); // A::g's source names A::h, but B::h runs
});
test('yoyo: actual type C — the book’s bouncing sequence', () => {
  const t = trace(YOYO_DEMO, 'C', 'd');
  assert.equal(seq(t), 'A::d A::g B::h C::i B::i A::i C::j B::k C::l');
  assert.deepEqual(t.anomalies.map((a) => `${a.at}:${a.variable}`), ['A::i:A.u', 'C::l:A.v']);
});
test('yoyo: ACB1 — constructor calls overridden method before subclass state exists', () => {
  const t = trace(ACB_DEMO, 'D', 'D()');
  assert.equal(seq(t), 'D::D() C::C() D::f');
  assert.deepEqual(t.anomalies.map((a) => a.variable), ['D.x']);
  const t2 = trace(ACB_DEMO, 'C', 'C()');
  assert.equal(seq(t2), 'C::C() C::f');
  assert.equal(t2.anomalies.length, 0);
});
test('yoyo: recursion is truncated, not infinite', () => {
  const cfg = { classes: [{ name: 'A', parent: null, methods: { m: { calls: ['m'] } } }] };
  const t = trace(cfg, 'A', 'm', { maxSteps: 50 });
  assert.equal(t.events.length, 50); assert.ok(t.truncated);
});

// ------------------------------------------------------------ oracles
test('oracles: no oracle raises a false alarm on the correct sort/sqrt/sine except the flawed twin', () => {
  for (const id of Object.keys(SCENARIOS)) {
    const { result } = runLab(id, { count: 12 });
    for (const [oid, r] of Object.entries(result.ok)) {
      if (id === 'sort' && oid === 'twin') assert.ok(r.flagged > 0, 'twin disagrees with the correct sort on [9,10,2]');
      else assert.equal(r.flagged, 0, `${id}/${oid} false alarm`);
    }
  }
});
test('oracles: sort — direct verification catches every faulty sort', () => {
  const { result } = runLab('sort', { count: 12 });
  for (const impl of SCENARIOS.sort.impls) if (!impl.correct) assert.ok(result[impl.id].direct.flagged > 0, impl.id);
});
test('oracles: sort — partial checks miss specific faults', () => {
  const { result } = runLab('sort', { count: 12 });
  assert.equal(result.clobber.orderedOnly.flagged, 0); // ordered but not a permutation
  assert.equal(result.desc.size.flagged, 0);
  assert.equal(result.lexi.twin.flagged, 0); // common-mode failure
  assert.equal(result.desc.shuffle.flagged, 0); // a consistent wrong answer passes the metamorphic check
  assert.ok(result.lastStuck.shuffle.flagged > 0);
});
test('oracles: sqrt — scale relation misses the sign fault, direct verification does not', () => {
  const { result } = runLab('sqrt', { count: 12 });
  assert.equal(result.neg.scale.flagged, 0);
  assert.ok(result.neg.direct.flagged > 0);
  assert.equal(result.floor.range.flagged, 0);
  assert.ok(result.big.direct.flagged > 0);
});
test('oracles: sine — sin²+cos² misses the sign fault; addition identity catches it', () => {
  const { result } = runLab('sine', { count: 12 });
  assert.equal(result.sign.pyth.flagged, 0);
  assert.ok(result.sign.addition.flagged > 0);
  assert.equal(result.scaled.range.flagged, 0);
  assert.ok(result.scaled.pyth.flagged > 0);
  assert.ok(result.degrees.pyth.flagged > 0);
});

// ------------------------------------------------------------ instrumentation
test('instrument: min node/edge counters', () => {
  const rec = makeRecorder(); const p = PROGRAMS.min;
  assert.equal(p.run(coerceArgs(p, { A: 3, B: 5 }), rec), 3);
  assert.deepEqual(coverageRows(p, 'node', rec).map((r) => r.count), [1, 0, 1]);
  assert.deepEqual(coverageRows(p, 'edge', rec).map((r) => r.count), [0, 0, 1]);
  p.run(coerceArgs(p, { A: 9, B: 2 }), rec);
  assert.deepEqual(coverageRows(p, 'node', rec).map((r) => r.count), [2, 1, 2]);
  assert.deepEqual(coverageRows(p, 'edge', rec).map((r) => r.count), [1, 1, 1]);
});
test('instrument: all-uses — two tests cover all four DU pairs', () => {
  const rec = makeRecorder(); const p = PROGRAMS.uses;
  p.run(coerceArgs(p, { x: 1, y: 2, a: true, b: true }), rec);
  assert.deepEqual(coverageRows(p, 'uses', rec).map((r) => r.count), [1, 0, 0, 1]);
  p.run(coerceArgs(p, { x: 1, y: 2, a: false, b: false }), rec);
  assert.deepEqual(coverageRows(p, 'uses', rec).map((r) => r.count), [1, 1, 1, 1]);
});
test('instrument: CACC marks match the requirement table', () => {
  const p = PROGRAMS.cacc;
  // brute force: each TR is recorded exactly for the truth assignments it describes
  for (let mask = 0; mask < 32; mask++) {
    const [A, B, C, D, E] = [16, 8, 4, 2, 1].map((b) => !!(mask & b));
    const rec = makeRecorder(); p.run({ A, B, C, D, E }, rec);
    const got = Object.keys(rec.caccCover).map(Number).sort((a, b) => a - b);
    const want = [];
    if (!A && B) want.push(1); if (A && B) want.push(2); if (A && !B) want.push(3);
    if (!C && (D || E)) want.push(4); if (C && (D || E)) want.push(5);
    if (C && !D && !E) want.push(6); if (C && D && !E) want.push(7); if (C && !D && E) want.push(8);
    assert.deepEqual(got, want.sort((a, b) => a - b), `mask ${mask}`);
  }
});

// ------------------------------------------------------------ scheduler
test('scheduler: simulator agrees with response-time analysis (critical instant)', () => {
  const sets = [
    RT_DEMO.tasks,
    [{ id: 'a', period: 5, exec: 2 }, { id: 'b', period: 7, exec: 2 }, { id: 'c', period: 20, exec: 3 }],
    [{ id: 'a', period: 4, exec: 1 }, { id: 'b', period: 6, exec: 2 }, { id: 'c', period: 12, exec: 5 }],
  ];
  for (const ts of sets) {
    const rta = responseTimeAnalysis(ts);
    const sim = simulate(ts, 60);
    for (const t of ts) assert.equal(sim.jobs.find((j) => j.task === t.id && j.k === 0).response, rta[t.id], t.id);
  }
});
test('scheduler: demo meets deadlines; exec +3 on T3 makes it miss', () => {
  const ok = simulate(RT_DEMO.tasks, 24);
  assert.equal(ok.misses.length, 0);
  assert.equal(ok.worst.T3, 10);
  const m = simulate(mutateTasks(RT_DEMO.tasks, { kind: 'exec', task: 'T3', delta: 3 }), 24);
  assert.ok(m.misses.some((j) => j.task === 'T3'));
  const m2 = simulate(mutateTasks(RT_DEMO.tasks, { kind: 'exec', task: 'T3', delta: 2 }), 24);
  assert.equal(m2.misses.length, 0); // exec 5: R = 12, just meets the deadline
});
test('scheduler: probe effect — one extra unit per job breaks the schedule', () => {
  const m = simulate(mutateTasks(RT_DEMO.tasks, { kind: 'probe', delta: 1 }), 24);
  assert.ok(m.misses.length > 0);
});
test('scheduler: inter-arrival mutant keeps priorities frozen', () => {
  const m = mutateTasks(RT_DEMO.tasks, { kind: 'interarrival', task: 'T3', delta: 9 });
  const t3 = m.find((t) => t.id === 'T3');
  assert.equal(t3.period, 3); assert.equal(t3.priority, 3); assert.equal(t3.deadline, 12);
});

// ------------------------------------------------------------ sensitivity
test('sensitivity: L2 has low reach; skewing the distribution raises it', () => {
  const base = estimate({ design: 'bool' });
  const l2 = base.rows.find((r) => r.id === 'L2');
  assert.ok(l2.reach > 0.06 && l2.reach < 0.12, `reach ${l2.reach}`);
  assert.equal(l2.infect, 1);
  const skew = estimate({ design: 'bool', aMin: 80 });
  assert.ok(skew.rows.find((r) => r.id === 'L2').reach > 0.4);
});
test('sensitivity: richer output raises propagation (observability)', () => {
  const b = estimate({ design: 'bool' }); const nn = estimate({ design: 'num' }); const s = estimate({ design: 'state' });
  for (const id of ['L1', 'L2', 'L3']) {
    const pb = b.rows.find((r) => r.id === id).propagate; const pn = nn.rows.find((r) => r.id === id).propagate; const ps = s.rows.find((r) => r.id === id).propagate;
    assert.ok(pb <= pn + 1e-12 && pn <= ps + 1e-12, `${id}: ${pb} ${pn} ${ps}`);
  }
  assert.equal(s.rows.find((r) => r.id === 'L2').propagate, 1);
  assert.ok(b.testability < s.testability);
});

// ------------------------------------------------------------ mutant schemata
test('schema: original converges; mutant 0 is the original', () => {
  const r = runMeta(16, 0);
  assert.equal(r.status, 'ok'); assert.ok(Math.abs(r.value - 4) < 1e-9);
  assert.equal(AOR_MUTANTS.length, 8); // original + the 7 AOR mutants of the book's example
});
test('schema: verdicts for x = 16', () => {
  const out = Object.fromEntries(AOR_MUTANTS.slice(1).map((m) => [m.id, verdict(16, m.id).outcome]));
  for (const id of [1, 2, 3, 6, 7]) assert.match(out[id], /infinite loop/, `mutant ${id}`);
  assert.match(out[4], /killed/);
  // newGuess % guess becomes 0 exactly when Newton reaches its fixed point: same answer
  assert.match(out[5], /alive/);
});
test('schema: cost model ordering for many mutants', () => {
  const c = Object.fromEntries(architectureCosts({ mutants: 200, tests: 30, run: 0.01, compile: 3 }).map((x) => [x.id, x.seconds]));
  assert.ok(c.schema < c.interp && c.schema < c.separate);
});

// ------------------------------------------------------------ bypass
test('bypass: the default request is valid on both sides', () => {
  assert.deepEqual(clientValidate(defaultRequest()), []);
  assert.equal(serverHandle(defaultRequest()).kind, 'ok');
});
test('bypass: every generated test is blocked by the browser, and finds a failure except e-mail', () => {
  const ts = bypassTests();
  assert.ok(ts.every((t) => t.blockedByBrowser));
  const kinds = ts.map((t) => t.response.kind);
  assert.equal(kinds.filter((k) => k === 'rejected').length, 1);
  assert.equal(ts.find((t) => t.label.startsWith('E-mail')).response.kind, 'rejected');
  assert.equal(kinds.filter((k) => k === 'failure').length, ts.length - 1);
  assert.equal(ts.find((t) => t.label.includes('Remove the name')).response.status, 500);
});

// ------------------------------------------------------------ scaffolding
test('scaffold: top-down needs stubs, bottom-up needs drivers', () => {
  assert.ok(checkScaffoldConfig(SCAFFOLD_DEMO));
  assert.deepEqual(integrationSequence(SCAFFOLD_DEMO, 'top-down'), ['Main', 'UI', 'Billing', 'Render', 'Tax', 'Ledger']);
  assert.deepEqual(integrationSequence(SCAFFOLD_DEMO, 'bottom-up'), ['Render', 'UI', 'Ledger', 'Tax', 'Billing', 'Main']);
  const td = scaffoldPlan(SCAFFOLD_DEMO, 'top-down');
  assert.equal(td.totalDrivers, 0); assert.equal(td.totalStubs, 5);
  assert.deepEqual(td.steps[0].stubs, ['UI', 'Billing']);
  const bu = scaffoldPlan(SCAFFOLD_DEMO, 'bottom-up');
  assert.equal(bu.totalStubs, 0); assert.equal(bu.totalDrivers, 5);
  // when Ledger is integrated alone, both Render's subtree root UI and Ledger need drivers
  assert.deepEqual(bu.steps[2].drivers, ['UI', 'Ledger']);
});

console.log(`\n${n} tests passed`);

// ------------------------------------------------------------ OO coupling (appended)
const { COUPLING_DEMO } = await import('./logic/demos.js');
const { bindingTriples, couplingCriteria, family, defUseRows, minimumTests } = await import('./logic/coupling.js');
const DEMOS2 = await import('./logic/demos.js');
test('coupling: binding triples reproduce the book’s Table 7.5', () => {
  assert.deepEqual(family(COUPLING_DEMO, 'A'), ['A', 'B', 'C', 'D']);
  const t = Object.fromEntries(bindingTriples(COUPLING_DEMO).map((b) => [b.t, b]));
  assert.deepEqual([t.A.p, t.A.q, t.A.couplingSet], ['A.m()', 'A.n()', ['A.v']]);
  assert.deepEqual([t.B.p, t.B.q, t.B.couplingSet], ['A.m()', 'B.n()', ['A.u']]);
  assert.deepEqual([t.C.p, t.C.q, t.C.couplingSet], ['C.m()', 'B.n()', ['A.u']]);
  assert.equal(t.D.feasible, false);
});
test('coupling: ACS needs one useful type, APC needs every feasible type', () => {
  assert.deepEqual([couplingCriteria(COUPLING_DEMO, ['A']).acs, couplingCriteria(COUPLING_DEMO, ['A']).apc], [true, false]);
  assert.equal(couplingCriteria(COUPLING_DEMO, ['A', 'B', 'C']).apc, true);
  assert.deepEqual(couplingCriteria(COUPLING_DEMO, ['B']).missing, ['A', 'C']);
});
test('coupling: DEFUSE demo separates ACDU/APCDU from ACS/APC (minimum 1/3/2/4 tests)', () => {
  const { DEFUSE_DEMO } = DEMOS2;
  const t = Object.fromEntries(bindingTriples(DEFUSE_DEMO).map((b) => [b.t, b]));
  assert.deepEqual(t.A.couplingSet, ['A.u', 'A.v']);
  assert.deepEqual([t.B.couplingSet, t.C.couplingSet], [['A.u'], ['A.u']]);
  assert.equal(defUseRows(DEFUSE_DEMO).length, 5);
  assert.deepEqual(['acs', 'apc', 'acdu', 'apcdu'].map((c) => minimumTests(DEFUSE_DEMO, c).length), [1, 3, 2, 4]);
  assert.deepEqual(minimumTests(DEFUSE_DEMO, 'acdu'), ['A|0', 'A|1']);
  const both = couplingCriteria(DEFUSE_DEMO, ['A|0', 'A|1']);
  assert.deepEqual([both.acs, both.apc, both.acdu, both.apcdu], [true, false, true, false]);
  const all = couplingCriteria(DEFUSE_DEMO, ['A|0', 'A|1', 'B', 'C']);
  assert.deepEqual([all.apc, all.apcdu], [true, true]);
});
test('coupling: book demo — ACDU coincides with ACS, APCDU with APC (one variable, one def each)', () => {
  assert.deepEqual(['acs', 'apc', 'acdu', 'apcdu'].map((c) => minimumTests(COUPLING_DEMO, c).length), [1, 3, 1, 3]);
});
test('coupling: APCDU need not subsume APC — a feasible class with an empty coupling set', () => {
  const cfg = { declared: 'A', antecedent: 'm', consequent: 'n', classes: [{ name: 'A', parent: null, methods: { m: { defs: ['A.v'] }, n: { uses: ['A.v'] } } }, { name: 'B', parent: 'A', methods: { n: { uses: ['A.w'] } } }] };
  const r = couplingCriteria(cfg, ['A']);
  assert.deepEqual([r.apc, r.apcdu], [false, true]);
});
test('yoyo: SDA preset — Y::m skips W.v, so W::n uses an undefined W.v; X is fine', () => {
  const { SDA_DEMO, SDIH_DEMO } = DEMOS2;
  assert.deepEqual(trace(SDA_DEMO, 'Y', 'run').anomalies.map((a) => `${a.at}:${a.variable}`), ['W::n:W.v']);
  assert.deepEqual(trace(SDA_DEMO, 'X', 'run').anomalies, []);
  assert.deepEqual(trace(SDA_DEMO, 'W', 'run').anomalies, []);
  const sdih = trace(SDIH_DEMO, 'Y', 'run');
  assert.deepEqual(sdih.events[1].defs, ['Y.v']);
  assert.deepEqual(sdih.anomalies.map((a) => `${a.at}:${a.variable}`), ['W::n:W.v']);
});
test('yoyo: ACB preset is a constructor preset — actual type C runs C() without anomaly', () => {
  assert.equal(ACB_DEMO.ctor, true);
  const c = trace(ACB_DEMO, 'C', 'C()');
  assert.equal(c.error, undefined);
  assert.deepEqual(c.anomalies, []);
});
console.log(`${n} tests passed (incl. coupling)`);

// ------------------------------------------------------------ widget smoke test on a tiny fake DOM
{
  class FNode {
    constructor() { this.childNodes = []; this.parentNode = null; }
    get firstChild() { return this.childNodes[0] || null; }
    append(...ns) { for (const x of ns) this.appendChild(typeof x === 'string' ? new FText(x) : x); }
    appendChild(x) { if (x.parentNode) x.parentNode.removeChild(x); x.parentNode = this; this.childNodes.push(x); return x; }
    removeChild(x) { const i = this.childNodes.indexOf(x); if (i >= 0) this.childNodes.splice(i, 1); x.parentNode = null; return x; }
    get textContent() { return this.childNodes.map((c) => c.textContent).join(''); }
    set textContent(v) { this.childNodes = []; if (v !== '' && v != null) this.appendChild(new FText(String(v))); }
  }
  class FText extends FNode { constructor(t) { super(); this.data = t; } get textContent() { return this.data; } set textContent(v) { this.data = v; } }
  class FEl extends FNode {
    constructor(tag) { super(); this.tagName = tag; this.attrs = {}; this.listeners = {}; this.style = {}; this.className = ''; this.value = ''; this.checked = false; this.disabled = false; }
    setAttribute(k, v) { this.attrs[k] = v; if (k === 'class') this.className = v; }
    getAttribute(k) { return this.attrs[k]; }
    addEventListener(t, f) { (this.listeners[t] ||= []).push(f); }
    fire(t) { for (const f of this.listeners[t] || []) f({ preventDefault() {}, key: 'Enter', target: this }); }
  }
  globalThis.Node = FNode;
  globalThis.document = { createElement: (t) => new FEl(t), createElementNS: (ns, t) => new FEl(t), createTextNode: (t) => new FText(t) };
  const all = (el, out = []) => { if (el instanceof FEl) { out.push(el); el.childNodes.forEach((c) => all(c, out)); } return out; };
  const errors = (el) => all(el).filter((e) => /w-prc-error/.test(e.className)).map((e) => e.textContent);
  const { default: widgets } = await import('./index.js');
  const ctx = { peek() {}, go() {}, storage: { get() {}, set() {} }, theme: () => 'light', onThemeChange: () => () => {}, inDrawer: false };
  const cfgs = {
    'prc-yoyo': [{}, { preset: 'acb' }, { preset: 'acb', actual: 'C' }, { preset: 'sda', actual: 'Y' }, { preset: 'sdih' }, { actual: 'B' }],
    'prc-coupling': [{ preset: 'defuse' }, { preset: 'defuse', tested: ['A|0', 'B'], goal: 'acdu' }, { tested: ['A', 'B', 'C'] }],
    'prc-oracle-lab': [{ scenario: 'sqrt' }, { scenario: 'sine', fixedScenario: true, count: 4 }],
    'prc-instrumenter': [{ program: 'uses' }, { program: 'cacc' }, { program: 'min', mode: 'edge' }],
    'prc-schemata': [{ tab: 'cost' }],
    'prc-realtime': [{ op: 'probe' }],
    'prc-testability': [{ design: 'state', aMin: 80 }],
    'prc-stubs-drivers': [{ strategy: 'bottom-up' }],
    'prc-regression-selector': [{ strategy: 'random', initialChanges: [1, 3] }],
    'prc-bypass': [{ mode: 'bypass' }],
  };
  for (const w of widgets) {
    for (const cfg of [w.demo, ...(cfgs[w.type] || [])]) {
      test(`widget ${w.type} mounts and survives every control (${JSON.stringify(cfg)})`, () => {
        for (const inDrawer of [false, true]) {
          const el = new FEl('div');
          const hnd = w.mount(el, cfg, { ...ctx, inDrawer });
          assert.deepEqual(errors(el), [], 'error after mount');
          const initial = all(el).length;
          for (let round = 0; round < 2; round++) {
            for (let i = 0; i < initial * 2; i++) {
              const live = all(el).filter((e) => Object.keys(e.listeners).length);
              const t = live[i];
              if (!t) break;
              if (t.tagName === 'input' && t.attrs.type === 'checkbox') t.checked = !t.checked;
              if (t.tagName === 'input' && t.attrs.type === 'number') t.value = String(i % 7);
              for (const ev of Object.keys(t.listeners)) t.fire(ev);
            }
          }
          assert.deepEqual(errors(el), [], 'error after interaction');
          hnd.destroy();
          assert.equal(el.childNodes.length, 0);
        }
      });
    }
    test(`widget ${w.type} renders an error (not a throw) for a hostile config`, () => {
      for (const bad of [{ classes: 5, tasks: 'x', components: 3, deps: 1, functions: 2 }, { classes: [{ name: 'A', parent: 'Z', methods: {} }], tasks: [{ id: 'a', exec: 0 }], components: [{ id: 'x', calls: ['nope'] }], root: 'x', scenario: 'nope', program: 'nope' }, null]) {
        const el = new FEl('div');
        assert.doesNotThrow(() => w.mount(el, bad, ctx).destroy());
      }
    });
  }
  console.log(`${n} tests passed (incl. widget smoke tests)`);
}
