// xmlschema.js — a tiny XML-schema model (book §5.5, Figure 5.9 style), message generation,
// validation, schema facet mutation and message mutation. DOM-free.

export const BOOKS_SCHEMA = {
  root: 'books',
  item: 'book',
  fields: [
    { name: 'ISBN', type: 'isbnType', base: 'string', pattern: '[0-9]{10}', minOccurs: 0 },
    { name: 'title', base: 'string' },
    { name: 'author', base: 'string' },
    { name: 'publisher', base: 'string' },
    { name: 'price', base: 'decimal', fractionDigits: 2, minInclusive: 0 },
    { name: 'year', type: 'yearType', base: 'int', totalDigits: 4 },
  ],
};
// our own sample data (not the book's)
export const SAMPLE_BOOKS = [
  [['ISBN', '0123456789'], ['title', 'Testing by Candlelight'], ['author', 'Ada Brightwell'], ['publisher', 'Lantern Press'], ['price', '42.50'], ['year', '2006']],
  [['title', 'The Mutant Garden'], ['author', 'R. Lipwood'], ['publisher', 'Greenhouse Books'], ['price', '19.95'], ['year', '1999']],
];

const clone = (x) => JSON.parse(JSON.stringify(x));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------------------------------------------------------------- schema text (one facet set per line)
function attrs(f) {
  const a = [];
  if (f.minOccurs !== undefined) a.push(`minOccurs="${f.minOccurs}"`);
  if (f.fractionDigits !== undefined) a.push(`fractionDigits="${f.fractionDigits}"`);
  if (f.minInclusive !== undefined) a.push(`minInclusive="${f.minInclusive}"`);
  if (f.maxInclusive !== undefined) a.push(`maxInclusive="${f.maxInclusive}"`);
  return a.length ? ' ' + a.join(' ') : '';
}
// returns [{key, text}] ; key identifies the line a mutant changes
export function schemaLines(m) {
  const L = [];
  const push = (key, text) => L.push({ key, text });
  push('h1', '<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">');
  push('h2', ` <xs:element name="${m.root}">`);
  push('h3', '  <xs:complexType><xs:sequence>');
  push('h4', `   <xs:element name="${m.item}" maxOccurs="unbounded">`);
  push('h5', '    <xs:complexType><xs:sequence>');
  for (const f of m.fields) {
    const type = f.type || 'xs:' + f.base;
    push('el:' + f.name, `     <xs:element name="${f.name}" type="${type}"${attrs(f)}/>`);
  }
  push('h6', '    </xs:sequence></xs:complexType>');
  push('h7', '   </xs:element>');
  push('h8', '  </xs:sequence></xs:complexType>');
  push('h9', ' </xs:element>');
  for (const f of m.fields) {
    if (!f.type) continue;
    push('st:' + f.name, ` <xs:simpleType name="${f.type}">`);
    push('sb:' + f.name, `  <xs:restriction base="xs:${f.base}">`);
    if (f.totalDigits !== undefined) push('td:' + f.name, `   <xs:totalDigits value="${f.totalDigits}"/>`);
    if (f.pattern !== undefined) push('pt:' + f.name, `   <xs:pattern value="${f.pattern}"/>`);
    push('se:' + f.name, '  </xs:restriction>');
    push('sz:' + f.name, ' </xs:simpleType>');
  }
  push('end', '</xs:schema>');
  return L;
}

// ---------------------------------------------------------------- messages
export function messageText(m, books) {
  const out = [`<${m.root}>`];
  for (const b of books) {
    out.push(`  <${m.item}>`);
    for (const [k, v] of b) out.push(`    <${k}>${esc(v)}</${k}>`);
    out.push(`  </${m.item}>`);
  }
  out.push(`</${m.root}>`);
  return out.join('\n');
}

