// DOM-free helpers for the foundations widgets: coverage, subsumption closure,
// counting, small directed graphs, finite state machines and BNF derivations.

// ---------- coverage (fnd-coverage-meter)
export function coverage(trs, tests, selectedIds) {
  const sel = new Set(selectedIds);
  const coveredBy = {};
  for (const tr of trs) coveredBy[tr.id] = [];
  for (const t of tests) {
    if (!sel.has(t.id)) continue;
    for (const id of t.covers || []) if (coveredBy[id]) coveredBy[id].push(t.id);
  }
  const satisfied = trs.filter((tr) => coveredBy[tr.id].length > 0).map((tr) => tr.id);
  const feasible = trs.filter((tr) => !tr.infeasible);
  const satFeasible = feasible.filter((tr) => coveredBy[tr.id].length > 0);
  return {
    coveredBy,
    satisfied,
    level: trs.length ? satisfied.length / trs.length : 0,
    feasibleLevel: feasible.length ? satFeasible.length / feasible.length : 0,
    maxLevel: trs.length ? feasible.length / trs.length : 0,
    satisfiesAll: satisfied.length === trs.length,
    satisfiesFeasible: satFeasible.length === feasible.length,
  };
}

// ---------- subsumption (fnd-subsumption): transitive closure of "subsumes" edges
export function subsumed(edges, from, { includeConditional = true } = {}) {
  const out = new Set();
  const stack = [from];
  while (stack.length) {
    const n = stack.pop();
    for (const e of edges) {
      if (e.from !== n) continue;
      if (e.conditional && !includeConditional) continue;
      if (!out.has(e.to) && e.to !== from) { out.add(e.to); stack.push(e.to); }
    }
  }
  return [...out];
}

// ---------- counting (fnd-counting)
export function choose(n, k) {
  if (k < 0 || k > n) return 0;
  k = Math.min(k, n - k);
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}
export function perm(n, k) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r *= n - i;
  return r;
}
export function product(sizes) { return sizes.reduce((a, b) => a * b, 1); }
// number of distinct value-pairs between different parameters
export function pairCount(sizes) {
  let s = 0;
  for (let i = 0; i < sizes.length; i++) for (let j = i + 1; j < sizes.length; j++) s += sizes[i] * sizes[j];
  return s;
}
// base-choice style count: one base test plus one variation per non-base value, 1 + Σ(n_i − 1)
export function baseChoiceCount(sizes) { return 1 + sizes.reduce((a, b) => a + (b - 1), 0); }
export function cartesian(lists, limit = 1000) {
  let out = [[]];
  for (const l of lists) {
    const next = [];
    for (const prefix of out) for (const v of l) { next.push([...prefix, v]); if (next.length > limit) return null; }
    out = next;
  }
  return out;
}
export function combinations(items, k, limit = 1000) {
  const out = [];
  const rec = (start, acc) => {
    if (out.length > limit) return;
    if (acc.length === k) { out.push(acc.slice()); return; }
    for (let i = start; i < items.length; i++) { acc.push(items[i]); rec(i + 1, acc); acc.pop(); }
  };
  rec(0, []);
  return out.length > limit ? null : out;
}

// ---------- small directed graphs (fnd-graph-play)
export function successors(edges, n) { return edges.filter((e) => e[0] === n).map((e) => e[1]); }
// reach(n): nodes reachable from n by a path of length >= 0 (so n itself is included, as in the book)
export function reach(edges, starts) {
  const seen = new Set(starts);
  const queue = [...starts];
  while (queue.length) {
    const n = queue.shift();
    for (const m of successors(edges, n)) if (!seen.has(m)) { seen.add(m); queue.push(m); }
  }
  return seen;
}
export function pathInfo(edges, path, initial = [], final = []) {
  const has = (a, b) => edges.some((e) => e[0] === a && e[1] === b);
  let badAt = -1;
  for (let i = 0; i + 1 < path.length; i++) if (!has(path[i], path[i + 1])) { badAt = i; break; }
  const valid = path.length > 0 && badAt < 0;
  const length = Math.max(0, path.length - 1); // number of edges
  const inner = path.length > 1 && path[0] === path[path.length - 1] ? path.slice(0, -1) : path;
  const simple = valid && new Set(inner).size === inner.length;
  const cycle = valid && path.length > 1 && path[0] === path[path.length - 1];
  const testPath = valid && initial.includes(path[0]) && final.includes(path[path.length - 1]);
  return { valid, badAt, length, simple, cycle, testPath };
}

