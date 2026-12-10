// Node tests for the syntax package: node js/widgets/syntax/_tests.mjs
import assert from 'node:assert/strict';
import { compileCheck, compile, parseArgs } from './minijava.js';
import { buildMutants, Analyzer, killMatrix } from './mutate.js';
import * as G from './grammar.js';
import * as X from './xmlschema.js';
import * as S from './smv.js';
import { PROGRAMS } from './programs.js';

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAIL', name, '\n ', e.message); process.exitCode = 1; } };

// ---------------------------------------------------------------- interpreter
test('interpreter: Java int semantics', () => {
  const c = compileCheck('int f(int a, int b) { return a / b + a % b; }');
  assert.ok(c.ok);
  const f = compile(c.fn);
  assert.equal(f.run([-7, 2]).value, -3 + -1);
  assert.equal(f.run([1, 0]).name, 'ArithmeticException');
  assert.equal(compile(compileCheck('int f(int a) { return a * a; }').fn).run([65536]).value, 0); // overflow wraps
});
test('interpreter: presets compile and run', () => {
  for (const [name, p] of Object.entries(PROGRAMS)) {
    const c = compileCheck(p.src);
    assert.ok(c.ok, name + ' ' + JSON.stringify(c.errors));
    for (const t of p.tests) {
      const out = compile(c.fn).run(parseArgs(t.args, c.fn.params));
      assert.equal(String(out.value), t.expect, name + ' ' + t.args);
    }
  }
});
test('interpreter: rejects uninitialised reads, type errors', () => {
  assert.ok(!compileCheck('int f(int a) { int x; return x; }').ok);
  assert.ok(!compileCheck('int f(boolean a) { return a + 1; }').ok);
  assert.ok(!compileCheck('int f(int a) { if (a) { } return 1; }').ok);
});

// ---------------------------------------------------------------- operators: counts from the book's examples (§5.2.2)
const one = (decl, stmt, op) => buildMutants(`void s(${decl}) { ${stmt} }`, { ops: [op] });
test('ABS on x = 3 * a gives 3 mutants', () => assert.deepEqual(one('int a, int x', 'x = 3 * a;', 'ABS').mutants.map((m) => m.after), ['abs(a)', '-abs(a)', 'failOnZero(a)']));
test('AOR on x = a + b gives 7', () => assert.deepEqual(one('int a, int b, int x', 'x = a + b;', 'AOR').mutants.map((m) => m.after), ['a - b', 'a * b', 'a / b', 'a % b', 'a ** b', 'a', 'b']));
test('ROR on m > n gives 7', () => assert.equal(one('int m, int n', 'if (m > n) { }', 'ROR').mutants.length, 7));
test('COR on a && b gives 8', () => assert.deepEqual(one('boolean a, boolean b', 'if (a && b) { }', 'COR').mutants.map((m) => m.after), ['a || b', 'a & b', 'a | b', 'a ^ b', 'false', 'true', 'a', 'b']));
test('SOR on m << a gives 3', () => assert.equal(one('int m, int a, int x', 'x = m << a;', 'SOR').mutants.length, 3));
test('LOR on m & n gives 4', () => assert.equal(one('int m, int n, int x', 'x = m & n;', 'LOR').mutants.length, 4));
test('ASR on x += 3 gives 10', () => assert.equal(one('int x', 'x += 3;', 'ASR').mutants.length, 10));
test('UOI on x = 3 * a gives 4', () => assert.deepEqual(one('int a, int x', 'x = 3 * a;', 'UOI').mutants.map((m) => m.after), ['+3', '-3', '+a', '-a']));
test('UOD on !(a > -b) gives 2', () => assert.deepEqual(one('int a, int b', 'if (!(a > -b)) { }', 'UOD').mutants.map((m) => m.after), ['(a > -b)', 'b']));
test('SVR on x = a * b gives 6', () => assert.equal(one('int a, int b, int x', 'x = a * b;', 'SVR').mutants.length, 6));
test('BSR on one statement gives 1', () => assert.equal(one('int a, int b, int x', 'x = a * b;', 'BSR').mutants.length, 1));
test('precedence-safe AOR rebuild', () => {
  const r = one('int a, int b, int c, int x', 'x = a - b * c;', 'AOR');
  assert.ok(r.mutants.some((m) => m.src.includes('a - (b + c)')), 'a - (b + c) expected');
  assert.equal(r.stillborn.length, 0);
});

