// DOM-free boolean expression engine used by fnd-truth-table (and tests).
// Operators (book precedence, highest -> lowest): not, and, or, implies, xor, iff.
// Accepted spellings:
//   not : ! ~ ¬ not          and : && & ∧ and        or  : || | ∨ or
//   imp : -> => → implies    xor : ^ ⊕ xor           iff : <-> <=> ↔ iff ==
//   constants: true false T F 1 0 (T/F only when written alone as a token)

export class ExprError extends Error {
  constructor(msg, pos) { super(msg); this.pos = pos; }
}

const WORD_OPS = { not: 'not', and: 'and', or: 'or', xor: 'xor', implies: 'imp', iff: 'iff' };
const SYM_OPS = [
  ['<->', 'iff'], ['<=>', 'iff'], ['==', 'iff'], ['->', 'imp'], ['=>', 'imp'],
  ['&&', 'and'], ['||', 'or'], ['!', 'not'], ['~', 'not'], ['¬', 'not'], ['&', 'and'],
  ['∧', 'and'], ['|', 'or'], ['∨', 'or'], ['^', 'xor'], ['⊕', 'xor'], ['→', 'imp'],
  ['↔', 'iff'], ['(', '('], [')', ')'],
];

export function tokenize(src) {
  const toks = [];
  let i = 0;
  const s = String(src ?? '');
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const sym = SYM_OPS.find(([t]) => s.startsWith(t, i));
    if (sym) { toks.push({ k: sym[1], pos: i, text: sym[0] }); i += sym[0].length; continue; }
    const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i)) || /^[01]\b/.exec(s.slice(i)) || /^[01]/.exec(s.slice(i));
    if (m) {
      const w = m[0];
      const lw = w.toLowerCase();
      if (WORD_OPS[lw]) toks.push({ k: WORD_OPS[lw], pos: i, text: w });
      else if (lw === 'true' || w === 'T' || w === '1') toks.push({ k: 'const', v: true, pos: i, text: w });
      else if (lw === 'false' || w === 'F' || w === '0') toks.push({ k: 'const', v: false, pos: i, text: w });
      else toks.push({ k: 'id', name: w, pos: i, text: w });
      i += w.length;
      continue;
    }
    throw new ExprError(`Unexpected character "${c}"`, i);
  }
  toks.push({ k: 'eof', pos: s.length, text: '' });
  return toks;
}

export function parse(src) {
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p];
  const eat = (k) => {
    const t = toks[p];
    if (t.k !== k) throw new ExprError(k === ')' ? 'Missing ")"' : `Expected ${k} but found "${t.text || 'end'}"`, t.pos);
    p++;
    return t;
  };
  const bin = (op, next) => () => {
    let left = next();
    while (peek().k === op) { p++; left = { op, a: left, b: next() }; }
    return left;
  };
  function primary() {
    const t = peek();
    if (t.k === 'id') { p++; return { op: 'var', name: t.name }; }
    if (t.k === 'const') { p++; return { op: 'const', value: t.v }; }
    if (t.k === '(') { p++; const e = iff(); eat(')'); return e; }
    if (t.k === 'eof') throw new ExprError('Expression ends too early', t.pos);
    throw new ExprError(`Unexpected "${t.text}"`, t.pos);
  }
  function unary() {
    if (peek().k === 'not') { p++; return { op: 'not', a: unary() }; }
    return primary();
  }
  const and = bin('and', unary);
  const or = bin('or', and);
  function imp() { // right-associative
    const left = or();
    if (peek().k === 'imp') { p++; return { op: 'imp', a: left, b: imp() }; }
    return left;
  }
  const xor = bin('xor', imp);
  const iff = bin('iff', xor);
  if (toks.length === 1) throw new ExprError('Type an expression', 0);
  const ast = iff();
  if (peek().k !== 'eof') throw new ExprError(`Unexpected "${peek().text}"`, peek().pos);
  return ast;
}

export function evaluate(ast, env) {
  switch (ast.op) {
    case 'var': return !!env[ast.name];
    case 'const': return ast.value;
    case 'not': return !evaluate(ast.a, env);
    case 'and': return evaluate(ast.a, env) && evaluate(ast.b, env);
    case 'or': return evaluate(ast.a, env) || evaluate(ast.b, env);
    case 'imp': return !evaluate(ast.a, env) || evaluate(ast.b, env);
    case 'xor': return evaluate(ast.a, env) !== evaluate(ast.b, env);
    case 'iff': return evaluate(ast.a, env) === evaluate(ast.b, env);
    default: throw new ExprError('bad node ' + ast.op, 0);
  }
}

