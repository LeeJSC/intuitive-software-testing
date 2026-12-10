// Logic package — small instrumented programs used to practise logic coverage on code
// (reachability, internal variables, clause dependencies). DOM-free.
//
// `tritype` is our own re-telling of the book's classic TriTyp/Triang method (§3.3):
// same decision structure and the same coded internal variable triOut, but written
// with early returns. `thermostat` is an original example in the same spirit.
import { parse, evaluate, shortCircuitEvaluated } from './expr.js';

function build(def) {
  const preds = {};
  for (const p of def.preds) {
    const parsed = parse(p.expr);
    preds[p.id] = { ...p, ast: parsed.ast, clauses: parsed.clauses };
  }
  const prog = {
    ...def, preds,
    predList: def.preds.map((p) => preds[p.id]),
    run(input) {
      const trace = [];
      const P = (id, clauseVals, locals) => {
        const pr = preds[id];
        if (clauseVals.length !== pr.clauses.length) throw new Error(`clause count mismatch in ${id}`);
        const value = evaluate(pr.ast, clauseVals);
        trace.push({ id, line: pr.line, clauses: clauseVals.slice(), value, evaluated: shortCircuitEvaluated(pr.ast, clauseVals), locals: { ...(locals || {}) } });
        return value;
      };
      const output = def.body(input, P);
      return { trace, output, outputText: def.outputText ? def.outputText(output) : String(output) };
    },
  };
  return prog;
}

const TRI_NAMES = { 1: 'scalene', 2: 'isosceles', 3: 'equilateral', 4: 'not a triangle' };

export const tritype = build({
  id: 'tritype',
  title: 'triang() — a version of the book’s TriTyp',
  listing: [
    '// Classify a triangle from its three side lengths:',
    '// 1 = scalene, 2 = isosceles, 3 = equilateral, 4 = not a triangle',
    'static int triang(int s1, int s2, int s3) {',
    '  if (s1 <= 0 || s2 <= 0 || s3 <= 0)                    // P1',
    '    return 4;',
    '  int triOut = 0;   // coded count of equal sides (internal variable)',
    '  if (s1 == s2) triOut = triOut + 1;                    // P2',
    '  if (s1 == s3) triOut = triOut + 2;                    // P3',
    '  if (s2 == s3) triOut = triOut + 3;                    // P4',
    '  if (triOut == 0) {                                    // P5',
    '    if (s1 + s2 <= s3 || s2 + s3 <= s1 || s1 + s3 <= s2) // P6',
    '      return 4;',
    '    return 1;',
    '  }',
    '  if (triOut > 3)                                       // P7',
    '    return 3;',
    '  if (triOut == 1 && s1 + s2 > s3)                      // P8',
    '    return 2;',
    '  if (triOut == 2 && s1 + s3 > s2)                      // P9',
    '    return 2;',
    '  if (triOut == 3 && s2 + s3 > s1)                      // P10',
    '    return 2;',
    '  return 4;',
    '}',
  ],
  inputs: [
    { name: 's1', kind: 'int', min: -2, max: 20, def: 2 },
    { name: 's2', kind: 'int', min: -2, max: 20, def: 2 },
    { name: 's3', kind: 'int', min: -2, max: 20, def: 3 },
  ],
  preds: [
    { id: 'P1', line: 4, book: '42', expr: 's1 <= 0 || s2 <= 0 || s3 <= 0' },
    { id: 'P2', line: 7, book: '49', expr: 's1 == s2' },
    { id: 'P3', line: 8, book: '51', expr: 's1 == s3' },
    { id: 'P4', line: 9, book: '53', expr: 's2 == s3' },
    { id: 'P5', line: 10, book: '55', expr: 'triOut == 0' },
    { id: 'P6', line: 11, book: '59', expr: 's1 + s2 <= s3 || s2 + s3 <= s1 || s1 + s3 <= s2' },
    { id: 'P7', line: 15, book: '70', expr: 'triOut > 3' },
    { id: 'P8', line: 17, book: '72', expr: 'triOut == 1 && s1 + s2 > s3' },
    { id: 'P9', line: 19, book: '74', expr: 'triOut == 2 && s1 + s3 > s2' },
    { id: 'P10', line: 21, book: '76', expr: 'triOut == 3 && s2 + s3 > s1' },
  ],
  body({ s1, s2, s3 }, P) {
    if (P('P1', [s1 <= 0, s2 <= 0, s3 <= 0])) return 4;
    let triOut = 0;
    if (P('P2', [s1 === s2], { triOut })) triOut += 1;
    if (P('P3', [s1 === s3], { triOut })) triOut += 2;
    if (P('P4', [s2 === s3], { triOut })) triOut += 3;
    if (P('P5', [triOut === 0], { triOut })) {
      if (P('P6', [s1 + s2 <= s3, s2 + s3 <= s1, s1 + s3 <= s2], { triOut })) return 4;
      return 1;
    }
    if (P('P7', [triOut > 3], { triOut })) return 3;
    if (P('P8', [triOut === 1, s1 + s2 > s3], { triOut })) return 2;
    if (P('P9', [triOut === 2, s1 + s3 > s2], { triOut })) return 2;
    if (P('P10', [triOut === 3, s2 + s3 > s1], { triOut })) return 2;
    return 4;
  },
  outputText: (o) => `${o} (${TRI_NAMES[o]})`,
  *domain() {
    for (let a = 0; a <= 7; a++) for (let b = 0; b <= 7; b++) for (let c = 0; c <= 7; c++) yield { s1: a, s2: b, s3: c };
  },
});