// ---------------------------------------------------------------- Figure 5.1 (Min) and its six mutants
const FIG51 = [
  { find: 'minVal = a;', replace: 'minVal = b;', line: 3, label: 'Mutant 1' },
  { find: 'b < a', replace: 'b > a', line: 4, label: 'Mutant 2' },
  { find: 'b < a', replace: 'b < minVal', line: 4, label: 'Mutant 3' },
  { find: 'minVal = b;', replace: 'Bomb();', line: 5, label: 'Mutant 4' },
  { find: 'minVal = b;', replace: 'minVal = a;', line: 5, label: 'Mutant 5' },
  { find: 'minVal = b;', replace: 'minVal = failOnZero(b);', line: 5, label: 'Mutant 6' },
];
const range = []; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) range.push([a, b]);
test('Figure 5.1: six mutants build; test (5,7) kills mutant 1', () => {
  const r = buildMutants(PROGRAMS.min.src, { custom: FIG51 });
  assert.equal(r.mutants.length, 6);
  const an = new Analyzer(r.program);
  assert.ok(an.analyse(r.mutants[0], [5, 7]).strong);
  assert.ok(!an.analyse(r.mutants[0], [7, 5]).strong); // B < A true: propagation fails
});
test('Figure 5.1: mutant 3 is equivalent, the others are killable', () => {
  const r = buildMutants(PROGRAMS.min.src, { custom: FIG51 });
  const an = new Analyzer(r.program);
  const killable = r.mutants.map((m) => range.some((t) => an.analyse(m, t).strong));
  assert.deepEqual(killable, [true, true, false, true, true, true]);
  // mutant 6 dies only when it is reached (b < a) and b == 0
  const k6 = range.filter((t) => an.analyse(r.mutants[5], t).strong);
  assert.ok(k6.length > 0 && k6.every(([a, b]) => b === 0 && b < a));
});
test('Min: ROR b <= a is weakly but never strongly killed', () => {
  const r = buildMutants(PROGRAMS.min.src, { custom: [{ find: 'b < a', replace: 'b <= a' }] });
  const an = new Analyzer(r.program);
  const x = an.analyse(r.mutants[0], [3, 3]);
  assert.ok(x.reached && x.weak && !x.strong);
  assert.ok(range.every((t) => !an.analyse(r.mutants[0], t).strong));
});
test('Min: full operator set gives 46 mutants + 3 stillborn', () => {
  const r = buildMutants(PROGRAMS.min.src);
  assert.equal(r.mutants.length, 46);
  assert.equal(r.stillborn.length, 3);
});

// ---------------------------------------------------------------- isEven (weak vs strong, §5.2.2)
test('isEven: X = -6 weakly kills X = 0 mutant, X = -3 strongly kills it', () => {
  const r = buildMutants(PROGRAMS.isEven.src, { custom: [{ find: '0 - x', replace: '0', line: 3 }] });
  const an = new Analyzer(r.program);
  const a = an.analyse(r.mutants[0], [-6]);
  assert.ok(a.reached && a.weak && !a.strong);
  assert.ok(an.analyse(r.mutants[0], [-3]).strong);
  assert.ok(!an.analyse(r.mutants[0], [4]).reached);
});

