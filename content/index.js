// Orchestrator-owned. Aggregates all content packages (order matters: SPEC §3).
import foundations from './foundations.js';
import isp from './isp.js';
import graphs from './graphs.js';
import logic from './logic.js';
import syntax from './syntax.js';
import practice from './practice.js';

export const packages = { foundations, isp, graphs, logic, syntax, practice };
export const modules = Object.values(packages).flatMap((p) => p.modules || []);
export const concepts = Object.values(packages).flatMap((p) => p.concepts || []);
export default { modules, concepts };