// ---------- finite state machines (fnd-fsm-sim)
export function fsmStep(fsm, state, event) {
  const t = (fsm.transitions || []).find((x) => x.from === state && x.event === event);
  return t ? t.to : null;
}
export function fsmRun(fsm, events) {
  let state = (fsm.states.find((s) => s.initial) || fsm.states[0]).id;
  const trace = [state];
  for (const ev of events) {
    const nxt = fsmStep(fsm, state, ev);
    if (nxt === null) return { ok: false, stuckAt: trace.length - 1, event: ev, trace, state };
    state = nxt;
    trace.push(state);
  }
  const accepted = !!(fsm.states.find((s) => s.id === state) || {}).final;
  return { ok: true, trace, state, accepted };
}

// ---------- BNF grammars (fnd-bnf-derive)
// Format: one rule per line  `name ::= alt | alt`; terminals in double quotes;
// nonterminals are bare words; an empty alternative is written ε (or "").
export function parseGrammar(text) {
  const rules = {};
  let start = null;
  const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  for (const line of lines) {
    const m = /^([A-Za-z][\w-]*)\s*::=\s*(.*)$/.exec(line);
    if (!m) throw new Error(`Cannot read rule: ${line}`);
    const [, name, rhs] = m;
    if (!start) start = name;
    const alts = [];
    let cur = [];
    const re = /\s*(?:"((?:[^"\\]|\\.)*)"|(\|)|(ε)|([A-Za-z][\w-]*))/y;
    let pos = 0;
    while (pos < rhs.length) {
      if (/^\s*$/.test(rhs.slice(pos))) break;
      re.lastIndex = pos;
      const t = re.exec(rhs);
      if (!t) throw new Error(`Cannot read "${rhs.slice(pos).trim()}" in rule ${name}`);
      pos = re.lastIndex;
      if (t[2]) { alts.push(cur); cur = []; }
      else if (t[3] !== undefined) { /* epsilon: nothing */ }
      else if (t[1] !== undefined) { if (t[1] !== '') cur.push({ t: true, v: t[1].replace(/\\(.)/g, '$1') }); }
      else cur.push({ t: false, v: t[4] });
    }
    alts.push(cur);
    rules[name] = (rules[name] || []).concat(alts);
  }
  if (!start) throw new Error('Grammar is empty');
  for (const alts of Object.values(rules)) for (const alt of alts) for (const s of alt) {
    if (!s.t && !rules[s.v]) throw new Error(`Nonterminal "${s.v}" has no rule`);
  }
  return { start, rules };
}
export function leftmostNT(form) { return form.findIndex((s) => !s.t); }
export function expand(form, grammar, altIndex) {
  const i = leftmostNT(form);
  if (i < 0) return form;
  const alt = grammar.rules[form[i].v][altIndex];
  if (!alt) throw new Error('No such alternative');
  return [...form.slice(0, i), ...alt, ...form.slice(i + 1)];
}
// A shortest-derivation length per nonterminal; used to steer random generation to termination.
export function minDepths(grammar) {
  const d = {};
  for (const k of Object.keys(grammar.rules)) d[k] = Infinity;
  let changed = true;
  while (changed) {
    changed = false;
    for (const [k, alts] of Object.entries(grammar.rules)) {
      for (const alt of alts) {
        const v = 1 + alt.reduce((s, sym) => s + (sym.t ? 0 : d[sym.v]), 0);
        if (v < d[k]) { d[k] = v; changed = true; }
      }
    }
  }
  return d;
}
export function generate(grammar, rnd = Math.random, maxSteps = 200) {
  const depth = minDepths(grammar);
  let form = [{ t: false, v: grammar.start }];
  let steps = 0;
  while (leftmostNT(form) >= 0) {
    const nt = form[leftmostNT(form)].v;
    const alts = grammar.rules[nt];
    let choice;
    if (steps > maxSteps / 2) {
      // steer toward termination: pick an alternative with the smallest cost
      let best = Infinity;
      alts.forEach((alt, i) => {
        const c = alt.reduce((s, sym) => s + (sym.t ? 0 : depth[sym.v]), 0);
        if (c < best) { best = c; choice = i; }
      });
    } else choice = Math.floor(rnd() * alts.length);
    form = expand(form, grammar, choice);
    if (++steps > maxSteps * 2) return null;
  }
  return form.map((s) => s.v).join('');
}