// ---------------------------------------------------------------- loops / infinite loops
test('sum: a mutant that loops forever is detected (killed)', () => {
  const r = buildMutants(PROGRAMS.sum.src, { custom: [{ find: 'i++', replace: 'i--' }] });
  const an = new Analyzer(r.program);
  const x = an.analyse(r.mutants[0], [[1, 2, 3]]);
  assert.ok(x.strong);
  assert.ok(x.mut.kind === 'exc' || x.mut.kind === 'timeout');
  const r2 = buildMutants(PROGRAMS.sum.src, { custom: [{ find: 'i++', replace: 's++' }] });
  assert.equal(new Analyzer(r2.program).analyse(r2.mutants[0], [[1, 2, 3]]).mut.kind, 'timeout');
});
test('killMatrix runs on every preset', () => {
  for (const p of Object.values(PROGRAMS)) {
    const r = buildMutants(p.src);
    const km = killMatrix(r.program, r.mutants, p.tests);
    assert.equal(km.res.length, r.mutants.length);
  }
});

// ---------------------------------------------------------------- grammars (§5.1.1, §5.5)
test('stream grammar: 13 terminals, 18 productions, DC from action = 2 × 1110 × 10^6', () => {
  const g = G.loadPreset('stream');
  assert.deepEqual(g.errors, []);
  assert.equal(g.terminals.length, 13);
  assert.equal(g.productions.length, 18);
  assert.equal(G.countDerivations(g), Infinity);
  assert.equal(G.countDerivations(g, 'action'), 2 * 1110 * 1e6);
});
test('stream recognizer: book ground string, valid and invalid mutants', () => {
  const g = G.loadPreset('stream');
  for (const s of ['G 17 08.01.90', 'B 17 08.01.90', 'G 43 08.01.90', 'G 17 08.01.90\nB 13 06.27.94', '']) assert.ok(G.recognize(g, s).ok, s);
  for (const s of ['12 17 08.01.90', 'G 23 08.01', 'G 1708.01.90']) assert.ok(!G.recognize(g, s).ok, s);
});
test('bank recognizer: book mutants', () => {
  const g = G.loadPreset('bank');
  for (const s of ['deposit 739 $12.35', 'debit 739 $12.35']) assert.ok(G.recognize(g, s).ok, s);
  for (const s of ['deposit $19.22 $12.35', 'deposit 739 1', 'deposit 739 .12.35', 'deposit 739 $12$35', 'deposit 739 $12135', '739 $12.35', 'deposit $12.35', 'deposit 739', 'deposit deposit 739 $12.35', 'deposit 739 739 $12.35', 'deposit 739 $12.35 $12.35']) assert.ok(!G.recognize(g, s).ok, s);
});
test('clock grammar is finite: 1440 strings', () => {
  const g = G.loadPreset('clock');
  assert.equal(G.countDerivations(g), 1440);
  assert.ok(G.recognize(g, '23:59').ok);
  assert.ok(!G.recognize(g, '24:00').ok);
});
test('recursive and left-recursive grammars', () => {
  const n = G.loadPreset('nested');
  assert.equal(G.countDerivations(n), Infinity);
  assert.ok(G.recognize(n, '[1,[2,0],[]]').ok);
  assert.ok(!G.recognize(n, '[1,]').ok);
  const lr = G.parseGrammar('A ::= B "@" B\nB ::= B L | L\nL ::= "a" | "b"');
  assert.ok(G.recognize(lr, 'ab@ba').ok);
  assert.ok(!G.recognize(lr, '@a').ok);
});
test('coverProductions reaches PDC; PDC ⇒ TSC', () => {
  for (const name of Object.keys(G.PRESETS)) {
    const g = G.loadPreset(name);
    const set = G.coverProductions(g);
    const used = new Set(); const terms = new Set();
    set.forEach((s) => { G.usedProductions(s.tree, used); G.usedTerminals(s.tree, terms); assert.ok(G.recognize(g, s.text).ok, name + ': ' + s.text); });
    assert.equal(used.size, g.productions.length, name);
    assert.equal(terms.size, g.terminals.length, name);
  }
});
test('random derivations are in the grammar', () => {
  for (const name of Object.keys(G.PRESETS)) {
    const g = G.loadPreset(name);
    const rng = G.mulberry32(11);
    for (let k = 0; k < 25; k++) { const r = G.randomString(g, rng); assert.ok(G.recognize(g, r.text).ok, name + ': ' + JSON.stringify(r.text)); }
  }
});
test('grammar mutation: dep production mutants and derivation mutants', () => {
  const g = G.loadPreset('bank');
  const pm = G.productionMutants(g, 'dep');
  assert.ok(pm.some((m) => m.op === 'DEL' && G.itemsText(m.items) === 'account amount'));
  assert.ok(pm.some((m) => m.op === 'DUP' && G.itemsText(m.items) === '"deposit" "deposit" account amount'));
  const t = G.randomString(g, G.mulberry32(3)).tree;
  const dm = G.derivationMutants(g, t);
  assert.ok(dm.some((m) => !m.valid) && dm.some((m) => m.valid)); // some mutants are still valid ("equivalent")
});