// minimal XML parser: elements + text; skips <?…?> and <!--…-->; attributes are ignored
export function parseXml(text) {
  const s = String(text);
  let i = 0;
  const err = (msg) => ({ ok: false, error: msg });
  const skip = () => {
    for (;;) {
      while (i < s.length && /\s/.test(s[i])) i++;
      if (s.startsWith('<?', i)) { const j = s.indexOf('?>', i); if (j < 0) return false; i = j + 2; continue; }
      if (s.startsWith('<!--', i)) { const j = s.indexOf('-->', i); if (j < 0) return false; i = j + 3; continue; }
      return true;
    }
  };
  function element() {
    if (s[i] !== '<') throw new Error(`expected '<' at position ${i}`);
    const m = /^<([A-Za-z_][\w.-]*)([^>]*?)(\/?)>/.exec(s.slice(i));
    if (!m) throw new Error(`malformed start tag at position ${i}`);
    i += m[0].length;
    const node = { name: m[1], children: [], text: '' };
    if (m[3] === '/') return node;
    for (;;) {
      if (i >= s.length) throw new Error(`missing </${node.name}>`);
      if (s.startsWith('<!--', i)) { const j = s.indexOf('-->', i); if (j < 0) throw new Error('unterminated comment'); i = j + 3; continue; }
      if (s.startsWith('</', i)) {
        const c = /^<\/([A-Za-z_][\w.-]*)\s*>/.exec(s.slice(i));
        if (!c) throw new Error(`malformed end tag at position ${i}`);
        if (c[1] !== node.name) throw new Error(`<${node.name}> is closed by </${c[1]}>`);
        i += c[0].length;
        node.text = node.text.trim();
        return node;
      }
      if (s[i] === '<') { node.children.push(element()); continue; }
      const j = s.indexOf('<', i);
      const chunk = s.slice(i, j < 0 ? s.length : j);
      node.text += chunk.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
      i = j < 0 ? s.length : j;
    }
  }
  try {
    if (!skip()) return err('unterminated declaration');
    if (i >= s.length) return err('empty document');
    const root = element();
    if (!skip()) return err('unterminated declaration');
    if (i < s.length) return err('text after the document element (a message must have a single document element)');
    return { ok: true, root };
  } catch (e) { return err(e.message); }
}

// ---------------------------------------------------------------- validation
export function schemaProblem(m) {
  for (const f of m.fields) {
    if (f.totalDigits !== undefined && !(f.totalDigits >= 1)) return `totalDigits must be a positive integer (found ${f.totalDigits})`;
    if (f.fractionDigits !== undefined && !(f.fractionDigits >= 0)) return 'fractionDigits must be ≥ 0';
    if (f.pattern !== undefined) { try { new RegExp(f.pattern); } catch (e) { return 'bad pattern'; } }
  }
  return null;
}
function fracDigits(v) { const k = v.indexOf('.'); if (k < 0) return 0; return v.slice(k + 1).replace(/0+$/, '').length; }
function totalDigits(v) { const d = v.replace(/^[+-]/, '').replace('.', '').replace(/^0+/, ''); return d.length; }

export function checkValue(f, raw) {
  const v = String(raw).trim();
  if (f.base === 'decimal') {
    if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(v)) return `${f.name}: "${v}" is not a decimal`;
    const num = Number(v);
    if (f.fractionDigits !== undefined && fracDigits(v) > f.fractionDigits) return `${f.name}: more than ${f.fractionDigits} fraction digits`;
    if (f.minInclusive !== undefined && num < f.minInclusive) return `${f.name}: below the minimum ${f.minInclusive}`;
    if (f.maxInclusive !== undefined && num > f.maxInclusive) return `${f.name}: above the maximum ${f.maxInclusive}`;
  } else if (f.base === 'int') {
    if (!/^[+-]?\d+$/.test(v)) return `${f.name}: "${v}" is not an int`;
    if (Math.abs(Number(v)) > 2147483647) return `${f.name}: out of int range`;
    if (f.totalDigits !== undefined && totalDigits(v) > f.totalDigits) return `${f.name}: more than ${f.totalDigits} digits`;
  }
  if (f.pattern !== undefined && !new RegExp('^(?:' + f.pattern + ')$').test(v)) return `${f.name}: "${v}" does not match the pattern ${f.pattern}`;
  return null;
}

