// Mutant schema generation (MSG, book §8.2.3) on a Newton square-root routine. Pure logic.
// The statement `delta = newGuess - guess;` (location 44) is replaced by the metamethod call
// `delta = arithOp(newGuess, guess, 44);`. One compiled "metamutant" runs every AOR mutant:
// a global parameter says which mutant is live.

export const AOR_MUTANTS = [
  { id: 0, label: 'original:  newGuess - guess', op: (l, r) => l - r },
  { id: 1, label: 'newGuess + guess', op: (l, r) => l + r },
  { id: 2, label: 'newGuess * guess', op: (l, r) => l * r },
  { id: 3, label: 'newGuess / guess', op: (l, r) => l / r },
  { id: 4, label: 'newGuess ** guess', op: (l, r) => l ** r },
  { id: 5, label: 'newGuess % guess', op: (l, r) => l % r },
  { id: 6, label: 'newGuess   (right operand deleted)', op: (l) => l },
  { id: 7, label: 'guess      (left operand deleted)', op: (l, r) => r },
];

export const SOURCE = [
  'double mySqrt(double x) {',
  '  double guess = (x > 1) ? x / 2 : 1;',
  '  while (true) {',
  '    double newGuess = (guess + x / guess) / 2;',
  '    double delta = newGuess - guess;            // location 44',
  '    guess = newGuess;',
  '    if (Math.abs(delta) < 1e-9) return guess;',
  '  }',
  '}',
];

export const METAMUTANT = [
  'static int liveMutant;          // set from the command line: which mutant runs',
  '',
  'double mySqrt(double x) {',
  '  double guess = (x > 1) ? x / 2 : 1;',
  '  while (true) {',
  '    double newGuess = (guess + x / guess) / 2;',
  '    double delta = arithOp(newGuess, guess, 44);   // metamethod call',
  '    guess = newGuess;',
  '    if (Math.abs(delta) < 1e-9) return guess;',
  '  }',
  '}',
  '',
  'double arithOp(double l, double r, int loc) {',
  '  if (loc == 44) switch (liveMutant) {',
  '    case 1: return l + r;    case 2: return l * r;',
  '    case 3: return l / r;    case 4: return Math.pow(l, r);',
  '    case 5: return l % r;    case 6: return l;   case 7: return r;',
  '  }',
  '  return l - r;              // not this location, or mutant 0: original',
  '}',
];

/** Run the metamutant with a given live mutant. Counts loop iterations ("instructions"). */
export function runMeta(x, liveMutant = 0, { maxSteps = 100000 } = {}) {
  const m = AOR_MUTANTS.find((k) => k.id === liveMutant) || AOR_MUTANTS[0];
  const arithOp = (l, r, loc) => (loc === 44 ? m.op(l, r) : l - r);
  let guess = x > 1 ? x / 2 : 1; let steps = 0;
  try {
    while (true) {
      steps++;
      if (steps > maxSteps) return { status: 'limit', steps, value: guess };
      const newGuess = (guess + x / guess) / 2;
      const delta = arithOp(newGuess, guess, 44);
      guess = newGuess;
      if (Math.abs(delta) < 1e-9) return { status: 'ok', steps, value: guess };
    }
  } catch (e) {
    return { status: 'crash', steps, value: null, error: String(e && e.message) };
  }
}

/**
 * Mutation-system verdict for one test x: run the original, then the mutant with a step budget of
 * `factor` times the original's steps (the classic interpreter rule, factor 10).
 */
export function verdict(x, liveMutant, factor = 10) {
  const orig = runMeta(x, 0);
  const budget = Math.max(1, orig.steps * factor);
  const mut = runMeta(x, liveMutant, { maxSteps: budget });
  let outcome;
  if (mut.status === 'limit') outcome = 'killed (presumed infinite loop)';
  else if (mut.status === 'crash') outcome = 'killed (crash)';
  else if (Object.is(mut.value, orig.value) || mut.value === orig.value) outcome = 'alive (same output)';
  else outcome = 'killed (different output)';
  return { orig, mut, budget, outcome, killed: outcome.startsWith('killed') };
}

/**
 * Rough cost model (seconds) for running M mutants against T tests.
 * run = time of one test on compiled code, compile = time to compile+link the program once.
 */
export function architectureCosts({ mutants = 100, tests = 20, run = 0.01, compile = 2, interpSlowdown = 10, schemaOverhead = 1.15 } = {}) {
  const runs = mutants * tests;
  return [
    { id: 'interp', label: 'Interpretation', seconds: compile * 0.2 + runs * run * interpSlowdown, note: 'parse once into an intermediate form; every run is interpreted (~10× slower)' },
    { id: 'separate', label: 'Separate compilation', seconds: mutants * compile + runs * run, note: 'every mutant is a separate program: compile + link each one' },
    { id: 'schema', label: 'Mutant schemata (MSG)', seconds: compile + runs * run * schemaOverhead, note: 'compile ONE metamutant; each run pays a little for metamethod calls' },
  ];
}
