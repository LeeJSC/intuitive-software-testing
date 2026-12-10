// Testability as RIP sensitivity (book §9.2, Voas's model). Pure logic.
// Program (inputs a, b drawn from a usage distribution):
//   L1: s = a + b;
//   L2: if (a > 90) s = s - 10;
//   L3: m = s % 7;
//   output: m > 3   (design 'bool')  |  m  (design 'num')  |  s and m  (design 'state')
// One fault is planted per location; sampling estimates reach, infection and propagation.
import { rng, randInt } from './rng.js';

export const LOCATIONS = [
  { id: 'L1', code: 's = a + b;', mutant: 's = a - b;' },
  { id: 'L2', code: 'if (a > 90) s = s - 10;', mutant: 'if (a > 90) s = s - 11;' },
  { id: 'L3', code: 'm = s % 7;', mutant: 'm = s % 8;' },
];

function exec(a, b, faultAt) {
  let reached = { L1: true, L2: false, L3: true };
  let s = faultAt === 'L1' ? a - b : a + b;
  const afterL1 = s;
  if (a > 90) { reached.L2 = true; s = faultAt === 'L2' ? s - 11 : s - 10; }
  const afterL2 = s;
  const m = faultAt === 'L3' ? s % 8 : s % 7;
  return { reached, state: { L1: afterL1, L2: afterL2, L3: m }, s, m };
}

function output(r, design) {
  if (design === 'num') return String(r.m);
  if (design === 'state') return `${r.s}|${r.m}`;
  return String(r.m > 3);
}

/**
 * Estimate sensitivity of every location.
 * opts: { design: 'bool'|'num'|'state', aMin: 0..99, samples, seed }
 * returns { rows: [{ id, reach, infect, propagate, sensitivity }], testability, weakest }
 * reach = P(location executed); infect = P(state differs | reached); propagate = P(output differs | infected)
 */
export function estimate({ design = 'bool', aMin = 0, samples = 2000, seed = 11 } = {}) {
  const lo = Math.max(0, Math.min(99, Math.trunc(aMin)));
  const rows = LOCATIONS.map((loc) => {
    const r = rng(seed);
    let reach = 0; let infect = 0; let prop = 0;
    for (let k = 0; k < samples; k++) {
      const a = randInt(r, lo, 99); const b = randInt(r, 0, 99);
      const good = exec(a, b, null); const bad = exec(a, b, loc.id);
      if (!good.reached[loc.id]) continue;
      reach++;
      if (good.state[loc.id] === bad.state[loc.id]) continue;
      infect++;
      if (output(good, design) !== output(bad, design)) prop++;
    }
    return {
      id: loc.id,
      reach: reach / samples,
      infect: reach ? infect / reach : 0,
      propagate: infect ? prop / infect : 0,
      sensitivity: prop / samples,
    };
  });
  const weakest = rows.reduce((w, x) => (x.sensitivity < w.sensitivity ? x : w), rows[0]);
  return { rows, testability: weakest.sensitivity, weakest: weakest.id };
}
