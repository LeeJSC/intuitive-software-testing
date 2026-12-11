#!/usr/bin/env node
// Orchestrator-owned content/widget validator (SPEC §9).
// Usage: node tools/validate.mjs [--strict] [--only <pkg>]
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const strict = args.includes('--strict');
const onlyIdx = args.indexOf('--only');
const only = onlyIdx >= 0 ? args[onlyIdx + 1] : null;

const PKGS = ['foundations', 'isp', 'graphs', 'logic', 'syntax', 'practice'];
const PREFIX = { foundations: 'fnd-', isp: 'isp-', graphs: 'gr-', logic: 'lg-', syntax: 'syn-', practice: 'prc-' };
const ORDER = { foundations: [0, 11], isp: [20, 29], graphs: [30, 39], logic: [40, 49], syntax: [50, 59], practice: [60, 79] };
const ANCHORS = {
  foundations: 'sets boolean-logic truth-tables logical-equivalences implication directed-graphs graph-paths-and-cycles reachability regular-expressions grammars-bnf finite-state-machines counting-combinations java-essentials oo-essentials junit-basics program-state exceptions-and-control-flow why-test fault-error-failure rip-model testing-vs-debugging verification-vs-validation test-case-anatomy observability-controllability testing-levels beizer-maturity test-activities test-requirement coverage-criterion coverage-level infeasible-test-requirements subsumption good-criterion-traits generator-vs-recognizer four-structures black-box-white-box top-down-bottom-up static-vs-dynamic-testing',
  isp: 'input-domain partitioning interface-based-idm functionality-based-idm characteristics-blocks choosing-blocks-values boundary-values multiple-idms checking-idm all-combinations-coverage each-choice-coverage pair-wise-coverage t-wise-coverage base-choice-coverage multiple-base-choice-coverage isp-constraints isp-subsumption',
  graphs: 'graph-model test-path syntactic-semantic-reach sese-graph test-requirements-on-graphs node-coverage edge-coverage edge-pair-coverage complete-path-coverage specified-path-coverage simple-paths prime-paths prime-path-coverage round-trip-coverage tours-sidetrips-detours best-effort-touring defs-and-uses du-paths all-defs-coverage all-uses-coverage all-du-paths-coverage graph-subsumption cfg-construction data-flow-source-code call-graphs coupling-du-pairs design-graph-coverage sequencing-constraints fsm-testing use-case-graphs path-expressions counting-paths complementary-operations',
  logic: 'predicates-and-clauses predicate-coverage clause-coverage combinatorial-coverage determination active-clause-coverage gacc cacc racc inactive-clause-coverage logic-subsumption finding-determination finding-satisfying-values logic-in-programs logic-from-specifications logic-in-fsms dnf-basics implicant-coverage unique-true-points near-false-points karnaugh-maps dnf-fault-classes',
  syntax: 'syntax-based-testing bnf-coverage mutation-intuition ground-string mutant mutation-operator killing-mutants equivalent-mutants mutation-score mutation-coverage-criteria java-mutation-operators mutation-subsumes-others integration-mutation specification-mutation input-grammars invalid-input-generation regex-and-fsm-grammars',
  practice: 'regression-testing stubs-and-drivers integration-testing class-integration-test-order test-process-lifecycle test-plans test-oracles oo-testing-issues yo-yo-graph oo-fault-types oo-coupling-dataflow web-testing web-services-testing gui-testing real-time-testing instrumentation mutation-tool-building emergent-properties testability future-of-testing',
};
const BLOCK_FIELDS = {
  p: ['html'], h: ['text'], list: ['items'], callout: ['kind', 'html'], definition: ['term', 'html'],
  code: ['lang', 'src'], table: ['head', 'rows'], compare: ['items'], steps: ['items'],
  predict: ['q', 'reveal'], quiz: ['q', 'choices', 'answer', 'why'], exercise: ['prompt', 'solution'],
  widget: ['type', 'config'], html: ['html'],
};
const CALLOUTS = ['intuition', 'analogy', 'pitfall', 'key', 'book', 'aside'];
const LANGS = ['java', 'js', 'text', 'bnf'];
const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;


/** Pure checks for a quiz block (SPEC §4.3 + v1.1 §1 whyNot). Returns a list of messages. */
export function quizIssues(b) {
  const out = [];
  const ans = Array.isArray(b.answer) ? b.answer : [b.answer];
  const n = Array.isArray(b.choices) ? b.choices.length : -1;
  if (n < 0 || ans.some((a) => !Number.isInteger(a) || a < 0 || a >= n)) out.push('quiz answer out of range');
  if (b.whyNot !== undefined) {
    if (!Array.isArray(b.whyNot) || b.whyNot.length !== n) out.push(`quiz whyNot must be an array with one entry per choice (${n < 0 ? '?' : n})`);
    else if (b.whyNot.some((x) => typeof x !== 'string')) out.push("quiz whyNot entries must be strings ('' for correct choices)");
  }
  return out;
}

/** Pure checks for module-level fields beyond the required ones (SPEC v1.2 optional side trips). */
export function moduleIssues(m) {
  const out = [];
  if (m.optional !== undefined && typeof m.optional !== 'boolean') out.push('optional must be a boolean (true or false)');
  return out;
}

