// grammar.js — BNF grammars for syntax-based testing (book §5.1.1, §5.5). DOM-free.
// Notation:   name ::= alt | alt        (continuation lines may start with '|')
//   items:    "terminal"  'terminal'  nonterminal   with optional suffix  *  +  ?  {n}  {a,b}  {a,}
//   comments: # ...   empty alternative: ""  or  ε
// Separators: the yield of a rule joins its parts with '' if every terminal reachable from it is a
// single character (a "lexical" rule such as digit sequences), otherwise with a space; repetitions in
// the start rule are joined by newlines (one action per line). `seps: {rule: '…'}` overrides.

export const PRESETS = {
  stream: {
    title: "The book's stream grammar (§5.1.1)",
    text: `stream ::= action*
action ::= actG | actB
actG   ::= "G" s n
actB   ::= "B" t n
s      ::= digit{1,3}
t      ::= digit{1,3}
n      ::= digit{2} "." digit{2} "." digit{2}
digit  ::= "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"`,
    seps: { actG: ' ', actB: ' ' },
  },
  bank: {
    title: "The book's bank grammar (§5.5.1)",
    text: `bank    ::= action*
action  ::= dep | deb
dep     ::= "deposit" account amount
deb     ::= "debit" account amount
account ::= digit{3}
amount  ::= "$" digit+ "." digit{2}
digit   ::= "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"`,
  },
  clock: {
    title: '24-hour clock times (finite language)',
    text: `time   ::= hour ":" minute
hour   ::= "0" digit | "1" digit | "2" low
low    ::= "0" | "1" | "2" | "3"
minute ::= sixty digit
sixty  ::= "0" | "1" | "2" | "3" | "4" | "5"
digit  ::= "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"`,
  },
  nested: {
    title: 'Nested lists (recursive, infinite)',
    text: `list  ::= "[" items "]" | "[" "]"
items ::= value | value "," items
value ::= digit | list
digit ::= "0" | "1" | "2"`,
  },
};

