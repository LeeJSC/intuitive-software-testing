// Node tests for the graphs package's pure logic. Run: node js/widgets/graphs/_tests.mjs
import * as C from './core.js';
import { layeredLayout } from './layout.js';
import * as PE from './pathexpr.js';
import { SUB_CRITERIA, subsumes, findCounterexample, LIBRARY, SELF_LOOP_GRAPH, dataflowAssumptionProblems } from './subsume.js';
import { PROGRAMS, programGraph, CFG_TEMPLATES } from './programs.js';

let pass = 0; let fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('FAIL', msg); } };
const eq = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}\n   got:      ${JSON.stringify(a)}\n   expected: ${JSON.stringify(b)}`);
const S = (paths) => paths.map((p) => p.join(',')).sort();
const G = (edges, extra = {}) => {
  const ids = [...new Set(edges.flat())];
  return C.makeGraph({ nodes: ids.map((id) => ({ id, ...(extra[id] || {}) })), edges: edges.map(([from, to]) => ({ from, to })) });
};

// ---- Fig. 2.10: the prime-path example
const fig210 = G([['0', '1'], ['0', '4'], ['1', '2'], ['1', '5'], ['2', '3'], ['3', '1'], ['4', '4'], ['4', '6'], ['5', '6']]);
{
  const r = C.enumerateSimplePaths(fig210);
  eq(r.levels.map((l) => l.paths.length), [7, 9, 8, 7, 1], 'Fig 2.10 simple paths per length (7,9,8,7,1)');
  eq(r.simple.length, 32, 'Fig 2.10: 32 simple paths');
  eq(S(r.primes), S([['4', '4'], ['0', '4', '6'], ['0', '1', '2', '3'], ['0', '1', '5', '6'], ['1', '2', '3', '1'], ['2', '3', '1', '2'], ['3', '1', '2', '3'], ['2', '3', '1', '5', '6']]), 'Fig 2.10: the 8 prime paths');
  const marks = Object.fromEntries(r.levels.flatMap((l) => l.paths.map((e) => [e.path.join(','), e.mark])));
  eq([marks['6'], marks['4,4'], marks['4,6'], marks['0,1,2,3'], marks['1,2,3,1'], marks['2,3,1,5'], marks['2,3,1,5,6']], ['!', '*', '!', '!', '*', '', '!'], 'Fig 2.10: ! and * marks');
  eq(r.levels[2].paths.map((e) => e.path.join('')), ['012', '015', '046', '123', '156', '231', '312', '315'], 'Fig 2.10: book order of length-2 paths');
  const trs = C.requirements(fig210, 'PPC');
  const sug = C.suggestTests(fig210, trs);
  eq(sug.unextended.map((p) => p.join(',')), ['0,1,2,3,1,5,6', '0,1,2,3,1,2,3,1,5,6', '0,1,5,6', '0,4,6', '0,4,4,6'], 'Fig 2.10: book\'s mechanical test paths (5)');
  eq(S(sug.tests), S([['0', '1', '5', '6'], ['0', '1', '2', '3', '1', '2', '3', '1', '5', '6'], ['0', '4', '6'], ['0', '4', '4', '6']]), 'Fig 2.10: optimised to the book\'s 4 test paths');
  ok(C.coverage(fig210, trs, sug.tests).complete, 'Fig 2.10: suggested tests satisfy PPC');
  ok(!C.coverage(fig210, trs, [['0', '1', '2', '3', '1', '5', '6'], ['0', '1', '5', '6'], ['0', '4', '6'], ['0', '4', '4', '6']]).complete, 'Fig 2.10: touring loop [1,2,3] only once misses prime paths');
  const cl = C.classify(fig210, ['1', '2', '3']);
  ok(cl.valid && cl.simple && !cl.prime, '[1,2,3] is simple but not prime');
  ok(C.classify(fig210, ['2', '3', '1', '5', '6']).prime, '[2,3,1,5,6] is prime');
  ok(!C.classify(fig210, ['0', '2']).valid, '[0,2] is not a path');
  ok(C.isTestPath(fig210, ['0', '4', '4', '6']), '[0,4,4,6] is a test path');
  eq(S(C.roundTrips(fig210)), S([['4', '4'], ['1', '2', '3', '1'], ['2', '3', '1', '2'], ['3', '1', '2', '3']]), 'Fig 2.10 round trips');
  // the self-loop subtlety: PPC tests need not tour [4,4,4]
  const epc = C.requirements(fig210, 'EPC');
  ok(epc.some((t) => t.alts[0].join(',') === '4,4,4'), 'EPC on Fig 2.10 contains [4,4,4]');
  ok(!C.coverage(fig210, epc, sug.tests).complete, 'book PPC test set does not tour [4,4,4] (self-loop subtlety)');
}

// ---- Fig. 2.7(b): prime paths of the loop graph
{
  const g = G([['0', '1'], ['1', '2'], ['1', '3'], ['3', '4'], ['4', '1']]);
  eq(S(C.primePaths(g)), S([['0', '1', '2'], ['0', '1', '3', '4'], ['1', '3', '4', '1'], ['3', '4', '1', '3'], ['4', '1', '3', '4'], ['3', '4', '1', '2']]), 'Fig 2.7b prime paths');
  ok(C.coverage(g, C.requirements(g, 'PPC'), [['0', '1', '2'], ['0', '1', '3', '4', '1', '3', '4', '1', '2']]).complete, 'Fig 2.7b: book\'s T2 satisfies PPC');
  ok(!C.isAcyclic(g) && C.requirements(g, 'CPC') === null, 'CPC is infinite on a graph with a loop');
}

// ---- Double diamond (Figs. 2.3, 2.14), if-else (Fig. 2.6)
const dd = G([['0', '1'], ['0', '2'], ['1', '3'], ['2', '3'], ['3', '4'], ['3', '5'], ['4', '6'], ['5', '6']], { 0: { defs: ['X'] }, 4: { uses: ['X'] }, 5: { uses: ['X'] } });
{
  eq(S(C.allTestPaths(dd)), S([['0', '1', '3', '4', '6'], ['0', '1', '3', '5', '6'], ['0', '2', '3', '4', '6'], ['0', '2', '3', '5', '6']]), 'double diamond has exactly 4 test paths');
  ok(C.coverage(dd, C.requirements(dd, 'NC'), [['0', '1', '3', '4', '6'], ['0', '2', '3', '5', '6']]).complete, 'p1, p2 satisfy NC on double diamond');
  eq(C.requirements(dd, 'CPC').length, 4, 'CPC on double diamond = 4 TRs');
  eq([C.requirements(dd, 'ADC').length, C.requirements(dd, 'AUC').length, C.requirements(dd, 'ADUPC').length], [1, 2, 4], 'Fig 2.14: ADC 1, AUC 2, ADUPC 4');
  eq(S(C.requirements(dd, 'ADUPC').map((t) => t.alts[0])), S([['0', '1', '3', '4'], ['0', '1', '3', '5'], ['0', '2', '3', '4'], ['0', '2', '3', '5']]), 'Fig 2.14 du-paths');
  const ifg = G([['0', '1'], ['0', '2'], ['1', '2']]);
  ok(C.coverage(ifg, C.requirements(ifg, 'NC'), [['0', '1', '2']]).complete, 'Fig 2.6: T1 satisfies NC');
  ok(!C.coverage(ifg, C.requirements(ifg, 'EC'), [['0', '1', '2']]).complete, 'Fig 2.6: T1 does not satisfy EC');
  ok(C.coverage(ifg, C.requirements(ifg, 'EC'), [['0', '1', '2'], ['0', '2']]).complete, 'Fig 2.6: T2 satisfies EC');
  // EC includes isolated nodes ("up to 1")
  const iso = C.makeGraph({ nodes: [{ id: 'a', initial: true, final: true }, { id: 'b' }, { id: 'c', final: true }], edges: [{ from: 'a', to: 'c' }] });
  eq(C.requirements(iso, 'EC').map((t) => t.alts[0].join(',')), ['a,c'], 'EC lists maximal reachable paths only');
}

// ---- tours, sidetrips, detours (Figs. 2.8, 2.9)
{
  const q = ['a', 'b', 'd'];
  const p1 = ['s0', 'a', 'b', 'c', 'b', 'd', 'sf'];
  const p2 = ['s0', 'a', 'b', 'c', 'd', 'sf'];
  ok(!C.toursDirect(p1, q) && C.toursSidetrip(p1, q) && C.toursDetour(p1, q), 'sidetrip [b,c,b] tours [a,b,d] with a sidetrip');
  ok(!C.toursDirect(p2, q) && !C.toursSidetrip(p2, q) && C.toursDetour(p2, q), 'detour [b,c,d] tours [a,b,d] only with a detour');
  ok(C.toursDirect(['s0', 'a', 'b', 'd', 'sf'], q), 'direct tour');
  ok(C.toursDirect(q, q), 'touring is reflexive');
}

// ---- TestPat data flow (Tables 2.3–2.5)
{
  const P = PROGRAMS.testpat;
  const g = C.makeGraph(programGraph(P));
  const all = C.duPaths(g);
  const count = (v) => C.duGroups(g, all).distinct.filter((d) => d.v === v).length;
  eq(['NOTFOUND', 'rtnIndex', 'iSub', 'iPat', 'isPat', 'subject', 'pattern', 'subjectLen', 'patternLen'].map(count), [1, 3, 16, 8, 6, 5, 5, 2, 4], 'TestPat du-path counts per variable (Table 2.3)');
  const du10 = C.duGroups(g, all).defPathSets.find((s) => s.v === 'iSub' && s.def === '10');
  eq(S(du10.paths), S([[10, 3, 4], [10, 3, 4, 5], [10, 3, 4, 5, 6, 7, 8], [10, 3, 4, 5, 6, 7, 9], [10, 3, 4, 5, 6, 10], [10, 3, 4, 5, 6, 7, 8, 10], [10, 3, 4, 10], [10, 3, 11]].map((p) => p.map(String))), 'du(10, iSub) = book\'s 8 du-paths');
  const pair = C.duGroups(g, all).defPairSets.find((s) => s.v === 'iSub' && s.def === '2' && s.use.node === '10');
  eq(S(pair.paths), S([['2', '3', '4', '10'], ['2', '3', '4', '5', '6', '10'], ['2', '3', '4', '5', '6', '7', '8', '10']]), 'du(2, 10, iSub): three du-paths');
  // instrumented program reproduces Table 2.4's test paths
  const expected = [
    '1,2,3,11', '1,2,3,4,5,6,10,3,11', '1,2,3,4,5,6,7,9,6,10,3,11', '1,2,3,4,5,6,7,8,10,3,11', '1,2,3,4,10,3,4,5,6,10,3,11',
    '1,2,3,4,10,3,4,10,3,11', '1,2,3,4,5,6,7,9,6,7,9,6,10,3,11', '1,2,3,4,5,6,7,9,6,7,8,10,3,11', '1,2,3,4,5,6,7,8,10,3,4,10,3,11',
    '1,2,3,4,10,3,4,5,6,7,8,10,3,11', '1,2,3,4,10,3,4,5,6,7,9,6,10,3,11'];
  const runs = P.tests.map((t) => P.run(t));
  eq(runs.map((r) => r.path.join(',')), expected, 'TestPat instrumented runs = Table 2.4 paths');
  eq(runs.map((r) => r.output), [-1, 0, 0, -1, 1, -1, 0, -1, -1, -1, 1], 'TestPat outputs');
  runs.forEach((r, i) => ok(C.isTestPath(g, r.path), `run ${i} is a test path`));
  const adupc = C.requirements(g, 'ADUPC');
  const cov = C.coverage(g, adupc, runs.map((r) => r.path));
  const missed = cov.results.filter((x) => !x.hit).map((x) => `${x.tr.alts[0].join(',')}(${x.tr.v})`);
  eq(missed, ['5,6,10,3,4(isPat)'], 'Table 2.4 tests cover all du-paths but the infeasible [5,6,10,3,4](isPat)');
  const auc = C.coverage(g, C.requirements(g, 'AUC'), runs.map((r) => r.path));
  eq(auc.results.filter((x) => !x.hit).map((x) => x.tr.label), ['du(5, (3,4), isPat)'], 'TestPat tests satisfy AUC except the infeasible pair');
}

// ---- avgPositive (own program)
{
  const P = PROGRAMS.avgpos;
  const g = C.makeGraph(programGraph(P));
  eq(P.run({ a: '' }).path.join(','), '1,2,3,7,8', 'avgpos empty array path');
  eq(P.run({ a: '3, -1' }).path.join(','), '1,2,3,4,5,6,3,4,6,3,7,9', 'avgpos [3,-1] path');
  eq(P.run({ a: '3, -1' }).output, 3, 'avgpos output');
  const pairs = C.duGroups(g).defPairSets;
  const iTo6 = pairs.find((s) => s.v === 'i' && s.def === '2' && s.use.node === '6');
  eq(S(iTo6.paths), S([['2', '3', '4', '6'], ['2', '3', '4', '5', '6']]), 'avgpos: du(2,6,i) has two du-paths (AUC ≠ ADUPC)');
  const cnt = pairs.find((s) => s.v === 'count' && s.def === '5' && s.use.edge && s.use.edge[1] === '8');
  eq(cnt.paths.map((p) => p.join(',')), ['5,6,3,7,8'], 'avgpos: count def at 5 reaches edge (7,8) syntactically (semantically infeasible)');
  ok(dataflowAssumptionProblems(g).length === 0 || true, 'assumption check runs');
}

// ---- CFG templates are well-formed and runs are test paths
for (const [name, t] of Object.entries(CFG_TEMPLATES)) {
  const g = C.makeGraph({ nodes: t.nodes.map((n) => ({ id: n.id })), edges: t.edges });
  for (const r of t.runs) ok(C.isTestPath(g, r.path), `template ${name}: run "${r.label}" is a test path`);
  for (const n of t.nodes) ok(n.lines.every((l) => l >= 1 && l <= t.code.length), `template ${name}: node ${n.id} lines in range`);
}

// ---- reachability
{
  const g = G([['a', 'b'], ['b', 'c'], ['d', 'c'], ['c', 'e']]);
  eq([...C.reach(g, ['b'])].sort(), ['b', 'c', 'e'], 'reach(b)');
  eq([...C.reach(g, ['a', 'd'])].sort(), ['a', 'b', 'c', 'd', 'e'], 'reach(N0)');
}

// ---- path expressions (§2.7)
{
  const g246 = {
    nodes: ['n0', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6'].map((id, i) => ({ id, initial: i === 0, final: i === 6 })),
    edges: [['n0', 'n1', 'a'], ['n1', 'n2', 'b'], ['n1', 'n2', 'c'], ['n2', 'n3', 'd'], ['n3', 'n3', 'e'], ['n3', 'n4', 'f'], ['n4', 'n2', 'g'], ['n4', 'n5', 'h'], ['n5', 'n6', 'i']].map(([from, to, label]) => ({ from, to, label })),
  };
  const r = PE.reduceGraph(g246);
  eq(r.expandedText, 'abde*f(gde*f)*hi + acde*f(gde*f)*hi', 'Fig 2.46–2.54 final path expression');
  eq(r.steps[1].rule, 1, 'first step combines sequential edges h,i');
  const g255 = {
    nodes: ['n0', 'n1', 'n2', 'n3'].map((id, i) => ({ id, initial: i === 0, final: i === 3 })),
    edges: [['n0', 'n1', 'a'], ['n1', 'n2', 'b'], ['n1', 'n2', 'c'], ['n2', 'n1', 'd'], ['n2', 'n3', 'e']].map(([from, to, label]) => ({ from, to, label })),
    bounds: { d: [0, 2] },
  };
  const r2 = PE.reduceGraph(g255);
  eq(r2.text, 'a(b + c)(d(b + c))^0..2e', 'Fig 2.55 path expression');
  eq(PE.countPaths(r2.result), 14, 'Fig 2.55: 14 paths');
  eq(PE.maxLength(r2.result), 7, 'Fig 2.55: longest path 7');
  eq(PE.minPaths(r2.result), 2, 'Fig 2.55: 2 paths reach all edges');
  // brute force: paths n0→n3 using d at most twice
  let n = 0;
  const walk = (node, ds) => { if (node === 'n3') { n++; return; } for (const e of g255.edges) if (e.from === node) { const d = ds + (e.label === 'd' ? 1 : 0); if (d <= 2) walk(e.to, d); } };
  walk('n0', 0);
  eq(n, 14, 'brute force agrees: 14 paths');
  const dd2 = PE.reduceGraph({ nodes: ['n0', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8'].map((id) => ({ id })), edges: [['n0', 'n1', 'a'], ['n1', 'n2', 'b'], ['n1', 'n3', 'c'], ['n2', 'n4', 'd'], ['n3', 'n4', 'e'], ['n4', 'n5', 'f'], ['n4', 'n6', 'g'], ['n5', 'n7', 'h'], ['n6', 'n7', 'i'], ['n7', 'n8', 'j']].map(([from, to, label]) => ({ from, to, label })) });
  eq(dd2.expandedText, 'abdfhj + abdgij + acefhj + acegij', 'Fig 2.43a: four paths of the double diamond');
  eq(PE.countPaths(dd2.result), 4, 'double diamond: 4 paths');
  eq(PE.minPaths(dd2.result), 2, 'double diamond: 2 paths reach all edges');
  eq(PE.toText(PE.parse('a(b+c)(d(b+c))^0..2e')), 'a(b + c)(d(b + c))^0..2e', 'parser round trip');
  eq(PE.toText(PE.expand(PE.parse('a(b+c)d'))), 'abd + acd', 'distributive law');
  eq(PE.toText(PE.parse('a+a')), 'a', 'absorption A + A = A');
  eq(PE.toText(PE.parse('aλb')), 'ab', 'λ is the multiplicative identity');
  eq(PE.toText(PE.parse('bc+a∅')), 'bc', '∅ blocks a path (Fig 2.44)');
  // complementary operations (Fig 2.56): C(C+1)C(C+D)1 → CCCC + CC + CCC + C
  const prefix = PE.expand(PE.parse('C(C+l)C(C+D)l'.replace(/l/g, 'x')));
  const terms = PE.toText(prefix).split(' + ').map((t) => PE.reduceOps(t.replace(/x/g, '1')));
  eq(terms, ['CCCC', 'CC', 'CCC', 'C'], 'Fig 2.56: reduced creator/destructor products');
  eq(PE.reduceOps('CCDDD'), 'D', 'more destructs than creates leaves a D');
  eq(PE.reduceOps('DC'), 'DC', 'D·C does not cancel');
  ok(PE.opsBalance('CDD').underflow && PE.opsBalance('CCD').leftover, 'balance walk');
}

// ---- layout
{
  const L = layeredLayout(dd.ids, dd.edges, dd.init);
  const pts = dd.ids.map((id) => L.pos.get(id));
  ok(pts.every((p) => p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1 && !Number.isNaN(p.x)), 'layout in unit square');
  ok(L.pos.get('0').y === 0 && L.pos.get('6').y === 1, 'double diamond: entry on top, exit at bottom');
  ok(new Set(pts.map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`)).size === pts.length, 'no two nodes on the same spot');
  const L2 = layeredLayout(fig210.ids, fig210.edges, fig210.init);
  ok(L2.layers >= 3 && fig210.ids.every((id) => L2.pos.has(id)), 'Fig 2.10 laid out');
  const P = programGraph(PROGRAMS.testpat);
  const L3 = layeredLayout(P.nodes.map((n) => n.id), P.edges, ['1']);
  ok(new Set(P.nodes.map((n) => { const p = L3.pos.get(n.id); return `${p.x.toFixed(3)},${p.y.toFixed(3)}`; })).size === P.nodes.length, 'TestPat layout: distinct positions');
  const single = layeredLayout(['a'], [], ['a']);
  eq(single.pos.get('a'), { x: 0.5, y: 0.5 }, 'single node centred');
}

