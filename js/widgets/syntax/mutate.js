// mutate.js — program-based mutation operators (book §5.2.2) over the minijava AST,
// plus mutant execution (strong & weak killing, RIP analysis). DOM-free.
import {
  BIN, UNARY_PREC, PRIMARY_PREC, ARITH_OPS, REL_OPS, COND_OPS, SHIFT_OPS, BIT_OPS, COMPOUND_OPS,
  compileCheck, compile, stmtAt, lineOf, sameOutcome, deepEqual, parseArgs,
} from './minijava.js';

export const PROGRAM_OPERATORS = [
  { id: 'ABS', name: 'Absolute Value Insertion', short: 'wrap a numeric operand in abs(), -abs(), failOnZero()' },
  { id: 'AOR', name: 'Arithmetic Operator Replacement', short: 'swap + - * / % ** and leftOp / rightOp' },
  { id: 'ROR', name: 'Relational Operator Replacement', short: 'swap < <= > >= == != and true / false' },
  { id: 'COR', name: 'Conditional Operator Replacement', short: 'swap && || & | ^ and true / false / leftOp / rightOp' },
  { id: 'SOR', name: 'Shift Operator Replacement', short: 'swap << >> >>> and leftOp' },
  { id: 'LOR', name: 'Logical Operator Replacement', short: 'swap bitwise & | ^ and leftOp / rightOp' },
  { id: 'ASR', name: 'Assignment Operator Replacement', short: 'swap += -= *= /= %= &= |= ^= <<= >>= >>>=' },
  { id: 'UOI', name: 'Unary Operator Insertion', short: 'insert + / - before numbers, ! before conditions' },
  { id: 'UOD', name: 'Unary Operator Deletion', short: 'delete a unary - + ! ~' },
  { id: 'SVR', name: 'Scalar Variable Replacement', short: 'use another variable of the same type' },
  { id: 'BSR', name: 'Bomb Statement Replacement', short: 'replace a statement by Bomb()' },
  { id: 'SDL', name: 'Statement Deletion (Mothra, extra)', short: 'delete an assignment statement', extra: true },
];
export const DEFAULT_OPS = PROGRAM_OPERATORS.filter((o) => !o.extra).map((o) => o.id);

const prec = (n) => (n.type === 'Binary' ? BIN[n.op] : n.type === 'Unary' ? UNARY_PREC : PRIMARY_PREC);
const wrap = (text, p, req) => (p < req ? `(${text})` : text);
const rel4 = ['<', '<=', '>', '>='];

