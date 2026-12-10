// Graph algebra (book §2.7): path products/sums, the node-elimination reduction to a path expression,
// path counting, max path length, min paths to reach all edges, and complementary-operation algebra.
// DOM-free.

// ---------------------------------------------------------------- AST + smart constructors
export const LAM = { t: 'lam' };
export const NUL = { t: 'nul' };
export const E = (n) => ({ t: 'e', n: String(n) });

export function seq(...xs) {
  const out = [];
  for (const x of xs) {
    if (!x) continue;
    if (x.t === 'nul') return NUL;
    if (x.t === 'lam') continue;
    if (x.t === 'seq') out.push(...x.xs); else out.push(x);
  }
  if (!out.length) return LAM;
  return out.length === 1 ? out[0] : { t: 'seq', xs: out };
}
export function alt(...xs) {
  const out = [];
  const seen = new Set();
  const add = (x) => { const k = toText(x); if (!seen.has(k)) { seen.add(k); out.push(x); } };
  for (const x of xs) {
    if (!x || x.t === 'nul') continue;
    if (x.t === 'alt') x.xs.forEach(add); else add(x); // absorption: A + A = A
  }
  if (!out.length) return NUL;
  return out.length === 1 ? out[0] : { t: 'alt', xs: out };
}
export function star(x, min = 0, max = Infinity) {
  if (x.t === 'lam' || x.t === 'nul') return LAM; // λ* = λ, ∅* = λ + ∅ + ∅² ... = λ
  return { t: 'star', x, min, max };
}

const PREC = { alt: 1, seq: 2, star: 3, e: 4, lam: 4, nul: 4 };
function needsDot(x) {
  let multi = false;
  const walk = (y) => { if (y.t === 'e' && y.n.length > 1) multi = true; (y.xs || []).forEach(walk); if (y.x) walk(y.x); };
  walk(x);
  return multi;
}
function expo(x, html) {
  if (x.min === 0 && x.max === Infinity) return '*';
  if (x.min === 1 && x.max === Infinity) return '+';
  const r = x.min === 0 ? `${x.max}` : x.min === x.max ? `${x.min}` : `${x.min}–${x.max}`;
  if (x.min === 0 && !html) return `^0..${x.max}`;
  if (html) return x.min === 0 ? `<u>${x.max}</u>` : r;
  return `^${x.min}..${x.max}`;
}
function render(x, html, dot) {
  const wrap = (y, p) => (PREC[y.t] < p ? `(${render(y, html, dot)})` : render(y, html, dot));
  switch (x.t) {
    case 'lam': return 'λ';
    case 'nul': return '∅';
    case 'e': return x.n;
    case 'seq': return x.xs.map((y) => wrap(y, 2)).join(dot ? '·' : '');
    case 'alt': return x.xs.map((y) => wrap(y, 1)).join(' + ');
    case 'star': {
      const base = wrap(x.x, 4);
      const ex = expo(x, html);
      if (html) return `${base}<sup>${ex}</sup>`;
      return ex.startsWith('^') ? `${base}${ex}` : `${base}${ex}`;
    }
    default: return '?';
  }
}
export const toText = (x) => render(x, false, needsDot(x));
export const toHTML = (x) => render(x, true, needsDot(x)).replace(/λ/g, '&lambda;');

/** Distribute products over sums, keeping loops as atoms: A(B+C) = AB + AC (book's final form). */
export function expand(x) {
  const terms = (y) => {
    switch (y.t) {
      case 'alt': return y.xs.flatMap(terms);
      case 'seq': return y.xs.reduce((acc, z) => { const tz = terms(z); return acc.flatMap((a) => tz.map((b) => seq(a, b))); }, [LAM]);
      case 'star': return [star(expandInside(y.x), y.min, y.max)];
      default: return [y];
    }
  };
  const expandInside = (y) => alt(...terms(y));
  return alt(...terms(x));
}

