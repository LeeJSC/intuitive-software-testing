// Practice package widgets (SPEC §7). Each file exports one widget definition;
// all algorithms live in ./logic/*.js (DOM-free, tested by ./_tests.mjs).
import regressionSelector from './regression-selector.js';
import stubsDrivers from './scaffold.js';
import cito from './cito.js';
import oracleLab from './oracle-lab.js';
import yoyo from './yoyo.js';
import coupling from './coupling.js';
import bypass from './bypass.js';
import realtime from './realtime.js';
import instrumenter from './instrumenter.js';
import schemata from './schemata.js';
import testability from './testability.js';

export default [
  regressionSelector,
  stubsDrivers,
  cito,
  oracleLab,
  yoyo,
  coupling,
  bypass,
  realtime,
  instrumenter,
  schemata,
  testability,
];