// Generate candidate mutations of an analysed program. Returns [{op, s, e, text, before, after}]
export function mutationCandidates(fn, ops = DEFAULT_OPS) {
  const src = fn.src;
  const on = new Set(ops);
  const out = [];
  const txt = (n) => src.slice(n.s, n.e);
  let ns = 0; // start of the node currently being mutated (for stable ordering)
  const add = (op, s, e, text, before, after) => { if (on.has(op)) out.push({ op, s, e, text, before, after, ns: Math.min(ns, s) }); };
  // insertion text for a unary operator placed at position s (avoid gluing "- -" into "--")
  const unaryAt = (s, u) => ((s > 0 && (src[s - 1] === '+' || src[s - 1] === '-')) ? ' ' : '') + u;

  function binaryReplace(op, n, newOp, req) {
    const p = BIN[newOp];
    if (p === BIN[n.op] && newOp !== '**' && n.op !== '**') {
      // same precedence & associativity: just swap the operator token
      const after = src.slice(n.s, n.opS) + newOp + src.slice(n.opE, n.e);
      add(op, n.opS, n.opE, newOp, txt(n), after);
      return;
    }
    const ra = newOp === '**';
    const lt = wrap(txt(n.left), prec(n.left), ra ? p + 1 : p);
    const rt = wrap(txt(n.right), prec(n.right), ra ? p : p + 1);
    const t = wrap(`${lt} ${newOp} ${rt}`, p, req);
    add(op, n.s, n.e, t, txt(n), t);
  }
  const replaceNode = (op, n, text, req, p) => { const t = wrap(text, p, req); add(op, n.s, n.e, t, txt(n), t); };

  function intOperand(n, req) {
    // ABS — not on literals (abs of a constant is pointless)
    if (n.type !== 'Num') {
      const t = txt(n);
      add('ABS', n.s, n.e, `abs(${t})`, t, `abs(${t})`);
      add('ABS', n.s, n.e, unaryAt(n.s, `-abs(${t})`), t, `-abs(${t})`);
      add('ABS', n.s, n.e, `failOnZero(${t})`, t, `failOnZero(${t})`);
    }
    const t = txt(n);
    add('UOI', n.s, n.e, unaryAt(n.s, `+${t}`), t, `+${t}`);
    add('UOI', n.s, n.e, unaryAt(n.s, `-${t}`), t, `-${t}`);
    void req;
  }

  function svr(n) {
    const cands = (n.visible || []).filter((v) => v.name !== n.name && v.type === n.ty && (n.lvalue || v.da));
    for (const v of cands) add('SVR', n.s, n.e, v.name, n.name, v.name);
  }

  function ex(n, req, lv = false) {
    if (!n) return;
    const here = () => { ns = n.s; };
    here();
    switch (n.type) {
      case 'Num': if (!lv) intOperand(n, req); break;
      case 'Bool': case 'Null': break;
      case 'Var':
        svr(n);
        if (!lv) {
          if (n.ty === 'int') intOperand(n, req);
          else if (n.ty === 'boolean') add('UOI', n.s, n.e, unaryAt(n.s, '!' + n.name), n.name, '!' + n.name);
        }
        break;
      case 'Paren': ex(n.expr, 0); break;
      case 'Index':
        ex(n.arr, PRIMARY_PREC, false);
        ex(n.index, 0);
        here();
        if (!lv && n.ty === 'int') intOperand(n, req);
        if (!lv && n.ty === 'boolean') { const t = txt(n); add('UOI', n.s, n.e, unaryAt(n.s, '!' + t), t, '!' + t); }
        break;
      case 'Length':
        ex(n.arr, PRIMARY_PREC);
        here();
        intOperand(n, req);
        break;
      case 'Call': n.args.forEach((a) => ex(a, 0)); break;
      case 'Unary': {
        ex(n.arg, UNARY_PREC);
        here();
        const t = txt(n.arg);
        add('UOD', n.s, n.e, t, txt(n), t);
        break;
      }
      case 'Binary': {
        const p = BIN[n.op];
        const ra = n.op === '**';
        ex(n.left, ra ? p + 1 : p);
        ex(n.right, ra ? p : p + 1);
        here();
        const L = txt(n.left); const R = txt(n.right);
        const lt = n.left.ty;
        if (ARITH_OPS.includes(n.op)) {
          for (const o of ARITH_OPS) if (o !== n.op) binaryReplace('AOR', n, o, req);
          replaceNode('AOR', n, L, req, prec(n.left));
          replaceNode('AOR', n, R, req, prec(n.right));
        } else if (REL_OPS.includes(n.op)) {
          const family = (lt === 'int') ? REL_OPS : ['==', '!='];
          for (const o of family) if (o !== n.op) binaryReplace('ROR', n, o, req);
          add('ROR', n.s, n.e, 'false', txt(n), 'false');
          add('ROR', n.s, n.e, 'true', txt(n), 'true');
          if (lt === 'int') { const t = txt(n); add('UOI', n.s, n.e, unaryAt(n.s, `!(${t})`), t, `!(${t})`); }
        } else if (COND_OPS.includes(n.op) && n.ty === 'boolean') {
          for (const o of COND_OPS) if (o !== n.op) binaryReplace('COR', n, o, req);
          add('COR', n.s, n.e, 'false', txt(n), 'false');
          add('COR', n.s, n.e, 'true', txt(n), 'true');
          replaceNode('COR', n, L, req, prec(n.left));
          replaceNode('COR', n, R, req, prec(n.right));
        } else if (SHIFT_OPS.includes(n.op)) {
          for (const o of SHIFT_OPS) if (o !== n.op) binaryReplace('SOR', n, o, req);
          replaceNode('SOR', n, L, req, prec(n.left));
        } else if (BIT_OPS.includes(n.op)) {
          for (const o of BIT_OPS) if (o !== n.op) binaryReplace('LOR', n, o, req);
          replaceNode('LOR', n, L, req, prec(n.left));
          replaceNode('LOR', n, R, req, prec(n.right));
        }
        break;
      }
      default: break;
    }
  }

  function bomb(n) {
    if (!on.has('BSR')) return;
    if (n.type === 'ExprStmt' && n.expr.name === 'Bomb') return;
    // a declaration or return is kept after the bomb so the mutant still compiles (Bomb() never returns anyway)
    const keep = n.type === 'VarDecl' || n.type === 'Return';
    const t = keep ? `Bomb(); ${txt(n)}` : 'Bomb();';
    add('BSR', n.s, n.e, t, txt(n), t);
  }

  function st(n, inHeader = false) {
    if (!n) return;
    const here = () => { ns = n.s; };
    switch (n.type) {
      case 'Block': n.stmts.forEach((s) => st(s)); break;
      case 'VarDecl': if (n.init) { ex(n.init, 0); here(); if (!inHeader) bomb(n); } break;
      case 'Assign': {
        ex(n.target, PRIMARY_PREC, true);
        ex(n.value, 0);
        here();
        if (n.op !== '=') {
          const family = n.target.ty === 'boolean' ? ['&=', '|=', '^='] : COMPOUND_OPS;
          for (const o of family) if (o !== n.op) add('ASR', n.opS, n.opE, o, txt(n), src.slice(n.s, n.opS) + o + src.slice(n.opE, n.e));
        }
        if (!inHeader) { bomb(n); if (on.has('SDL')) add('SDL', n.s, n.e, ';', txt(n), ';'); }
        break;
      }
      case 'IncDec':
        ex(n.target, PRIMARY_PREC, true);
        here();
        if (!inHeader) { bomb(n); if (on.has('SDL')) add('SDL', n.s, n.e, ';', txt(n), ';'); }
        break;
      case 'ExprStmt': ex(n.expr, 0); here(); bomb(n); break;
      case 'If': ex(n.cond, 0); st(n.then); st(n.else); break;
      case 'While': ex(n.cond, 0); st(n.body); break;
      case 'For': st(n.init, true); ex(n.cond, 0); st(n.update, true); st(n.body); break;
      case 'Return': ex(n.value, 0); here(); bomb(n); break;
      case 'Break': case 'Continue': here(); bomb(n); break;
      default: break;
    }
  }
  st(fn.body);
  // order: by operator (table order), then by source position
  const order = PROGRAM_OPERATORS.map((o) => o.id);
  return out.map((c, k) => ({ ...c, k })).sort((a, b) => order.indexOf(a.op) - order.indexOf(b.op) || a.ns - b.ns || a.k - b.k);
}

