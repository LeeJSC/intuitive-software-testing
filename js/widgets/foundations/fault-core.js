// DOM-free fault/error/failure engine for fnd-fault-stepper.
// Each program is written twice in instrumented JS: the faulty version (what is
// shipped) and the correct version (what the spec wants). Running both on the
// same input gives two state sequences; comparing them index-by-index gives the
// book's view: a state is in error if it is not the expected state.
//
// A state = the program counter (PC: the line/part about to execute) + the
// values of all variables in scope.

function tracer() {
  const steps = [];
  let reached = false;
  let reachIndex = -1;
  return {
    steps,
    get reachIndex() { return reachIndex; },
    at(line, vars, part = '') {
      const snap = {};
      for (const [k, v] of Object.entries(vars)) snap[k] = Array.isArray(v) ? v.slice() : v;
      steps.push({ line, part, vars: snap, fault: false });
    },
    reach() { if (!reached) { reached = true; reachIndex = steps.length - 1; if (steps.length) steps[steps.length - 1].fault = true; } },
    get reached() { return reached; },
  };
}

class Thrown extends Error { constructor(name) { super(name); this.exName = name; } }
const NPE = () => new Thrown('NullPointerException');
const AIOOBE = () => new Thrown('ArrayIndexOutOfBoundsException');
const len = (a) => { if (a === null) throw NPE(); return a.length; };
const idx = (a, i) => { if (a === null) throw NPE(); if (i < 0 || i >= a.length) throw AIOOBE(); return a[i]; };

function run(body, input, faulty) {
  const t = tracer();
  let result;
  try { result = { kind: 'return', value: body(t, input, faulty) }; }
  catch (e) {
    if (e instanceof Thrown) result = { kind: 'throw', value: e.exName };
    else throw e;
  }
  return { steps: t.steps, reached: t.reached, reachIndex: t.reachIndex, result };
}

