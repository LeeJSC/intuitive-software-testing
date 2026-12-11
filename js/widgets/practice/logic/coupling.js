// Polymorphic coupling sequences and binding triples (book §7.1.2, Figure 7.13 / Table 7.5). Pure logic.
// config: { declared: 'A', antecedent: 'm', consequent: 'n',
//           classes: [{ name, parent, methods: { m: { defs: [...], uses: [...], paths: [...] } } }] }
// A def/use entry is 'var' or 'var@node' (node = location inside that method). An antecedent may list
// alternative branches `paths: [{ label, defs: [...] }]`; the method's own `defs` run on every branch
// first, then the branch's defs, so a branch def of the same variable becomes the last definition.
import { resolve } from './yoyo.js';

export function family(cfg, base) {
  const out = [base];
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of cfg.classes) if (c.parent && out.includes(c.parent) && !out.includes(c.name)) { out.push(c.name); grew = true; }
  }
  return out;
}

const spec = (cfg, cls, m) => (cfg.classes.find((c) => c.name === cls)?.methods?.[m]) || {};
const own = (cfg, cls, m) => Object.prototype.hasOwnProperty.call(cfg.classes.find((c) => c.name === cls)?.methods || {}, m);
const parseLoc = (s) => { const str = String(s); const i = str.indexOf('@'); return i < 0 ? { v: str, node: null } : { v: str.slice(0, i), node: str.slice(i + 1) }; };
const uniq = (xs) => [...new Set(xs)];

/** Branches through method `m` as bound in class `cls`: [{ label, lastDefs: Map var -> node }]. */
export function methodPaths(cfg, cls, m) {
  const sp = spec(cfg, cls, m);
  const common = (sp.defs || []).map(parseLoc);
  const branches = Array.isArray(sp.paths) && sp.paths.length ? sp.paths : [{ label: null, defs: [] }];
  return branches.map((b) => {
    const lastDefs = new Map();
    for (const d of [...common, ...(b.defs || []).map(parseLoc)]) lastDefs.set(d.v, d.node);
    return { label: b.label ?? null, lastDefs };
  });
}

/** First use of each variable in method `m` as bound in class `cls`: Map var -> node. */
function firstUses(cfg, cls, m) {
  const out = new Map();
  for (const u of (spec(cfg, cls, m).uses || []).map(parseLoc)) if (!out.has(u.v)) out.set(u.v, u.node);
  return out;
}

/**
 * One binding triple per member t of the declared type's family:
 * { t, p, q, couplingSet, feasible } — p/q = class whose m()/n() executes;
 * feasible (counts for All-Poly-Classes) iff t is the declared type or t itself overrides m or n.
 */
export function bindingTriples(cfg) {
  const { declared, antecedent: m, consequent: n } = cfg;
  if (!cfg.classes.some((c) => c.name === declared)) throw new Error(`unknown declared type ${declared}`);
  return family(cfg, declared).map((t) => {
    const p = resolve(cfg, t, m); const q = resolve(cfg, t, n);
    const paths = p ? methodPaths(cfg, p, m) : [];
    const defs = uniq(paths.flatMap((x) => [...x.lastDefs.keys()]));
    const uses = q ? [...firstUses(cfg, q, n).keys()] : [];
    const couplingSet = defs.filter((v) => uses.includes(v));
    const feasible = t === declared || own(cfg, t, m) || own(cfg, t, n);
    return { t, p: p && `${p}.${m}()`, q: q && `${q}.${n}()`, defs, uses, couplingSet, feasible, pCls: p, qCls: q };
  });
}

/** The tests a learner can pick: one per (actual type, branch through the antecedent). */
export function testOptions(cfg) {
  return bindingTriples(cfg).flatMap((b) => {
    const paths = b.pCls ? methodPaths(cfg, b.pCls, cfg.antecedent) : [{ label: null, lastDefs: new Map() }];
    return paths.map((x, i) => ({ key: paths.length > 1 ? `${b.t}|${i}` : b.t, t: b.t, branch: x.label, path: i }));
  });
}

/**
 * Def-use requirements: one row per (type t, coupling variable v, last-def node, first-use node).
 * `declaredOnly` rows (t = declared type) are ACDU's; rows of every feasible type are APCDU's.
 */
export function defUseRows(cfg) {
  const rows = [];
  for (const b of bindingTriples(cfg)) {
    if (!b.pCls || !b.qCls) continue;
    const paths = methodPaths(cfg, b.pCls, cfg.antecedent);
    const fu = firstUses(cfg, b.qCls, cfg.consequent);
    for (const v of b.couplingSet) {
      const defNodes = uniq(paths.filter((x) => x.lastDefs.has(v)).map((x) => x.lastDefs.get(v)));
      for (const d of defNodes) {
        rows.push({ t: b.t, v, def: `${b.p}${d != null ? ` node ${d}` : ''}`, use: `${b.q}${fu.get(v) != null ? ` node ${fu.get(v)}` : ''}`,
          defNode: d, feasible: b.feasible,
          coveredBy: paths.map((x, i) => (x.lastDefs.get(v) === d ? (paths.length > 1 ? `${b.t}|${i}` : b.t) : null)).filter(Boolean) });
      }
    }
  }
  return rows;
}

/** Which criteria a set of tests satisfies. Tests are actual-type names, or option keys 'T|branch'. */
export function couplingCriteria(cfg, testedTypes) {
  const triples = bindingTriples(cfg);
  const opts = testOptions(cfg);
  const tested = new Set();
  for (const k of testedTypes) {
    if (opts.some((o) => o.key === k)) tested.add(k);
    else for (const o of opts) if (o.t === k && o.path === 0) tested.add(o.key); // a bare type name = its first branch
  }
  const typeTested = (t) => opts.some((o) => o.t === t && tested.has(o.key));
  const useful = triples.filter((b) => b.couplingSet.length);
  const acs = useful.some((b) => typeTested(b.t));
  const feasible = triples.filter((b) => b.feasible);
  const apc = feasible.every((b) => typeTested(b.t));
  const missing = feasible.filter((b) => !typeTested(b.t)).map((b) => b.t);
  const rows = defUseRows(cfg).map((r) => ({ ...r, covered: r.coveredBy.some((k) => tested.has(k)) }));
  const acduRows = rows.filter((r) => r.t === cfg.declared);
  const apcduRows = rows.filter((r) => r.feasible);
  // Vacuously true when there is nothing to cover (e.g. a feasible class whose coupling set is empty):
  // that is why APCDU does not always subsume APC.
  const acdu = acduRows.every((r) => r.covered);
  const apcdu = apcduRows.every((r) => r.covered);
  return { acs, apc, acdu, apcdu, missing, triples, rows, testCount: tested.size };
}

/** Smallest number of tests (option keys) that satisfies a criterion; brute force (options are few). */
export function minimumTests(cfg, criterion) {
  const opts = testOptions(cfg).map((o) => o.key);
  if (opts.length > 16) throw new Error('too many test options for brute force');
  let best = null;
  for (let mask = 0; mask < (1 << opts.length); mask++) {
    const pick = opts.filter((_, i) => mask & (1 << i));
    if (best && pick.length >= best.length) continue;
    if (couplingCriteria(cfg, pick)[criterion]) best = pick;
  }
  return best;
}