// ---------------------------------------------------------------- parser (for tests and authoring)
/** Parse e.g. "a(b+c)(d(b+c))^0..2 e" or "ab(c+d)*". Single lower-case letters are edges; λ / ∅ allowed. */
export function parse(src) {
  let i = 0;
  const s = String(src).replace(/\s+/g, '');
  const peek = () => s[i];
  const fail = (m) => { throw new Error(`path expression: ${m} at position ${i} in "${s}"`); };
  function pAlt() { const xs = [pSeq()]; while (peek() === '+') { i++; xs.push(pSeq()); } return alt(...xs); }
  function pSeq() { const xs = []; while (i < s.length && peek() !== '+' && peek() !== ')') xs.push(pFactor()); if (!xs.length) fail('empty term'); return seq(...xs); }
  function pFactor() {
    let a = pAtom();
    for (;;) {
      if (peek() === '*') { i++; a = star(a); continue; }
      if (peek() === '^') {
        i++;
        const m = /^(\d+)(?:\.\.(\d+))?/.exec(s.slice(i));
        if (!m) fail('bad exponent');
        i += m[0].length;
        if (m[2] !== undefined) a = star(a, +m[1], +m[2]);
        else a = seq(...Array.from({ length: +m[1] }, () => a));
        continue;
      }
      return a;
    }
  }
  function pAtom() {
    const c = peek();
    if (c === '(') { i++; const x = pAlt(); if (peek() !== ')') fail('missing )'); i++; return x; }
    if (c === 'λ') { i++; return LAM; }
    if (c === '∅') { i++; return NUL; }
    if (/[a-zA-Z]/.test(c || '')) { i++; return E(c); }
    return fail(`unexpected "${c === undefined ? 'end' : c}"`);
  }
  const x = pAlt();
  if (i !== s.length) fail('trailing input');
  return x;
}

// ---------------------------------------------------------------- reduction (§2.7.1)
/**
 * Reduce a graph to a single path expression using the book's four steps, repeated:
 *  1 combine sequential edges (node with one in-edge and one out-edge, no self-loop)
 *  2 combine parallel edges (same source and target) with +
 *  3 remove self-loops: loop X on n becomes X* prefixed to every out-edge of n (the "dummy node" trick)
 *  4 eliminate a node: for every in-edge A and out-edge B, add edge AB (self-loops arise when p = s)
 * cfg: { nodes:[{id,label?,initial?,final?}], edges:[{from,to,label}], bounds?: {label:[min,max]} }
 * Returns { steps:[{ rule, title, text, nodes, edges, focus }], result, expanded, start, end }.
 */
