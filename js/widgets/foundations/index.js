// Foundations widget package (SPEC §7). Default-exports the array of widget definitions.
import faultStepper from './fault-stepper.js';
import truthTable from './truth-table.js';
import coverageMeter from './coverage-meter.js';
import subsumption from './subsumption.js';
import courseMap from './course-map.js';
import { vModel, maturity, anatomy } from './process.js';
import { graphPlay, fsmSim, regexLab, counting, bnfDerive } from './playgrounds.js';

export default [
  faultStepper, truthTable, coverageMeter, subsumption, courseMap,
  vModel, maturity, anatomy,
  graphPlay, fsmSim, regexLab, counting, bnfDerive,
];