export const thermostat = build({
  id: 'thermostat',
  title: 'heaterOn() — a thermostat with a boost mode',
  listing: [
    '// Should the heater run during this control cycle?',
    'static boolean heaterOn(int temp, int target, boolean boost, int boostTarget,',
    '                        int now, int lastStop, boolean sensorOk) {',
    '  final int GAP = 2;     // hysteresis band (degrees)',
    '  final int REST = 5;    // minutes the heater must rest between runs',
    '  if (!sensorOk)                                        // Q1',
    '    return false;        // fail safe: no reading, no heat',
    '  int rested = now - lastStop;     // internal variable',
    '  if ((temp < target - GAP || (boost && temp < boostTarget - GAP))',
    '      && rested >= REST)                                // Q2',
    '    return true;',
    '  return false;',
    '}',
  ],
  inputs: [
    { name: 'temp', kind: 'int', min: 5, max: 30, def: 17 },
    { name: 'target', kind: 'int', min: 10, max: 26, def: 21 },
    { name: 'boost', kind: 'bool', def: false },
    { name: 'boostTarget', kind: 'int', min: 10, max: 30, def: 25 },
    { name: 'now', kind: 'int', min: 0, max: 120, def: 30 },
    { name: 'lastStop', kind: 'int', min: 0, max: 120, def: 20 },
    { name: 'sensorOk', kind: 'bool', def: true },
  ],
  preds: [
    { id: 'Q1', line: 6, expr: '!sensorOk' },
    { id: 'Q2', line: 10, expr: '(temp < target - GAP || (boost && temp < boostTarget - GAP)) && rested >= REST' },
  ],
  body({ temp, target, boost, boostTarget, now, lastStop, sensorOk }, P) {
    const GAP = 2; const REST = 5;
    if (P('Q1', [sensorOk])) return false;
    const rested = now - lastStop;
    if (P('Q2', [temp < target - GAP, boost, temp < boostTarget - GAP, rested >= REST], { rested })) return true;
    return false;
  },
  outputText: (o) => (o ? 'true (heat)' : 'false (no heat)'),
  *domain() {
    for (const temp of [14, 17, 19, 21, 23, 26]) for (const target of [18, 21, 24]) for (const boost of [true, false])
      for (const boostTarget of [20, 25]) for (const [now, lastStop] of [[30, 20], [30, 28]]) for (const sensorOk of [true, false])
        yield { temp, target, boost, boostTarget, now, lastStop, sensorOk };
  },
});

