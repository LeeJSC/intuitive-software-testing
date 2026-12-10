// minijava.js — a tiny Java-subset front end + JS code generator + runner.
// DOM-free (imported by Node tests). Used by the mutation lab and the operator gallery.
//
// Supported subset (one method per program):
//   types: int, boolean, int[], boolean[], void (return type only)
//   statements: { } ; declarations (int x; int x = e;), assignment (= += -= *= /= %= &= |= ^= <<= >>= >>>=),
//               x++ x-- ++x --x, if/else, while, for(init; cond; update), return, break, continue,
//               calls used as statements: Bomb();
//   expressions: literals, variables, a[i], a.length, ( ), unary ! - + ~, binary
//               || && | ^ & == != < <= > >= << >> >>> + - * / % ** (** exists only so AOR can use it),
//               calls: Math.abs/max/min, abs, negAbs, failOnZero (mutation helpers)
// Integer semantics follow Java's 32-bit int (wrap-around, truncating division, ArithmeticException on /0).

export const KEYWORDS = new Set(['int', 'boolean', 'void', 'if', 'else', 'while', 'for', 'return', 'true', 'false', 'null', 'break', 'continue']);
const OPS = ['>>>=', '<<=', '>>=', '>>>', '**', '++', '--', '&&', '||', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>',
  '+', '-', '*', '/', '%', '<', '>', '=', '!', '~', '&', '|', '^', '(', ')', '{', '}', '[', ']', ';', ',', '.'];