export const PROGRAMS = {
  countZeros: {
    title: 'countZeros — a version of the book’s numZero',
    params: [{ name: 'x', type: 'int[]' }],
    src: [
      'public static int countZeros(int[] x) {',
      '  // Effects: if x == null throw NullPointerException',
      '  //          else return the number of occurrences of 0 in x',
      '  int count = 0;',
      '  for (int i = 1; i < x.length; i++) {',
      '    if (x[i] == 0) {',
      '      count++;',
      '    }',
      '  }',
      '  return count;',
      '}',
    ],
    faultLine: 5,
    faultNote: 'The loop starts at <code>i = 1</code>; Java arrays start at index 0.',
    fixed: { 5: '  for (int i = 0; i < x.length; i++) {' },
    presets: [{ x: [2, 7, 0] }, { x: [0, 7, 2] }, { x: [] }, { x: null }, { x: [0, 0] }],
    impossible: { 'reached-not-infected': 'Every run executes <code>i = 1</code>, so <code>i</code> is wrong right away: there is no input that reaches the fault without infecting the state.', 'not-reached': 'The faulty statement is the loop initialiser, which runs on every call.' },
    body(t, { x }, faulty) {
      t.at(4, { x });
      let count = 0;
      t.at(5, { x, count }, 'i = …');
      let i = faulty ? 1 : 0;
      t.reach();
      for (;;) {
        t.at(5, { x, count, i }, 'i < x.length');
        if (!(i < len(x))) break;
        t.at(6, { x, count, i });
        if (idx(x, i) === 0) { t.at(7, { x, count, i }); count++; }
        t.at(5, { x, count, i }, 'i++');
        i++;
      }
      t.at(10, { x, count });
      return count;
    },
  },

  ticketPrice: {
    title: 'ticketPrice — an off-by-one comparison',
    params: [{ name: 'age', type: 'int' }, { name: 'student', type: 'boolean' }],
    src: [
      'public static int ticketPrice(int age, boolean student) {',
      '  // Effects: if age < 0 return -1 (invalid input)',
      '  //          else children (12 and under) and students pay 6; others pay 12',
      '  if (age < 0) {',
      '    return -1;',
      '  }',
      '  boolean child = age < 12;',
      '  int price = 12;',
      '  if (child || student) {',
      '    price = 6;',
      '  }',
      '  return price;',
      '}',
    ],
    faultLine: 7,
    faultNote: 'Uses <code>&lt;</code> where the spec (“12 and under”) needs <code>&lt;=</code>.',
    fixed: { 7: '  boolean child = age <= 12;' },
    presets: [{ age: -3, student: false }, { age: 30, student: false }, { age: 12, student: true }, { age: 12, student: false }, { age: 5, student: false }],
    impossible: {},
    body(t, { age, student }, faulty) {
      t.at(4, { age, student });
      if (age < 0) { t.at(5, { age, student }); return -1; }
      t.at(7, { age, student });
      t.reach();
      const child = faulty ? age < 12 : age <= 12;
      t.at(8, { age, student, child });
      const price0 = 12;
      t.at(9, { age, student, child, price: price0 });
      let price = price0;
      if (child || student) { t.at(10, { age, student, child, price }); price = 6; }
      t.at(12, { age, student, child, price });
      return price;
    },
  },

  maxOf: {
    title: 'maxOf — a wrong starting value',
    params: [{ name: 'a', type: 'int[]' }],
    src: [
      'public static int maxOf(int[] a) {',
      '  // Effects: if a is null or empty throw an exception',
      '  //          else return the largest element of a',
      '  int max = 0;',
      '  for (int i = 0; i < a.length; i++) {',
      '    if (a[i] > max) {',
      '      max = a[i];',
      '    }',
      '  }',
      '  return max;',
      '}',
    ],
    faultLine: 4,
    faultNote: '<code>max</code> should start as <code>a[0]</code>, not 0 — 0 is not an element of the array.',
    fixed: { 4: '  int max = a[0];' },
    presets: [{ a: [0, 4] }, { a: [3, 5] }, { a: [-3, -5] }, { a: [] }],
    impossible: { 'not-reached': 'The faulty statement is the first line of the method: every call executes it.' },
    body(t, { a }, faulty) {
      t.at(4, { a });
      t.reach();
      let max = faulty ? 0 : idx(a, 0);
      t.at(5, { a, max }, 'i = 0');
      let i = 0;
      for (;;) {
        t.at(5, { a, max, i }, 'i < a.length');
        if (!(i < len(a))) break;
        t.at(6, { a, max, i });
        if (idx(a, i) > max) { t.at(7, { a, max, i }); max = a[i]; }
        t.at(5, { a, max, i }, 'i++');
        i++;
      }
      t.at(10, { a, max });
      return max;
    },
  },

  absDiff: {
    title: 'absDiff — a fault of omission',
    params: [{ name: 'a', type: 'int' }, { name: 'b', type: 'int' }],
    src: [
      'public static int absDiff(int a, int b) {',
      '  // Effects: return the distance |a - b| between a and b',
      '  int d = a - b;',
      '  // (missing code belongs here)',
      '  return d;',
      '}',
    ],
    faultLine: 4,
    faultNote: 'Code is <em>missing</em>: <code>if (d &lt; 0) d = -d;</code>. Even so, RIP applies — the program counter skips a statement it should execute.',
    fixed: { 4: '  if (d < 0) d = -d;' },
    presets: [{ a: 7, b: 2 }, { a: 2, b: 7 }, { a: 4, b: 4 }],
    impossible: { 'not-reached': 'The gap sits on the only path through the method.', 'reached-not-infected': 'The correct program always executes the missing <code>if</code>, so the faulty PC is always wrong right after line 3.' },
    body(t, { a, b }, faulty) {
      t.at(3, { a, b });
      let d = a - b;
      if (!faulty) {
        t.at(4, { a, b, d }, 'if (d < 0)');
        t.reach();
        if (d < 0) { t.at(4, { a, b, d }, 'd = -d'); d = -d; }
      }
      t.at(5, { a, b, d });
      if (faulty) t.reach(); // execution has passed the spot where code is missing
      return d;
    },
  },
};

