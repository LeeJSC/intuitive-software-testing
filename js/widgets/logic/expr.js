// Logic package — predicate parser, printer, evaluator. DOM-free (imported by Node tests).
//
// Grammar (book precedence, highest first): ¬  ∧  ∨  →  ⊕  ↔
//   not : ! ¬ ~ not          and : && & ∧ and        or : || | ∨ or
//   imp : -> → => implies    xor : ^ ⊕ xor           eq : <-> ↔ <=> ≡ iff
// A clause is anything between logical operators: a boolean variable (done),
// a relational expression (S1 + S2 <= S3, a[i] != 0) or a call (list.contains(str)).
// Identical clause text (whitespace-normalised) = the same clause.

const WORD_OPS = { and: 'and', or: 'or', not: 'not', xor: 'xor', implies: 'imp', iff: 'eq' };
const SYM_OPS = [
  ['<->', 'eq'], ['<=>', 'eq'], ['↔', 'eq'], ['≡', 'eq'],
  ['->', 'imp'], ['→', 'imp'], ['⇒', 'imp'],
  ['⊕', 'xor'], ['^', 'xor'],
  ['||', 'or'], ['∨', 'or'], ['&&', 'and'], ['∧', 'and'],
  ['¬', 'not'], ['~', 'not'], ['|', 'or'], ['&', 'and'],
];

export class ParseError extends Error {
  constructor(msg, pos) { super(msg); this.pos = pos; }
}

function tokenize(src) {
  const toks = [];
  let i = 0;
  let txtStart = -1;
  const flush = (end) => {
    if (txtStart >= 0) {
      if (src.slice(txtStart, end).trim()) {
        // trim positions
        let s = txtStart; let e = end;
        while (/\s/.test(src[s])) s++;
        while (/\s/.test(src[e - 1])) e--;
        toks.push({ k: 'txt', s, e });
      }
      txtStart = -1;
    }
  };
  while (i < src.length) {
    const ch = src[i];
    if (ch === '(' || ch === ')') { flush(i); toks.push({ k: ch, s: i, e: i + 1 }); i++; continue; }
    if (ch === '!' && src[i + 1] !== '=') { flush(i); toks.push({ k: 'op', v: 'not', s: i, e: i + 1 }); i++; continue; }
    const m = SYM_OPS.find(([s]) => src.startsWith(s, i));
    if (m) { flush(i); toks.push({ k: 'op', v: m[1], s: i, e: i + m[0].length }); i += m[0].length; continue; }
    if (/[A-Za-z_]/.test(ch) && (i === 0 || !/[\w.$]/.test(src[i - 1]))) {
      const w = /^[A-Za-z_]\w*/.exec(src.slice(i))[0];
      const op = WORD_OPS[w.toLowerCase()];
      const after = src[i + w.length];
      if (op && (after === undefined || !/[\w.$]/.test(after))) {
        flush(i); toks.push({ k: 'op', v: op, s: i, e: i + w.length }); i += w.length; continue;
      }
      if (txtStart < 0) txtStart = i;
      i += w.length; continue;
    }
    if (txtStart < 0 && !/\s/.test(ch)) txtStart = i;
    i++;
  }
  flush(src.length);
  return toks;
}

const norm = (s) => s.replace(/\s+/g, ' ').trim();
const SIMPLE_ID = /^[A-Za-z_][\w.$]*$/;

/**
 * Parse a predicate. Returns { ast, clauses: [text], src }.
 * AST nodes: {t:'var', i} {t:'const', v} {t:'not', a} {t:'and'|'or'|'imp'|'xor'|'eq', a, b}
 * opts.clauses: optional array fixing the clause order (extra clauses appended).
 */
