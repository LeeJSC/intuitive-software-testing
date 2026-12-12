// Unit tests for the DOM-free shell modules. Run: node dev/_tests.mjs
import assert from 'node:assert/strict';
import { parseRoute, href } from '../js/router.js';
import { buildModel } from '../js/model.js';
import { buildSearchIndex, search, exactMatch, fuzzy, buildLookup, lookUp, stem } from '../js/search.js';
import { blockStats, conceptMinutes, sumMinutes, fmtMinutes } from '../js/timing.js';
import { compileMatcher, findMatches } from '../js/autolink.js';
import { layeredLayout } from '../js/graph-layout.js';
import { highlightLines } from '../js/highlight.js';
import { norm, stripTags, escapeHtml } from '../js/util.js';
import * as store from '../js/store.js';
import fixtures from './fixtures.js';
import { whyNotEntries } from '../js/blocks.js';
import { quizIssues, moduleIssues } from '../tools/validate.mjs';
import * as sync from '../js/synccore.js';
import * as relay from '../js/relay.js';
import { safeQuote, issueFor } from '../tools/relay-reports.mjs';

let passed = 0; let failed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log('  ok  ', name); }
  catch (e) { failed++; console.log('  FAIL', name, '\n       ', e.message); }
}

console.log('router');
await test('home variants', () => {
  for (const h of ['', '#', '#/', '#//']) assert.equal(parseRoute(h).name, 'home');
});
await test('concept / module', () => {
  assert.deepEqual(parseRoute('#/c/prime-paths'), { name: 'concept', id: 'prime-paths', params: {} });
  assert.equal(parseRoute('#/m/graphs-structural').name, 'module');
  assert.equal(parseRoute('#/c/prime-paths/').id, 'prime-paths');
  assert.equal(parseRoute('#/c/a%20b').id, 'a b');
  assert.equal(parseRoute('#/c/%E0%A4%A').id, '%E0%A4%A'); // malformed escape survives
});
await test('simple pages and params', () => {
  for (const p of ['toolkit', 'map', 'index', 'progress']) assert.equal(parseRoute(`#/${p}`).name, p);
  const r = parseRoute('#/map?m=logic-1&c=cacc');
  assert.equal(r.name, 'map'); assert.equal(r.params.m, 'logic-1'); assert.equal(r.params.c, 'cacc');
  assert.equal(parseRoute('map').name, 'map');
});
await test('unknown → notfound', () => {
  assert.equal(parseRoute('#/nope').name, 'notfound');
  assert.equal(parseRoute('#/c').name, 'notfound');
  assert.equal(parseRoute('#/c/a/b').name, 'notfound');
  assert.equal(parseRoute('#/map/extra').name, 'notfound');
});
await test('href round-trip', () => {
  assert.equal(href('concept', 'x y'), '#/c/x%20y');
  assert.equal(parseRoute(href('concept', 'x y')).id, 'x y');
  assert.equal(href('map', null, { m: 'a', c: '' }), '#/map?m=a');
  assert.equal(href('home'), '#/');
});