// validate a parsed document (or text). Returns { valid, errors: [string] }
export function validate(m, docOrText) {
  const prob = schemaProblem(m);
  if (prob) return { valid: false, errors: ['the schema itself is invalid: ' + prob], schemaInvalid: true };
  const p = typeof docOrText === 'string' ? parseXml(docOrText) : { ok: true, root: docOrText };
  if (!p.ok) return { valid: false, errors: ['not well formed: ' + p.error] };
  const errors = [];
  const root = p.root;
  if (root.name !== m.root) errors.push(`document element must be <${m.root}>, found <${root.name}>`);
  root.children.forEach((b, bi) => {
    const where = `${m.item} ${bi + 1}`;
    if (b.name !== m.item) { errors.push(`unexpected <${b.name}> inside <${m.root}>`); return; }
    let k = 0;
    for (const f of m.fields) {
      const min = f.minOccurs === undefined ? 1 : f.minOccurs;
      let count = 0;
      while (k < b.children.length && b.children[k].name === f.name && count < 1) {
        const e = checkValue(f, b.children[k].text);
        if (e) errors.push(`${where}: ${e}`);
        if (b.children[k].children.length) errors.push(`${where}: <${f.name}> must contain only text`);
        k++; count++;
      }
      if (count < min) errors.push(`${where}: missing <${f.name}>`);
    }
    if (k < b.children.length) errors.push(`${where}: unexpected <${b.children[k].name}> (wrong order, duplicate or unknown element)`);
  });
  return { valid: errors.length === 0, errors };
}
export function validateBooks(m, books) { return validate(m, messageText(m, books)); }

// ---------------------------------------------------------------- PDC-style generation
// one message per way through the optional elements of the schema
export function pdcMessages(m) {
  const base = SAMPLE_BOOKS[0];
  const opt = m.fields.filter((f) => f.minOccurs === 0).map((f) => f.name);
  const withAll = [base.filter(([k]) => true)];
  const without = [base.filter(([k]) => !opt.includes(k))];
  return [
    { label: 'every optional element present', books: withAll },
    { label: 'optional element(s) left out: ' + opt.join(', '), books: without },
  ];
}

// ---------------------------------------------------------------- schema (facet) mutation
export function facetMutants(m) {
  const out = [];
  const add = (fname, key, desc, change) => {
    const mm = clone(m);
    const f = mm.fields.find((x) => x.name === fname);
    change(f);
    out.push({ id: out.length + 1, field: fname, key, desc, model: mm, problem: schemaProblem(mm) });
  };
  for (const f of m.fields) {
    if (f.minOccurs === 0) add(f.name, 'el:' + f.name, `${f.name}: minOccurs 0 → 1`, (x) => { x.minOccurs = 1; });
    if (f.fractionDigits !== undefined) {
      if (f.fractionDigits > 0) add(f.name, 'el:' + f.name, `${f.name}: fractionDigits ${f.fractionDigits} → ${f.fractionDigits - 1}`, (x) => { x.fractionDigits--; });
      add(f.name, 'el:' + f.name, `${f.name}: fractionDigits ${f.fractionDigits} → ${f.fractionDigits + 1}`, (x) => { x.fractionDigits++; });
    }
    if (f.minInclusive !== undefined) {
      add(f.name, 'el:' + f.name, `${f.name}: minInclusive ${f.minInclusive} → ${f.minInclusive + 1}`, (x) => { x.minInclusive++; });
      add(f.name, 'el:' + f.name, `${f.name}: minInclusive → maxInclusive`, (x) => { x.maxInclusive = x.minInclusive; delete x.minInclusive; });
    }
  }
  for (const f of m.fields) {
    if (f.totalDigits !== undefined) {
      add(f.name, 'td:' + f.name, `${f.type}: totalDigits ${f.totalDigits} → ${f.totalDigits + 1}`, (x) => { x.totalDigits++; });
      add(f.name, 'td:' + f.name, `${f.type}: totalDigits ${f.totalDigits} → 0`, (x) => { x.totalDigits = 0; });
    }
  }
  for (const f of m.fields) {
    if (f.pattern === undefined) continue;
    const cls = /\[(\d)-(\d)\]/.exec(f.pattern);
    if (cls) {
      const lo = Number(cls[1]); const hi = Number(cls[2]);
      if (hi > lo) {
        add(f.name, 'pt:' + f.name, `${f.type}: [${lo}-${hi}] → [${lo}-${hi - 1}]`, (x) => { x.pattern = x.pattern.replace(cls[0], `[${lo}-${hi - 1}]`); });
        add(f.name, 'pt:' + f.name, `${f.type}: [${lo}-${hi}] → [${lo + 1}-${hi}]`, (x) => { x.pattern = x.pattern.replace(cls[0], `[${lo + 1}-${hi}]`); });
      }
    }
    const q = /\{(\d+)\}/.exec(f.pattern);
    if (q && Number(q[1]) > 1) add(f.name, 'pt:' + f.name, `${f.type}: {${q[1]}} → {${Number(q[1]) - 1}}`, (x) => { x.pattern = x.pattern.replace(q[0], `{${Number(q[1]) - 1}}`); });
  }
  return out;
}