export function parse(src, opts = {}) {
  if (typeof src !== 'string' || !src.trim()) throw new ParseError('Empty predicate', 0);
  const toks = tokenize(src);
  const clauses = [];
  const index = new Map();
  for (const c of opts.clauses || []) { index.set(norm(c), clauses.length); clauses.push(norm(c)); }
  let pos = 0;
  let lim = toks.length;
  const peek = () => (pos < lim ? toks[pos] : null);
  const isOp = (v) => { const t = peek(); return t && t.k === 'op' && t.v === v; };
  const where = () => (peek() ? peek().s : src.length);

  function matching(p) {
    let depth = 0;
    for (let q = p; q < lim; q++) {
      if (toks[q].k === '(') depth++;
      else if (toks[q].k === ')') { depth--; if (depth === 0) return q; }
    }
    return -1;
  }
  function clauseVar(text, at) {
    const low = text.toLowerCase();
    if (low === 'true') return { t: 'const', v: true };
    if (low === 'false') return { t: 'const', v: false };
    if (/^[A-Za-z_]\w*\s+[A-Za-z_]\w*$/.test(text)) {
      throw new ParseError(`Missing operator inside "${text}" (write e.g. "${text.replace(/\s+/, ' && ')}")`, at);
    }
    if (!index.has(text)) { index.set(text, clauses.length); clauses.push(text); }
    return { t: 'var', i: index.get(text) };
  }
  function primary() {
    const t = peek();
    if (!t) throw new ParseError('Unexpected end: a clause is missing', src.length);
    if (t.k === 'op') {
      if (t.v === 'not') { pos++; return { t: 'not', a: primary() }; }
      throw new ParseError(`Unexpected operator "${src.slice(t.s, t.e)}"`, t.s);
    }
    if (t.k === ')') throw new ParseError('Unexpected ")"', t.s);
    const start = pos;
    const items = [];
    while (pos < lim) {
      const tk = toks[pos];
      if (tk.k === 'txt') { items.push('txt'); pos++; }
      else if (tk.k === '(') {
        const close = matching(pos);
        if (close < 0) throw new ParseError('Unmatched "("', tk.s);
        items.push('grp'); pos = close + 1;
      } else break;
    }
    if (items.length === 1 && items[0] === 'grp') {
      const saveLim = lim; const endPos = pos;
      pos = start + 1; lim = endPos - 1;
      if (pos >= lim) throw new ParseError('Empty parentheses', toks[start].s);
      const inner = expr();
      if (pos < lim) throw new ParseError(`Unexpected "${src.slice(toks[pos].s, toks[pos].e)}"`, toks[pos].s);
      lim = saveLim; pos = endPos;
      return inner;
    }
    const s = toks[start].s; const e = toks[pos - 1].e;
    return clauseVar(norm(src.slice(s, e)), s);
  }
  function binary(next, op, rightAssoc) {
    return function self() {
      let left = next();
      while (isOp(op)) {
        pos++;
        const right = rightAssoc ? self() : next();
        left = { t: op, a: left, b: right };
        if (rightAssoc) break;
      }
      return left;
    };
  }
  const andE = binary(primary, 'and');
  const orE = binary(andE, 'or');
  const impE = binary(orE, 'imp', true);
  const xorE = binary(impE, 'xor');
  const eqE = binary(xorE, 'eq');
  function expr() { return eqE(); }

  const ast = expr();
  if (pos < toks.length) {
    const t = toks[pos];
    throw new ParseError(t.k === ')' ? 'Unmatched ")"' : `Unexpected "${src.slice(t.s, t.e)}" (missing operator?)`, t.s);
  }
  void where;
  return { ast, clauses, src };
}

/** Evaluate AST; vals is an array of booleans indexed by clause. */
export function evaluate(ast, vals) {
  switch (ast.t) {
    case 'var': return !!vals[ast.i];
    case 'const': return ast.v;
    case 'not': return !evaluate(ast.a, vals);
    case 'and': return evaluate(ast.a, vals) && evaluate(ast.b, vals);
    case 'or': return evaluate(ast.a, vals) || evaluate(ast.b, vals);
    case 'imp': return !evaluate(ast.a, vals) || evaluate(ast.b, vals);
    case 'xor': return evaluate(ast.a, vals) !== evaluate(ast.b, vals);
    case 'eq': return evaluate(ast.a, vals) === evaluate(ast.b, vals);
    default: throw new Error('bad node ' + ast.t);
  }
}

/** Substitute clause i by a constant. */
export function subst(ast, i, v) {
  switch (ast.t) {
    case 'var': return ast.i === i ? { t: 'const', v } : ast;
    case 'const': return ast;
    case 'not': return { t: 'not', a: subst(ast.a, i, v) };
    default: return { t: ast.t, a: subst(ast.a, i, v), b: subst(ast.b, i, v) };
  }
}

const isC = (n, v) => n.t === 'const' && (v === undefined || n.v === v);
const neg = (n) => (n.t === 'not' ? n.a : n.t === 'const' ? { t: 'const', v: !n.v } : { t: 'not', a: n });