console.log('model');
const model = buildModel(fixtures);
await test('modules sorted and split', () => {
  assert.ok(model.pathModules.length >= 2);
  const orders = model.pathModules.map((m) => m.order);
  assert.deepEqual(orders, [...orders].sort((a, b) => a - b));
  assert.ok(model.toolkitModules.every((m) => m.part === 'toolkit'));
});
await test('tolerates broken content', () => {
  const m = buildModel({
    modules: [{ id: 'a', title: 'A', part: 'path', order: 1, concepts: ['x', 'ghost'] }, null, { id: 'a' }],
    concepts: [{ id: 'x', module: 'a' }, { id: 'y', module: 'missing' }, { id: 'x' }, {}],
  });
  assert.deepEqual(m.module('a').concepts, ['x']);
  assert.equal(m.concept('y').module, '_unsorted');
  assert.equal(m.concepts.length, 2);
  assert.ok(m.problems.length >= 3);
  const empty = buildModel(undefined);
  assert.equal(empty.concepts.length, 0);
});
await test('prev/next crosses module boundary', () => {
  const [m1, m2] = model.mainModules;
  const last = m1.concepts[m1.concepts.length - 1];
  assert.equal(model.neighbors(last).next, m2.concepts[0]);
  assert.equal(model.neighbors(m2.concepts[0]).prev, last);
  assert.equal(model.neighbors(model.pathSeq[0]).prev, null);
});
await test('optional side trip: off the main chain, chained inside, exits rejoin the path', () => {
  const side = model.module('fx-side');
  assert.equal(side.optional, true);
  assert.ok(model.pathModules.includes(side), 'listed with the path');
  assert.ok(!model.mainModules.includes(side) && model.sideModules.includes(side));
  assert.ok(!model.pathSeq.includes('fx-levels') && model.sideSeq.includes('fx-levels'));
  // main chain skips it: last lesson of fx-start -> first of fx-graphs
  assert.equal(model.neighbors('fx-fef').next, 'fx-graph-model');
  assert.equal(model.neighbors('fx-graph-model').prev, 'fx-fef');
  // inside the side trip
  assert.equal(model.neighbors('fx-levels').next, 'fx-static');
  assert.equal(model.neighbors('fx-static').prev, 'fx-levels');
  // exits: first prev -> last lesson of the host; last next -> first lesson of the next main module
  assert.equal(model.neighbors('fx-levels').prev, 'fx-fef');
  assert.equal(model.neighbors('fx-static').next, 'fx-graph-model');
  assert.equal(model.hostOf('fx-side').id, 'fx-start');
  assert.equal(model.rejoinOf('fx-side').id, 'fx-graphs');
  assert.deepEqual(model.sideTripsOf('fx-start').map((m) => m.id), ['fx-side']);
  assert.deepEqual(model.sideTripsOf('fx-graphs'), []);
  // module pager skips it on the main path; a side trip sits between host and rejoin
  assert.equal(model.moduleNeighbors('fx-start').next.id, 'fx-graphs');
  assert.equal(model.moduleNeighbors('fx-graphs').prev.id, 'fx-start');
  assert.equal(model.moduleNeighbors('fx-side').prev.id, 'fx-start');
  assert.equal(model.moduleNeighbors('fx-side').next.id, 'fx-graphs');
  // only part 'path' modules can be optional; non-boolean truthy values do not count
  const m2 = buildModel({ modules: [
    { id: 't', title: 'T', part: 'toolkit', order: 0, optional: true, concepts: [] },
    { id: 'p', title: 'P', part: 'path', order: 10, optional: 'yes', concepts: [] }], concepts: [] });
  assert.equal(m2.module('t').optional, false);
  assert.equal(m2.module('p').optional, false);
});
await test('side-trip time is kept apart from the main-path total', () => {
  const look = (id) => model.concept(id);
  const main = sumMinutes(model.pathSeq, look);
  const side = sumMinutes(model.sideSeq, look);
  const all = sumMinutes(model.pathModules.flatMap((m) => m.concepts), look);
  assert.ok(side > 0);
  assert.ok(Math.abs(main + side - all) < 1e-9);
});
await test('dependents', () => {
  for (const c of model.concepts) for (const p of c.prereqs) if (model.concept(p)) assert.ok(model.dependents.get(p).includes(c.id));
});

console.log('search');
const synth = buildModel({
  modules: [{ id: 'logic', title: 'Logic Coverage', part: 'path', order: 40, concepts: ['cacc', 'gacc', 'predicate-coverage', 'clause-coverage'] },
    { id: 'graphs', title: 'Graph Coverage', part: 'path', order: 30, concepts: ['prime-paths', 'prime-path-coverage', 'edge-coverage', 'node-coverage'] },
    { id: 'syn', title: 'Mutation', part: 'path', order: 50, concepts: ['mutant', 'mutation-score'] }],
  concepts: [
    { id: 'cacc', module: 'logic', title: 'Correlated Active Clause Coverage', aliases: ['CACC', 'masking MC/DC'], hook: 'Major clause flips the predicate.' },
    { id: 'gacc', module: 'logic', title: 'General Active Clause Coverage', aliases: ['GACC'], hook: 'Minor clauses can differ.' },
    { id: 'predicate-coverage', module: 'logic', title: 'Predicate Coverage', aliases: ['PC', 'decision coverage'], hook: 'Each predicate true and false.' },
    { id: 'clause-coverage', module: 'logic', title: 'Clause Coverage', aliases: ['CC'], hook: 'Each clause true and false.' },
    { id: 'prime-paths', module: 'graphs', title: 'Prime Paths', aliases: ['maximal simple path'], hook: 'Simple paths that are not subpaths of others.' },
    { id: 'prime-path-coverage', module: 'graphs', title: 'Prime Path Coverage', aliases: ['PPC'], hook: 'Tour every prime path.' },
    { id: 'edge-coverage', module: 'graphs', title: 'Edge Coverage', aliases: ['EC', 'branch coverage'], hook: 'Every edge.' },
    { id: 'node-coverage', module: 'graphs', title: 'Node Coverage', aliases: ['NC', 'statement coverage'], hook: 'Every node.' },
    { id: 'mutant', module: 'syn', title: 'Mutant', aliases: ['mutants'], hook: 'A small syntactic change of a program.' },
    { id: 'mutation-score', module: 'syn', title: 'Mutation Score', aliases: [], hook: 'Killed over non-equivalent mutants.' },
  ],
});
const idx = buildSearchIndex(synth, [{ id: 'map', title: 'Knowledge map', href: '#/map' }]);
const top = (q) => search(idx, q)[0]?.id;
await test('acronyms rank first', () => {
  assert.equal(top('CACC'), 'cacc');
  assert.equal(top('cacc'), 'cacc');
  assert.equal(top('PPC'), 'prime-path-coverage');
  assert.equal(top('gacc'), 'gacc');
});
await test('title prefix & words', () => {
  assert.equal(top('prime path cov'), 'prime-path-coverage');
  assert.equal(top('prime'), 'prime-paths');
  assert.equal(top('edge'), 'edge-coverage');
  assert.equal(top('branch coverage'), 'edge-coverage');
});
await test('fuzzy typos', () => {
  assert.equal(top('mutnt'), 'mutant');
  assert.equal(top('mutation scr'), 'mutation-score');
  assert.ok(fuzzy('ppc', 'prime path coverage') > 0);
  assert.equal(fuzzy('zzz', 'abc'), 0);
});
await test('hook and module matches', () => {
  assert.ok(search(idx, 'subpaths').some((r) => r.id === 'prime-paths'));
  assert.ok(search(idx, 'logic coverage').some((r) => r.id === 'logic'));
  assert.equal(top('knowledge map'), 'map');
  assert.deepEqual(search(idx, '   '), []);
  assert.ok(search(idx, 'the mutation thingamajig').some((r) => r.id === 'mutant' || r.id === 'mutation-score'), 'any-word fallback');
});
await test('exactMatch', () => {
  assert.equal(exactMatch(idx, 'cacc'), 'cacc');
  assert.equal(exactMatch(idx, 'Prime Paths'), 'prime-paths');
  assert.equal(exactMatch(idx, 'prime path'), null);
  assert.equal(exactMatch(idx, ' Mutants '), 'mutant');
  assert.equal(exactMatch(idx, 'unrelated words'), null);
});

