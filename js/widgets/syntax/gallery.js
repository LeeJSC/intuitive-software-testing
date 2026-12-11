// syn-operator-gallery — every mutation operator of the book's Chapter 5 with a before/after example
// and the fault it models or the test it forces. Program-level examples are generated live by the
// same mutation engine as the lab, so you can also type your own statement.
import { h, clear, tryLine, errorBox, btn, safeMount } from './dom.js';
import { buildMutants, PROGRAM_OPERATORS } from './mutate.js';

const P = (id) => PROGRAM_OPERATORS.find((o) => o.id === id);
// snippet: [declarations, statement]; why: what the operator models / forces
const PROGRAM = [
  { id: 'ABS', decl: 'int a, int x', stmt: 'x = 3 * a;', why: 'Forces every numeric expression to be negative, positive and zero at some point: failOnZero() dies only when the value is 0, abs() only when it is negative.', kind: 'heuristic' },
  { id: 'AOR', decl: 'int a, int b, int x', stmt: 'x = a + b;', why: 'Models typing the wrong arithmetic operator. leftOp/rightOp ask: does the other operand matter at all?', kind: 'mistake' },
  { id: 'ROR', decl: 'int m, int n', stmt: 'if (m > n) { }', why: 'Models off-by-one and wrong-direction comparisons. The true/false mutants force both branches (edge coverage); m >= n forces the boundary m == n.', kind: 'mistake' },
  { id: 'COR', decl: 'boolean a, boolean b', stmt: 'if (a && b) { }', why: 'Models mixing up && and || (or & and &&). Replacing the whole predicate by a clause forces each clause to matter — the root of active clause coverage.', kind: 'mistake' },
  { id: 'SOR', decl: 'int m, int a, int x', stmt: 'x = m << a;', why: 'Models shifting the wrong way or using a signed instead of unsigned shift.', kind: 'mistake' },
  { id: 'LOR', decl: 'int m, int n, int x', stmt: 'x = m & n;', why: 'Models confusing bitwise and / or / xor on integers.', kind: 'mistake' },
  { id: 'ASR', decl: 'int x', stmt: 'x += 3;', why: 'Models using the wrong compound assignment.', kind: 'mistake' },
  { id: 'UOI', decl: 'int a, int x', stmt: 'x = 3 * a;', why: 'Models a forgotten minus sign (or a forgotten !). Note: inserting unary + never changes an int — those mutants are always equivalent.', kind: 'mistake' },
  { id: 'UOD', decl: 'int a, int b', stmt: 'if (!(a > -b)) { }', why: 'Models a stray negation or sign: does each unary operator actually matter?', kind: 'mistake' },
  { id: 'SVR', decl: 'int a, int b, int x', stmt: 'x = a * b;', why: 'Models using the wrong variable. Produces many mutants (about V² for V variables); the book notes it is not needed for an effective set but handy in examples.', kind: 'mistake' },
  { id: 'BSR', decl: 'int a, int b, int x', stmt: 'x = a * b;', why: 'Bomb() fails as soon as it runs, so killing it only requires reaching the statement: BSR yields node (statement) coverage.', kind: 'heuristic' },
  { id: 'SDL', decl: 'int a, int b, int x', stmt: 'x = a * b;', why: 'Mothra’s statement deletion: every statement must make a difference to the output. With strong mutation, killing deletions of definitions yields all-defs data-flow coverage.', kind: 'heuristic' },
];