// ---------------------------------------------------------------- XML (§5.5)
test('XML: sample message valid, PDC gives 2 valid messages', () => {
  assert.ok(X.validateBooks(X.BOOKS_SCHEMA, X.SAMPLE_BOOKS).valid);
  const p = X.pdcMessages(X.BOOKS_SCHEMA);
  assert.equal(p.length, 2);
  p.forEach((m) => assert.ok(X.validateBooks(X.BOOKS_SCHEMA, m.books).valid));
});
test('XML: the book’s ten schema mutants, one stillborn', () => {
  const fm = X.facetMutants(X.BOOKS_SCHEMA);
  assert.equal(fm.length, 10);
  const d = fm.map((m) => X.distinguish(X.BOOKS_SCHEMA, m));
  assert.equal(d.filter((x) => x.stillborn).length, 1);
  assert.ok(d.every((x) => x.stillborn || !x.equivalent));
  assert.equal(d[2].invalid.desc, '<price>12.345</price>');
});
test('XML: well-formedness errors', () => {
  assert.ok(!X.validate(X.BOOKS_SCHEMA, '<books><book><title>a</book></books>').valid);
  assert.ok(!X.validate(X.BOOKS_SCHEMA, '<books></books><x/>').valid);
});

// ---------------------------------------------------------------- SMV (§5.4.2)
test('SMV: book machine transitions and killing sequence', () => {
  const t = Object.fromEntries(S.transitions(S.BOOK_MACHINE).map((x) => [x.from, x.to]));
  assert.deepEqual(t, { FF: 'TT', TT: 'FT', FT: 'TF', TF: 'TF' });
  const sites = S.constantSites(S.BOOK_MACHINE);
  const book = sites.find((x) => x.where === 'value' && x.v === 'y' && x.i === 2);
  const r = S.killingSequence(S.BOOK_MACHINE, S.applySite(S.BOOK_MACHINE, book));
  assert.deepEqual(r.seq, ['FF', 'TT', 'FT', 'TF']);
  const eq = sites.filter((s) => !S.killingSequence(S.BOOK_MACHINE, S.applySite(S.BOOK_MACHINE, s)).killed);
  assert.equal(eq.length, 1);
});
test('clause mutants of a && b follow Figure 5.3', () => {
  const d = S.clauseMutants('a && b'); // rows TT, TF, FT, FF
  const k = Object.fromEntries(d.mutants.map((m) => [m.label, m.kills.map((x) => (x ? 1 : 0)).join('')]));
  assert.deepEqual(k, { 'a → true': '0010', 'a → false': '1000', 'b → true': '0100', 'b → false': '1000' });
});

