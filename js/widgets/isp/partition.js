// Pure (DOM-free) logic for checking a partition: completeness (no gaps) and disjointness (no overlaps).

export const NUM_OPS = ['<', '<=', '==', '>=', '>', '!=', 'in'];

/** Does numeric block {op, a, b?} contain x?  'in' means a <= x <= b (inclusive range). */
export function numBlockHas(block, x) {
  const a = Number(block.a), b = Number(block.b);
  switch (block.op) {
    case '<': return x < a;
    case '<=': return x <= a;
    case '==': return x === a;
    case '>=': return x >= a;
    case '>': return x > a;
    case '!=': return x !== a;
    case 'in': return x >= Math.min(a, b) && x <= Math.max(a, b);
    default: return false;
  }
}

export function numBlockLabel(block, v = 'x') {
  if (block.op === 'in') return `${Math.min(block.a, block.b)} ≤ ${v} ≤ ${Math.max(block.a, block.b)}`;
  const sym = { '<': '<', '<=': '≤', '==': '=', '>=': '≥', '>': '>', '!=': '≠' }[block.op] || '?';
  return `${v} ${sym} ${block.a}`;
}

/**
 * Sample points for a numeric domain.
 * integers: min..max; reals: also the midpoints (x + 0.5). Plus two far-away probes
 * (min − 1000, max + 1000) standing for "everything beyond the visible window".
 */
export function numericSamples(min, max, real = false) {
  min = Math.ceil(Number(min)); max = Math.floor(Number(max));
  if (!Number.isFinite(min) || !Number.isFinite(max) || max < min) return [];
  if (max - min > 200) max = min + 200;
  const pts = [{ x: min - 1000, far: 'low' }];
  for (let i = min; i <= max; i++) {
    pts.push({ x: i });
    if (real && i < max) pts.push({ x: i + 0.5, half: true });
  }
  pts.push({ x: max + 1000, far: 'high' });
  return pts;
}

/**
 * Classify sample points against block membership predicates.
 * has(blockIndex, point) -> boolean.
 * Returns rows [{ point, in: [blockIdx], status: 'ok'|'gap'|'overlap' }] and a summary.
 */
export function classify(points, nBlocks, has) {
  const rows = points.map((point) => {
    const ins = [];
    for (let i = 0; i < nBlocks; i++) {
      let r = false;
      try { r = !!has(i, point); } catch { r = false; }
      if (r) ins.push(i);
    }
    return { point, in: ins, status: ins.length === 0 ? 'gap' : ins.length > 1 ? 'overlap' : 'ok' };
  });
  const gaps = rows.filter((r) => r.status === 'gap');
  const overlaps = rows.filter((r) => r.status === 'overlap');
  return { rows, gaps, overlaps, complete: gaps.length === 0, disjoint: overlaps.length === 0 };
}

/** Compile a block predicate written as a JS expression over `v` (author-supplied config only). */
export function compilePredicate(expr) {
  // eslint-disable-next-line no-new-func
  const f = new Function('v', `"use strict"; return (${expr});`);
  return (v) => { try { return !!f(v); } catch { return false; } };
}