console.log('autolink');
const matcher = compileMatcher(synth.concepts);
const ids = (text, opts) => findMatches(text, matcher, opts).map((m) => m.id);
await test('longest match first, whole words', () => {
  assert.deepEqual(ids('Prime path coverage subsumes edge coverage.'), ['prime-path-coverage', 'edge-coverage']);
  assert.deepEqual(ids('Edge coverages'), ['edge-coverage']);
  assert.deepEqual(ids('primepaths and nodecoverage'), []);
});
await test('first occurrence only (shared set)', () => {
  const linked = new Set();
  assert.deepEqual(ids('edge coverage then edge coverage', { linked }), ['edge-coverage']);
  assert.deepEqual(ids('edge coverage again', { linked }), []);
});
await test('never self', () => {
  assert.deepEqual(ids('Prime paths are fun', { selfId: 'prime-paths' }), []);
});
await test('short aliases: acronyms only, case-sensitive', () => {
  assert.deepEqual(ids('We need CACC here'), ['cacc']);
  assert.deepEqual(ids('Use PC and CC'), ['predicate-coverage', 'clause-coverage']);
  assert.deepEqual(ids('pc and cc are lowercase'), []);
  assert.deepEqual(ids('NC is weaker than EC'), ['node-coverage', 'edge-coverage']);
});
await test('hyphen/space variants and plurals', () => {
  assert.deepEqual(ids('the mutation-score rose'), ['mutation-score']);
  assert.deepEqual(ids('two maximal simple paths'), ['prime-paths']);
  assert.deepEqual(ids('mutants were killed'), ['mutant']);
});
await test('matcher speed', () => {
  const big = buildModel({
    modules: [{ id: 'm', title: 'M', part: 'path', order: 1, concepts: Array.from({ length: 250 }, (_, i) => `c${i}`) }],
    concepts: Array.from({ length: 250 }, (_, i) => ({ id: `c${i}`, module: 'm', title: `Concept number ${i} words`, aliases: [`alias${i} thing`, `AB${i}`] })),
  });
  const mm = compileMatcher(big.concepts);
  const text = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. '.repeat(40) + ' Concept number 77 words';
  const t0 = performance.now();
  for (let i = 0; i < 50; i++) findMatches(text, mm);
  const dt = (performance.now() - t0) / 50;
  assert.deepEqual(findMatches(text, mm).map((m) => m.id), ['c77']);
  assert.ok(dt < 20, `too slow: ${dt.toFixed(2)}ms per 2.3KB paragraph`);
});