// ---------------------------------------------------------------- widget smoke tests with a tiny DOM shim
class Node0 {
  constructor(tag) { this.tagName = tag; this.childNodes = []; this.attrs = {}; this.listeners = {}; this.parentNode = null; this.style = {}; this.value = ''; this.checked = false; this._text = ''; this.classList = { add: (c) => { this.className = ((this.className || '') + ' ' + c).trim(); } }; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  get firstChild() { return this.childNodes[0] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k]; }
  addEventListener(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); }
  set textContent(t) { this.childNodes = []; this._text = String(t); }
  get textContent() { return this._text + this.childNodes.map((c) => c.textContent).join(''); }
  set innerHTML(t) { this.childNodes = []; this._text = String(t); }
}
class Text0 { constructor(t) { this.t = t; this.parentNode = null; this.childNodes = []; } get textContent() { return this.t; } }
globalThis.document = { createElement: (t) => new Node0(t), createElementNS: (ns, t) => new Node0(t), createTextNode: (t) => new Text0(t) };
const all = (n, out = []) => { out.push(n); (n.childNodes || []).forEach((c) => all(c, out)); return out; };
const fire = (n, ev, extra = {}) => (n.listeners[ev] || []).forEach((fn) => fn({ target: n, key: 'Enter', preventDefault() {}, stopPropagation() {}, ...extra }));

const widgets = (await import('./index.js')).default;
const ctx = () => { const m = new Map(); return { peek() {}, go() {}, storage: { get: (k) => m.get(k), set: (k, v) => m.set(k, JSON.parse(JSON.stringify(v))) }, theme: () => 'light', onThemeChange: () => () => {}, inDrawer: false }; };
for (const w of widgets) {
  test(`widget ${w.type}: demo mounts, survives clicking everything`, () => {
    const el = new Node0('div');
    const api = w.mount(el, w.demo, ctx());
    assert.ok(!all(el).some((n) => (n.className || '').includes('w-syn-err')), 'demo shows an error: ' + el.textContent.slice(0, 200));
    // click every button / clickable row a few rounds (re-render replaces nodes)
    for (let round = 0; round < 3; round++) {
      const clickable = all(el).filter((n) => n.listeners && (n.listeners.click || n.listeners.change));
      for (const n of clickable.slice(0, 60)) {
        if (n.listeners.change) { n.checked = !n.checked; if (n.tagName === 'select') { const opt = n.childNodes.find((o) => o.attrs && o.attrs.value); n.value = opt ? opt.attrs.value : ''; } fire(n, 'change'); }
        if (n.listeners.click) fire(n, 'click');
      }
      assert.ok(!all(el).some((n) => (n.className || '').includes('w-syn-err') && n.textContent.includes('could not start')), 'crashed after clicks');
    }
    api.destroy();
  });
  test(`widget ${w.type}: bad config shows no exception`, () => {
    const el = new Node0('div');
    const api = w.mount(el, { program: 42, src: 'int f( {', grammar: 'nope', text: 'x ::= y', predicate: 'a &&', site: 'zzz', presets: 7, tests: 'x', custom: [{ find: 1 }] }, { inDrawer: true });
    assert.ok(api && typeof api.destroy === 'function');
    api.destroy();
  });
}

// every widget block used in content/syntax.js mounts without an error box
const content = (await import('../../../content/syntax.js')).default;
const byType = new Map(widgets.map((w) => [w.type, w]));
for (const cpt of content.concepts) {
  (cpt.body || []).forEach((b, i) => {
    if (b.t !== 'widget') return;
    test(`content ${cpt.id}.body[${i}] (${b.type}) mounts cleanly`, () => {
      const w = byType.get(b.type);
      assert.ok(w, 'unknown widget type ' + b.type);
      const el = new Node0('div');
      const api = w.mount(el, b.config || {}, ctx());
      const bad = all(el).filter((n) => (n.className || '').includes('w-syn-err'));
      assert.ok(!bad.length, 'error shown: ' + (bad[0] && bad[0].textContent.slice(0, 200)));
      api.destroy();
    });
  });
}

console.log(`${passed} syntax tests passed${process.exitCode ? ' (with failures)' : ''}`);