const INTEGRATION = [
  { id: 'IPVR', name: 'Integration Parameter Variable Replacement', before: 'total = price(qty, rate);', after: ['total = price(stock, rate);   // qty → another int in scope'], why: 'Models passing the wrong (but type-correct) variable to a method.' },
  { id: 'IUOI', name: 'Integration Unary Operator Insertion', before: 'total = price(qty, rate);', after: ['total = price(qty++, rate);', 'total = price(--qty, rate);', 'total = price(-qty, rate);'], why: 'Models off-by-one or sign mistakes in the values handed across an interface.' },
  { id: 'IPEX', name: 'Integration Parameter Exchange', before: 'big = max(a, b);', after: ['big = max(b, a);'], why: 'Models swapped arguments of the same type — a classic interface fault the compiler cannot see.' },
  { id: 'IMCD', name: 'Integration Method Call Deletion', before: 'total = price(qty, rate);', after: ['total = 0;   // call removed, default value used'], why: 'Is the call needed at all? Killing it needs a test where the callee’s result matters.' },
  { id: 'IREM', name: 'Integration Return Expression Modification', before: 'return base + tax;   // inside price()', after: ['return base - tax;   // AOR on the return', 'return -(base + tax);   // UOI on the return'], why: 'Mutates what leaves the callee so tests must check the value the caller receives.' },
];

// "Which test kills it?" for the hand-written integration and OO cards (our own reasoning, RIP style)
const KILL = {
  IPVR: 'Reach the call with qty ≠ stock, where price() depends on its first argument, and check total.',
  IUOI: 'For --qty and -qty: any checked call where the changed argument changes price() (for -qty, qty ≠ 0). For qty++: price() still gets the old value, so only a test that uses or checks qty after the call kills it.',
  IPEX: 'None — max is symmetric, so this IPEX mutant is equivalent. On a callee where order matters (say subtract), any test with a ≠ b kills it.',
  IMCD: 'Any test where price(qty, rate) is not 0 and total is checked.',
  IREM: 'For base − tax: a test with tax ≠ 0. For −(base + tax): a test with base + tax ≠ 0. The returned value must reach a check.',
  AMC: 'Widening access rarely changes behaviour, so such mutants are often equivalent; narrowing it while another class uses the member makes a stillborn mutant. AMC mostly asks a design question.',
  HVD: 'A test in which Child\'s and Parent\'s copies of size hold different values and the result depends on which one Child\'s code reads.',
  HVI: 'A test in which inherited code sets Parent\'s size but a Child method now reads its own new (default) size — for example Parent.size ≠ 0.',
  OMD: 'Call draw() on an object whose actual type is Child and check something only Child\'s version produces.',
  OMM: 'A test where the order matters: super.reset() reads or writes state that the moved statement also changes, and that state is checked afterwards.',
  OMR: 'Call m() on a Stack and check a result that depends on which f() runs.',
  SKD: 'A test where super.area() and the local area() return different values.',
  PCD: 'A test whose result depends on a field that super(n) sets differently from the default Parent() constructor.',
  ATC: 'A test that calls a method the sibling class implements differently, through the mutated object.',
  DTC: 'Method calls still bind by the actual type, so only a hidden field or an overloaded call resolved by the declared type can differ — a test must hit one of those (or the mutant is stillborn or equivalent).',
  PTC: 'As for DTC: a test where a hidden field or an overload resolved by the parameter\'s declared type gives a different result inside the method.',
  RTC: 'A test where the two objects hold different state and the reference is used afterwards.',
  'OMC-ovl': 'Call the overload whose body was swapped with arguments for which the two bodies give different results.',
  'OMD-ovl': 'Call the deleted overload: the call now resolves to another overload (if it still compiles), which must behave differently for the test\'s arguments.',
  'AOC-ovl': 'A test where the overload selected by the new argument order computes a different result.',
  'ANC-ovl': 'A test where the overload with the other number of arguments computes a different result.',
  TKD: 'A test where the local or parameter x differs from the field this.x at that point.',
  SMC: 'Two instances: change the field through one and read it through the other (shared static vs per-object copy).',
  VID: 'A test that reads the member before anything else assigns it, where the declared initial value differs from the default.',
  DCD: 'A test that creates the object with new C() and depends on something the user-written constructor sets.',
};

