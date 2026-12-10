// smv.js — boolean expressions, SMV-style finite state machines and their mutation (book §5.4.2),
// plus "clause → true/false" mutants of a predicate (book §5.2.2, Figure 5.3). DOM-free.

// ---------------------------------------------------------------- boolean expressions
// grammar: or := xor ('|' | '||') ... ; and: '&' | '&&' ; '!' ; ( ) ; true false ; identifiers
export function parseBool(text) {
  const s = String(text);
  const toks = [];
  const re = /\s*(\|\||&&|[!&|^()]|true\b|false\b|[A-Za-z_][A-Za-z0-9_]*)/y;
  let i = 0;
  while (i < s.length) {
    if (/^\s*$/.test(s.slice(i))) break;
    re.lastIndex = i;
    const m = re.exec(s);
    if (!m) throw new Error(`unexpected '${s.slice(i).trim()[0]}'`);
    toks.push(m[1]); i = re.lastIndex;
  }
  let k = 0;
  const peek = () => toks[k];
  function or() { let l = xor(); while (peek() === '|' || peek() === '||') { k++; l = { op: '|', l, r: xor() }; } return l; }
  function xor() { let l = and(); while (peek() === '^') { k++; l = { op: '^', l, r: and() }; } return l; }
  function and() { let l = not(); while (peek() === '&' || peek() === '&&') { k++; l = { op: '&', l, r: not() }; } return l; }
  function not() { if (peek() === '!') { k++; return { op: '!', a: not() }; } return atom(); }
  function atom() {
    const t = toks[k++];
    if (t === undefined) throw new Error('unexpected end of expression');
    if (t === '(') { const e = or(); if (toks[k++] !== ')') throw new Error("missing ')'"); return e; }
    if (t === 'true' || t === 'false') return { c: t === 'true' };
    if (/^[A-Za-z_]/.test(t)) return { v: t };
    throw new Error(`unexpected '${t}'`);
  }
  const e = or();
  if (k < toks.length) throw new Error(`unexpected '${toks[k]}'`);
  return e;
}
export function evalBool(e, env) {
  if ('c' in e) return e.c;
  if ('v' in e) { if (!(e.v in env)) throw new Error('unknown variable ' + e.v); return !!env[e.v]; }
  if (e.op === '!') return !evalBool(e.a, env);
  const l = evalBool(e.l, env); const r = evalBool(e.r, env);
  return e.op === '&' ? l && r : e.op === '|' ? l || r : l !== r;
}
export function varsOf(e, out = []) {
  if ('v' in e) { if (!out.includes(e.v)) out.push(e.v); } else if (e.op === '!') varsOf(e.a, out); else if (e.l) { varsOf(e.l, out); varsOf(e.r, out); }
  return out;
}

// ---------------------------------------------------------------- clause mutants (Figure 5.3 style)
// For predicate p and each clause c: mutants p[c := true] and p[c := false].
// rows: all truth assignments; kills[m][row] = p(row) !== p_m(row)
export function clauseMutants(text) {
  const e = parseBool(text);
  const clauses = varsOf(e);
  if (clauses.length > 4) throw new Error('use at most 4 clauses');
  const rows = [];
  for (let r = 0; r < (1 << clauses.length); r++) {
    const env = {};
    clauses.forEach((c, j) => { env[c] = !((r >> (clauses.length - 1 - j)) & 1); }); // TT.. first
    rows.push({ env, p: evalBool(e, env) });
  }
  const mutants = [];
  for (const c of clauses) for (const val of [true, false]) {
    const kills = rows.map((row) => evalBool(e, { ...row.env, [c]: val }) !== row.p);
    mutants.push({ clause: c, value: val, label: `${c} → ${val}`, kills });
  }
  return { clauses, rows, mutants };
}

// ---------------------------------------------------------------- SMV machines
// model: { vars: ['x','y'], init: {x:false,y:false}, next: { x: [{guard:'!x & y', value:'true'}, …], … } }
export const BOOK_MACHINE = {
  vars: ['x', 'y'],
  init: { x: false, y: false },
  next: {
    x: [{ guard: '!x & y', value: 'true' }, { guard: '!y', value: 'true' }, { guard: 'x', value: 'false' }, { guard: 'true', value: 'x' }],
    y: [{ guard: 'x & !y', value: 'false' }, { guard: 'x & y', value: 'y' }, { guard: '!x & y', value: 'false' }, { guard: 'true', value: 'true' }],
  },
};