export function reduceGraph(cfg) {
  if (!cfg || !Array.isArray(cfg.nodes) || !Array.isArray(cfg.edges)) throw new Error('needs nodes and edges');
  const bounds = cfg.bounds || {};
  let nodes = cfg.nodes.map((n) => ({ id: String(n.id), label: n.label != null ? String(n.label) : String(n.id), initial: !!n.initial, final: !!n.final }));
  const ids = new Set(nodes.map((n) => n.id));
  let uid = 0;
  let edges = cfg.edges.map((e) => {
    if (!ids.has(String(e.from)) || !ids.has(String(e.to))) throw new Error(`edge ${e.from}→${e.to} uses an unknown node`);
    if (!e.label) throw new Error(`edge ${e.from}→${e.to} needs a label (each edge needs a unique name)`);
    return { id: `e${uid++}`, from: String(e.from), to: String(e.to), ex: E(e.label) };
  });
  const labels = cfg.edges.map((e) => String(e.label));
  if (new Set(labels).size !== labels.length) throw new Error('edge labels must be unique');
  let start = nodes.find((n) => n.initial) || nodes.find((n) => !edges.some((e) => e.to === n.id)) || nodes[0];
  let end = nodes.find((n) => n.final) || [...nodes].reverse().find((n) => !edges.some((e) => e.from === n.id)) || nodes[nodes.length - 1];
  const steps = [];
  const snap = (rule, title, text, focus = []) => steps.push({
    rule, title, text, focus,
    nodes: nodes.map((n) => ({ ...n, initial: n.id === start.id, final: n.id === end.id })),
    edges: edges.map((e) => ({ from: e.from, to: e.to, label: toText(e.ex), html: toHTML(e.ex) })),
  });
  if (edges.some((e) => e.to === start.id)) {
    const s = { id: '__S', label: 'S', initial: true }; nodes.unshift(s);
    edges.push({ id: `e${uid++}`, from: s.id, to: start.id, ex: LAM }); start = s;
  }
  if (edges.some((e) => e.from === end.id)) {
    const t = { id: '__T', label: 'T', final: true }; nodes.push(t);
    edges.push({ id: `e${uid++}`, from: end.id, to: t.id, ex: LAM }); end = t;
  }
  snap(0, 'Start', 'Every edge carries its own name as its path expression.');
  const lab = (id) => (nodes.find((n) => n.id === id) || { label: id }).label;
  const boundFor = (x) => {
    // the first bounded edge inside x that is not already inside an inner loop
    let found = null;
    const walk = (y) => { if (found) return; if (y.t === 'e' && bounds[y.n]) found = bounds[y.n]; else if (y.xs) y.xs.forEach(walk); };
    walk(x);
    return found;
  };
  let guard = 0;
  while (guard++ < 200) {
    if (edges.length === 1 && edges[0].from === start.id && edges[0].to === end.id) break;
    let changed = false;
    // Step 1: sequential edges
    for (;;) {
      const n = nodes.find((v) => v.id !== start.id && v.id !== end.id
        && edges.filter((e) => e.to === v.id).length === 1 && edges.filter((e) => e.from === v.id).length === 1
        && !edges.some((e) => e.from === v.id && e.to === v.id));
      if (!n) break;
      const a = edges.find((e) => e.to === n.id);
      const b = edges.find((e) => e.from === n.id);
      edges = edges.filter((e) => e !== a && e !== b);
      edges.push({ id: `e${uid++}`, from: a.from, to: b.to, ex: seq(a.ex, b.ex) });
      nodes = nodes.filter((v) => v !== n);
      snap(1, 'Step 1 — combine sequential edges', `Node ${n.label} has one way in (${toText(a.ex)}) and one way out (${toText(b.ex)}): remove it and multiply → ${toText(seq(a.ex, b.ex))}.`, [a.from, b.to]);
      changed = true;
    }
    // Step 2: parallel edges
    for (;;) {
      let pair = null;
      for (const e of edges) { const f = edges.find((x) => x !== e && x.from === e.from && x.to === e.to); if (f) { pair = [e, f]; break; } }
      if (!pair) break;
      const same = edges.filter((x) => x.from === pair[0].from && x.to === pair[0].to);
      edges = edges.filter((x) => !same.includes(x));
      const ex = alt(...same.map((x) => x.ex));
      edges.push({ id: `e${uid++}`, from: pair[0].from, to: pair[0].to, ex });
      snap(2, 'Step 2 — combine parallel edges', `${same.length} edges go from ${lab(pair[0].from)} to ${lab(pair[0].to)}: replace them by one edge and add → ${toText(ex)}.`, [pair[0].from, pair[0].to]);
      changed = true;
    }
    // Step 3: self-loops
    for (;;) {
      const loop = edges.find((e) => e.from === e.to);
      if (!loop) break;
      const b = boundFor(loop.ex);
      const st = b ? star(loop.ex, b[0], b[1]) : star(loop.ex);
      edges = edges.filter((e) => e !== loop);
      const outs = edges.filter((e) => e.from === loop.from);
      for (const o of outs) o.ex = seq(st, o.ex);
      snap(3, 'Step 3 — remove a self-loop', `Node ${lab(loop.from)} loops on itself with ${toText(loop.ex)}. Imagine a dummy node after it: the loop may be taken any number of times${b ? ` (here ${b[0]}–${b[1]})` : ''}, so every way out of ${lab(loop.from)} now starts with ${toText(st)}.`, [loop.from]);
      changed = true;
    }
    if (changed) continue;
    // Step 4: eliminate a node (fewest in×out products first)
    const cands = nodes.filter((v) => v.id !== start.id && v.id !== end.id);
    if (!cands.length) break;
    cands.sort((x, y) => {
      const cost = (v) => edges.filter((e) => e.to === v.id).length * edges.filter((e) => e.from === v.id).length;
      return cost(x) - cost(y);
    });
    const n = cands[0];
    const ins = edges.filter((e) => e.to === n.id && e.from !== n.id);
    const outs = edges.filter((e) => e.from === n.id && e.to !== n.id);
    edges = edges.filter((e) => e.to !== n.id && e.from !== n.id);
    const made = [];
    for (const a of ins) for (const b of outs) {
      const ne = { id: `e${uid++}`, from: a.from, to: b.to, ex: seq(a.ex, b.ex) };
      edges.push(ne); made.push(ne);
    }
    nodes = nodes.filter((v) => v !== n);
    snap(4, 'Step 4 — eliminate a node', `Remove node ${n.label}: each way in (${ins.map((e) => toText(e.ex)).join(', ')}) is multiplied with each way out (${outs.map((e) => toText(e.ex)).join(', ')}), giving ${made.map((e) => `${lab(e.from)}→${lab(e.to)}: ${toText(e.ex)}`).join('; ')}.`, [n.id]);
  }
  const finalEdges = edges.filter((e) => e.from === start.id && e.to === end.id);
  const result = finalEdges.length ? alt(...finalEdges.map((e) => e.ex)) : NUL;
  const expanded = expand(result);
  snap(5, 'Done', `One edge is left: the path expression for every path from ${start.label} to ${end.label}.`);
  return { steps, result, expanded, text: toText(result), expandedText: toText(expanded), start: start.id, end: end.id };
}