export const PROGRAMS = { tritype, thermostat };

/** For each predicate of a program, the set of clause-rows (book numbering) reached by any domain input. */
export function reachableRows(prog) {
  const out = {};
  for (const p of prog.predList) out[p.id] = new Set();
  for (const input of prog.domain()) {
    const { trace } = prog.run(input);
    for (const t of trace) {
      const n = t.clauses.length;
      const r = t.clauses.reduce((m, v) => (m << 1) | (v ? 0 : 1), 0) + 1;
      void n;
      out[t.id].add(r);
    }
  }
  return out;
}

// ---------------------------------------------------------------- memory-seat FSM (book §3.5)
// A re-build of the book's car memory-seat state machine (Figure 3.5 / Table 3.7).
const CONTROLS = ['sideMirrors', 'seatBottom', 'lumbar', 'seatBack'];
export const memorySeat = (() => {
  const states = [
    { id: 1, name: 'Driver 1 configuration', x: 0.12, y: 0.15 },
    { id: 2, name: 'Driver 2 configuration', x: 0.88, y: 0.15 },
    { id: 3, name: 'Modified configuration', x: 0.5, y: 0.5 },
    { id: 4, name: 'New configuration Driver 1', x: 0.12, y: 0.87 },
    { id: 5, name: 'New configuration Driver 2', x: 0.88, y: 0.87 },
  ];
  const T = [];
  const add = (from, to, expr, group) => T.push({ id: `${from}-${to}${group ? '-' + group : ''}`, from, to, expr, group: group || null });
  const swap = (b) => `${b} && (gear = park || ignition = off)`;
  add(1, 2, swap('Button2'));
  add(2, 1, swap('Button1'));
  add(3, 1, swap('Button1'));
  add(3, 2, swap('Button2'));
  add(3, 4, 'Reset && Button1 && ignition = on');
  add(3, 5, 'Reset && Button2 && ignition = on');
  add(4, 1, 'ignition = off');
  add(5, 2, 'ignition = off');
  for (const s of [1, 2, 4, 5]) for (const c of CONTROLS) add(s, 3, `${c} && ignition = on`, c);
  const transitions = T.map((t) => { const p = parse(t.expr); return { ...t, ast: p.ast, clauses: p.clauses }; });
  const inputNames = ['Button1', 'Button2', 'Reset', ...CONTROLS];
  /** clause value from a concrete input { Button1, …, gearPark, ignitionOn } */
  const clauseValue = (clause, inp) => {
    if (clause === 'gear = park') return !!inp.gearPark;
    if (clause === 'ignition = on') return !!inp.ignitionOn;
    if (clause === 'ignition = off') return !inp.ignitionOn;
    return !!inp[clause];
  };
  /** concrete input that realises clause values for one transition (other inputs from base) */
  const inputFor = (tr, vals, base = {}) => {
    const inp = { gearPark: true, ignitionOn: true, ...Object.fromEntries(inputNames.map((k) => [k, false])), ...base };
    tr.clauses.forEach((c, i) => {
      if (c === 'gear = park') inp.gearPark = vals[i];
      else if (c === 'ignition = on') inp.ignitionOn = vals[i];
      else if (c === 'ignition = off') inp.ignitionOn = !vals[i];
      else inp[c] = vals[i];
    });
    return inp;
  };
  const enabled = (state, inp) => transitions.filter((t) => t.from === state && evaluate(t.ast, t.clauses.map((c) => clauseValue(c, inp))));
  /** next state: { next, fired: [transitions], ambiguous } */
  const step = (state, inp) => {
    const en = enabled(state, inp);
    const targets = [...new Set(en.map((t) => t.to))];
    return { next: targets.length === 1 ? targets[0] : state, fired: en, ambiguous: targets.length > 1 };
  };
  return { states, transitions, inputNames, clauseValue, inputFor, enabled, step };
})();
