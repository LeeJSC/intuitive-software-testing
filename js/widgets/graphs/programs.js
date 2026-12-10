// Built-in example programs: source lines, CFG (with def/use sets), and an instrumented runner that
// returns the executed test path. DOM-free (imported by widgets and tests). Widget configs refer to these
// by name so that configs stay JSON-serialisable.

const clip = (s, n = 24) => String(s == null ? '' : s).slice(0, n);
const parseIntArray = (s) => String(s).split(/[\s,;[\]]+/).filter(Boolean).slice(0, 12).map((x) => {
  const v = Number(x);
  if (!Number.isFinite(v)) throw new Error(`"${x}" is not a number`);
  return Math.trunc(v);
});

/** A version of the book's pattern matcher (Fig. 2.21), node numbering as in Figs. 2.12/2.13. */
const testpat = {
  id: 'testpat',
  title: 'pat(): find pattern inside subject (after the book\'s TestPat)',
  lang: 'java',
  code: [
    'int pat(char[] subject, char[] pattern) {',
    '  final int NOTFOUND = -1;',
    '  int iSub = 0, rtnIndex = NOTFOUND;',
    '  boolean isPat = false;',
    '  int subjectLen = subject.length;',
    '  int patternLen = pattern.length;',
    '  while (isPat == false && iSub + patternLen - 1 < subjectLen) {',
    '    if (subject[iSub] == pattern[0]) {',
    '      rtnIndex = iSub;          // maybe it starts here',
    '      isPat = true;',
    '      for (int iPat = 1; iPat < patternLen; iPat++) {',
    '        if (subject[iSub + iPat] != pattern[iPat]) {',
    '          rtnIndex = NOTFOUND;    // it did not: undo',
    '          isPat = false;',
    '          break;',
    '        }',
    '      }',
    '    }',
    '    iSub++;',
    '  }',
    '  return rtnIndex;',
    '}',
  ],
  nodes: [
    { id: '1', lines: [1], defs: ['subject', 'pattern'], note: 'entry: parameters are defined' },
    { id: '2', lines: [2, 3, 4, 5, 6], defs: ['NOTFOUND', 'iSub', 'rtnIndex', 'isPat', 'subjectLen', 'patternLen'], uses: ['subject', 'pattern'], note: 'initialisation (NOTFOUND\'s use in line 3 is local)' },
    { id: '3', lines: [7], note: 'while test' },
    { id: '4', lines: [8], note: 'if first characters match' },
    { id: '5', lines: [9, 10, 11], defs: ['rtnIndex', 'isPat', 'iPat'], uses: ['iSub'], note: 'start a candidate match; iPat = 1' },
    { id: '6', lines: [11], note: 'for test: iPat &lt; patternLen' },
    { id: '7', lines: [12], note: 'compare next character' },
    { id: '8', lines: [13, 14, 15], defs: ['rtnIndex', 'isPat'], uses: ['NOTFOUND'], note: 'mismatch: undo and break' },
    { id: '9', lines: [11], defs: ['iPat'], uses: ['iPat'], note: 'iPat++ (use, then def)' },
    { id: '10', lines: [19], defs: ['iSub'], uses: ['iSub'], note: 'iSub++ (use, then def)' },
    { id: '11', lines: [21], uses: ['rtnIndex'], note: 'return', final: true },
  ],
  edges: [
    { from: '1', to: '2' }, { from: '2', to: '3' },
    { from: '3', to: '4', label: 'T', uses: ['iSub', 'patternLen', 'subjectLen', 'isPat'] },
    { from: '3', to: '11', label: 'F', uses: ['iSub', 'patternLen', 'subjectLen', 'isPat'] },
    { from: '4', to: '5', label: 'T', uses: ['subject', 'iSub', 'pattern'] },
    { from: '4', to: '10', label: 'F', uses: ['subject', 'iSub', 'pattern'] },
    { from: '5', to: '6' },
    { from: '6', to: '7', label: 'T', uses: ['iPat', 'patternLen'] },
    { from: '6', to: '10', label: 'F', uses: ['iPat', 'patternLen'] },
    { from: '7', to: '8', label: 'T', uses: ['subject', 'iSub', 'iPat', 'pattern'] },
    { from: '7', to: '9', label: 'F', uses: ['subject', 'iSub', 'iPat', 'pattern'] },
    { from: '8', to: '10' }, { from: '9', to: '6' }, { from: '10', to: '3' },
  ],
  inputs: [{ name: 'subject', placeholder: 'abc' }, { name: 'pattern', placeholder: 'bc' }],
  tests: [
    { subject: 'a', pattern: 'bc' }, { subject: 'ab', pattern: 'a' }, { subject: 'ab', pattern: 'ab' },
    { subject: 'ab', pattern: 'ac' }, { subject: 'ab', pattern: 'b' }, { subject: 'ab', pattern: 'c' },
    { subject: 'abc', pattern: 'abc' }, { subject: 'abc', pattern: 'abd' }, { subject: 'abc', pattern: 'ac' },
    { subject: 'abc', pattern: 'ba' }, { subject: 'abc', pattern: 'bc' },
  ],
  describe: (inp) => `("${clip(inp.subject)}", "${clip(inp.pattern)}")`,
  run(inp) {
    const subject = clip(inp.subject); const pattern = clip(inp.pattern);
    const t = ['1'];
    const NOTFOUND = -1;
    let iSub = 0; let rtnIndex = NOTFOUND; let isPat = false;
    const subjectLen = subject.length; const patternLen = pattern.length;
    t.push('2');
    for (;;) {
      t.push('3');
      if (!(isPat === false && iSub + patternLen - 1 < subjectLen)) break;
      t.push('4');
      if (subject[iSub] === pattern[0]) {
        t.push('5');
        rtnIndex = iSub; isPat = true;
        let iPat = 1;
        for (;;) {
          t.push('6');
          if (!(iPat < patternLen)) break;
          t.push('7');
          if (subject[iSub + iPat] !== pattern[iPat]) { t.push('8'); rtnIndex = NOTFOUND; isPat = false; break; }
          t.push('9');
          iPat++;
        }
      }
      t.push('10');
      iSub++;
    }
    t.push('11');
    return { path: t, output: rtnIndex };
  },
};

