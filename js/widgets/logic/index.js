// Logic package widgets (SPEC §7). Pure logic lives in expr.js, boolfn.js, criteria.js,
// dnf.js and programs.js (DOM-free, tested by _tests.mjs).
import lab from './lab.js';
import xor from './xor.js';
import kmap from './kmap.js';
import faults, { hierarchyWidget } from './faults.js';
import code from './code.js';
import fsm from './fsm.js';
import subsumption from './subsumption.js';
import transform from './transform.js';

export default [lab, xor, kmap, faults, hierarchyWidget, code, fsm, subsumption, transform];