const CANDIDATES = {
  pattern: ['0123456789', '9876543210', '1111111111', '012345678', '01234567890', 'ABCDEFGHIJ'],
  decimal: ['-0.01', '0', '0.5', '1', '12.3', '12.35', '12.345', '99999.99', 'abc'],
  int: ['0', '1', '999', '2006', '9999', '10000', '-1', 'abc'],
  string: ['', 'X'],
};
function candidateMessages(m) {
  const base = SAMPLE_BOOKS[0];
  const out = [];
  for (const f of m.fields) {
    const has = base.some(([k]) => k === f.name);
    if (has) out.push({ field: f.name, desc: `a <${m.item}> without <${f.name}>`, books: [base.filter(([k]) => k !== f.name)] });
    const vals = f.pattern !== undefined ? CANDIDATES.pattern : CANDIDATES[f.base] || CANDIDATES.string;
    for (const v of vals) out.push({ field: f.name, desc: `<${f.name}>${v}</${f.name}>`, books: [base.map(([k, x]) => [k, k === f.name ? v : x])] });
  }
  return out;
}
// For a schema mutant find (a) a message the real schema rejects but the mutant accepts — an invalid
// test — and (b) one the real schema accepts but the mutant rejects — a boundary test.
export function distinguish(orig, mut) {
  if (mut.problem) return { stillborn: true };
  let invalid = null; let boundary = null;
  const cands = candidateMessages(orig);
  const mine = cands.filter((c) => c.field === mut.field);
  for (const c of [...mine, ...cands.filter((c2) => c2.field !== mut.field)]) {
    const vo = validateBooks(orig, c.books).valid;
    const vm = validateBooks(mut.model, c.books).valid;
    if (!vo && vm && !invalid) invalid = c;
    if (vo && !vm && !boundary) boundary = c;
    if (invalid && boundary) break;
  }
  return { invalid, boundary, equivalent: !invalid && !boundary };
}

// ---------------------------------------------------------------- message mutation (grammar operators on a message)
export function messageMutants(m, books) {
  const out = [];
  const names = m.fields.map((f) => f.name);
  books.forEach((b, bi) => {
    b.forEach(([k, v], j) => {
      const mk = (op, desc, nb) => { const nbooks = books.map((x, i) => (i === bi ? nb : x)); out.push({ op, desc: `${m.item} ${bi + 1}: ${desc}`, books: nbooks, valid: validateBooks(m, nbooks).valid }); };
      mk('DEL', `delete <${k}>`, b.filter((x, i) => i !== j));
      mk('DUP', `duplicate <${k}>`, b.flatMap((x, i) => (i === j ? [x, x] : [x])));
      const other = names.find((nm) => nm !== k && !b.some(([kk]) => kk === nm)) || names.find((nm) => nm !== k);
      mk('NTR', `<${k}> → <${other}>`, b.map((x, i) => (i === j ? [other, x[1]] : x)));
      const repl = /\d/.test(v) ? v.replace(/\d/, 'x') : v.length ? '<' + v : '0';
      mk('TR', `value "${v}" → "${repl}"`, b.map((x, i) => (i === j ? [k, repl] : x)));
    });
  });
  return out;
}