console.log('graph layout');
await test('layers respect edges (DAG)', () => {
  const nodes = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }));
  const edges = [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'a', to: 'c' }, { from: 'd', to: 'c' }, { from: 'c', to: 'e' }];
  const L = layeredLayout(nodes, edges);
  const lay = Object.fromEntries(L.nodes.map((n) => [n.id, n.layer]));
  for (const e of edges) assert.ok(lay[e.from] < lay[e.to], `${e.from}->${e.to}`);
  assert.equal(lay.d, lay.c - 1, 'source tightened next to its successor');
  const ac = L.edges.find((e) => e.from === 'a' && e.to === 'c');
  assert.equal(ac.points.length, 3, 'long edge routed through a dummy');
});
await test('cycles do not hang and are reported reversed', () => {
  const L = layeredLayout([{ id: 'a' }, { id: 'b' }, { id: 'c' }], [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'c', to: 'a' }]);
  assert.equal(L.nodes.length, 3);
  assert.equal(L.edges.filter((e) => e.reversed).length, 1);
});
await test('no overlaps within a layer; crossings reduced', () => {
  // K(3,3)-ish shuffled input that has an obvious crossing-free order.
  const nodes = ['a1', 'a2', 'a3', 'b3', 'b1', 'b2'].map((id) => ({ id }));
  const edges = [{ from: 'a1', to: 'b1' }, { from: 'a2', to: 'b2' }, { from: 'a3', to: 'b3' }];
  const L = layeredLayout(nodes, edges, { nodeGap: 40 });
  assert.equal(L.crossings, 0);
  const byLayer = {};
  for (const n of L.nodes) (byLayer[n.layer] ||= []).push(n.y);
  for (const ys of Object.values(byLayer)) { ys.sort((a, b) => a - b); for (let i = 1; i < ys.length; i++) assert.ok(ys[i] - ys[i - 1] >= 39.9); }
});
await test('ignores junk edges, handles empty, TB direction', () => {
  const L = layeredLayout([{ id: 'a' }, { id: 'a' }, { id: 'b' }], [{ from: 'a', to: 'zz' }, { from: 'a', to: 'a' }, { from: 'a', to: 'b' }, { from: 'a', to: 'b' }], { direction: 'TB', layerGap: 100 });
  assert.equal(L.nodes.length, 2); assert.equal(L.edges.length, 1);
  assert.equal(L.nodes.find((n) => n.id === 'b').y, 100);
  const E = layeredLayout([], []);
  assert.equal(E.nodes.length, 0);
});
await test('200-node layout is fast', () => {
  const nodes = Array.from({ length: 200 }, (_, i) => ({ id: 'n' + i, group: 'g' + Math.floor(i / 20) }));
  const edges = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 1; i < 200; i++) for (let k = 0; k < 2; k++) edges.push({ from: 'n' + Math.floor(rnd() * i), to: 'n' + i });
  const t0 = performance.now();
  const L = layeredLayout(nodes, edges);
  const dt = performance.now() - t0;
  assert.equal(L.nodes.length, 200);
  assert.ok(dt < 1500, `layout took ${dt.toFixed(0)}ms`);
});