/** The site's own small program: average of the positive numbers in an array. */
const avgpos = {
  id: 'avgpos',
  title: 'avgPositive(): average of the positive numbers',
  lang: 'java',
  code: [
    'double avgPositive(int[] a) {',
    '  int sum = 0, count = 0, i = 0;',
    '  while (i < a.length) {',
    '    if (a[i] > 0) {',
    '      sum = sum + a[i];',
    '      count = count + 1;',
    '    }',
    '    i = i + 1;',
    '  }',
    '  if (count == 0)',
    '    return 0;',
    '  return (double) sum / count;',
    '}',
  ],
  nodes: [
    { id: '1', lines: [1], defs: ['a'], note: 'entry: parameter a is defined' },
    { id: '2', lines: [2], defs: ['sum', 'count', 'i'] },
    { id: '3', lines: [3], note: 'loop test' },
    { id: '4', lines: [4], note: 'is a[i] positive?' },
    { id: '5', lines: [5, 6], defs: ['sum', 'count'], uses: ['sum', 'a', 'i', 'count'] },
    { id: '6', lines: [8], defs: ['i'], uses: ['i'] },
    { id: '7', lines: [10], note: 'any positives at all?' },
    { id: '8', lines: [11], final: true },
    { id: '9', lines: [12], uses: ['sum', 'count'], final: true },
  ],
  edges: [
    { from: '1', to: '2' }, { from: '2', to: '3' },
    { from: '3', to: '4', label: 'T', uses: ['i', 'a'] }, { from: '3', to: '7', label: 'F', uses: ['i', 'a'] },
    { from: '4', to: '5', label: 'T', uses: ['a', 'i'] }, { from: '4', to: '6', label: 'F', uses: ['a', 'i'] },
    { from: '5', to: '6' }, { from: '6', to: '3' },
    { from: '7', to: '8', label: 'T', uses: ['count'] }, { from: '7', to: '9', label: 'F', uses: ['count'] },
  ],
  inputs: [{ name: 'a', placeholder: '3, -1, 4' }],
  tests: [{ a: '' }, { a: '5' }, { a: '-2' }, { a: '3, -1' }, { a: '-1, 4' }, { a: '2, 6' }],
  describe: (inp) => `a = [${parseIntArray(inp.a).join(', ')}]`,
  run(inp) {
    const a = parseIntArray(inp.a);
    const t = ['1'];
    let sum = 0; let count = 0; let i = 0;
    t.push('2');
    for (;;) {
      t.push('3');
      if (!(i < a.length)) break;
      t.push('4');
      if (a[i] > 0) { t.push('5'); sum += a[i]; count += 1; }
      t.push('6');
      i += 1;
    }
    t.push('7');
    if (count === 0) { t.push('8'); return { path: t, output: 0 }; }
    t.push('9');
    return { path: t, output: +(sum / count).toFixed(3) };
  },
};