// ---------------------------------------------------------------- counting (§2.7.4, §2.7.5)
const wOf = (w, n) => (w && w[n] != null ? Number(w[n]) : 1);
const loopMax = (x, dflt) => (x.max === Infinity ? (dflt == null ? Infinity : dflt) : x.max);

/** Maximum number of paths: A+B → WA+WB, AB → WA·WB, A^(m..n) → Σ WA^i. */
export function countPaths(x, weights = {}, defaultBound = null) {
  switch (x.t) {
    case 'lam': return 1;
    case 'nul': return 0;
    case 'e': return wOf(weights, x.n);
    case 'seq': return x.xs.reduce((a, y) => a * countPaths(y, weights, defaultBound), 1);
    case 'alt': return x.xs.reduce((a, y) => a + countPaths(y, weights, defaultBound), 0);
    case 'star': {
      const w = countPaths(x.x, weights, defaultBound);
      const hi = loopMax(x, defaultBound);
      if (hi === Infinity) return w === 0 ? 1 : Infinity;
      let s = 0;
      for (let i = x.min; i <= hi; i++) s += w ** i;
      return s;
    }
    default: return NaN;
  }
}
/** Length of the longest path: A+B → max, AB → WA+WB, A^n → n·WA. */
export function maxLength(x, weights = {}, defaultBound = null) {
  switch (x.t) {
    case 'lam': return 0;
    case 'nul': return -Infinity;
    case 'e': return wOf(weights, x.n);
    case 'seq': return x.xs.reduce((a, y) => a + maxLength(y, weights, defaultBound), 0);
    case 'alt': return Math.max(...x.xs.map((y) => maxLength(y, weights, defaultBound)));
    case 'star': return loopMax(x, defaultBound) * maxLength(x.x, weights, defaultBound);
    default: return NaN;
  }
}
/** Min paths to reach all edges: A+B → WA+WB, AB → max(WA,WB), A^n → WA (conservative) or 1 (optimistic). */
export function minPaths(x, weights = {}, conservative = true) {
  const f = (y) => {
    switch (y.t) {
      case 'lam': return 0;
      case 'nul': return 0;
      case 'e': return wOf(weights, y.n);
      case 'seq': return Math.max(0, ...y.xs.map(f));
      case 'alt': return y.xs.reduce((a, z) => a + f(z), 0);
      case 'star': return conservative ? f(y.x) : 1;
      default: return NaN;
    }
  };
  return Math.max(1, f(x));
}

// ---------------------------------------------------------------- complementary operations (§2.7.6)
/** Book's tables. C·D = 1 (a create followed by its destroy cancels); D·C does not cancel. */
export const CD_MUL = {
  C: { C: 'C²', D: '1', 1: 'C' },
  D: { C: 'DC', D: 'D²', 1: 'D' },
  1: { C: 'C', D: 'D', 1: '1' },
};
export const CD_ADD = {
  C: { C: 'C', D: 'C + D', 1: 'C + 1' },
  D: { C: 'D + C', D: 'D', 1: 'D + 1' },
  1: { C: '1 + C', D: '1 + D', 1: '1' },
};
/** Reduce a sequence of operations ("CC1DC...") by cancelling adjacent C·D pairs → normal form D^a C^b. */
export function reduceOps(ops) {
  const stack = [];
  for (const o of String(ops).replace(/[^CD1]/g, '')) {
    if (o === '1') continue;
    if (o === 'D' && stack.length && stack[stack.length - 1] === 'C') stack.pop(); else stack.push(o);
  }
  return stack.join('') || '1';
}
/** Walk a sequence: balance after each op, and whether a destroy ever comes before a matching create. */
export function opsBalance(ops) {
  let bal = 0; let minBal = 0;
  const trace = [];
  for (const o of String(ops)) {
    if (o === 'C') bal++; else if (o === 'D') bal--;
    minBal = Math.min(minBal, bal);
    trace.push(bal);
  }
  return { final: bal, min: minBal, trace, underflow: minBal < 0, leftover: bal > 0 };
}
