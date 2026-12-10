// graphs package widgets (SPEC §7). gr-graph is the shared graph widget other packages may use.
import grGraph from './w-graph.js';
import grPrime from './w-prime.js';
import grCodeCfg from './w-codecfg.js';
import grDataflow from './w-dataflow.js';
import grSubsume from './w-subsume.js';
import grFsm from './w-fsm.js';
import grPathExpr from './w-pathexpr.js';
import { seqWidget, compWidget } from './w-ops.js';

export default [grGraph, grPrime, grCodeCfg, grDataflow, grSubsume, grFsm, grPathExpr, seqWidget, compWidget];