// Build mutants (each a complete, re-parsed program). Returns { program, mutants, stillborn, errors }
export function buildMutants(src, opts = {}) {
  const base = compileCheck(src);
  if (!base.ok) return { program: null, mutants: [], stillborn: [], errors: base.errors };
  const fn = base.fn;
  let cands;
  if (Array.isArray(opts.custom) && opts.custom.length) cands = customCandidates(src, opts.custom);
  else cands = mutationCandidates(fn, opts.ops || DEFAULT_OPS);
  const mutants = []; const stillborn = [];
  for (const c of cands) {
    if (c.error) { stillborn.push({ ...c, reason: c.error }); continue; }
    const msrc = src.slice(0, c.s) + c.text + src.slice(c.e);
    const r = compileCheck(msrc);
    const line = lineOf(src, c.s);
    if (!r.ok) { stillborn.push({ ...c, line, src: msrc, reason: r.errors[0] ? r.errors[0].message : 'does not compile' }); continue; }
    mutants.push({ ...c, id: mutants.length + 1, line, src: msrc, fn: r.fn });
  }
  return { program: fn, mutants, stillborn, errors: [] };
}

// custom mutants given by authors: {find, replace, nth?, line?, label?, op?}
export function customCandidates(src, list) {
  const lines = src.split('\n');
  const lineStart = (ln) => { let p = 0; for (let k = 0; k < ln - 1 && k < lines.length; k++) p += lines[k].length + 1; return p; };
  return list.map((m) => {
    const label = m.label || '';
    if (!m || typeof m.find !== 'string' || typeof m.replace !== 'string') return { op: m && m.op || 'custom', label, error: 'custom mutant needs find and replace strings', s: 0, e: 0, text: '' };
    let from = 0; let to = src.length;
    if (m.line) { from = lineStart(m.line); to = from + (lines[m.line - 1] || '').length; }
    let pos = -1; let start = from;
    for (let k = 0; k < (m.nth || 1); k++) {
      pos = src.indexOf(m.find, start);
      if (pos < 0 || pos + m.find.length > to) { pos = -1; break; }
      start = pos + 1;
    }
    if (pos < 0) return { op: m.op || 'custom', label, error: `text "${m.find}" not found`, s: 0, e: 0, text: '' };
    const after = m.replace;
    return { op: m.op || 'custom', label, s: pos, e: pos + m.find.length, text: m.replace, before: m.find, after };
  });
}