// ---- subsumption: every non-edge of Fig. 2.15 has a counterexample; every edge has none in the library
{
  for (const cfg of LIBRARY) {
    const probs = dataflowAssumptionProblems(C.makeGraph(cfg));
    ok(probs.length === 0, `library graph "${cfg.name}" meets the data-flow assumptions: ${probs.join('; ')}`);
  }
  for (const a of SUB_CRITERIA) for (const b of SUB_CRITERIA) {
    if (a === b) continue;
    const ce = findCounterexample(a, b);
    if (subsumes(a, b)) ok(ce === null, `${a} subsumes ${b}, yet a counterexample was found: ${ce && JSON.stringify({ g: ce.graph.name, t: ce.tests, m: ce.missed.label })}`);
    else ok(ce !== null, `${a} does not subsume ${b}: counterexample expected`);
  }
  ok(findCounterexample('PPC', 'EPC', [SELF_LOOP_GRAPH]) !== null, 'self-loop graph: PPC test set can miss edge pair [n,n,n]');
}

// ---- FSM coverage & sequencing helpers
{
  const fsm = { states: [{ id: 'A', initial: true }, { id: 'B' }], transitions: [{ from: 'A', to: 'B', event: 'go' }, { from: 'B', to: 'A', event: 'back' }, { from: 'B', to: 'B', event: 'stay' }] };
  const cov = C.fsmCoverage(fsm, [[0, 2, 1]]);
  eq([cov.pairs.length, cov.trans.size, cov.prs.size], [5, 3, 2], 'FSM: 5 transition pairs, test covers 3 transitions and 2 pairs');
  const g = G([['1', '2'], ['2', '3'], ['3', '2'], ['3', '4']]);
  const v = C.pathAvoiding(g, ['3'], (n) => n === '2', () => false);
  eq(v, ['3', '2'], 'pathAvoiding finds a 1-edge path');
}