const OO = [
  { group: 'Information hiding', id: 'AMC', name: 'Access Modifier Change', before: 'private int balance;', after: ['public int balance;', 'protected int balance;', 'int balance;   // package'], why: 'Is the access level right? Killed only when the new level denies access or creates a name clash.' },
  { group: 'Inheritance', id: 'HVD', name: 'Hiding Variable Deletion', before: 'class Child extends Parent { int size; … }', after: ['class Child extends Parent { … }   // Child now uses Parent.size'], why: 'Models forgetting that the child should have its own (hiding) field.' },
  { group: 'Inheritance', id: 'HVI', name: 'Hiding Variable Insertion', before: 'class Child extends Parent { … }', after: ['class Child extends Parent { int size; … }   // hides Parent.size'], why: 'Models accidentally shadowing an inherited field.' },
  { group: 'Inheritance', id: 'OMD', name: 'Overriding Method Deletion', before: 'class Child extends Parent { void draw() {…} }', after: ['class Child extends Parent { }   // Parent.draw() is used'], why: 'Checks that calls reach the intended (overriding) method.' },
  { group: 'Inheritance', id: 'OMM', name: 'Overridden Method Moving', before: 'void reset() { super.reset(); count = 0; }', after: ['void reset() { count = 0; super.reset(); }'], why: 'Models calling the parent’s version at the wrong moment (first/last, one statement up or down).' },
  { group: 'Inheritance', id: 'OMR', name: 'Overridden Method Rename', before: 'class List { void m() { f(); } void f() {…} }  class Stack extends List { void f() {…} }', after: ['class List { void m() { f(); } void f_renamed() {…} }   // overriding no longer affects List'], why: 'Checks whether an overriding method interferes with the parent’s other methods (m() calling f()).' },
  { group: 'Inheritance', id: 'SKD', name: 'Super Keyword Deletion', before: 'return super.area() * 2;', after: ['return area() * 2;   // now the local version'], why: 'Checks that hidden/overridden members are used where intended.' },
  { group: 'Inheritance', id: 'PCD', name: 'Parent Constructor Deletion', before: 'Child(int n) { super(n); … }', after: ['Child(int n) { … }   // default Parent() is used'], why: 'Killed only if the default parent constructor leaves the object in a wrong state.' },
  { group: 'Polymorphism', id: 'ATC', name: 'Actual Type Change', before: 'Shape s = new Circle();', after: ['Shape s = new Ellipse();   // another type in the family'], why: 'Is the right concrete class instantiated?' },
  { group: 'Polymorphism', id: 'DTC', name: 'Declared Type Change', before: 'Circle s = new Circle();', after: ['Shape s = new Circle();   // an ancestor type'], why: 'Does behaviour depend on the declared type (hidden fields, overloads)?' },
  { group: 'Polymorphism', id: 'PTC', name: 'Parameter Type Change', before: 'void paint(Circle c)', after: ['void paint(Shape c)'], why: 'Same as DTC, for parameters.' },
  { group: 'Polymorphism', id: 'RTC', name: 'Reference Type Change', before: 'Object o = anInteger;', after: ['Object o = aString;   // another compatible object'], why: 'Models assigning the wrong object to a polymorphic reference.' },
  { group: 'Overloading', id: 'OMC', name: 'Overloading Method Change', before: 'void put(int k) {A}   void put(String k) {B}', after: ['void put(int k) {B}   void put(String k) {A}'], why: 'Are the overloaded versions invoked appropriately?' },
  { group: 'Overloading', id: 'OMD', name: 'Overloading Method Deletion', before: 'void put(int k) {…}   void put(long k) {…}', after: ['void put(long k) {…}   // calls with an int now widen to long'], why: 'Forces every overloaded method to be invoked; if nothing breaks, a call may reach the wrong version. (Same acronym as overriding-method deletion in the book.)' },
  { group: 'Overloading', id: 'AOC', name: 'Argument Order Change', before: 'log("x", 3);', after: ['log(3, "x");   // matches another overload'], why: 'Models calling the wrong overload by argument order.' },
  { group: 'Overloading', id: 'ANC', name: 'Argument Number Change', before: 'draw(p, 2);', after: ['draw(p);   // the 1-argument overload'], why: 'Models calling the wrong overload by argument count (new arguments get default values).' },
  { group: 'Java-specific', id: 'TKD', name: 'this Keyword Deletion', before: 'this.size = size;', after: ['size = size;   // assigns the parameter to itself'], why: 'Checks that member variables hidden by parameters/locals are used correctly.' },
  { group: 'Java-specific', id: 'SMC', name: 'Static Modifier Change', before: 'static int count;', after: ['int count;   // now one copy per object'], why: 'Validates the choice between class (static) and instance variables.' },
  { group: 'Java-specific', id: 'VID', name: 'Variable Initialization Deletion', before: 'int limit = 10;   // a field', after: ['int limit;   // default value 0'], why: 'Checks that field initializations matter.' },
  { group: 'Java-specific', id: 'DCD', name: 'Default Constructor Delete', before: 'Account() { balance = 100; }', after: ['// removed: Java’s implicit default constructor is used'], why: 'Checks that a user-written no-argument constructor is implemented properly.' },
];