/** Constant folding (true ∧ x = x, false ∨ x = x, true ⊕ x = ¬x, …). */
export function fold(ast) {
  if (ast.t === 'var' || ast.t === 'const') return ast;
  if (ast.t === 'not') { const a = fold(ast.a); return neg(a); }
  const a = fold(ast.a); const b = fold(ast.b);
  switch (ast.t) {
    case 'and':
      if (isC(a, false) || isC(b, false)) return { t: 'const', v: false };
      if (isC(a, true)) return b; if (isC(b, true)) return a;
      break;
    case 'or':
      if (isC(a, true) || isC(b, true)) return { t: 'const', v: true };
      if (isC(a, false)) return b; if (isC(b, false)) return a;
      break;
    case 'imp':
      if (isC(a, false) || isC(b, true)) return { t: 'const', v: true };
      if (isC(a, true)) return b; if (isC(b, false)) return neg(a);
      break;
    case 'xor':
      if (isC(a) && isC(b)) return { t: 'const', v: a.v !== b.v };
      if (isC(a)) return a.v ? neg(b) : b; if (isC(b)) return b.v ? neg(a) : a;
      break;
    case 'eq':
      if (isC(a) && isC(b)) return { t: 'const', v: a.v === b.v };
      if (isC(a)) return a.v ? b : neg(b); if (isC(b)) return b.v ? a : neg(a);
      break;
    default:
  }
  return { t: ast.t, a, b };
}

const PREC = { eq: 1, xor: 2, imp: 3, or: 4, and: 5, not: 6, var: 7, const: 7 };
export const SYMBOLS = {
  math: { not: '¬', and: ' ∧ ', or: ' ∨ ', imp: ' → ', xor: ' ⊕ ', eq: ' ↔ ', T: 'true', F: 'false' },
  code: { not: '!', and: ' && ', or: ' || ', imp: ' -> ', xor: ' ^ ', eq: ' <-> ', T: 'true', F: 'false' },
};

/** Clause display: wrap composite clause text in parentheses when inside an operator. */
function clauseText(text, wrap) {
  if (!wrap || SIMPLE_ID.test(text) || /^[\w.$]+\(.*\)$/.test(text)) return text;
  return '(' + text + ')';
}

/**
 * Print an AST. names: array of display names per clause. style: 'math' | 'code'.
 */
export function show(ast, names, style = 'math') {
  const S = SYMBOLS[style] || SYMBOLS.math;
  function go(n, parentPrec, side, parentOp) {
    let s; let p = PREC[n.t];
    switch (n.t) {
      case 'var': s = clauseText(names[n.i] ?? `c${n.i + 1}`, parentPrec > 0); break;
      case 'const': s = n.v ? S.T : S.F; break;
      case 'not': s = S.not + go(n.a, PREC.not, 'r', 'not'); break;
      default: {
        s = go(n.a, p, 'l', n.t) + S[n.t] + go(n.b, p, 'r', n.t);
      }
    }
    let paren = false;
    if (parentPrec > p) paren = true;
    else if (parentPrec === p && parentOp && parentOp !== 'not') {
      if (n.t !== parentOp) paren = true;
      else if (n.t === 'imp' && side === 'l') paren = true;
      else if ((n.t === 'xor' || n.t === 'eq') && side === 'r') paren = true;
    }
    return paren ? '(' + s + ')' : s;
  }
  return go(ast, 0, '', null);
}

/** Short display names: clause text if it is a short identifier, otherwise a, b, c… */
export function shortNames(clauses) {
  const allSimple = clauses.every((c) => SIMPLE_ID.test(c) && c.length <= 12);
  if (allSimple) return clauses.slice();
  return clauses.map((_, i) => String.fromCharCode(97 + i));
}

/**
 * Which clauses a short-circuit evaluator (Java/JS && and ||) actually evaluates.
 * Returns a Set of clause indices.
 */
export function shortCircuitEvaluated(ast, vals) {
  const seen = new Set();
  function go(n) {
    switch (n.t) {
      case 'var': seen.add(n.i); return !!vals[n.i];
      case 'const': return n.v;
      case 'not': return !go(n.a);
      case 'and': return go(n.a) && go(n.b);
      case 'or': return go(n.a) || go(n.b);
      case 'imp': return !go(n.a) || go(n.b);
      case 'xor': { const x = go(n.a); return x !== go(n.b); }
      case 'eq': { const x = go(n.a); return x === go(n.b); }
      default: return false;
    }
  }
  go(ast);
  return seen;
}

/** Variables (clause indices) used by an AST. */
export function varsOf(ast, out = new Set()) {
  if (ast.t === 'var') out.add(ast.i);
  else if (ast.a) { varsOf(ast.a, out); if (ast.b) varsOf(ast.b, out); }
  return out;
}