export function parseValue(type, text) {
  const s = String(text ?? '').trim();
  if (type === 'boolean') {
    if (typeof text === 'boolean') return text;
    if (/^(true|t|1|yes)$/i.test(s)) return true;
    if (/^(false|f|0|no)$/i.test(s)) return false;
    throw new Error('Expected true or false');
  }
  if (type === 'int') {
    if (typeof text === 'number' && Number.isInteger(text)) return text;
    if (!/^-?\d{1,9}$/.test(s)) throw new Error('Expected a whole number (up to 9 digits)');
    return parseInt(s, 10);
  }
  if (type === 'int[]') {
    if (text === null || /^null$/i.test(s)) return null;
    if (Array.isArray(text)) { if (text.every(Number.isInteger)) return text.slice(); throw new Error('Array must hold whole numbers'); }
    const inner = s.replace(/^[[{]\s*/, '').replace(/\s*[\]}]$/, '').trim();
    if (inner === '') return [];
    const parts = inner.split(/\s*,\s*|\s+/);
    if (parts.length > 12) throw new Error('Keep arrays to 12 elements or fewer');
    return parts.map((p) => {
      if (!/^-?\d{1,6}$/.test(p)) throw new Error(`"${p}" is not a whole number`);
      return parseInt(p, 10);
    });
  }
  throw new Error('unknown type ' + type);
}

export function showValue(v) {
  if (v === undefined) return '—';
  if (v === null) return 'null';
  if (Array.isArray(v)) return '[' + v.join(', ') + ']';
  return String(v);
}

function sameState(s, e) {
  if (!s || !e) return false;
  if (s.line !== e.line || s.part !== e.part) return false;
  const ks = Object.keys(s.vars);
  const ke = Object.keys(e.vars);
  if (ks.length !== ke.length) return false;
  return ks.every((k) => showValue(s.vars[k]) === showValue(e.vars[k]));
}

// Runs faulty + correct versions; classifies the outcome.
// outcome: 'not-reached' | 'reached-not-infected' | 'infected-not-propagated' | 'failure'
export function analyse(programId, input) {
  const prog = PROGRAMS[programId];
  if (!prog) throw new Error('Unknown program ' + programId);
  const actual = run(prog.body, input, true);
  const expected = run(prog.body, input, false);
  const n = Math.max(actual.steps.length, expected.steps.length);
  let firstError = -1;
  const stepError = [];
  for (let k = 0; k < n; k++) {
    const bad = !sameState(actual.steps[k], expected.steps[k]);
    stepError.push(bad);
    if (bad && firstError < 0) firstError = k;
  }
  // If both traces agree step-by-step but one ended in an exception at a different point,
  // the end states differ; that is covered by result comparison below.
  const reached = actual.reached;
  const infected = firstError >= 0;
  const propagated = actual.result.kind !== expected.result.kind || showValue(actual.result.value) !== showValue(expected.result.value);
  let outcome;
  if (!reached) outcome = 'not-reached';
  else if (!infected && !propagated) outcome = 'reached-not-infected';
  else if (!propagated) outcome = 'infected-not-propagated';
  else outcome = 'failure';
  return { actual, expected, stepError, firstError, reached, infected: infected || propagated, propagated, outcome };
}

export const OUTCOMES = [
  { id: 'not-reached', label: 'Fault not reached', short: 'not R' },
  { id: 'reached-not-infected', label: 'Reached, but state not infected', short: 'R, not I' },
  { id: 'infected-not-propagated', label: 'Infected (error), but no failure', short: 'R+I, not P' },
  { id: 'failure', label: 'Failure: wrong output', short: 'R+I+P' },
];