const GRAMMAR = [
  { id: 'NTR', name: 'Nonterminal Replacement', before: 'dep ::= "deposit" account amount', after: ['dep ::= "deposit" amount amount', 'dep ::= "deposit" account digit'], why: 'Produces inputs with a wrong kind of field. Restrict to compatible nonterminals or the strings get uselessly far from valid ones.' },
  { id: 'TR', name: 'Terminal Replacement', before: 'amount ::= "$" digit+ "." digit{2}', after: ['amount ::= "." digit+ "." digit{2}', 'amount ::= "$" digit+ "$" digit{2}'], why: 'Wrong punctuation or keywords: does the parser reject them?' },
  { id: 'DEL', name: 'Terminal and Nonterminal Deletion', before: 'dep ::= "deposit" account amount', after: ['dep ::= account amount', 'dep ::= "deposit" amount', 'dep ::= "deposit" account'], why: 'Missing fields — one of the most common malformed inputs.' },
  { id: 'DUP', name: 'Terminal and Nonterminal Duplication', before: 'dep ::= "deposit" account amount', after: ['dep ::= "deposit" "deposit" account amount', 'dep ::= "deposit" account account amount'], why: 'The “stutter” operator: repeated fields.' },
];
const SPEC = [
  { id: 'CR', name: 'Constant Replacement (SMV)', before: 'next(y) := case … !x & y : false; … esac;', after: ['next(y) := case … !x & y : true; … esac;'], why: 'Changes one transition of the state machine. A model checker finds a state sequence the original allows but the mutant does not — that sequence is the test.' },
];

export const operatorGallery = {
  type: 'syn-operator-gallery',
  title: 'Mutation operator gallery',
  demo: { family: 'program' },
  mount(el, config, ctx) { return safeMount(el, () => build(el, config || {}, ctx || {})); },
};

