// isp package widgets (SPEC §7). Pure logic lives in combinatorics.js, partition.js,
// boundary.js and idmExamples.js (checked by _tests.mjs); the files below only build DOM.
import { partitionBuilder } from './partitionBuilder.js';
import { combinator } from './combinator.js';
import { boundaryLine } from './boundaryLine.js';
import { idmCompare } from './idmCompare.js';

export default [partitionBuilder, combinator, boundaryLine, idmCompare];