// ---------------------------------------------------------------- execution
export class Analyzer {
  constructor(program) {
    this.program = program;
    this.cacheOrig = new Map(); // probeSid -> compiled
    this.plain = compile(program, null);
    this.origRuns = new Map(); // key args json -> outcome
  }
  origProbe(sid) {
    if (!this.cacheOrig.has(sid)) this.cacheOrig.set(sid, compile(this.program, sid));
    return this.cacheOrig.get(sid);
  }
  runOriginal(args) {
    const key = JSON.stringify(args);
    if (!this.origRuns.has(key)) this.origRuns.set(key, this.plain.run(args, 200000));
    return this.origRuns.get(key);
  }
  // prepare a mutant: compile with a probe at the mutated location
  prepare(m) {
    if (m.compiled) return m;
    const origStmt = stmtAt(this.program, m.s);
    const mutStmt = stmtAt(m.fn, m.s);
    m.origSid = origStmt ? origStmt.sid : null;
    m.mutSid = mutStmt ? mutStmt.sid : null;
    try { m.compiled = compile(m.fn, m.mutSid); } catch (e) { m.compileError = String(e.message || e); }
    return m;
  }
  // full RIP analysis of mutant m on argument list args
  analyse(m, args) {
    this.prepare(m);
    const orig = this.runOriginal(args);
    const op = m.origSid !== null ? this.origProbe(m.origSid).run(args, 200000) : { recs: [] };
    const limit = Math.max(1000, 10 * (orig.steps || 0));
    const mut = m.compiled ? m.compiled.run(args, Math.min(limit, 2000000)) : { kind: 'exc', name: 'does not run', recs: [] };
    const oRecs = op.recs || []; const mRecs = mut.recs || [];
    const reached = oRecs.length > 0 || mRecs.length > 0;
    let weak = false; let infectAt = -1;
    if (reached) {
      const n = Math.max(oRecs.length, mRecs.length);
      for (let k = 0; k < n; k++) {
        if (!oRecs[k] || !mRecs[k] || !deepEqual(oRecs[k], mRecs[k])) { weak = true; infectAt = k; break; }
      }
      // a mutant that times out while the original finishes has also changed the state somewhere
      if (!weak && mut.kind === 'timeout' && orig.kind !== 'timeout') { weak = true; infectAt = Math.min(oRecs.length, mRecs.length); }
    }
    const strong = !sameOutcome(orig, mut, this.program.params);
    return { reached, weak: weak || strong, strong, orig, mut, infectAt, oRec: infectAt >= 0 ? oRecs[infectAt] : null, mRec: infectAt >= 0 ? mRecs[infectAt] : null };
  }
}

// Convenience: run a whole matrix. tests: [{args: '5, 7'}] -> rows of results (null when the args do not parse)
export function killMatrix(program, mutants, tests) {
  const an = new Analyzer(program);
  const parsed = tests.map((t) => { try { return parseArgs(t.args, program.params); } catch (e) { return null; } });
  const res = mutants.map((m) => parsed.map((a) => (a ? an.analyse(m, a) : null)));
  return { analyzer: an, parsed, res };
}