function build(el, cfg) {
  const families = [
    { id: 'program', label: 'Program (unit)' },
    { id: 'integration', label: 'Integration' },
    { id: 'oo', label: 'Object-oriented' },
    { id: 'grammar', label: 'Input grammar' },
    { id: 'spec', label: 'Specification' },
  ];
  const allowed = Array.isArray(cfg.families) ? families.filter((f) => cfg.families.includes(f.id)) : families;
  const state = { fam: allowed.some((f) => f.id === cfg.family) ? cfg.family : allowed[0].id, op: cfg.operator || null, own: '' };

  function render() {
    clear(el);
    el.appendChild(tryLine('pick an operator to see what it changes and which fault or test it is designed for.' + (state.fam === 'program' ? ' Type your own statement to watch the engine mutate it.' : '')));
    if (allowed.length > 1) {
      const seg = h('div', { class: 'w-syn-seg', role: 'tablist' });
      for (const f of allowed) seg.appendChild(h('button', { type: 'button', role: 'tab', class: state.fam === f.id ? 'is-on' : '', 'aria-selected': state.fam === f.id ? 'true' : 'false', on: { click: () => { state.fam = f.id; state.op = null; render(); } } }, f.label));
      el.appendChild(h('div', { class: 'w-syn-toolbar' }, seg));
    }
    const list = state.fam === 'program' ? PROGRAM.map((o) => ({ ...o, name: P(o.id).name })) : state.fam === 'integration' ? INTEGRATION : state.fam === 'oo' ? OO : state.fam === 'grammar' ? GRAMMAR : SPEC;
    const chips = h('div', { class: 'w-syn-ops' });
    let lastGroup = null;
    list.forEach((o, i) => {
      if (o.group && o.group !== lastGroup) { chips.appendChild(h('span', { class: 'w-syn-label w-syn-grouplabel' }, o.group + ':')); lastGroup = o.group; }
      const key = o.id + ':' + i;
      chips.appendChild(h('button', { type: 'button', class: 'w-syn-chip' + (state.op === key || (!state.op && i === 0) ? ' is-on' : ''), title: o.name, on: { click: () => { state.op = key; render(); } } }, o.id));
    });
    el.appendChild(chips);
    const idx = state.op ? list.findIndex((o, i) => o.id + ':' + i === state.op) : 0;
    const op = list[Math.max(0, idx)];
    el.appendChild(state.fam === 'program' ? programCard(op) : staticCard(op));
  }

  function programCard(o) {
    const card = h('div', { class: 'w-syn-card' });
    card.appendChild(h('h4', { class: 'w-syn-cardtitle' }, `${o.id} — ${o.name}`));
    const stmt = state.own && state.ownOp === o.id ? state.own : o.stmt;
    const src = `void example(${o.decl}) { ${stmt} }`;
    const r = buildMutants(src, { ops: [o.id] });
    card.appendChild(h('div', { class: 'w-syn-label' }, `Variables in scope: ${o.decl}`));
    card.appendChild(h('pre', { class: 'w-syn-code' }, stmt));
    if (r.errors.length) card.appendChild(errorBox('Cannot parse that statement: ' + r.errors[0].message));
    else {
      card.appendChild(h('div', { class: 'w-syn-label' }, `${r.mutants.length} mutant${r.mutants.length === 1 ? '' : 's'} (each is a separate program):`));
      const pre = h('pre', { class: 'w-syn-code w-syn-mutlist' });
      for (const m of r.mutants) pre.appendChild(h('span', { class: 'w-syn-ln' }, src.slice(0, m.s).replace(/^void example\([^)]*\) \{ /, '') + m.text + src.slice(m.e).replace(/ \}$/, '')));
      card.appendChild(pre);
      if (!r.mutants.length) card.appendChild(h('p', { class: 'w-syn-note' }, 'This operator does not apply to that statement.'));
    }
    card.appendChild(h('p', null, h('b', null, o.kind === 'heuristic' ? 'Forces a testing heuristic: ' : 'Models a programmer mistake: '), o.why));
    const inp = h('input', { type: 'text', class: 'w-syn-in w-syn-in-wide', value: state.own && state.ownOp === o.id ? state.own : o.stmt, 'aria-label': 'your own statement' });
    const go = () => { state.own = inp.value; state.ownOp = o.id; render(); };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    card.appendChild(h('div', { class: 'w-syn-toolbar' }, inp, btn('Mutate', go), btn('Book example', () => { state.own = ''; render(); }, 'w-syn-btn-ghost')));
    return card;
  }
  function staticCard(o) {
    const card = h('div', { class: 'w-syn-card' });
    card.appendChild(h('h4', { class: 'w-syn-cardtitle' }, `${o.id} — ${o.name}`));
    card.appendChild(h('div', { class: 'w-syn-label' }, 'Original'));
    card.appendChild(h('pre', { class: 'w-syn-code' }, o.before));
    card.appendChild(h('div', { class: 'w-syn-label' }, 'Mutant(s)'));
    card.appendChild(h('pre', { class: 'w-syn-code w-syn-mutlist' }, o.after.map((a) => h('span', { class: 'w-syn-ln' }, a))));
    card.appendChild(h('p', null, h('b', null, 'Why: '), o.why));
    const kill = KILL[o.group ? o.id + (o.group === 'Overloading' ? '-ovl' : '') : o.id];
    if (kill) card.appendChild(h('details', { class: 'w-syn-kill' }, h('summary', null, 'Which test kills it? (think first, then open)'), h('p', null, kill)));
    return card;
  }

  render();
  return { destroy() { clear(el); } };
}