export const PROGRAMS = { testpat, avgpos };

/** gr-graph config for a program (nodes labelled by number, defs/uses attached). */
export function programGraph(p) {
  return {
    nodes: p.nodes.map((n, i) => ({ id: n.id, label: n.id, initial: i === 0, final: !!n.final, defs: n.defs || [], uses: n.uses || [], note: n.note || '' })),
    edges: p.edges.map((e) => ({ ...e })),
  };
}

// ---------------------------------------------------------------- control-flow templates (§2.3.1)
// Each: code lines, nodes (with the lines they stand for), edges (with branch labels), and sample runs.
export const CFG_TEMPLATES = {
  'if': {
    title: 'if (no else)', book: 'Fig. 2.17',
    code: ['if (x < y) {', '  y = 0;', '  x = x + 1;', '}', 'print(x);'],
    nodes: [{ id: 'n0', lines: [1], role: 'decision' }, { id: 'n1', lines: [2, 3] }, { id: 'n2', lines: [5], role: 'junction' }],
    edges: [{ from: 'n0', to: 'n1', label: 'x<y' }, { from: 'n0', to: 'n2', label: 'x>=y' }, { from: 'n1', to: 'n2' }],
    runs: [{ label: 'x=1, y=4', path: ['n0', 'n1', 'n2'] }, { label: 'x=4, y=1', path: ['n0', 'n2'] }],
    lesson: 'One test with x &lt; y visits every node — but skips the edge n0→n2. Node coverage is happy; edge coverage is not.',
  },
  'if-else': {
    title: 'if-else', book: 'Fig. 2.16',
    code: ['if (x < y) {', '  y = 0;', '  x = x + 1;', '} else {', '  x = y;', '}', 'print(x);'],
    nodes: [{ id: 'n0', lines: [1], role: 'decision' }, { id: 'n1', lines: [2, 3] }, { id: 'n2', lines: [5] }, { id: 'n3', lines: [7], role: 'junction' }],
    edges: [{ from: 'n0', to: 'n1', label: 'x<y' }, { from: 'n0', to: 'n2', label: 'x>=y' }, { from: 'n1', to: 'n3' }, { from: 'n2', to: 'n3' }],
    runs: [{ label: 'x=1, y=4', path: ['n0', 'n1', 'n3'] }, { label: 'x=4, y=1', path: ['n0', 'n2', 'n3'] }],
    lesson: 'Two statements in a row with no branch between them (lines 2–3) share one node: a basic block.',
  },
  'while': {
    title: 'while loop', book: 'Fig. 2.18',
    code: ['x = 0;', 'while (x < y) {', '  y = f(x, y);', '  x = x + 1;', '}', 'print(y);'],
    nodes: [{ id: 'n0', lines: [1] }, { id: 'n1', lines: [2], role: 'decision' }, { id: 'n2', lines: [3, 4] }, { id: 'n3', lines: [6] }],
    edges: [{ from: 'n0', to: 'n1' }, { from: 'n1', to: 'n2', label: 'x<y' }, { from: 'n2', to: 'n1' }, { from: 'n1', to: 'n3', label: 'x>=y' }],
    runs: [{ label: 'y=0 (zero iterations)', path: ['n0', 'n1', 'n3'] }, { label: 'loop runs once', path: ['n0', 'n1', 'n2', 'n1', 'n3'] }, { label: 'loop runs twice', path: ['n0', 'n1', 'n2', 'n1', 'n2', 'n1', 'n3'] }],
    lesson: 'The back edge goes to the test node n1, not to n0 — otherwise x = 0 would be re-run on every iteration.',
  },
  'for': {
    title: 'for loop', book: 'Fig. 2.19',
    code: ['for (x = 0; x < y; x++) {', '  y = f(x, y);', '}', 'print(y);'],
    nodes: [{ id: 'n0', lines: [1], text: 'x = 0' }, { id: 'n1', lines: [1], text: 'x < y', role: 'decision' }, { id: 'n2', lines: [2] }, { id: 'n3', lines: [1], text: 'x++' }, { id: 'n4', lines: [4] }],
    edges: [{ from: 'n0', to: 'n1' }, { from: 'n1', to: 'n2', label: 'x<y' }, { from: 'n2', to: 'n3' }, { from: 'n3', to: 'n1' }, { from: 'n1', to: 'n4', label: 'x>=y' }],
    runs: [{ label: 'y=0 (zero iterations)', path: ['n0', 'n1', 'n4'] }, { label: 'loop runs once', path: ['n0', 'n1', 'n2', 'n3', 'n1', 'n4'] }],
    lesson: 'One source line, three nodes: initialise, test, increment. (Strictly n2 and n3 form one basic block; templates keep them apart.)',
  },
  'do-while': {
    title: 'do-while loop', book: '',
    code: ['do {', '  x = x + step;', '} while (x < limit);', 'print(x);'],
    nodes: [{ id: 'n0', lines: [2] }, { id: 'n1', lines: [3], role: 'decision' }, { id: 'n2', lines: [4] }],
    edges: [{ from: 'n0', to: 'n1' }, { from: 'n1', to: 'n0', label: 'x<limit' }, { from: 'n1', to: 'n2', label: 'x>=limit' }],
    runs: [{ label: 'body once', path: ['n0', 'n1', 'n2'] }, { label: 'body twice', path: ['n0', 'n1', 'n0', 'n1', 'n2'] }],
    lesson: 'The body comes before the test, so "zero iterations" has no path at all: the loop runs at least once.',
  },
  'break': {
    title: 'loop with break', book: '',
    code: ['found = false;', 'for (i = 0; i < n; i++) {', '  if (a[i] == key) {', '    found = true;', '    break;', '  }', '}', 'print(found);'],
    nodes: [{ id: 'n0', lines: [1, 2], text: 'found = false; i = 0' }, { id: 'n1', lines: [2], text: 'i < n', role: 'decision' }, { id: 'n2', lines: [3], role: 'decision' }, { id: 'n3', lines: [4, 5] }, { id: 'n4', lines: [2], text: 'i++' }, { id: 'n5', lines: [8], role: 'junction' }],
    edges: [{ from: 'n0', to: 'n1' }, { from: 'n1', to: 'n2', label: 'i<n' }, { from: 'n1', to: 'n5', label: 'i>=n' }, { from: 'n2', to: 'n3', label: '==' }, { from: 'n2', to: 'n4', label: '!=' }, { from: 'n3', to: 'n5', label: 'break' }, { from: 'n4', to: 'n1' }],
    runs: [{ label: 'empty array', path: ['n0', 'n1', 'n5'] }, { label: 'key first', path: ['n0', 'n1', 'n2', 'n3', 'n5'] }, { label: 'key missing, n=1', path: ['n0', 'n1', 'n2', 'n4', 'n1', 'n5'] }],
    lesson: '<code>break</code> is just an edge that jumps out of the loop to the statement after it — a second way out.',
  },
  'switch': {
    title: 'switch (case)', book: 'Fig. 2.20',
    code: ['c = read();', 'switch (c) {', '  case \'N\': y = 25; break;', '  case \'Y\': y = 50; break;', '  default:  y = 0;  break;', '}', 'print(y);'],
    nodes: [{ id: 'n0', lines: [1, 2], role: 'decision' }, { id: 'n1', lines: [3] }, { id: 'n2', lines: [4] }, { id: 'n3', lines: [5] }, { id: 'n4', lines: [7], role: 'junction' }],
    edges: [{ from: 'n0', to: 'n1', label: "'N'" }, { from: 'n0', to: 'n2', label: "'Y'" }, { from: 'n0', to: 'n3', label: 'default' }, { from: 'n1', to: 'n4' }, { from: 'n2', to: 'n4' }, { from: 'n3', to: 'n4' }],
    runs: [{ label: "c = 'N'", path: ['n0', 'n1', 'n4'] }, { label: "c = 'Y'", path: ['n0', 'n2', 'n4'] }, { label: "c = 'q'", path: ['n0', 'n3', 'n4'] }],
    lesson: 'A multi-way decision: one decision node with one out-edge per case (it could also be drawn as a chain of if-elses).',
  },
  'switch-fallthrough': {
    title: 'switch without break', book: '',
    code: ['c = read();', 'switch (c) {', '  case \'N\': y = 25;', '  case \'Y\': y = 50; break;', '  default:  y = 0;', '}', 'print(y);'],
    nodes: [{ id: 'n0', lines: [1, 2], role: 'decision' }, { id: 'n1', lines: [3] }, { id: 'n2', lines: [4] }, { id: 'n3', lines: [5] }, { id: 'n4', lines: [7], role: 'junction' }],
    edges: [{ from: 'n0', to: 'n1', label: "'N'" }, { from: 'n0', to: 'n2', label: "'Y'" }, { from: 'n0', to: 'n3', label: 'default' }, { from: 'n1', to: 'n2', label: 'falls through' }, { from: 'n2', to: 'n4' }, { from: 'n3', to: 'n4' }],
    runs: [{ label: "c = 'N'", path: ['n0', 'n1', 'n2', 'n4'] }, { label: "c = 'Y'", path: ['n0', 'n2', 'n4'] }],
    lesson: 'A missing <code>break</code> becomes an edge n1→n2: with c = \'N\', y ends up 50. Edge coverage forces a test through it.',
  },
  'try': {
    title: 'try / catch', book: '',
    code: ['try {', '  n = Integer.parseInt(s);', '  r = 100 / n;', '} catch (NumberFormatException e) {', '  r = -1;', '} catch (ArithmeticException e) {', '  r = 0;', '}', 'return r;'],
    nodes: [{ id: 'n0', lines: [2] }, { id: 'n1', lines: [3] }, { id: 'n2', lines: [5] }, { id: 'n3', lines: [7] }, { id: 'n4', lines: [9], role: 'junction' }],
    edges: [{ from: 'n0', to: 'n1', label: 'ok' }, { from: 'n0', to: 'n2', label: 'throws NFE' }, { from: 'n1', to: 'n4', label: 'ok' }, { from: 'n1', to: 'n3', label: 'n==0' }, { from: 'n2', to: 'n4' }, { from: 'n3', to: 'n4' }],
    runs: [{ label: 's = "5"', path: ['n0', 'n1', 'n4'] }, { label: 's = "x"', path: ['n0', 'n2', 'n4'] }, { label: 's = "0"', path: ['n0', 'n1', 'n3', 'n4'] }],
    lesson: 'Every statement that can throw gets an extra out-edge to its handler. Those edges are easy to forget — and easy to leave untested.',
  },
};