// Java-style short-circuit evaluation (&&, ||, and -> as !a || b skip their right side once the
// answer is known; ^ and <-> always evaluate both). Returns the set of variable names actually read.
export function evaluatedVars(ast, env, seen = new Set()) {
  const ev = (n) => {
    switch (n.op) {
      case 'var': seen.add(n.name); return !!env[n.name];
      case 'const': return n.value;
      case 'not': return !ev(n.a);
      case 'and': return ev(n.a) && ev(n.b);
      case 'or': return ev(n.a) || ev(n.b);
      case 'imp': return !ev(n.a) || ev(n.b);
      case 'xor': { const x = ev(n.a); return x !== ev(n.b); }
      case 'iff': { const x = ev(n.a); return x === ev(n.b); }
      default: throw new ExprError('bad node ' + n.op, 0);
    }
  };
  ev(ast);
  return seen;
}

export function variables(ast, out = []) {
  if (ast.op === 'var') { if (!out.includes(ast.name)) out.push(ast.name); }
  else { if (ast.a) variables(ast.a, out); if (ast.b) variables(ast.b, out); }
  return out;
}

const PREC = { iff: 1, xor: 2, imp: 3, or: 4, and: 5, not: 6, var: 7, const: 7 };
const SYMBOLS = {
  book: { not: '¬', and: ' ∧ ', or: ' ∨ ', imp: ' → ', xor: ' ⊕ ', iff: ' ↔ ', T: 'T', F: 'F' },
  code: { not: '!', and: ' && ', or: ' || ', imp: ' -> ', xor: ' ^ ', iff: ' == ', T: 'true', F: 'false' },
};

export function format(ast, style = 'book') {
  const S = SYMBOLS[style] || SYMBOLS.book;
  const go = (n, parentPrec, rightSide, parentOp) => {
    let s; const pr = PREC[n.op];
    if (n.op === 'var') return n.name;
    if (n.op === 'const') return n.value ? S.T : S.F;
    if (n.op === 'not') s = S.not + go(n.a, pr, false, 'not');
    else s = go(n.a, pr, false, n.op) + S[n.op] + go(n.b, pr, true, n.op);
    // parenthesise when child binds looser, or equal precedence on the "wrong" side
    const needs = pr < parentPrec || (pr === parentPrec && parentOp !== 'not' &&
      ((n.op === 'imp' && !rightSide) || (n.op !== 'imp' && rightSide)));
    return needs ? '(' + s + ')' : s;
  };
  return go(ast, 0, false, null);
}

// All compound sub-expressions (post-order, unique by text), excluding the whole expression.
export function subexpressions(ast, style = 'book') {
  const out = [];
  const seen = new Set();
  const walk = (n) => {
    if (n.op === 'var' || n.op === 'const') return;
    if (n.a) walk(n.a);
    if (n.b) walk(n.b);
    const key = format(n, style);
    if (!seen.has(key)) { seen.add(key); out.push({ ast: n, text: key }); }
  };
  walk(ast);
  return out.filter((x) => x.ast !== ast);
}

// Rows of a truth table. order 'TF' starts with all-true (the book's convention).
export function truthRows(vars, order = 'TF') {
  const n = vars.length;
  const rows = [];
  for (let r = 0; r < 1 << n; r++) {
    const env = {};
    vars.forEach((v, j) => {
      const bit = (r >> (n - 1 - j)) & 1;
      env[v] = order === 'TF' ? bit === 0 : bit === 1;
    });
    rows.push(env);
  }
  return rows;
}

export function truthTable(src, { order = 'TF', extraVars = [] } = {}) {
  const ast = parse(src);
  const vars = variables(ast);
  for (const v of extraVars) if (!vars.includes(v)) vars.push(v);
  return truthRows(vars, order).map((env) => ({ env, value: evaluate(ast, env) }));
}

// Compare two expressions over the union of their variables.
export function compareExprs(srcA, srcB, order = 'TF') {
  const a = parse(srcA);
  const b = parse(srcB);
  const vars = variables(a);
  variables(b, vars);
  const rows = truthRows(vars, order).map((env) => ({ env, a: evaluate(a, env), b: evaluate(b, env) }));
  return { vars, rows, equivalent: rows.every((r) => r.a === r.b) };
}