export function smvText(m) {
  const L = ['MODULE main', 'VAR', `  ${m.vars.join(', ')} : boolean;`, 'ASSIGN'];
  for (const v of m.vars) L.push(`  init (${v}) := ${m.init[v]};`);
  for (const v of m.vars) {
    L.push(`  next (${v}) := case`);
    for (const c of m.next[v]) L.push(`    ${c.guard} : ${c.value};`);
    L.push('  esac;');
  }
  return L.join('\n');
}

export function compileMachine(m) {
  const next = {};
  for (const v of m.vars) next[v] = (m.next[v] || []).map((c) => ({ guard: parseBool(c.guard), value: parseBool(c.value) }));
  return { vars: m.vars, init: m.init, next };
}
export const stateKey = (vars, st) => vars.map((v) => (st[v] ? 'T' : 'F')).join('');
export function allStates(vars) {
  const out = [];
  for (let r = 0; r < (1 << vars.length); r++) { const st = {}; vars.forEach((v, j) => { st[v] = !!((r >> (vars.length - 1 - j)) & 1); }); out.push(st); }
  return out;
}
// next state, or null when some variable has no applicable case (no transition)
export function step(cm, st) {
  const out = {};
  for (const v of cm.vars) {
    const c = cm.next[v].find((cc) => evalBool(cc.guard, st));
    if (!c) return null;
    out[v] = evalBool(c.value, st);
  }
  return out;
}
export function transitions(m) {
  const cm = compileMachine(m);
  return allStates(m.vars).map((st) => ({ from: stateKey(m.vars, st), to: (() => { const n = step(cm, st); return n ? stateKey(m.vars, n) : null; })() }));
}

// every constant in the description is a mutation point (Constant Replacement operator)
export function constantSites(m) {
  const out = [];
  for (const v of m.vars) out.push({ where: 'init', v, label: `init (${v}) := ${m.init[v]}`, from: String(m.init[v]), to: String(!m.init[v]) });
  for (const v of m.vars) m.next[v].forEach((c, i) => {
    if (c.guard === 'true' || c.guard === 'false') out.push({ where: 'guard', v, i, label: `next (${v}): guard ${c.guard} of "${c.guard} : ${c.value}"`, from: c.guard, to: c.guard === 'true' ? 'false' : 'true' });
    if (c.value === 'true' || c.value === 'false') out.push({ where: 'value', v, i, label: `next (${v}): ${c.guard} : ${c.value}  →  ${c.guard} : ${c.value === 'true' ? 'false' : 'true'}`, from: c.value, to: c.value === 'true' ? 'false' : 'true' });
  });
  return out.map((s, k) => ({ ...s, id: k + 1 }));
}
export function applySite(m, site) {
  const mm = JSON.parse(JSON.stringify(m));
  if (site.where === 'init') mm.init[site.v] = !mm.init[site.v];
  else if (site.where === 'guard') mm.next[site.v][site.i].guard = site.to;
  else mm.next[site.v][site.i].value = site.to;
  return mm;
}

// A test for an FSM mutant = a sequence of states the original allows but the mutant does not.
// Because the state space is finite this search is complete: no sequence ⇒ the mutant is equivalent.
export function killingSequence(orig, mut) {
  const co = compileMachine(orig); const cmu = compileMachine(mut);
  const vars = orig.vars;
  const s0 = { ...orig.init };
  const k0 = stateKey(vars, s0);
  if (k0 !== stateKey(vars, mut.init)) return { killed: true, seq: [k0], why: 'the mutant does not even start in this state' };
  const prev = new Map([[k0, null]]);
  const queue = [s0];
  while (queue.length) {
    const st = queue.shift();
    const k = stateKey(vars, st);
    const no = step(co, st); const nm = step(cmu, st);
    const ko = no ? stateKey(vars, no) : null; const km = nm ? stateKey(vars, nm) : null;
    if (ko !== km) {
      const path = []; let c = k;
      while (c) { path.unshift(c); c = prev.get(c); }
      if (ko) path.push(ko);
      return { killed: true, seq: path, at: k, origNext: ko, mutNext: km, why: `from ${k} the original goes to ${ko || '(nowhere)'} but the mutant goes to ${km || '(nowhere: no rule applies)'}` };
    }
    if (no && !prev.has(ko)) { prev.set(ko, k); queue.push(no); }
  }
  return { killed: false, seq: null, why: 'every reachable state behaves identically — the mutant is equivalent' };
}
export function reachable(m) {
  const cm = compileMachine(m);
  const seen = new Set(); let st = { ...m.init }; const q = [st];
  seen.add(stateKey(m.vars, st));
  while (q.length) { st = q.shift(); const n = step(cm, st); if (n) { const k = stateKey(m.vars, n); if (!seen.has(k)) { seen.add(k); q.push(n); } } }
  return seen;
}
