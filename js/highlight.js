// Tiny syntax highlighter (pure, DOM-free). Returns an array of HTML strings,
// one per source line, with tokens wrapped in <span class="tk-*">.
// Languages: java, js, bnf, text.
import { escapeHtml } from './util.js';

const JAVA_KW = 'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while var record yield';
const JS_KW = 'async await break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new of return static super switch this throw try typeof var void while with yield get set';
const LITERALS = new Set(['true', 'false', 'null', 'undefined', 'NaN', 'Infinity']);
const KW = { java: new Set(JAVA_KW.split(' ')), js: new Set(JS_KW.split(' ')) };

function tokenizeC(src, lang) {
  const kw = KW[lang];
  const toks = [];
  let i = 0;
  const n = src.length;
  const push = (type, text) => toks.push({ type, text });
  let lastSignificant = '';
  while (i < n) {
    const ch = src[i];
    const nx = src[i + 1];
    if (ch === '/' && nx === '/') {
      const j = src.indexOf('\n', i);
      const end = j < 0 ? n : j;
      push('com', src.slice(i, end)); i = end; continue;
    }
    if (ch === '/' && nx === '*') {
      const j = src.indexOf('*/', i + 2);
      const end = j < 0 ? n : j + 2;
      push('com', src.slice(i, end)); i = end; continue;
    }
    if (ch === '"' || ch === "'" || (ch === '`' && lang === 'js')) {
      let j = i + 1;
      while (j < n && src[j] !== ch) {
        if (src[j] === '\\') j++;
        else if (src[j] === '\n' && ch !== '`') break;
        j++;
      }
      const end = Math.min(n, j + 1);
      push('str', src.slice(i, end)); i = end; lastSignificant = 'x'; continue;
    }
    if (lang === 'js' && ch === '/' && !/[\w)\]]/.test(lastSignificant)) {
      // regex literal (heuristic)
      let j = i + 1; let inClass = false;
      while (j < n && src[j] !== '\n') {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === '[') inClass = true;
        else if (src[j] === ']') inClass = false;
        else if (src[j] === '/' && !inClass) break;
        j++;
      }
      if (j < n && src[j] === '/') {
        j++;
        while (j < n && /[a-z]/.test(src[j])) j++;
        push('re', src.slice(i, j)); i = j; lastSignificant = 'x'; continue;
      }
    }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(nx || ''))) {
      const m = /^(0[xX][0-9a-fA-F_]+|[0-9][0-9_]*\.?[0-9_]*(?:[eE][+-]?[0-9]+)?[lLfFdD]?|\.[0-9]+)/.exec(src.slice(i, i + 40));
      const t = m ? m[0] : ch;
      push('num', t); i += t.length; lastSignificant = 'x'; continue;
    }
    if (ch === '@' && lang === 'java' && /[A-Za-z]/.test(nx || '')) {
      const m = /^@[A-Za-z_][\w.]*/.exec(src.slice(i, i + 60));
      push('ann', m[0]); i += m[0].length; continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      const m = /^[A-Za-z_$][\w$]*/.exec(src.slice(i, i + 80));
      const w = m[0];
      let type = 'id';
      if (kw.has(w)) type = 'kw';
      else if (LITERALS.has(w)) type = 'lit';
      else if (/^[A-Z][A-Za-z0-9_]*$/.test(w) && /[a-z]/.test(w)) type = 'type';
      else if (src[i + w.length] === '(') type = 'fn';
      push(type, w); i += w.length; lastSignificant = 'x'; continue;
    }
    if (/\s/.test(ch)) {
      let j = i;
      while (j < n && /\s/.test(src[j])) j++;
      push('ws', src.slice(i, j)); i = j; continue;
    }
    const op = /^(>>>=|===|!==|>>>|<<=|>>=|\.\.\.|=>|==|!=|<=|>=|&&|\|\||\+\+|--|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|<<|>>|::|->|[-+*/%=<>!&|^~?:])/.exec(src.slice(i, i + 4));
    if (op) { push('op', op[0]); i += op[0].length; lastSignificant = op[0].slice(-1); continue; }
    push('pun', ch); lastSignificant = ch; i++;
  }
  return toks;
}

function tokenizeBnf(src) {
  const toks = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const rest = src.slice(i);
    let m;
    if ((m = /^(\/\/[^\n]*|#[^\n]*|;[^\n]*)/.exec(rest)) && (i === 0 || /\n|\s/.test(src[i - 1]))) { toks.push({ type: 'com', text: m[0] }); i += m[0].length; continue; }
    if ((m = /^<[^<>\n]+>/.exec(rest))) { toks.push({ type: 'nt', text: m[0] }); i += m[0].length; continue; }
    if ((m = /^("([^"\\\n]|\\.)*"|'([^'\\\n]|\\.)*')/.exec(rest))) { toks.push({ type: 'str', text: m[0] }); i += m[0].length; continue; }
    if ((m = /^(::=|:=|->|→|\|)/.exec(rest))) { toks.push({ type: 'op', text: m[0] }); i += m[0].length; continue; }
    if ((m = /^[*+?()[\]{}]/.exec(rest))) { toks.push({ type: 'pun', text: m[0] }); i += 1; continue; }
    if ((m = /^[A-Za-z_][\w-]*(?=\s*(::=|:=|->|→))/.exec(rest))) { toks.push({ type: 'nt', text: m[0] }); i += m[0].length; continue; }
    if ((m = /^[0-9]+/.exec(rest))) { toks.push({ type: 'num', text: m[0] }); i += m[0].length; continue; }
    if ((m = /^\s+/.exec(rest))) { toks.push({ type: 'ws', text: m[0] }); i += m[0].length; continue; }
    if ((m = /^[A-Za-z_][\w-]*/.exec(rest))) { toks.push({ type: 'id', text: m[0] }); i += m[0].length; continue; }
    toks.push({ type: 'pun', text: src[i] }); i++;
  }
  return toks;
}

export function tokenize(src, lang) {
  const s = String(src ?? '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
  if (lang === 'java' || lang === 'js') return tokenizeC(s, lang);
  if (lang === 'bnf') return tokenizeBnf(s);
  return [{ type: 'plain', text: s }];
}

/** Highlight to an array of per-line HTML strings (spans never cross lines). */
export function highlightLines(src, lang) {
  const toks = tokenize(src, lang);
  const lines = [''];
  for (const t of toks) {
    const parts = t.text.split('\n');
    parts.forEach((p, k) => {
      if (k > 0) lines.push('');
      if (!p) return;
      const e = escapeHtml(p);
      lines[lines.length - 1] += (t.type === 'ws' || t.type === 'plain' || t.type === 'id' || t.type === 'pun') ? e : `<span class="tk-${t.type}">${e}</span>`;
    });
  }
  // drop one trailing empty line (sources often end with \n)
  if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}