const isMain = !!process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) await main();

async function main() {
const errors = [];
const warnings = [];
const err = (pkg, msg) => (!only || pkg === only) && errors.push(`[${pkg}] ${msg}`);
const warn = (pkg, msg) => (!only || pkg === only) && warnings.push(`[${pkg}] ${msg}`);

async function load(rel) {
  return (await import(pathToFileURL(path.join(root, rel)).href)).default;
}

const content = {};
const widgetsByPkg = {};
for (const pkg of PKGS) {
  try { content[pkg] = await load(`content/${pkg}.js`); }
  catch (e) { err(pkg, `cannot import content/${pkg}.js: ${e.message}`); content[pkg] = { modules: [], concepts: [] }; }
  try { widgetsByPkg[pkg] = await load(`js/widgets/${pkg}/index.js`); }
  catch (e) { err(pkg, `cannot import js/widgets/${pkg}/index.js: ${e.message}`); widgetsByPkg[pkg] = []; }
}

// ---- widgets
const widgetTypes = new Map();
for (const pkg of PKGS) {
  const list = widgetsByPkg[pkg];
  if (!Array.isArray(list)) { err(pkg, 'widgets index must default-export an array'); continue; }
  for (const w of list) {
    if (!w || typeof w.type !== 'string') { err(pkg, 'widget without type'); continue; }
    if (!w.type.startsWith(PREFIX[pkg])) err(pkg, `widget type "${w.type}" must start with "${PREFIX[pkg]}"`);
    if (widgetTypes.has(w.type)) err(pkg, `duplicate widget type "${w.type}"`);
    widgetTypes.set(w.type, pkg);
    if (typeof w.mount !== 'function') err(pkg, `widget "${w.type}" has no mount()`);
    if (!w.title) warn(pkg, `widget "${w.type}" has no title`);
    if (!w.demo || typeof w.demo !== 'object') warn(pkg, `widget "${w.type}" has no demo config`);
  }
}

// ---- modules & concepts
const conceptById = new Map();
const moduleById = new Map();
const ownerOf = new Map();
for (const pkg of PKGS) {
  const c = content[pkg];
  if (!c || !Array.isArray(c.modules) || !Array.isArray(c.concepts)) { err(pkg, 'content must export { modules: [], concepts: [] }'); continue; }
  for (const m of c.modules) {
    if (!ID_RE.test(m.id || '')) err(pkg, `bad module id "${m.id}"`);
    if (moduleById.has(m.id)) err(pkg, `duplicate module id "${m.id}"`);
    moduleById.set(m.id, m); ownerOf.set('m:' + m.id, pkg);
    for (const f of ['title', 'part', 'order', 'blurb', 'concepts']) if (m[f] === undefined) err(pkg, `module ${m.id} missing ${f}`);
    if (!['toolkit', 'path'].includes(m.part)) err(pkg, `module ${m.id} part must be toolkit|path`);
    for (const msg of moduleIssues(m)) err(pkg, `module ${m.id}: ${msg}`);
    const [lo, hi] = ORDER[pkg];
    if (typeof m.order !== 'number' || m.order < (pkg === 'foundations' ? 0 : lo) || m.order > hi) err(pkg, `module ${m.id} order ${m.order} outside ${lo}-${hi}`);
  }
  for (const k of c.concepts) {
    if (!ID_RE.test(k.id || '')) err(pkg, `bad concept id "${k.id}"`);
    if (conceptById.has(k.id)) err(pkg, `duplicate concept id "${k.id}" (also in ${ownerOf.get('c:' + k.id)})`);
    conceptById.set(k.id, k); ownerOf.set('c:' + k.id, pkg);
  }
}

const linkRe = /data-c\s*=\s*["']([^"']+)["']/g;
function htmlStrings(block) {
  const out = [];
  const visit = (v) => { if (typeof v === 'string') out.push(v); else if (Array.isArray(v)) v.forEach(visit); else if (v && typeof v === 'object') Object.entries(v).forEach(([key, val]) => { if (key !== 'config' && key !== 'src') visit(val); }); };
  visit(block);
  return out;
}
function checkRef(pkg, where, id) {
  if (conceptById.has(id)) return;
  const anchorOwner = Object.entries(ANCHORS).find(([, s]) => s.split(' ').includes(id));
  if (anchorOwner && anchorOwner[0] !== pkg && !conceptById.has(id)) (strict ? err : warn)(pkg, `${where}: unresolved anchor "${id}" (owned by ${anchorOwner[0]})`);
  else if (strict) err(pkg, `${where}: unresolved reference "${id}"`);
  else warn(pkg, `${where}: unresolved reference "${id}"`);
}
function checkBlocks(pkg, where, blocks) {
  if (blocks === undefined) return;
  if (!Array.isArray(blocks)) return err(pkg, `${where} must be an array of blocks`);
  blocks.forEach((b, i) => {
    const w = `${where}[${i}]`;
    if (!b || !BLOCK_FIELDS[b.t]) return err(pkg, `${w}: unknown block type "${b && b.t}"`);
    for (const f of BLOCK_FIELDS[b.t]) if (b[f] === undefined) err(pkg, `${w} (${b.t}) missing "${f}"`);
    if (b.t === 'callout' && !CALLOUTS.includes(b.kind)) err(pkg, `${w}: callout kind "${b.kind}"`);
    if (b.t === 'code' && !LANGS.includes(b.lang)) err(pkg, `${w}: code lang "${b.lang}"`);
    if (b.t === 'quiz') for (const msg of quizIssues(b)) err(pkg, `${w}: ${msg}`);
    if (b.t === 'widget') {
      if (!widgetTypes.has(b.type)) {
        const foreign = PKGS.some((p) => p !== pkg && String(b.type).startsWith(PREFIX[p]));
        (strict || !foreign ? err : warn)(pkg, `${w}: unknown widget type "${b.type}"`);
      }
      if (typeof b.config !== 'object' || b.config === null) err(pkg, `${w}: widget config must be an object`);
      try { JSON.stringify(b.config); } catch { err(pkg, `${w}: widget config not JSON-serialisable`); }
    }
    for (const s of htmlStrings(b)) for (const m of s.matchAll(linkRe)) checkRef(pkg, w, m[1]);
  });
}

for (const pkg of PKGS) {
  const c = content[pkg];
  if (!c || !Array.isArray(c.concepts)) continue;
  for (const m of c.modules || []) {
    for (const id of m.concepts || []) {
      const k = conceptById.get(id);
      if (!k) err(pkg, `module ${m.id} lists missing concept "${id}"`);
      else if (k.module !== m.id) err(pkg, `concept ${id} listed in module ${m.id} but declares module ${k.module}`);
    }
  }
  for (const k of c.concepts) {
    const where = `concept ${k.id}`;
    for (const f of ['title', 'module', 'kind', 'hook', 'aliases', 'prereqs', 'related', 'bookRef', 'takeaways', 'body']) if (k[f] === undefined) err(pkg, `${where} missing ${f}`);
    if (!['lesson', 'refresher'].includes(k.kind)) err(pkg, `${where}: kind must be lesson|refresher`);
    const mod = moduleById.get(k.module);
    if (!mod) err(pkg, `${where}: unknown module ${k.module}`);
    else if (!mod.concepts.includes(k.id)) err(pkg, `${where}: not listed in its module ${k.module}`);
    if (typeof k.hook === 'string' && k.hook.length > 200) warn(pkg, `${where}: hook longer than 200 chars`);
    if (Array.isArray(k.body) && k.body.length < 3) warn(pkg, `${where}: body has fewer than 3 blocks`);
    for (const r of [...(k.prereqs || []), ...(k.related || [])]) checkRef(pkg, `${where} prereq/related`, r);
    if ((k.prereqs || []).includes(k.id)) err(pkg, `${where}: lists itself as prereq`);
    for (const s of k.takeaways || []) for (const m of String(s).matchAll(linkRe)) checkRef(pkg, `${where} takeaways`, m[1]);
    checkBlocks(pkg, `${where}.peek`, k.peek);
    if (Array.isArray(k.peek) && k.peek.length) {
      const peekWords = k.peek.filter((b) => b && b.t !== 'widget' && b.t !== 'code').map(({ t, ...rest }) => rest)
        .flatMap((b) => htmlStrings(b)).join(' ').replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;
      if (peekWords < 15) warn(pkg, `${where}: peek has only ${peekWords} words of text (add a 20–40 word recap before any widget)`);
    }
    checkBlocks(pkg, `${where}.body`, k.body);
  }
}

// anchors
for (const [pkg, s] of Object.entries(ANCHORS)) for (const id of s.split(' ')) {
  if (!conceptById.has(id)) err(pkg, `missing required anchor concept "${id}"`);
  else if (ownerOf.get('c:' + id) !== pkg) err(pkg, `anchor "${id}" defined by ${ownerOf.get('c:' + id)} instead of ${pkg}`);
}

// prereq cycles
const state = new Map();
function dfs(id, stack) {
  if (state.get(id) === 2) return; if (state.get(id) === 1) { const p = ownerOf.get('c:' + id); warn(p, `prereq cycle: ${[...stack.slice(stack.indexOf(id)), id].join(' -> ')}`); return; }
  state.set(id, 1); for (const p of conceptById.get(id)?.prereqs || []) if (conceptById.has(p)) dfs(p, [...stack, id]); state.set(id, 2);
}
for (const id of conceptById.keys()) dfs(id, []);

const counts = PKGS.map((p) => `${p}: ${content[p]?.concepts?.length || 0}c/${content[p]?.modules?.length || 0}m/${widgetsByPkg[p]?.length || 0}w`).join(', ');
for (const w of warnings) console.log('WARN ', w);
for (const e of errors) console.log('ERROR', e);
console.log(`\n${only ? `[only ${only}] ` : ''}${strict ? '[strict] ' : ''}${errors.length} errors, ${warnings.length} warnings — ${counts}`);
process.exit(errors.length ? 1 : 0);
}
