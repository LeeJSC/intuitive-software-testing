// Pure (DOM-free) logic for the boundary-value widget.
// A specification is a conjunction of simple conditions on one integer variable,
// e.g. [{op:'>=', k:18}, {op:'<', k:65}]  means  18 <= x && x < 65.
// "Plausible faults" are the classic off-by-one slips: a wrong relational operator
// or a constant off by one. Values that sit on and right next to a boundary catch them.

export const REL_OPS = ['<', '<=', '>', '>=', '==', '!='];
const SYM = { '<': '<', '<=': '≤', '>': '>', '>=': '≥', '==': '==', '!=': '≠' };
export const opSym = (op) => SYM[op] || op;

export function evalCond(c, x) {
  switch (c.op) {
    case '<': return x < c.k;
    case '<=': return x <= c.k;
    case '>': return x > c.k;
    case '>=': return x >= c.k;
    case '==': return x === c.k;
    case '!=': return x !== c.k;
    default: return false;
  }
}
export const evalSpec = (conds, x) => conds.every((c) => evalCond(c, x));

export function condText(c, v = 'x') { return `${v} ${opSym(c.op)} ${c.k}`; }
export function specText(conds, v = 'x') { return conds.map((c) => condText(c, v)).join(' && '); }

export function normalizeSpec(raw) {
  const conds = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [raw] : [];
  const out = conds.filter((c) => c && REL_OPS.includes(c.op) && Number.isFinite(Number(c.k))).map((c) => ({ op: c.op, k: Math.round(Number(c.k)) }));
  if (!out.length) throw new Error('spec needs at least one condition like {op: ">=", k: 50}');
  return out;
}

/**
 * Build the fault list for a spec over the integer domain [min, max].
 * Each fault: { id, conds, text, changed: 'op'|'const', where: condIndex }.
 * Faults that behave exactly like the spec on the domain are "equivalent" (reported separately);
 * faults that behave identically to each other are merged (aliases).
 */
export function buildFaults(spec, min, max, v = 'x') {
  const dom = [];
  for (let x = min; x <= max; x++) dom.push(x);
  const sig = (conds) => dom.map((x) => (evalSpec(conds, x) ? 1 : 0)).join('');
  const correctSig = sig(spec);
  const cands = [];
  spec.forEach((c, i) => {
    for (const op of REL_OPS) if (op !== c.op) cands.push({ conds: spec.map((d, j) => (j === i ? { op, k: d.k } : d)), changed: 'op', where: i });
    for (const dk of [-1, 1]) cands.push({ conds: spec.map((d, j) => (j === i ? { op: d.op, k: d.k + dk } : d)), changed: 'const', where: i });
  });
  const bySig = new Map();
  const equivalent = [];
  for (const f of cands) {
    f.text = specText(f.conds, v);
    const s = sig(f.conds);
    if (s === correctSig) { equivalent.push(f); continue; }
    if (bySig.has(s)) bySig.get(s).aliases.push(f.text);
    else bySig.set(s, { ...f, aliases: [] });
  }
  const faults = [...bySig.values()].map((f, id) => ({ id, ...f }));
  return { faults, equivalent, domain: dom };
}

/** Values in `values` on which fault and spec disagree. */
export function killers(spec, fault, values) {
  return values.filter((x) => evalSpec(spec, x) !== evalSpec(fault.conds, x));
}

/** Boundary points of a spec: for each condition, the values k-1, k, k+1. */
export function boundaryPoints(spec) {
  const s = new Set();
  for (const c of spec) for (const d of [-1, 0, 1]) s.add(c.k + d);
  return [...s].sort((a, b) => a - b);
}
