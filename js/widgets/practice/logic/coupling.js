// Polymorphic coupling sequences and binding triples (book §7.1.2, Figure 7.13 / Table 7.5). Pure logic.
// config: { declared: 'A', antecedent: 'm', consequent: 'n',
//           classes: [{ name, parent, methods: { m: { defs: [...], uses: [...] } } }] }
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
    const defs = spec(cfg, p, m).defs || []; const uses = spec(cfg, q, n).uses || [];
    const couplingSet = defs.filter((v) => uses.includes(v));
    const feasible = t === declared || own(cfg, t, m) || own(cfg, t, n);
    return { t, p: p && `${p}.${m}()`, q: q && `${q}.${n}()`, defs, uses, couplingSet, feasible };
  });
}

/** Which criteria a set of tested actual types satisfies. */
export function couplingCriteria(cfg, testedTypes) {
  const triples = bindingTriples(cfg);
  const tested = new Set(testedTypes);
  const useful = triples.filter((b) => b.couplingSet.length);
  const acs = useful.some((b) => tested.has(b.t));
  const feasible = triples.filter((b) => b.feasible);
  const apc = feasible.every((b) => tested.has(b.t));
  const missing = feasible.filter((b) => !tested.has(b.t)).map((b) => b.t);
  return { acs, apc, missing, triples };
}