// ---------------------------------------------------------------- parsing
export function parseGrammar(text, opts = {}) {
  const errors = [];
  const rules = new Map();
  const order = [];
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  let current = null;
  lines.forEach((raw, ln) => {
    const line = raw.replace(/(^|\s)#.*$/, '').trim();
    if (!line) return;
    let body;
    const m = /^([A-Za-z_][A-Za-z0-9_]*)\s*::=\s*(.*)$/.exec(line);
    if (m) {
      const name = m[1];
      if (rules.has(name)) { errors.push(`line ${ln + 1}: rule ${name} is defined twice`); return; }
      current = { name, alts: [] };
      rules.set(name, current); order.push(name);
      body = m[2];
      if (body.trim() === '') { errors.push(`line ${ln + 1}: rule ${name} has no right-hand side`); return; }
    } else if (line.startsWith('|') && current) {
      body = line.slice(1);
      if (current.alts.length === 0) { errors.push(`line ${ln + 1}: unexpected '|'`); return; }
      current.pendingBar = true;
    } else { errors.push(`line ${ln + 1}: expected "name ::= …"`); return; }
    try {
      const alts = splitAlts(body);
      for (const a of alts) current.alts.push(parseAlt(a));
    } catch (e) { errors.push(`line ${ln + 1}: ${e.message}`); }
  });
  const start = opts.start && rules.has(opts.start) ? opts.start : order[0];
  if (!start) errors.push('the grammar has no rules');
  for (const r of rules.values()) for (const a of r.alts) for (const it of a.items) {
    if (it.k === 'n' && !rules.has(it.name)) errors.push(`rule ${r.name} uses undefined nonterminal ${it.name}`);
  }
  const productions = [];
  for (const name of order) rules.get(name).alts.forEach((a, i) => {
    a.id = `${name}#${i}`; a.rule = name; a.index = i;
    a.text = itemsText(a.items);
    productions.push(a);
  });
  const terminals = [];
  for (const p of productions) for (const it of p.items) if (it.k === 't' && !terminals.includes(it.v)) terminals.push(it.v);
  const g = { rules, order, start, productions, terminals, errors, seps: opts.seps || {} };
  if (!errors.length) analyse(g);
  return g;
}

function splitAlts(body) {
  const out = []; let cur = ''; let q = null;
  for (const ch of body) {
    if (q) { cur += ch; if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
    if (ch === '|') { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  if (q) throw new Error('unterminated quoted terminal');
  out.push(cur);
  return out;
}

function parseAlt(s) {
  const items = [];
  let i = 0;
  const n = s.length;
  while (i < n) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    let item;
    if (c === '"' || c === "'") {
      const j = s.indexOf(c, i + 1);
      const v = s.slice(i + 1, j);
      i = j + 1;
      if (v === '') { continue; } // "" = empty
      item = { k: 't', v };
    } else if (c === 'ε') { i++; continue; } else if (/[A-Za-z_]/.test(c)) {
      let j = i; while (j < n && /[A-Za-z0-9_]/.test(s[j])) j++;
      item = { k: 'n', name: s.slice(i, j) }; i = j;
    } else throw new Error(`unexpected '${c}'`);
    // suffix
    if (s[i] === '*') { item.min = 0; item.max = Infinity; i++; } else if (s[i] === '+') { item.min = 1; item.max = Infinity; i++; } else if (s[i] === '?') { item.min = 0; item.max = 1; i++; } else if (s[i] === '{') {
      const j = s.indexOf('}', i);
      if (j < 0) throw new Error("missing '}'");
      const mm = /^(\d+)(?:\s*,\s*(\d*))?$/.exec(s.slice(i + 1, j).trim());
      if (!mm) throw new Error('bad repetition {…}');
      item.min = Number(mm[1]);
      item.max = mm[2] === undefined ? item.min : mm[2] === '' ? Infinity : Number(mm[2]);
      if (item.max < item.min) throw new Error('bad repetition range');
      if (item.max > 50 && item.max !== Infinity) throw new Error('repetition bound too large');
      i = j + 1;
    }
    items.push(item);
  }
  return { items };
}

export function itemText(it) {
  const base = it.k === 't' ? JSON.stringify(it.v) : it.name;
  if (it.min === undefined) return base;
  if (it.min === 0 && it.max === Infinity) return base + '*';
  if (it.min === 1 && it.max === Infinity) return base + '+';
  if (it.min === 0 && it.max === 1) return base + '?';
  if (it.min === it.max) return `${base}{${it.min}}`;
  return `${base}{${it.min},${it.max === Infinity ? '' : it.max}}`;
}
export function itemsText(items) { return items.length ? items.map(itemText).join(' ') : 'ε'; }
export const isRep = (it) => it.min !== undefined;

// ---------------------------------------------------------------- analysis
function analyse(g) {
  // reachable terminals per rule -> lexical
  const reachT = new Map();
  for (const name of g.order) reachT.set(name, new Set());
  let changed = true;
  while (changed) {
    changed = false;
    for (const p of g.productions) {
      const set = reachT.get(p.rule);
      for (const it of p.items) {
        const add = it.k === 't' ? [it.v] : [...(reachT.get(it.name) || [])];
        for (const v of add) if (!set.has(v)) { set.add(v); changed = true; }
      }
    }
  }
  // lexical = joins its parts without spaces. A rule with an explicit separator decides for itself;
  // otherwise it is lexical when all reachable terminals are single characters and every nonterminal
  // it uses is lexical too.
  const ov = g.seps || {};
  g.lexical = new Map(g.order.map((n) => [n, ov[n] !== undefined ? ov[n] === '' : [...reachT.get(n)].every((v) => v.length <= 1)]));
  changed = true;
  while (changed) {
    changed = false;
    for (const p of g.productions) {
      if (!g.lexical.get(p.rule) || ov[p.rule] !== undefined) continue;
      if (p.items.some((it) => it.k === 'n' && !g.lexical.get(it.name))) { g.lexical.set(p.rule, false); changed = true; }
    }
  }
  // minimal derivation height per rule (for terminating random derivations)
  const h = new Map(g.order.map((n) => [n, Infinity]));
  const itemH = (it) => {
    if (it.min === 0) return 0;
    return it.k === 't' ? 0 : h.get(it.name);
  };
  changed = true;
  while (changed) {
    changed = false;
    for (const p of g.productions) {
      const v = 1 + Math.max(0, ...p.items.map(itemH));
      if (v < h.get(p.rule)) { h.set(p.rule, v); changed = true; }
    }
  }
  g.height = h;
  for (const p of g.productions) p.height = 1 + Math.max(0, ...p.items.map(itemH));
  for (const [name, v] of h) if (v === Infinity) g.errors.push(`rule ${name} can never finish (no terminating alternative)`);
  // productions reachable from each production (for coverage-directed generation)
  const reachP = new Map(g.productions.map((p) => [p.id, new Set([p.id])]));
  changed = true;
  while (changed) {
    changed = false;
    for (const p of g.productions) {
      const set = reachP.get(p.id);
      for (const it of p.items) if (it.k === 'n') for (const q of g.rules.get(it.name).alts) for (const x of reachP.get(q.id)) if (!set.has(x)) { set.add(x); changed = true; }
    }
  }
  g.reachP = reachP;
  // productions reachable from the start symbol
  const fromStart = new Set();
  for (const q of g.rules.get(g.start).alts) for (const x of reachP.get(q.id)) fromStart.add(x);
  g.reachableProductions = fromStart;
}

export function sepOf(g, rule) {
  if (g.seps && g.seps[rule] !== undefined) return g.seps[rule];
  return g.lexical.get(rule) ? '' : ' ';
}
function itemLexical(g, it) { return it.k === 't' ? it.v.length <= 1 : g.lexical.get(it.name); }
export function repSepOf(g, rule, it) {
  if (rule === g.start && !itemLexical(g, it)) return '\n';
  return sepOf(g, rule);
}

// ---------------------------------------------------------------- counting (Derivation Coverage size)
export function countDerivations(g, from = g.start) {
  const memo = new Map();
  const busy = new Set();
  function rule(name) {
    if (memo.has(name)) return memo.get(name);
    if (busy.has(name)) return Infinity; // recursion: unbounded
    busy.add(name);
    let total = 0;
    for (const a of g.rules.get(name).alts) total += seq(a.items);
    busy.delete(name);
    memo.set(name, total);
    return total;
  }
  function seq(items) { let p = 1; for (const it of items) { p *= item(it); if (p === 0) return 0; } return p; }
  function item(it) {
    const c = it.k === 't' ? 1 : rule(it.name);
    if (!isRep(it)) return c;
    if (it.max === Infinity) return c >= 1 ? Infinity : (it.min === 0 ? 1 : 0);
    let sum = 0;
    for (let k = it.min; k <= it.max; k++) sum += Math.pow(c, k);
    return sum;
  }
  const r = rule(from);
  return r > 1e300 ? Infinity : r;
}

// ---------------------------------------------------------------- derivation trees
let uid = 0;
export function newNode(g, it, parentRule) {
  uid++;
  if (isRep(it)) {
    const base = { k: it.k, v: it.v, name: it.name };
    return { kind: 'rep', id: uid, item: base, min: it.min, max: it.max, sep: repSepOf(g, parentRule, it), children: [], open: true, chosen: false };
  }
  if (it.k === 't') return { kind: 't', id: uid, v: it.v };
  return { kind: 'nt', id: uid, name: it.name, children: null };
}
export function startTree(g) { uid++; return { kind: 'nt', id: uid, name: g.start, children: null }; }

// frontier = leaves in order (terminals, unexpanded nonterminals, open repetitions)
export function frontier(node, out = []) {
  if (node.kind === 't') out.push(node);
  else if (node.kind === 'nt') { if (!node.children) out.push(node); else node.children.forEach((c) => frontier(c, out)); } else {
    node.children.forEach((c) => frontier(c, out));
    if (node.open) out.push(node);
  }
  return out;
}
export function leftmost(tree) { return frontier(tree).find((n) => n.kind !== 't') || null; }
export function isComplete(tree) { return !leftmost(tree); }

// choices for a pending node: [{label, apply()}]
export function choicesFor(g, node, opts = {}) {
  const out = [];
  if (node.kind === 'nt') {
    const r = g.rules.get(node.name);
    r.alts.forEach((a, i) => out.push({ kind: 'prod', prodId: a.id, label: `${node.name} ::= ${a.text}`, apply: () => expand(g, node, i) }));
    if (opts.mutate) {
      for (const v of productionMutants(g, node.name)) {
        out.push({ kind: 'mut', prodId: v.prodId, op: v.op, label: `${node.name} ::= ${itemsText(v.items)}`, desc: v.desc, apply: () => expand(g, node, v.index, v) });
      }
    }
  } else if (node.kind === 'rep') {
    const base = node.item.k === 't' ? JSON.stringify(node.item.v) : node.item.name;
    if (node.max === Infinity) {
      out.push({ kind: 'rep', label: `one more ${base}`, apply: () => { node.children.push(newNode(g, node.item.k === 't' ? { k: 't', v: node.item.v } : { k: 'n', name: node.item.name }, null)); } });
      if (node.children.length >= node.min) out.push({ kind: 'rep', label: `stop (${node.children.length} × ${base})`, apply: () => { node.open = false; } });
    } else {
      for (let k = node.min; k <= node.max; k++) {
        out.push({ kind: 'rep', label: `${k} × ${base}`, apply: () => { setRepCount(g, node, k); } });
      }
    }
  }
  return out;
}
function setRepCount(g, node, k) {
  node.children = [];
  for (let j = 0; j < k; j++) node.children.push(newNode(g, node.item.k === 't' ? { k: 't', v: node.item.v } : { k: 'n', name: node.item.name }, null));
  node.open = false; node.chosen = true;
}
export function expand(g, node, altIndex, mutation = null) {
  const alt = g.rules.get(node.name).alts[altIndex];
  const items = mutation ? mutation.items : alt.items;
  node.alt = altIndex;
  node.prodId = alt.id;
  node.mut = mutation ? { op: mutation.op, desc: mutation.desc, prodId: alt.id } : null;
  node.children = items.map((it) => newNode(g, it, node.name));
}

export function yieldOf(g, node) {
  if (node.kind === 't') return node.v;
  if (node.kind === 'nt') {
    if (!node.children) return `‹${node.name}›`;
    return node.children.map((c) => yieldOf(g, c)).filter((s) => s !== '').join(sepOf(g, node.name));
  }
  const parts = node.children.map((c) => yieldOf(g, c)).filter((s) => s !== '');
  if (node.open) parts.push(`‹${itemText({ k: node.item.k, v: node.item.v, name: node.item.name, min: node.min, max: node.max })}›`);
  return parts.join(node.sep);
}
// sentential form as an array of display parts {text, pending, id}
export function sententialForm(g, tree) {
  return frontier(tree).map((n) => {
    if (n.kind === 't') return { text: n.v, pending: false, id: n.id };
    if (n.kind === 'nt') return { text: n.name, pending: true, id: n.id };
    const t = itemText({ k: n.item.k, v: n.item.v, name: n.item.name, min: n.min, max: n.max });
    return { text: t, pending: true, id: n.id, rep: true };
  });
}

export function usedProductions(tree, out = new Set()) {
  if (tree.kind === 'nt' && tree.children) { out.add(tree.prodId); }
  if (tree.children) tree.children.forEach((c) => usedProductions(c, out));
  return out;
}
export function usedTerminals(tree, out = new Set()) {
  if (tree.kind === 't') out.add(tree.v);
  if (tree.children) tree.children.forEach((c) => usedTerminals(c, out));
  return out;
}
export function mutationsIn(tree, out = []) {
  if (tree.kind === 'nt' && tree.mut) out.push(tree.mut);
  if (tree.children) tree.children.forEach((c) => mutationsIn(c, out));
  return out;
}
export function cloneTree(t) { return JSON.parse(JSON.stringify(t)); }

// ---------------------------------------------------------------- automatic derivation
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Complete every pending node. strategy: {rng, maxDepth, prefer(prods) -> altIndex | null}
export function complete(g, tree, opts = {}) {
  const rng = opts.rng || Math.random;
  const maxDepth = opts.maxDepth || 7;
  let guard = 0;
  for (;;) {
    const node = leftmost(tree);
    if (!node || guard++ > 5000) break;
    const depth = depthOf(tree, node.id) || 0;
    if (node.kind === 'nt') {
      const alts = g.rules.get(node.name).alts;
      let idx = opts.pick ? opts.pick(node, alts, depth) : null;
      if (idx == null) {
        if (depth >= maxDepth) {
          const best = Math.min(...alts.map((a) => a.height));
          const cands = alts.map((a, i) => i).filter((i) => alts[i].height === best);
          idx = cands[Math.floor(rng() * cands.length)];
        } else idx = Math.floor(rng() * alts.length);
      }
      expand(g, node, idx);
    } else {
      let k;
      if (opts.repCount) k = opts.repCount(node, depth);
      if (k == null) {
        if (node.max === Infinity) { k = node.min; while (k < node.min + 3 && rng() < 0.5 && depth < maxDepth) k++; } else k = node.min + Math.floor(rng() * (node.max - node.min + 1));
      }
      setRepCount(g, node, k);
    }
  }
  return tree;
}
function depthOf(tree, id, d = 0) {
  if (tree.id === id) return d;
  if (!tree.children) return null;
  for (const c of tree.children) { const r = depthOf(c, id, tree.kind === 'nt' ? d + 1 : d); if (r !== null) return r; }
  return null;
}
export function randomString(g, rng = Math.random) {
  const t = complete(g, startTree(g), { rng });
  return { tree: t, text: yieldOf(g, t) };
}
// shortest derivation of a nonterminal (deterministic)
export function shortestTree(g, name) {
  const t = { kind: 'nt', id: ++uid, name, children: null };
  complete(g, t, {
    pick: (node, alts) => { const best = Math.min(...alts.map((a) => a.height)); return alts.findIndex((a) => a.height === best); },
    repCount: (node) => node.min,
  });
  return t;
}

// Coverage-directed generation: a small set of derivations that together use every production
// reachable from the start symbol (PDC). Returns [{tree, text}].
export function coverProductions(g, opts = {}) {
  const rng = opts.rng || mulberry32(7);
  const covered = new Set(opts.covered || []);
  const target = [...g.reachableProductions].filter((p) => !covered.has(p));
  const out = [];
  const uncoveredFrom = (prodId) => [...g.reachP.get(prodId)].filter((x) => !covered.has(x)).length;
  const itemReachesUncovered = (it) => it.k === 'n' && g.rules.get(it.name).alts.some((a) => uncoveredFrom(a.id) > 0);
  for (let round = 0; round < 25 && target.some((p) => !covered.has(p)); round++) {
    const tree = startTree(g);
    complete(g, tree, {
      rng,
      pick: (node, alts, depth) => {
        const unc = alts.map((a, i) => i).filter((i) => !covered.has(alts[i].id));
        let idx;
        if (unc.length && depth < 9) idx = unc.reduce((b, i) => (uncoveredFrom(alts[i].id) > uncoveredFrom(alts[b].id) ? i : b), unc[0]);
        else {
          const scored = alts.map((a, i) => ({ i, u: uncoveredFrom(a.id), h: a.height }));
          const best = scored.filter((x) => x.u > 0 && depth < 9).sort((a, b) => b.u - a.u || a.h - b.h)[0];
          idx = best ? best.i : scored.sort((a, b) => a.h - b.h)[0].i;
        }
        covered.add(alts[idx].id);
        return idx;
      },
      repCount: (node) => {
        const reaches = itemReachesUncovered(node.item);
        if (node.max === Infinity) {
          // one instance per still-uncovered alternative it can reach, capped
          if (!reaches) return node.min;
          const n = node.item.k === 'n' ? g.rules.get(node.item.name).alts.filter((a) => uncoveredFrom(a.id) > 0).length : 1;
          return Math.max(node.min, Math.min(6, n));
        }
        return reaches ? node.max : node.min;
      },
    });
    out.push({ tree, text: yieldOf(g, tree) });
  }
  return out;
}

// ---------------------------------------------------------------- recognizer
// Membership test (book: a recognizer decides whether a string is in the grammar).
// Whitespace separators match one or more whitespace characters; '' separators match nothing.
export function recognize(g, input, from = g.start) {
  const s = String(input).replace(/\r/g, '').trim();
  if (s.length > 400) return { ok: false, error: 'string too long for this recognizer' };
  const n = s.length;
  const memo = new Map(); // `${rule}@${pos}` -> Set(ends)
  const get = (rule, pos) => memo.get(rule + '@' + pos) || EMPTY;
  const isWs = (c) => c === ' ' || c === '\t' || c === '\n';
  function sepEnds(sep, p) {
    if (sep === '') return [p];
    if (/^\s+$/.test(sep)) { const out = []; let q = p; while (q < n && isWs(s[q])) { q++; out.push(q); } return out; }
    return s.startsWith(sep, p) ? [p + sep.length] : [];
  }
  function itemRaw(it, p) {
    if (it.k === 't') return s.startsWith(it.v, p) ? new Set([p + it.v.length]) : EMPTY;
    return get(it.name, p);
  }
  function seq(items, sep, p, repInfo) {
    let states = new Map([[p + '|0', { p, started: false }]]);
    for (const it of items) {
      const nxt = new Map();
      for (const st of states.values()) {
        const ends = repInfo ? repRaw(it, st.p, repInfo(it)) : itemRaw(it, st.p);
        if (ends.has(st.p)) nxt.set(st.p + '|' + (st.started ? 1 : 0), st);
        const starts = st.started ? sepEnds(sep, st.p) : [st.p];
        for (const q of starts) {
          const e2 = repInfo ? repRaw(it, q, repInfo(it)) : itemRaw(it, q);
          for (const e of e2) if (e > q) nxt.set(e + '|1', { p: e, started: true });
        }
      }
      states = nxt;
      if (!states.size) break;
    }
    return new Set([...states.values()].map((x) => x.p));
  }
  function repRaw(it, p, sep) {
    if (!isRep(it)) return itemRaw(it, p);
    const base = { k: it.k, v: it.v, name: it.name };
    const ends = new Set();
    if (it.min === 0 || itemRaw(base, p).has(p)) ends.add(p);
    let states = new Map([[p + '|0', { p, started: false }]]);
    const seen = new Set();
    for (let k = 1; k <= Math.min(it.max, n + 1); k++) {
      const nxt = new Map();
      for (const st of states.values()) {
        const starts = st.started ? sepEnds(sep, st.p) : [st.p];
        for (const q of starts) for (const e of itemRaw(base, q)) if (e > q) {
          const key = e + '|1';
          if (it.max === Infinity && seen.has(key)) continue;
          nxt.set(key, { p: e, started: true });
        }
      }
      for (const key of nxt.keys()) seen.add(key);
      if (k >= it.min) for (const st of nxt.values()) ends.add(st.p);
      states = nxt;
      if (!states.size) break;
    }
    return ends;
  }
  function evalRule(name, p) {
    const out = new Set();
    for (const a of g.rules.get(name).alts) {
      const sep = sepOf(g, name);
      const ends = seq(a.items, sep, p, (it) => (isRep(it) ? repSepOf(g, name, it) : sep));
      for (const e of ends) out.add(e);
    }
    return out;
  }
  let changed = true; let iter = 0;
  while (changed && iter++ < 500) {
    changed = false;
    for (const name of g.order) for (let p = 0; p <= n; p++) {
      const key = name + '@' + p;
      const old = memo.get(key) || EMPTY;
      const nw = evalRule(name, p);
      if (nw.size > old.size) { const u = new Set([...old, ...nw]); if (u.size > old.size) { memo.set(key, u); changed = true; } }
    }
  }
  return { ok: get(from, 0).has(n) };
}
const EMPTY = new Set();

// ---------------------------------------------------------------- grammar mutation (book §5.5.2)
export const GRAMMAR_OPERATORS = [
  { id: 'NTR', name: 'Nonterminal Replacement', short: 'a nonterminal is replaced by another nonterminal' },
  { id: 'TR', name: 'Terminal Replacement', short: 'a terminal is replaced by another terminal' },
  { id: 'DEL', name: 'Terminal and Nonterminal Deletion', short: 'one symbol is deleted' },
  { id: 'DUP', name: 'Terminal and Nonterminal Duplication', short: 'one symbol is duplicated ("stutter")' },
];

// all mutated versions of the productions of a rule: [{op, prodId, index, items, desc}]
export function productionMutants(g, ruleName, opts = {}) {
  const maxRepl = opts.maxRepl || Infinity;
  const out = [];
  g.rules.get(ruleName).alts.forEach((a, index) => {
    const base = { prodId: a.id, index };
    a.items.forEach((it, j) => {
      const repl = (nit) => a.items.map((x, k) => (k === j ? { ...nit, min: x.min, max: x.max } : x));
      if (it.k === 'n') {
        g.order.filter((nm) => nm !== it.name).slice(0, maxRepl).forEach((nm) => out.push({ ...base, op: 'NTR', items: repl({ k: 'n', name: nm }), desc: `${it.name} → ${nm}` }));
      } else {
        g.terminals.filter((v) => v !== it.v).slice(0, maxRepl).forEach((v) => out.push({ ...base, op: 'TR', items: repl({ k: 't', v }), desc: `"${it.v}" → "${v}"` }));
      }
      out.push({ ...base, op: 'DEL', items: a.items.filter((x, k) => k !== j), desc: `delete ${itemText(it)}` });
      out.push({ ...base, op: 'DUP', items: a.items.flatMap((x, k) => (k === j ? [x, x] : [x])), desc: `duplicate ${itemText(it)}` });
    });
  });
  return out;
}
// which (operator, production) pairs exist — the test requirements of MPC
export function mpcRequirements(g) {
  const req = [];
  for (const p of g.productions) {
    if (!g.reachableProductions.has(p.id)) continue;
    if (p.items.some((x) => x.k === 'n') && g.order.length > 1) req.push(`NTR:${p.id}`);
    if (p.items.some((x) => x.k === 't') && g.terminals.length > 1) req.push(`TR:${p.id}`);
    if (p.items.length) { req.push(`DEL:${p.id}`); req.push(`DUP:${p.id}`); }
  }
  return req;
}

// Mutants of a finished ground derivation: apply each operator once at each production instance.
// Returns [{op, prodId, desc, text, valid}] (deduplicated by text)
export function derivationMutants(g, tree, opts = {}) {
  const maxRepl = opts.maxRepl || 3;
  const groundText = yieldOf(g, tree);
  const out = []; const seen = new Set([groundText]);
  const nodes = [];
  (function collect(n) { if (n.kind === 'nt' && n.children) nodes.push(n); if (n.children) n.children.forEach(collect); })(tree);
  for (const node of nodes) {
    const alt = g.rules.get(node.name).alts[node.alt];
    if (node.mut) continue;
    const orig = node.children;
    const variants = [];
    alt.items.forEach((it, j) => {
      if (it.k === 'n') g.order.filter((nm) => nm !== it.name).slice(0, maxRepl).forEach((nm) => variants.push({ op: 'NTR', desc: `${node.name}: ${it.name} → ${nm}`, kids: orig.map((c, k) => (k === j ? wrapRep(g, c, shortestTree(g, nm)) : c)) }));
      else g.terminals.filter((v) => v !== it.v).slice(0, maxRepl).forEach((v) => variants.push({ op: 'TR', desc: `${node.name}: "${it.v}" → "${v}"`, kids: orig.map((c, k) => (k === j ? wrapRep(g, c, { kind: 't', id: ++uid, v }) : c)) }));
      variants.push({ op: 'DEL', desc: `${node.name}: delete ${itemText(it)}`, kids: orig.filter((c, k) => k !== j) });
      variants.push({ op: 'DUP', desc: `${node.name}: duplicate ${itemText(it)}`, kids: orig.flatMap((c, k) => (k === j ? [c, c] : [c])) });
    });
    for (const v of variants) {
      node.children = v.kids;
      const text = yieldOf(g, tree);
      node.children = orig;
      if (seen.has(text)) continue;
      seen.add(text);
      out.push({ op: v.op, prodId: node.prodId, desc: v.desc, text, valid: recognize(g, text).ok });
    }
  }
  return out;
}
// replacing a repetition child keeps the repetition shape (one copy of the new symbol)
function wrapRep(g, oldChild, fresh) {
  if (oldChild.kind !== 'rep') return fresh;
  return { ...oldChild, children: [fresh], open: false };
}

export function loadPreset(name) {
  const p = PRESETS[name];
  return p ? parseGrammar(p.text, { seps: p.seps }) : null;
}