export const BIN = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '<=': 7, '>': 7, '>=': 7, '<<': 8, '>>': 8, '>>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10, '**': 11 };
export const UNARY_PREC = 12;
export const PRIMARY_PREC = 14;
export const ARITH_OPS = ['+', '-', '*', '/', '%', '**'];
export const REL_OPS = ['<', '<=', '>', '>=', '==', '!='];
export const COND_OPS = ['&&', '||', '&', '|', '^'];
export const SHIFT_OPS = ['<<', '>>', '>>>'];
export const BIT_OPS = ['&', '|', '^'];
export const COMPOUND_OPS = ['+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '>>>='];
const ASSIGN_OPS = new Set(['=', ...COMPOUND_OPS]);

export class MJError extends Error {
  constructor(message, pos, src) {
    super(message);
    this.pos = pos;
    this.line = src != null && pos != null ? lineOf(src, pos) : null;
  }
}

export function lineOf(src, pos) {
  let line = 1;
  for (let i = 0; i < pos && i < src.length; i++) if (src[i] === '\n') line++;
  return line;
}

// ---------------------------------------------------------------- tokenizer
export function tokenize(src) {
  const toks = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\r' || c === '\n') { i++; continue; }
    if (src.startsWith('//', i)) { while (i < n && src[i] !== '\n') i++; continue; }
    if (src.startsWith('/*', i)) {
      const j = src.indexOf('*/', i + 2);
      if (j < 0) throw new MJError('unterminated comment', i, src);
      i = j + 2; continue;
    }
    if (c >= '0' && c <= '9') {
      let j = i;
      while (j < n && src[j] >= '0' && src[j] <= '9') j++;
      if (j < n && /[A-Za-z_.]/.test(src[j])) throw new MJError('only int literals are supported', i, src);
      toks.push({ t: 'num', v: src.slice(i, j), s: i, e: j });
      i = j; continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i;
      while (j < n && /[A-Za-z0-9_$]/.test(src[j])) j++;
      const w = src.slice(i, j);
      toks.push({ t: KEYWORDS.has(w) ? 'kw' : 'id', v: w, s: i, e: j });
      i = j; continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (!op) throw new MJError(`unexpected character '${c}'`, i, src);
    toks.push({ t: 'op', v: op, s: i, e: i + op.length });
    i += op.length;
  }
  toks.push({ t: 'eof', v: '<end>', s: n, e: n });
  return toks;
}

// ---------------------------------------------------------------- parser
const TYPE_KW = new Set(['int', 'boolean']);

export function parse(src) {
  const toks = tokenize(src);
  let i = 0;
  let sid = 0;
  const peek = (k = 0) => toks[Math.min(i + k, toks.length - 1)];
  const next = () => toks[i++];
  const is = (v, k = 0) => { const t = peek(k); return (t.t === 'op' || t.t === 'kw') && t.v === v; };
  const fail = (msg, t = peek()) => { throw new MJError(msg, t.s, src); };
  const expect = (v) => { if (!is(v)) fail(`expected '${v}' but found '${peek().v}'`); return next(); };
  const accept = (v) => (is(v) ? next() : null);

  function parseType(allowVoid) {
    const t = peek();
    if (t.t === 'kw' && (TYPE_KW.has(t.v) || (allowVoid && t.v === 'void'))) {
      next();
      let ty = t.v;
      if (ty !== 'void' && is('[') && is(']', 1)) { next(); next(); ty += '[]'; }
      return ty;
    }
    return fail(`expected a type (int, boolean${allowVoid ? ', void' : ''})`);
  }
  function ident() {
    const t = peek();
    if (t.t !== 'id') fail(`expected a name but found '${t.v}'`);
    return next();
  }

  function parseFunction() {
    const start = peek();
    const retType = parseType(true);
    const name = ident().v;
    expect('(');
    const params = [];
    if (!is(')')) {
      do {
        const pt = peek();
        const type = parseType(false);
        const nm = ident();
        params.push({ type, name: nm.v, s: pt.s, e: nm.e });
      } while (accept(','));
    }
    expect(')');
    const body = parseBlock();
    if (peek().t !== 'eof') fail('only one method is supported; unexpected text after the closing brace');
    return { type: 'Func', retType, name, params, body, s: start.s, e: body.e };
  }

  function parseBlock() {
    const open = expect('{');
    const id = sid++;
    const stmts = [];
    while (!is('}')) {
      if (peek().t === 'eof') fail("missing '}'");
      stmts.push(parseStatement());
    }
    const close = next();
    return { type: 'Block', stmts, sid: id, s: open.s, e: close.e };
  }

  function parseVarDecl() {
    const start = peek();
    const id = sid++;
    const vtype = parseType(false);
    const nm = ident();
    let init = null;
    if (accept('=')) init = parseExpr(1);
    return { type: 'VarDecl', vtype, name: nm.v, nameS: nm.s, nameE: nm.e, init, sid: id, s: start.s, e: init ? init.e : nm.e };
  }

  function parseStatement() {
    const t = peek();
    if (is('{')) return parseBlock();
    if (t.t === 'kw') {
      if (t.v === 'if') {
        const id = sid++; next(); expect('(');
        const cond = parseExpr(1); expect(')');
        const then = parseStatement();
        let els = null;
        if (accept('else')) els = parseStatement();
        return { type: 'If', cond, then, else: els, sid: id, s: t.s, e: (els || then).e };
      }
      if (t.v === 'while') {
        const id = sid++; next(); expect('(');
        const cond = parseExpr(1); expect(')');
        const body = parseStatement();
        return { type: 'While', cond, body, sid: id, s: t.s, e: body.e };
      }
      if (t.v === 'for') {
        const id = sid++; next(); expect('(');
        let init = null;
        if (!is(';')) init = (peek().t === 'kw' && TYPE_KW.has(peek().v)) ? parseVarDecl() : parseSimple();
        expect(';');
        const cond = is(';') ? null : parseExpr(1);
        expect(';');
        const update = is(')') ? null : parseSimple();
        expect(')');
        const body = parseStatement();
        return { type: 'For', init, cond, update, body, sid: id, s: t.s, e: body.e };
      }
      if (t.v === 'return') {
        const id = sid++; next();
        const value = is(';') ? null : parseExpr(1);
        const semi = expect(';');
        return { type: 'Return', value, sid: id, s: t.s, e: semi.e };
      }
      if (t.v === 'break' || t.v === 'continue') {
        const id = sid++; next();
        const semi = expect(';');
        return { type: t.v === 'break' ? 'Break' : 'Continue', sid: id, s: t.s, e: semi.e };
      }
      if (TYPE_KW.has(t.v)) {
        const d = parseVarDecl();
        const semi = expect(';');
        d.e = semi.e;
        return d;
      }
    }
    if (is(';')) { const id = sid++; const semi = next(); return { type: 'Empty', sid: id, s: semi.s, e: semi.e }; }
    const st = parseSimple();
    const semi = expect(';');
    st.e = semi.e;
    return st;
  }

  // assignment, ++/--, or a call used as a statement (no trailing ';')
  function parseSimple() {
    const t = peek();
    const id = sid++;
    if (is('++') || is('--')) {
      const op = next().v;
      const target = parsePostfix();
      checkLvalue(target);
      return { type: 'IncDec', op, prefix: true, target, sid: id, s: t.s, e: target.e };
    }
    const target = parsePostfix();
    const nt = peek();
    if (nt.t === 'op' && ASSIGN_OPS.has(nt.v)) {
      checkLvalue(target);
      next();
      const value = parseExpr(1);
      return { type: 'Assign', op: nt.v, opS: nt.s, opE: nt.e, target, value, sid: id, s: t.s, e: value.e };
    }
    if (is('++') || is('--')) {
      checkLvalue(target);
      const opTok = next();
      return { type: 'IncDec', op: opTok.v, prefix: false, target, sid: id, s: t.s, e: opTok.e };
    }
    if (target.type === 'Call') return { type: 'ExprStmt', expr: target, sid: id, s: t.s, e: target.e };
    return fail('not a statement (expected an assignment, ++/--, or a method call)', t);
  }
  function checkLvalue(n) {
    if (n.type !== 'Var' && n.type !== 'Index') throw new MJError('the left side of an assignment must be a variable or array element', n.s, src);
  }

  function parseExpr(minPrec) {
    let left = parseUnary();
    for (;;) {
      const t = peek();
      if (t.t !== 'op') break;
      const p = BIN[t.v];
      if (!p || p < minPrec) break;
      next();
      const right = parseExpr(t.v === '**' ? p : p + 1);
      left = { type: 'Binary', op: t.v, opS: t.s, opE: t.e, left, right, s: left.s, e: right.e };
    }
    return left;
  }
  function parseUnary() {
    const t = peek();
    if (t.t === 'op' && (t.v === '!' || t.v === '-' || t.v === '+' || t.v === '~')) {
      next();
      const arg = parseUnary();
      return { type: 'Unary', op: t.v, arg, s: t.s, e: arg.e };
    }
    if (t.t === 'op' && (t.v === '++' || t.v === '--')) fail(`'${t.v}' is only supported as a statement here`);
    return parsePostfix();
  }
  function parsePostfix() {
    let e = parsePrimary();
    for (;;) {
      if (is('[')) {
        next();
        const index = parseExpr(1);
        const close = expect(']');
        e = { type: 'Index', arr: e, index, s: e.s, e: close.e };
      } else if (is('.') && peek(1).t === 'id' && peek(1).v === 'length') {
        next(); const lt = next();
        e = { type: 'Length', arr: e, s: e.s, e: lt.e };
      } else break;
    }
    return e;
  }
  function parsePrimary() {
    const t = peek();
    if (t.t === 'num') {
      next();
      const v = Number(t.v);
      if (v > 2147483648) fail('integer literal too large for int', t);
      return { type: 'Num', value: v, s: t.s, e: t.e };
    }
    if (t.t === 'kw' && (t.v === 'true' || t.v === 'false')) { next(); return { type: 'Bool', value: t.v === 'true', s: t.s, e: t.e }; }
    if (t.t === 'kw' && t.v === 'null') { next(); return { type: 'Null', s: t.s, e: t.e }; }
    if (is('(')) {
      next();
      const inner = parseExpr(1);
      const close = expect(')');
      return { type: 'Paren', expr: inner, s: t.s, e: close.e };
    }
    if (t.t === 'id') {
      next();
      let name = t.v;
      if (name === 'Math' && is('.') && peek(1).t === 'id') { next(); name = 'Math.' + next().v; }
      if (is('(')) {
        next();
        const args = [];
        if (!is(')')) { do { args.push(parseExpr(1)); } while (accept(',')); }
        const close = expect(')');
        return { type: 'Call', name, args, s: t.s, e: close.e };
      }
      if (name.startsWith('Math.')) fail(`unknown name ${name}`, t);
      return { type: 'Var', name, s: t.s, e: t.e };
    }
    return fail(`unexpected '${t.v}' in expression`);
  }

  const fn = parseFunction();
  fn.src = src;
  fn.stmtCount = sid;
  return fn;
}

// ---------------------------------------------------------------- type checker (+ definite assignment)
const CALLS = {
  'Math.abs': { args: ['int'], ret: 'int' },
  'Math.max': { args: ['int', 'int'], ret: 'int' },
  'Math.min': { args: ['int', 'int'], ret: 'int' },
  abs: { args: ['int'], ret: 'int' },
  negAbs: { args: ['int'], ret: 'int' },
  failOnZero: { args: ['int'], ret: 'int' },
  Bomb: { args: [], ret: 'void' },
};

// Returns an array of error objects {message, pos, line}; annotates the AST:
//   expr.ty, Var.visible = [{name,type,da}], stmt.scope = [names], fn.vars = [{name,type}]
export function check(fn) {
  const src = fn.src;
  const errors = [];
  const err = (msg, node) => errors.push({ message: msg, pos: node.s, line: lineOf(src, node.s) });
  const scopes = [new Map()];
  const allVars = [];
  const lookup = (name) => { for (let k = scopes.length - 1; k >= 0; k--) if (scopes[k].has(name)) return scopes[k].get(name); return null; };
  const visible = (da) => {
    const out = [];
    for (const sc of scopes) for (const [name, v] of sc) out.push({ name, type: v.type, da: da === null || da.has(name) });
    return out;
  };
  const declare = (name, type, node) => {
    if (lookup(name)) err(`variable ${name} is already defined`, node);
    scopes[scopes.length - 1].set(name, { type });
    if (!allVars.some((v) => v.name === name)) allVars.push({ name, type });
  };
  const inter = (a, b) => { if (a === null) return b; if (b === null) return a; return new Set([...a].filter((x) => b.has(x))); };
  const copy = (d) => (d === null ? null : new Set(d));

  for (const p of fn.params) { declare(p.name, p.type, p); }
  const da0 = new Set(fn.params.map((p) => p.name));

  function expr(n, da, want) {
    const ty = exprInner(n, da);
    n.ty = ty;
    if (want && ty && ty !== want && !(ty === 'null' && want.endsWith('[]'))) err(`incompatible types: expected ${want} but found ${ty}`, n);
    return ty;
  }
  function exprInner(n, da) {
    switch (n.type) {
      case 'Num': return 'int';
      case 'Bool': return 'boolean';
      case 'Null': return 'null';
      case 'Paren': return expr(n.expr, da);
      case 'Var': {
        const v = lookup(n.name);
        n.visible = visible(da);
        if (!v) { err(`cannot find symbol ${n.name}`, n); return null; }
        if (!n.lvalue && da !== null && !da.has(n.name)) err(`variable ${n.name} might not have been initialized`, n);
        return v.type;
      }
      case 'Index': {
        const at = expr(n.arr, da);
        expr(n.index, da, 'int');
        if (at && !at.endsWith('[]')) { err(`array required, but ${at} found`, n); return null; }
        return at ? at.slice(0, -2) : null;
      }
      case 'Length': {
        const at = expr(n.arr, da);
        if (at && !at.endsWith('[]')) err('length is only defined on arrays', n);
        return 'int';
      }
      case 'Unary': {
        const want = n.op === '!' ? 'boolean' : 'int';
        expr(n.arg, da, want);
        return want;
      }
      case 'Call': {
        const c = CALLS[n.name];
        if (!c) { err(`unknown method ${n.name}()`, n); n.args.forEach((a) => expr(a, da)); return null; }
        if (c.args.length !== n.args.length) err(`${n.name}() expects ${c.args.length} argument(s)`, n);
        n.args.forEach((a, k) => expr(a, da, c.args[k]));
        return c.ret;
      }
      case 'Binary': {
        const lt = expr(n.left, da);
        const rt = expr(n.right, da);
        const op = n.op;
        const bad = () => { err(`bad operand types for ${op}: ${lt}, ${rt}`, n); };
        if (lt == null || rt == null) return BIN[op] <= 7 && BIN[op] >= 6 ? 'boolean' : null;
        if (ARITH_OPS.includes(op) || SHIFT_OPS.includes(op)) { if (lt !== 'int' || rt !== 'int') bad(); return 'int'; }
        if (op === '<' || op === '<=' || op === '>' || op === '>=') { if (lt !== 'int' || rt !== 'int') bad(); return 'boolean'; }
        if (op === '==' || op === '!=') {
          const ok = lt === rt || (lt === 'null' && rt.endsWith('[]')) || (rt === 'null' && lt.endsWith('[]'));
          if (!ok) bad();
          return 'boolean';
        }
        if (op === '&&' || op === '||') { if (lt !== 'boolean' || rt !== 'boolean') bad(); return 'boolean'; }
        if (op === '&' || op === '|' || op === '^') {
          if (lt === 'boolean' && rt === 'boolean') return 'boolean';
          if (lt === 'int' && rt === 'int') return 'int';
          bad(); return null;
        }
        bad(); return null;
      }
      default: err(`unsupported expression ${n.type}`, n); return null;
    }
  }

  // returns the definitely-assigned set after the statement (null = unreachable / everything)
  function stmt(n, da) {
    n.scope = visible(da).map((v) => v.name);
    switch (n.type) {
      case 'Block': {
        scopes.push(new Map());
        let d = da;
        for (const s of n.stmts) d = stmt(s, d);
        scopes.pop();
        return d;
      }
      case 'VarDecl': {
        if (n.init) expr(n.init, da, n.vtype);
        declare(n.name, n.vtype, n);
        n.scope = visible(da).map((v) => v.name);
        const d = copy(da);
        if (n.init && d) d.add(n.name);
        return d;
      }
      case 'Assign': {
        n.target.lvalue = n.op === '=' && n.target.type === 'Var';
        const tt = expr(n.target, da);
        if (n.op === '=') expr(n.value, da, tt || undefined);
        else {
          const vt = expr(n.value, da);
          if (tt === 'int') { if (vt !== 'int') err(`bad operand types for ${n.op}`, n); }
          else if (tt === 'boolean') { if (!['&=', '|=', '^='].includes(n.op) || vt !== 'boolean') err(`bad operand types for ${n.op}`, n); }
          else if (tt) err(`bad operand types for ${n.op}`, n);
        }
        const d = copy(da);
        if (d && n.target.type === 'Var') d.add(n.target.name);
        return d;
      }
      case 'IncDec': {
        expr(n.target, da, 'int');
        return da;
      }
      case 'ExprStmt': expr(n.expr, da); return da;
      case 'If': {
        expr(n.cond, da, 'boolean');
        scopes.push(new Map()); const dt = stmt(n.then, copy(da)); scopes.pop();
        let de = da;
        if (n.else) { scopes.push(new Map()); de = stmt(n.else, copy(da)); scopes.pop(); }
        return inter(dt, de);
      }
      case 'While': {
        expr(n.cond, da, 'boolean');
        scopes.push(new Map()); stmt(n.body, copy(da)); scopes.pop();
        return da;
      }
      case 'For': {
        scopes.push(new Map());
        let d = da;
        if (n.init) d = stmt(n.init, d);
        n.scope = visible(d).map((v) => v.name);
        if (n.cond) expr(n.cond, d, 'boolean');
        scopes.push(new Map()); const db = stmt(n.body, copy(d)); scopes.pop();
        if (n.update) stmt(n.update, db === null ? copy(d) : db);
        scopes.pop();
        return da;
      }
      case 'Return': {
        if (n.value) {
          if (fn.retType === 'void') err('cannot return a value from a void method', n);
          else expr(n.value, da, fn.retType);
        } else if (fn.retType !== 'void') err('missing return value', n);
        return null;
      }
      case 'Break': case 'Continue': return null;
      case 'Empty': return da;
      default: err(`unsupported statement ${n.type}`, n); return da;
    }
  }
  stmt(fn.body, da0);
  fn.vars = allVars;
  return errors;
}

// Parse + check; returns { ok, fn, errors }
export function compileCheck(src) {
  try {
    const fn = parse(src);
    const errors = check(fn);
    return { ok: errors.length === 0, fn, errors };
  } catch (e) {
    if (e instanceof MJError) return { ok: false, fn: null, errors: [{ message: e.message, pos: e.pos, line: e.line }] };
    return { ok: false, fn: null, errors: [{ message: String(e && e.message || e), pos: 0, line: 1 }] };
  }
}

// ---------------------------------------------------------------- AST walking helpers
export function forEachStmt(n, cb) {
  if (!n) return;
  if (n.type === 'Func') return forEachStmt(n.body, cb);
  cb(n);
  switch (n.type) {
    case 'Block': n.stmts.forEach((s) => forEachStmt(s, cb)); break;
    case 'If': forEachStmt(n.then, cb); forEachStmt(n.else, cb); break;
    case 'While': forEachStmt(n.body, cb); break;
    case 'For': forEachStmt(n.init, cb); forEachStmt(n.update, cb); forEachStmt(n.body, cb); break;
    default: break;
  }
}

// innermost statement (excluding blocks) whose span contains pos
export function stmtAt(fn, pos) {
  let best = null;
  forEachStmt(fn, (s) => {
    if (s.type === 'Block') return;
    if (pos >= s.s && pos < s.e && (!best || (s.e - s.s) <= (best.e - best.s))) best = s;
  });
  return best;
}

// ---------------------------------------------------------------- code generation
const V = (name) => 'v_' + name;

function genExpr(n) {
  switch (n.type) {
    case 'Num': return String(n.value);
    case 'Bool': return n.value ? 'true' : 'false';
    case 'Null': return 'null';
    case 'Paren': return '(' + genExpr(n.expr) + ')';
    case 'Var': return V(n.name);
    case 'Index': return `$.idx(${genExpr(n.arr)}, ${genExpr(n.index)})`;
    case 'Length': return `$.len(${genExpr(n.arr)})`;
    case 'Unary': {
      const a = genExpr(n.arg);
      if (n.op === '!') return `(!${a})`;
      if (n.op === '-') return `$.neg(${a})`;
      if (n.op === '+') return `(+${a})`;
      return `(~${a})`;
    }
    case 'Call': {
      const args = n.args.map(genExpr).join(', ');
      const map = { 'Math.abs': '$.abs', abs: '$.abs', negAbs: '$.negAbs', failOnZero: '$.foz', 'Math.max': '$.max', 'Math.min': '$.min', Bomb: '$.bomb' };
      return `${map[n.name]}(${args})`;
    }
    case 'Binary': return genBinary(n.op, genExpr(n.left), genExpr(n.right), n.left.ty === 'boolean');
    default: throw new Error('cannot generate ' + n.type);
  }
}
function genBinary(op, l, r, boolOperands) {
  switch (op) {
    case '+': return `$.add(${l}, ${r})`;
    case '-': return `$.sub(${l}, ${r})`;
    case '*': return `$.mul(${l}, ${r})`;
    case '/': return `$.div(${l}, ${r})`;
    case '%': return `$.mod(${l}, ${r})`;
    case '**': return `$.pow(${l}, ${r})`;
    case '<<': return `(${l} << ${r})`;
    case '>>': return `(${l} >> ${r})`;
    case '>>>': return `((${l} >>> ${r}) | 0)`;
    case '==': return `(${l} === ${r})`;
    case '!=': return `(${l} !== ${r})`;
    case '<': case '<=': case '>': case '>=': return `(${l} ${op} ${r})`;
    case '&&': case '||': return `(${l} ${op} ${r})`;
    case '&': return boolOperands ? `$.band(${l}, ${r})` : `(${l} & ${r})`;
    case '|': return boolOperands ? `$.bor(${l}, ${r})` : `(${l} | ${r})`;
    case '^': return boolOperands ? `$.bxor(${l}, ${r})` : `(${l} ^ ${r})`;
    default: throw new Error('bad op ' + op);
  }
}
// assignment as a JS expression
function genAssignExpr(target, valueJs) {
  if (target.type === 'Var') return `${V(target.name)} = ${valueJs}`;
  return `$.set(${genExpr(target.arr)}, ${genExpr(target.index)}, ${valueJs})`;
}
function genSimple(n) {
  if (n.type === 'VarDecl') return `${V(n.name)} = ${n.init ? genExpr(n.init) : 'undefined'}`;
  if (n.type === 'Assign') {
    if (n.op === '=') return genAssignExpr(n.target, genExpr(n.value));
    const bop = n.op.slice(0, -1);
    return genAssignExpr(n.target, genBinary(bop, genExpr(n.target), genExpr(n.value), n.target.ty === 'boolean'));
  }
  if (n.type === 'IncDec') return genAssignExpr(n.target, genBinary(n.op === '++' ? '+' : '-', genExpr(n.target), '1', false));
  if (n.type === 'ExprStmt') return genExpr(n.expr);
  throw new Error('not simple ' + n.type);
}

export function generateJs(fn, probeSid = null) {
  const snap = (names) => `function(){return {${names.map((nm) => `${JSON.stringify(nm)}: $.cp(${V(nm)})`).join(', ')}};}`;
  const P = (n) => probeSid !== null && n && n.sid === probeSid;
  const simpleStmt = (n) => {
    const code = genSimple(n);
    if (P(n)) {
      const names = n.type === 'VarDecl' ? [...new Set([...n.scope, n.name])] : n.scope;
      return `$.ws(function(){ ${code}; }, ${snap(names)});`;
    }
    return code + ';';
  };
  const cond = (n, c) => {
    const js = genExpr(c);
    return P(n) ? `$.pc(function(){ return ${js}; }, ${snap(n.scope)})` : js;
  };
  function st(n) {
    switch (n.type) {
      case 'Block': return '{\n' + n.stmts.map(st).join('\n') + '\n}';
      case 'VarDecl': case 'Assign': case 'IncDec': case 'ExprStmt': return simpleStmt(n);
      case 'Empty': return P(n) ? `$.ws(function(){}, ${snap(n.scope)});` : ';';
      case 'If': return `if (${cond(n, n.cond)}) ${st(n.then)}` + (n.else ? ` else ${st(n.else)}` : '');
      case 'While': return `while ($.tick(), ${cond(n, n.cond)}) { $.tick(); ${st(n.body)} }`;
      case 'For': {
        const init = n.init ? st(n.init) : '';
        let upd = '';
        if (n.update) {
          upd = P(n.update) ? `$.ws(function(){ ${genSimple(n.update)}; }, ${snap(n.update.scope)})` : genSimple(n.update);
        }
        const c = n.cond ? cond(n, n.cond) : 'true';
        return `{ ${init}\nfor (; ($.tick(), ${c}); ${upd}) { $.tick(); ${st(n.body)} } }`;
      }
      case 'Return': {
        if (!n.value) return P(n) ? `return $.pr(function(){ return undefined; }, ${snap(n.scope)});` : 'return;';
        const js = genExpr(n.value);
        return P(n) ? `return $.pr(function(){ return ${js}; }, ${snap(n.scope)});` : `return ${js};`;
      }
      case 'Break': return P(n) ? `{ $.ws(function(){}, ${snap(n.scope)}); break; }` : 'break;';
      case 'Continue': return P(n) ? `{ $.ws(function(){}, ${snap(n.scope)}); continue; }` : 'continue;';
      default: throw new Error('cannot generate ' + n.type);
    }
  }
  const locals = fn.vars.filter((v) => !fn.params.some((p) => p.name === v.name)).map((v) => V(v.name));
  const head = locals.length ? `var ${locals.join(', ')};\n` : '';
  return `return function(${fn.params.map((p) => V(p.name)).join(', ')}) {\n${head}${st(fn.body)}\n};`;
}

// ---------------------------------------------------------------- runtime
const STEP = { step: true };
class JavaExc { constructor(name) { this.java = name; } }
class MutantTrap { constructor(name) { this.trap = name; } }

function makeRuntime() {
  const rt = {
    steps: 0, limit: 100000, recs: null,
    tick() { if (++rt.steps > rt.limit) throw STEP; },
    add: (a, b) => (a + b) | 0,
    sub: (a, b) => (a - b) | 0,
    mul: (a, b) => Math.imul(a, b),
    div: (a, b) => { if (b === 0) throw new JavaExc('ArithmeticException'); return (a / b) | 0; },
    mod: (a, b) => { if (b === 0) throw new JavaExc('ArithmeticException'); return (a % b) | 0; },
    pow: (a, b) => {
      if (b < 0) return a === 1 ? 1 : a === -1 ? (b % 2 ? -1 : 1) : 0;
      let r = 1; let base = a; let e = b;
      while (e > 0) { if (e & 1) r = Math.imul(r, base); base = Math.imul(base, base); e = Math.floor(e / 2); }
      return r | 0;
    },
    neg: (a) => (-a) | 0,
    abs: (a) => (a < 0 ? (-a) | 0 : a),
    negAbs: (a) => (a < 0 ? a : (-a) | 0),
    foz: (a) => { if (a === 0) throw new MutantTrap('failOnZero'); return a; },
    bomb: () => { throw new MutantTrap('Bomb'); },
    max: (a, b) => (a > b ? a : b),
    min: (a, b) => (a < b ? a : b),
    band: (a, b) => a && b,
    bor: (a, b) => a || b,
    bxor: (a, b) => a !== b,
    idx: (arr, i) => { if (arr === null || arr === undefined) throw new JavaExc('NullPointerException'); if (i < 0 || i >= arr.length) throw new JavaExc('ArrayIndexOutOfBoundsException'); return arr[i]; },
    set: (arr, i, v) => { if (arr === null || arr === undefined) throw new JavaExc('NullPointerException'); if (i < 0 || i >= arr.length) throw new JavaExc('ArrayIndexOutOfBoundsException'); arr[i] = v; return v; },
    len: (arr) => { if (arr === null || arr === undefined) throw new JavaExc('NullPointerException'); return arr.length; },
    cp: (v) => (Array.isArray(v) ? v.slice() : v),
    rec(r) { if (rt.recs && rt.recs.length < 400) rt.recs.push(r); },
    ws(f, snap) {
      try { f(); } catch (e) { rt.rec({ crash: describeThrow(e) }); throw e; }
      rt.rec({ vars: snap() });
    },
    pc(f, snap) {
      let v;
      try { v = f(); } catch (e) { rt.rec({ crash: describeThrow(e) }); throw e; }
      rt.rec({ val: v, vars: snap() });
      return v;
    },
    pr(f, snap) {
      let v;
      try { v = f(); } catch (e) { rt.rec({ crash: describeThrow(e) }); throw e; }
      rt.rec({ ret: Array.isArray(v) ? v.slice() : v, vars: snap() });
      return v;
    },
  };
  return rt;
}
function describeThrow(e) {
  if (e === STEP) return 'step limit';
  if (e instanceof JavaExc) return e.java;
  if (e instanceof MutantTrap) return e.trap + '()';
  return 'Error: ' + (e && e.message ? e.message : String(e));
}

// Compile an analysed program to a callable. Returns { run(args, limit) -> outcome }
export function compile(fn, probeSid = null) {
  const js = generateJs(fn, probeSid);
  const rt = makeRuntime();
  // eslint-disable-next-line no-new-func
  const f = new Function('$', js)(rt);
  return {
    js,
    run(args, limit = 100000) {
      rt.steps = 0; rt.limit = limit; rt.recs = probeSid !== null ? [] : null;
      const a = args.map((v) => (Array.isArray(v) ? v.slice() : v));
      let out;
      try {
        const value = f(...a);
        out = { kind: 'ret', value: Array.isArray(value) ? value.slice() : value };
      } catch (e) {
        if (e === STEP) out = { kind: 'timeout' };
        else out = { kind: 'exc', name: describeThrow(e) };
      }
      out.steps = rt.steps;
      out.recs = rt.recs;
      out.argsAfter = a;
      return out;
    },
  };
}

// ---------------------------------------------------------------- values
export function deepEqual(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, k) => deepEqual(x, b[k]));
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a); const kb = Object.keys(b);
    return ka.length === kb.length && ka.every((k) => deepEqual(a[k], b[k]));
  }
  return false;
}