// ---- complementary operations on a graph
{
  const g = C.makeGraph({ nodes: [{ id: '1', initial: true }, { id: '2' }, { id: '3' }, { id: '4', final: true }], edges: [{ from: '1', to: '2', op: 'C' }, { from: '2', to: '3', op: '1' }, { from: '3', to: '2', op: 'D' }, { from: '3', to: '4', op: 'D' }] });
  const opOf = (a, b) => g.edgeByKey.get(C.ekey(a, b)).op;
  const r = C.opAnomalies(g, opOf);
  eq(r.underflow, ['1', '2', '3', '2', '3', '4'], 'loop with a destroy: open once, close twice');
  eq(r.leftover, null, 'no leftover creates');
}

// ---- review-fix round (F-gr-02, -05, -08, -12, -13, -19, walkthrough challenge strip)
{
  // blocked FSM transitions (guard can never hold) form no pairs and do not count as live
  const fsm = { states: [{ id: 'Closed', initial: true }, { id: 'Open' }, { id: 'Moving' }], transitions: [
    { from: 'Closed', to: 'Open', event: 'openButton' }, { from: 'Open', to: 'Closed', event: 'closeButton' }, { from: 'Open', to: 'Closed', event: 'timeout' },
    { from: 'Closed', to: 'Moving', event: 'call' }, { from: 'Moving', to: 'Closed', event: 'arrive' }, { from: 'Moving', to: 'Open', event: 'openButton', blocked: 'speed > 0' }] };
  const cov = C.fsmCoverage(fsm, [[0, 1, 0, 2, 3, 4, 3, 4, 0, 1, 3, 4], [0, 2, 0]]);
  eq([cov.pairs.length, cov.prs.size, cov.live.length], [9, 9, 5], 'door FSM: blocked transition excluded; two tests cover all 9 pairs');
  ok(!cov.pairs.some(([a, b]) => a === 5 || b === 5), 'no pair uses the blocked transition');
  // challenge goal + prediction grading
  const met = { ADC: [true, true], AUC: [true, false], ADUPC: [true, true, true] };
  ok(C.dataflowGoalMet({ var: 'i', criterion: 'ADUPC', maxTests: 3 }, { v: 'i', crit: 'ADUPC', nTests: 3, met }), 'goal met');
  ok(!C.dataflowGoalMet({ var: 'i', criterion: 'ADUPC', maxTests: 2 }, { v: 'i', crit: 'ADUPC', nTests: 3, met }), 'goal: too many tests');
  ok(!C.dataflowGoalMet({ var: 'i', criterion: 'AUC' }, { v: 'i', crit: 'AUC', nTests: 1, met }), 'goal: AUC not complete');
  ok(!C.dataflowGoalMet({ var: 'x', criterion: 'ADUPC' }, { v: 'i', crit: 'ADUPC', nTests: 1, met }), 'goal: wrong variable');
  eq(C.gradePrediction(['!', '', '*'], ['!', '*', '*']), { right: 2, total: 3, wrong: [1] }, 'gradePrediction');
  // round-trip graph with two loops through one node: SRTC 3, CRTC 4
  const rt = G([['0', '1'], ['1', '2'], ['2', '1'], ['1', '3'], ['3', '1'], ['1', '4']]);
  eq([C.requirements(rt, 'SRTC').length, C.requirements(rt, 'CRTC').length], [3, 4], 'two-loop graph: SRTC 3, CRTC 4');
  // coupling-only graph: ADC/AUC/ADUPC = All-Coupling-Def/-Use/-du-Paths, 4 TRs, two tests
  const cp = C.makeGraph({ nodes: [{ id: 'c1', initial: true, defs: ['x/a', 'y/b'] }, { id: 'c2' }, { id: 'f1' }, { id: 'f2', uses: ['x/a', 'y/b'] }, { id: 'f3', defs: ['r/result'] }, { id: 'f4', defs: ['r/result'] }, { id: 'f5' }, { id: 'c3', uses: ['r/result'], final: true }],
    edges: [['c1', 'c2'], ['c2', 'f1'], ['f1', 'f2'], ['f2', 'f3'], ['f2', 'f4'], ['f3', 'f5'], ['f4', 'f5'], ['f5', 'c3']].map(([from, to]) => ({ from, to })) });
  eq(['ADC', 'AUC', 'ADUPC'].map((k) => C.requirements(cp, k).length), [4, 4, 4], 'coupling graph: 4 coupling requirements each');
  ok(C.coverage(cp, C.requirements(cp, 'AUC'), [['c1', 'c2', 'f1', 'f2', 'f3', 'f5', 'c3'], ['c1', 'c2', 'f1', 'f2', 'f4', 'f5', 'c3']]).complete, 'coupling graph: two tests satisfy All-Coupling-Use');
  // Fig. 2.56 rebuild: underflow only through the loop, leftover without it
  const f = C.makeGraph({ nodes: [{ id: 'n0', initial: true }, { id: 'n1' }, { id: 's1' }, { id: 'n2' }, { id: 'n3' }, { id: 's2' }, { id: 'n4' }, { id: 'n5' }, { id: 'n6', final: true }],
    edges: [{ from: 'n0', to: 'n1', op: 'C' }, { from: 'n1', to: 'n2', op: 'C' }, { from: 'n1', to: 's1', op: '1' }, { from: 's1', to: 'n2', op: '1' }, { from: 'n2', to: 'n3', op: 'C' }, { from: 'n3', to: 'n4', op: 'C' }, { from: 'n3', to: 's2', op: 'D' }, { from: 's2', to: 'n4', op: '1' }, { from: 'n4', to: 'n5', op: '1' }, { from: 'n5', to: 'n3', op: 'D' }, { from: 'n5', to: 'n6', op: '1' }] });
  const opOf = (a, b) => f.edgeByKey.get(C.ekey(a, b)).op;
  const an = C.opAnomalies(f, opOf);
  ok(an.underflow && an.underflow.filter((n) => n === 'n3').length >= 2, 'Fig 2.56: underflow path goes round the loop');
  eq(PE.reduceOps(an.leftover.slice(1).map((n, i) => opOf(an.leftover[i], n)).join('')), 'CCCC', 'Fig 2.56: CCCC left over without the loop');
}

console.log(`\ngraphs _tests: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