console.log('highlight');
await test('java tokens', () => {
  const lines = highlightLines('public int f(int x) { // c\n  return x > 0 ? "a<b" : null;\n}\n', 'java');
  assert.equal(lines.length, 3);
  assert.match(lines[0], /<span class="tk-kw">public<\/span>/);
  assert.match(lines[0], /<span class="tk-com">\/\/ c<\/span>/);
  assert.match(lines[1], /<span class="tk-str">&quot;a&lt;b&quot;<\/span>/);
  assert.match(lines[1], /<span class="tk-lit">null<\/span>/);
});
await test('multi-line comments split per line', () => {
  const lines = highlightLines('/* a\n b */ x', 'js');
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^<span class="tk-com">\/\* a<\/span>$/);
  assert.match(lines[1], /^<span class="tk-com"> b \*\/<\/span> x$/);
});
await test('bnf and text', () => {
  const b = highlightLines('<expr> ::= <term> "+" <expr> | <term>', 'bnf')[0];
  assert.match(b, /tk-nt">&lt;expr&gt;/); assert.match(b, /tk-op">::=/); assert.match(b, /tk-str">&quot;\+&quot;/);
  assert.deepEqual(highlightLines('a < b\n', 'text'), ['a &lt; b']);
  assert.deepEqual(highlightLines('', 'java'), ['']);
});

console.log('util & store');
await test('util', () => {
  assert.equal(norm('<b>Prime</b>&nbsp;Paths!'), 'prime paths');
  assert.equal(stripTags('a &lt; b'), 'a < b');
  assert.equal(escapeHtml('<a href="x">&'), '&lt;a href=&quot;x&quot;&gt;&amp;');
});
await test('store works without localStorage', () => {
  store.markVisited('x');
  assert.equal(store.mastery('x'), 'seen');
  store.setAssessment('x', 'shaky');
  assert.equal(store.mastery('x'), 'shaky');
  store.recordQuiz('x:3', false); store.recordQuiz('x:3', true);
  assert.deepEqual({ ...store.getProgress().quiz['x:3'] }, { attempts: 2, correct: 1, first: false, last: true });
  const w = store.widgetStorage('x', 2); w.set('k', { a: 1 }); assert.deepEqual(w.get('k'), { a: 1 }); assert.equal(w.get('none'), undefined);
  const dump = store.exportAll();
  store.resetProgress();
  assert.equal(store.mastery('x'), 'unseen');
  store.importAll(dump);
  assert.equal(store.mastery('x'), 'shaky');
  assert.throws(() => store.importAll({ nope: 1 }));
});

console.log('time estimates');
await test('block stats count words, widgets and checks', () => {
  const st = blockStats([
    { t: 'p', html: '<b>one</b> two three' }, { t: 'widget', type: 'x', config: {} },
    { t: 'quiz', q: 'q?', choices: ['a', 'b'], answer: 0, why: 'w' }, { t: 'predict', q: 'p', reveal: 'r' },
    { t: 'exercise', prompt: 'do it', solution: 'long hidden solution text' }, null, { t: 'mystery' },
  ]);
  assert.equal(st.widgets, 1); assert.equal(st.checks, 3);
  assert.equal(st.words, 3 + 4 + 2 + 2); // p + quiz(q,a,b,w) + predict(q,r) + exercise prompt
});
await test('concept minutes = words/200 + 1.5/widget + 1/check', () => {
  const c = { body: [{ t: 'p', html: Array(400).fill('w').join(' ') }, { t: 'widget', type: 'x', config: {} }, { t: 'quiz', q: 'q', choices: [], answer: 0, why: '' }], takeaways: [] };
  assert.equal(conceptMinutes(c), 2 + 1.5 + 1 + 1 / 200);
  assert.equal(conceptMinutes(null), 0);
  const fx = model.concept('fx-fef');
  assert.ok(conceptMinutes(fx) > 3 && conceptMinutes(fx) < 15);
  assert.equal(sumMinutes(['fx-fef', 'ghost'], (id) => model.concept(id)), conceptMinutes(fx));
});
await test('formatting', () => {
  assert.equal(fmtMinutes(0), '0 min'); assert.equal(fmtMinutes(0.3), '~1 min'); assert.equal(fmtMinutes(6.4), '~6 min');
  assert.equal(fmtMinutes(59.4), '~59 min'); assert.equal(fmtMinutes(60), '~1 h'); assert.equal(fmtMinutes(101), '~1 h 40 min');
  assert.equal(fmtMinutes(12.4 * 60), '~12 h');
});

console.log('look up a selection');
const lk = buildLookup(model);
await test('stemming', () => {
  assert.equal(stem('paths'), 'path'); assert.equal(stem('queries'), 'query'); assert.equal(stem('classes'), 'class');
  assert.equal(stem('class'), 'class'); assert.equal(stem('bus'), 'bus'); assert.equal(stem('analysis'), 'analysis');
});
await test('exact title/alias, plural- and case-insensitive', () => {
  assert.equal(lookUp(lk, 'Prime Paths')[0].id, 'fx-prime-paths');
  assert.equal(lookUp(lk, 'prime path')[0].id, 'fx-prime-paths');
  assert.equal(lookUp(lk, 'control flow graphs')[0].id, 'fx-graph-model');
  assert.equal(lookUp(lk, 'cacc')[0].id, 'fx-cacc');
});
await test('a term inside a sentence; longest phrase first', () => {
  const r = lookUp(lk, 'We want prime path coverage for this loop.');
  assert.equal(r[0].id, 'fx-prime-paths');
  const r2 = lookUp(lk, 'Every program has a control flow graph and Boolean logic.');
  assert.deepEqual(r2.map((x) => x.id).sort(), ['fx-boolean', 'fx-graph-model'].sort());
});
await test('acronyms only as written; nothing for unrelated phrases', () => {
  assert.equal(lookUp(lk, 'Is PPC stronger?')[0].id, 'fx-prime-paths');
  assert.deepEqual(lookUp(lk, 'an apple'), []);
  assert.deepEqual(lookUp(lk, 'compact summary'), []);
  assert.deepEqual(lookUp(lk, ''), []);
});
await test('hook words as a last resort', () => {
  const r = lookUp(lk, 'smoke alarm');
  assert.ok(Array.isArray(r));
  const r2 = lookUp(lk, 'bad internal state');
  assert.equal(r2[0] && r2[0].id, 'fx-fef');
  assert.equal(r2[0].why, 'hook');
});

console.log('quiz whyNot');
const fxQuizzes = fixtures.concepts.flatMap((c) => [...(c.body || []), ...(c.peek || [])]).filter((b) => b && b.t === 'quiz');
await test('fixtures carry whyNot and pass the validator check', () => {
  const withWhy = fxQuizzes.filter((q) => q.whyNot);
  assert.ok(withWhy.length >= 2);
  for (const q of fxQuizzes) assert.deepEqual(quizIssues(q), []);
});
await test('single-select shows only the chosen wrong entry', () => {
  const q = fxQuizzes.find((b) => !Array.isArray(b.answer) && b.whyNot);
  assert.deepEqual(whyNotEntries(q.whyNot, new Set([1]), new Set([0]), false).map((e) => [e.k, e.kind]), [[0, 'wrong']]);
  assert.deepEqual(whyNotEntries(q.whyNot, new Set([1]), new Set([1]), false), []); // correct: nothing
  assert.deepEqual(whyNotEntries(q.whyNot, new Set([1]), new Set([2]), false).map((e) => e.k), [2]);
});
await test('multi-select shows selected-but-wrong and missed entries', () => {
  const wn = ['a is right', 'b is a trap', '', 'd is a trap'];
  // answer {0,2}; learner picked {1,2}: 1 wrong, 0 missed (entry exists), 2 correct but '' anyway
  const got = whyNotEntries(wn, new Set([0, 2]), new Set([1, 2]), true);
  assert.deepEqual(got.map((e) => [e.k, e.kind]), [[0, 'missed'], [1, 'wrong']]);
  // missed entry with '' text is skipped; single-select never reports "missed"
  assert.deepEqual(whyNotEntries(wn, new Set([0]), new Set([3]), false).map((e) => [e.k, e.kind]), [[3, 'wrong']]);
  assert.deepEqual(whyNotEntries(undefined, new Set([0]), new Set([1]), false), []);
});
await test('validator accepts optional only as a boolean', () => {
  const base = { id: 'm', title: 'M', part: 'path', order: 11, blurb: 'b', concepts: [] };
  assert.deepEqual(moduleIssues(base), []);
  assert.deepEqual(moduleIssues({ ...base, optional: true }), []);
  assert.deepEqual(moduleIssues({ ...base, optional: false }), []);
  for (const bad of ['true', 1, null, {}]) assert.equal(moduleIssues({ ...base, optional: bad }).length, 1, String(bad));
  for (const m of fixtures.modules) assert.deepEqual(moduleIssues(m), []);
});
await test('validator rejects malformed whyNot', () => {
  const base = { t: 'quiz', q: 'q', choices: ['x', 'y', 'z'], answer: 0, why: 'w' };
  assert.deepEqual(quizIssues(base), []);
  assert.deepEqual(quizIssues({ ...base, whyNot: ['', 'b', 'c'] }), []);
  assert.equal(quizIssues({ ...base, whyNot: ['', 'b'] }).length, 1);
  assert.equal(quizIssues({ ...base, whyNot: 'nope' }).length, 1);
  assert.equal(quizIssues({ ...base, whyNot: ['', 2, 'c'] }).length, 1);
  assert.equal(quizIssues({ ...base, answer: 3 }).length, 1);
});


console.log('sync');
await test('pack/unpack round-trip (compressed)', async () => {
  const obj = { a: 'é ✓', n: [1, 2, 3], deep: { x: 'y'.repeat(500) } };
  const s = await sync.packJSON(obj);
  assert.equal(s[0], 'z');
  assert.match(s, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(await sync.unpackJSON(s), obj);
  await assert.rejects(sync.unpackJSON('zAAAA'), /damaged/);
  await assert.rejects(sync.unpackJSON('hello'), /does not look like/);
});
await test('snapshot validates and strips junk', () => {
  const { snap } = sync.makeSnapshot({ visited: { a: 5, b: 'x' }, assess: { a: 'got', b: 'meh' }, quiz: { 'a:1': { attempts: 2, correct: 1, first: false, last: true } } }, { 'w:a:3': { k: 1 }, bogus: 1 });
  const r = sync.readSnapshot(JSON.parse(JSON.stringify(snap)));
  assert.deepEqual(r.p.visited, { a: 5 });
  assert.deepEqual(r.p.assess, { a: 'got' });
  assert.deepEqual(Object.keys(r.w), ['w:a:3']);
  assert.throws(() => sync.readSnapshot({ app: 'other', s: 1 }), /not a progress snapshot/);
  assert.throws(() => sync.readSnapshot({ app: 'ist', s: 99 }), /newer version/);
});
await test('trimWidgets drops the bulkiest first', () => {
  const { widgets, dropped } = sync.trimWidgets({ 'w:a:1': { s: 'x'.repeat(100) }, 'w:b:1': { s: 'y'.repeat(5000) } }, 1000);
  assert.deepEqual(Object.keys(widgets), ['w:a:1']); assert.equal(dropped, 1);
});
await test('merge: union of visits, later rating wins, more quiz attempts win', () => {
  const L = { visited: { a: 10, b: 50 }, assess: { a: 'shaky', c: 'got' }, assessTs: { a: 100, c: 100 }, quiz: { 'a:1': { attempts: 3, correct: 1, first: false } }, last: { id: 'b', ts: 50 } };
  const R = { visited: { b: 70, d: 80 }, assess: { a: 'got' }, assessTs: { a: 200, c: 300 }, quiz: { 'a:1': { attempts: 1, correct: 1, first: true }, 'd:0': { attempts: 1, correct: 0, first: false } }, last: { id: 'd', ts: 80 } };
  const { progress: m, changes } = sync.mergeProgress(L, R);
  assert.deepEqual(m.visited, { a: 10, b: 70, d: 80 });
  assert.equal(m.assess.a, 'got');             // remote rated later
  assert.equal(m.assess.c, undefined);         // remote cleared it later (tombstone)
  assert.equal(m.quiz['a:1'].attempts, 3);     // local has more attempts
  assert.ok(m.quiz['d:0']);
  assert.deepEqual(m.last, { id: 'd', ts: 80 });
  assert.deepEqual(changes, { visited: 1, rated: 2, quizzes: 1 });
  // merging is idempotent and both directions converge
  assert.deepEqual(sync.mergeProgress(m, R).changes, { visited: 0, rated: 0, quizzes: 0 });
  assert.deepEqual(sync.mergeProgress(L, R, new Set(['a', 'b'])).changes, { visited: 0, rated: 1, quizzes: 0 });
  const back = sync.mergeProgress(R, L).progress;
  assert.deepEqual(back.visited, m.visited); assert.deepEqual(back.assess, m.assess);
});
await test('merge: legacy undated ratings are kept, remote fills gaps', () => {
  const { progress } = sync.mergeProgress({ assess: { a: 'got' } }, { assess: { a: 'new', b: 'shaky' } });
  assert.equal(progress.assess.a, 'got'); assert.equal(progress.assess.b, 'shaky');
});
await test('mergeWidgets never overwrites local state', () => {
  assert.deepEqual(sync.mergeWidgets({ 'w:a:1': 1 }, { 'w:a:1': 2, 'w:b:1': 3 }), { 'w:b:1': 3 });
});
await test('codes: format, normalise look-alikes, reject junk', () => {
  const c = sync.newCode();
  assert.equal(c.length, 10); assert.equal(sync.normalizeCode(sync.formatCode(c)), c);
  assert.equal(sync.normalizeCode('k7qm-4xpa-9b'), 'K7QM4XPA9B');
  assert.equal(sync.normalizeCode('O1IL-UUUU-00'), '0111VVVV00');
  assert.equal(sync.normalizeCode('too short'), '');
  assert.deepEqual(sync.parseSyncInput('https://x.io/site/#/sync?d=zAbC_-1'), { kind: 'link', data: 'zAbC_-1' });
  assert.deepEqual(sync.parseSyncInput('#/sync?code=K7QM4XPA9B'), { kind: 'code', code: 'K7QM4XPA9B' });
  assert.deepEqual(sync.parseSyncInput(' k7qm 4xpa 9b '), { kind: 'code', code: 'K7QM4XPA9B' });
  assert.equal(sync.parseSyncInput('nope'), null);
  assert.equal(sync.parseSyncInput('not-a-code!'), null);
});
await test('seal/open with a code; wrong code fails; topic is stable and opaque', async () => {
  const obj = { app: 'ist', s: 1, p: { visited: { a: 1 } } };
  const sealed = await sync.sealForCode('K7QM4XPA9B', obj);
  assert.deepEqual(await sync.openWithCode('K7QM4XPA9B', sealed), obj);
  await assert.rejects(sync.openWithCode('K7QM4XPA9C', sealed), /does not match/);
  const t = await sync.topicFor('K7QM4XPA9B');
  assert.equal(t, await sync.topicFor('K7QM4XPA9B')); assert.match(t, /^ists-[0-9a-f]{32}$/); assert.ok(!t.includes('K7QM'));
});
await test('chunk/join picks the newest complete group', () => {
  const big = 'x'.repeat(sync.CHUNK * 2 + 5);
  const a = sync.chunkMessages(big, 'g1').map((message, i) => ({ message, time: 10 + i }));
  assert.equal(a.length, 3);
  assert.ok(a.every((m) => new TextEncoder().encode(m.message).length < 4096));
  const b = sync.chunkMessages('newer', 'g2').map((message) => ({ message, time: 99 }));
  const partial = sync.chunkMessages('y'.repeat(sync.CHUNK + 1), 'g3').slice(0, 1).map((message) => ({ message, time: 500 }));
  assert.equal(sync.joinMessages([...a.reverse(), ...partial, { message: 'noise' }]), big);
  assert.equal(sync.joinMessages([...a, ...b, ...partial]), 'newer');
  assert.equal(sync.joinMessages([]), null);
});
await test('a full-course snapshot fits a few relay messages', async () => {
  const visited = {}; const quiz = {};
  for (let i = 0; i < 220; i++) { visited[`concept-number-${i}`] = 1.79e12 + i * 123457; quiz[`concept-number-${i}:3`] = { attempts: 2, correct: 1, first: false, last: true }; }
  const { snap } = sync.makeSnapshot({ visited, quiz }, {});
  const sealed = await sync.sealForCode('K7QM4XPA9B', snap);
  assert.ok(sync.chunkMessages(sealed, 'g').length <= 4, `${sealed.length} chars`);
});

console.log('reports');
await test('report message: validation, size cap, round-trip', () => {
  assert.ok(relay.buildReportMessage({ concept: 'prime-paths', kind: 'wrong', details: 'short' }).error);
  const ok = relay.buildReportMessage({ concept: 'prime-paths', block: 2, kind: 'typo', quote: 'the qoute', details: 'There is a typo in the second paragraph.', ctx: { screen: '1x1' } });
  assert.ok(ok.text.startsWith(relay.REPORT_PREFIX));
  const back = relay.parseReportMessage(ok.text);
  assert.equal(back.concept, 'prime-paths'); assert.equal(back.block, 2); assert.equal(back.kind, 'typo'); assert.equal(back.quote, 'the qoute');
  const huge = relay.buildReportMessage({ concept: 'x', kind: 'other', details: '✓'.repeat(5000), quote: '✓'.repeat(900) });
  assert.ok(new TextEncoder().encode(huge.text).length <= relay.MAX_BODY_BYTES);
  assert.ok(relay.parseReportMessage(huge.text));
  for (const bad of ['', 'ISTR1 {', 'ISTR1 {"v":1,"c":"../x","k":"wrong","d":"long enough text"}', 'ISTR1 {"v":1,"c":"a","k":"evil","d":"long enough text"}', 'ISTR1 {"v":1,"c":"a","k":"wrong","d":"long enough text","b":-1}'])
    assert.equal(relay.parseReportMessage(bad), null, bad);
});
await test('issue body neutralises mentions/HTML and carries a dedupe marker', async () => {
  assert.equal(safeQuote('hi @octocat <img src=x> see #12\nline2'), '> hi @​octocat &lt;img src=x&gt; see #​12\n> line2');
  const { concepts } = await import('../content/index.js');
  const c = concepts.find((k) => k.body.length > 2);
  const r = relay.parseReportMessage(relay.buildReportMessage({ concept: c.id, block: 1, kind: 'wrong', details: 'Ping @someone <b>bold</b>', ctx: { screen: '1×1', evil: 'a\n```b' } }).text);
  const iss = issueFor('AbCdEf123', r);
  assert.match(iss.title, new RegExp(`^Wrong or misleading: `));
  assert.ok(iss.body.includes(`#/c/${c.id}`) && iss.body.includes('Block 2'));
  assert.ok(iss.body.includes('@\u200bsomeone') && !iss.body.includes('<b>'));
  assert.ok(iss.body.includes(`<!-- ist-report id:AbCdEf123 hash:${iss.hash} -->`));
  assert.ok(!/```b/.test(iss.body));
});
await test('GitHub fallback URL uses the issue form', () => {
  const u = new URL(relay.githubIssueUrl({ conceptId: 'prime-paths', title: 'Prime paths', kind: 'confusing', details: 'Hard to follow', quote: 'q' }));
  assert.equal(u.searchParams.get('template'), 'content-report.yml');
  assert.match(u.searchParams.get('lesson'), /#\/c\/prime-paths/);
  assert.match(u.searchParams.get('details'), /^> q\n\nHard to follow$/);
});
await test('store: ratings are dated (clears too) for sync', () => {
  store.setAssessment('zz-sync-test', 'got');
  const t1 = store.getProgress().assessTs['zz-sync-test'];
  assert.ok(t1 > 0);
  store.setAssessment('zz-sync-test', null);
  assert.equal(store.getProgress().assess['zz-sync-test'], undefined);
  assert.ok(store.getProgress().assessTs['zz-sync-test'] >= t1);
});


console.log('source hygiene');
await test('no null/false passed straight to native Element.append (renders as the text "null")', async () => {
  const { readdirSync, readFileSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const root = fileURLToPath(new URL('../js/', import.meta.url));
  const files = [];
  const walk = (d) => { for (const n of readdirSync(d)) { const f = join(d, n); if (statSync(f).isDirectory()) walk(f); else if (f.endsWith('.js')) files.push(f); } };
  walk(root);
  const skip = (src, i) => { const q = src[i]; i++; while (i < src.length && src[i] !== q) i += src[i] === '\\' ? 2 : 1; return i; };
  const args = (src, i) => { // top-level args of the call whose "(" is at i-1
    const out = []; let d = 0; let start = i;
    for (; i < src.length; i++) {
      const ch = src[i];
      if (ch === '\'' || ch === '"' || ch === '`') { i = skip(src, i); continue; }
      if ('([{'.includes(ch)) d++;
      else if (')]}'.includes(ch)) { if (d === 0) { out.push(src.slice(start, i)); return out; } d--; }
      else if (ch === ',' && d === 0) { out.push(src.slice(start, i)); start = i + 1; }
    }
    return out;
  };
  const strip = (a) => { let x = a.replace(/'(?:\\.|[^'])*'|"(?:\\.|[^"])*"|`(?:\\.|[^`])*`/g, "''"); for (let k = 0; k < 8; k++) x = x.replace(/\([^()]*\)/g, ''); return x.trim(); };
  const bad = [];
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/\b([\w.]+)\.(append|prepend|replaceChildren|before|after)\(/g)) {
      if (m[1] === 'h') continue;
      for (const a of args(src, m.index + m[0].length)) {
        if (/:\s*(null|undefined|false)$/.test(strip(a))) bad.push(`${f.slice(root.length)}:${src.slice(0, m.index).split('\n').length}`);
      }
    }
  }
  assert.deepEqual(bad, [], `use '' (or the dom.js append helper) instead of null at: ${bad.join(', ')}`);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
