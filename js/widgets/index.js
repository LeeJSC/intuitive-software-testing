// Orchestrator-owned. Aggregates all widget packages (SPEC §7).
import foundations from './foundations/index.js';
import isp from './isp/index.js';
import graphs from './graphs/index.js';
import logic from './logic/index.js';
import syntax from './syntax/index.js';
import practice from './practice/index.js';

export const widgetPackages = { foundations, isp, graphs, logic, syntax, practice };
export const widgets = Object.values(widgetPackages).flat();
export const registry = Object.fromEntries(widgets.map((w) => [w.type, w]));
export default registry;
