// Unit tests for the DOM-free shell modules. Run: node dev/_tests.mjs
import assert from 'node:assert/strict';
import { parseRoute, href } from '../js/router.js';
import { buildModel } from '../js/model.js';
import { buildSearchIndex, search, exactMatch, fuzzy } from '../js/search.js';
import { compileMatcher, findMatches } from '../js/autolink.js';
import { layeredLayout } from '../js/graph-layout.js';
import { highlightLines } from '../js/highlight.js';
import { norm, stripTags, escapeHtml } from '../js/util.js';
import * as store from '../js/store.js';
import fixtures from './fixtures.js';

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
  const [m1, m2] = model.pathModules;
  const last = m1.concepts[m1.concepts.length - 1];
  assert.equal(model.neighbors(last).next, m2.concepts[0]);
  assert.equal(model.neighbors(m2.concepts[0]).prev, last);
  assert.equal(model.neighbors(model.pathSeq[0]).prev, null);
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

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