// Observable output of a run: return value / exception / timeout, plus final contents of array parameters
export function sameOutcome(o1, o2, params) {
  if (o1.kind !== o2.kind) return false;
  if (o1.kind === 'timeout') return true;
  if (o1.kind === 'exc') return o1.name === o2.name;
  if (!deepEqual(o1.value, o2.value)) return false;
  if (params) for (let k = 0; k < params.length; k++) if (params[k].type.endsWith('[]') && !deepEqual(o1.argsAfter[k], o2.argsAfter[k])) return false;
  return true;
}

export function formatValue(v) {
  if (v === undefined) return '—';
  if (v === null) return 'null';
  if (Array.isArray(v)) return '[' + v.map(formatValue).join(', ') + ']';
  return String(v);
}
export function formatOutcome(o) {
  if (!o) return '';
  if (o.kind === 'timeout') return '∞ (step limit)';
  if (o.kind === 'exc') return 'throws ' + o.name;
  return formatValue(o.value);
}

// split on top-level commas
function splitTop(text) {
  const parts = []; let depth = 0; let cur = '';
  for (const ch of text) {
    if (ch === '[' || ch === '{') depth++;
    if (ch === ']' || ch === '}') depth--;
    if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
  }
  if (cur.trim() !== '' || parts.length) parts.push(cur);
  return parts.map((p) => p.trim());
}
export function parseValue(text, type) {
  const t = String(text).trim();
  if (type === 'int') {
    if (!/^[+-]?\d+$/.test(t)) throw new Error(`'${t}' is not an int`);
    const v = Number(t);
    if (v > 2147483647 || v < -2147483648) throw new Error(`'${t}' is out of int range`);
    return v;
  }
  if (type === 'boolean') {
    if (t === 'true') return true;
    if (t === 'false') return false;
    throw new Error(`'${t}' is not a boolean`);
  }
  if (type.endsWith('[]')) {
    if (t === 'null') return null;
    const m = /^[[{]([\s\S]*)[\]}]$/.exec(t);
    if (!m) throw new Error(`'${t}' is not an array — write e.g. [1, 2, 3]`);
    const inner = m[1].trim();
    return inner === '' ? [] : splitTop(inner).map((x) => parseValue(x, type.slice(0, -2)));
  }
  throw new Error('unsupported type ' + type);
}
export function parseArgs(text, params) {
  const parts = params.length === 0 ? [] : splitTop(String(text));
  if (parts.length !== params.length) throw new Error(`expected ${params.length} argument(s): ${params.map((p) => p.type + ' ' + p.name).join(', ')}`);
  return parts.map((p, k) => parseValue(p, params[k].type));
}
// parse an expected output for a method returning `type` (also accepts "throws X")
export function parseExpected(text, type) {
  const t = String(text).trim();
  if (t === '') return null;
  const m = /^throws\s+(\S+)$/i.exec(t);
  if (m) return { kind: 'exc', name: m[1] };
  return { kind: 'ret', value: parseValue(t, type) };
}
