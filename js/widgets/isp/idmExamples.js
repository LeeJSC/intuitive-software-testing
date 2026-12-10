// Pure (DOM-free) examples for the isp-idm-compare widget:
// one function, two input domain models (interface-based vs functionality-based),
// each with its concrete tests, and a few planted bugs to hunt.

const fmt = (v) => (v === null ? 'null' : Array.isArray(v) ? `[${v.join(', ')}]` : String(v));

function run(fn, args) {
  try { return fmt(fn(...args)); } catch (e) { return `throws ${e && e.message ? e.message : e}`; }
}

// ---------- indexOf(list, x) ----------
function indexOfRef(list, x) {
  if (list === null) throw new Error('NullPointerException');
  for (let i = 0; i < list.length; i++) if (list[i] === x) return i;
  return -1;
}

const indexOf = {
  id: 'indexOf',
  title: 'indexOf(list, x)',
  signature: 'int indexOf(List list, Object x)',
  spec: 'Returns the position of the first occurrence of x in list, or −1 if x is absent. Throws NullPointerException if list is null.',
  args: ['list', 'x'],
  ref: indexOfRef,
  interface: {
    label: 'Interface-based IDM',
    explain: 'One parameter at a time, using only the types: a List can be null or empty; an Object can be null.',
    chars: [
      { name: 'list is null', blocks: ['true', 'false*'] },
      { name: 'list is empty', blocks: ['true', 'false*'] },
      { name: 'x is null', blocks: ['true', 'false*'] },
    ],
    tests: [
      { args: [[4, 9, 2], 9], covers: 'base: not null, not empty, x not null' },
      { args: [null, 9], covers: 'list is null = true' },
      { args: [[], 9], covers: 'list is empty = true' },
      { args: [[4, 9, 2], null], covers: 'x is null = true' },
    ],
  },
  functionality: {
    label: 'Functionality-based IDM',
    explain: 'From what the method is for: how often x occurs, and where it occurs.',
    chars: [
      { name: 'occurrences of x in list', blocks: ['0', '1*', 'more than 1'] },
      { name: 'x is the first element', blocks: ['true', 'false*'] },
    ],
    tests: [
      { args: [[4, 9, 2], 9], covers: 'base: once, not first' },
      { args: [[4, 9, 2], 7], covers: 'occurrences = 0' },
      { args: [[4, 9, 9], 9], covers: 'occurrences = more than 1' },
      { args: [[9, 4, 2], 9], covers: 'x is first = true' },
    ],
  },
  bugs: [
    {
      id: 'start1', label: 'Loop starts at index 1',
      code: 'for (int i = 1; i < list.size(); i++)',
      fn(list, x) { if (list === null) throw new Error('NullPointerException'); for (let i = 1; i < list.length; i++) if (list[i] === x) return i; return -1; },
    },
    {
      id: 'last', label: 'Returns the LAST occurrence',
      code: 'for (int i = list.size() - 1; i >= 0; i--)',
      fn(list, x) { if (list === null) throw new Error('NullPointerException'); for (let i = list.length - 1; i >= 0; i--) if (list[i] === x) return i; return -1; },
    },
    {
      id: 'empty', label: 'Peeks at list.get(0) first',
      code: 'if (list.get(0).equals(x)) return 0;  // "fast path"',
      fn(list, x) {
        if (list === null) throw new Error('NullPointerException');
        if (!list.length) throw new Error('IndexOutOfBoundsException');
        if (list[0] === x) return 0;
        for (let i = 1; i < list.length; i++) if (list[i] === x) return i; return -1;
      },
    },
    {
      id: 'nullx', label: 'Calls x.equals(...)',
      code: 'if (x.equals(list.get(i))) return i;',
      fn(list, x) { if (list === null) throw new Error('NullPointerException'); for (let i = 0; i < list.length; i++) { if (x === null) throw new Error('NullPointerException'); if (list[i] === x) return i; } return -1; },
    },
    {
      id: 'end', label: 'Loop stops one short',
      code: 'for (int i = 0; i < list.size() - 1; i++)',
      fn(list, x) { if (list === null) throw new Error('NullPointerException'); for (let i = 0; i < list.length - 1; i++) if (list[i] === x) return i; return -1; },
    },
  ],
};

// ---------- triangle(a, b, c) ----------
function triRef(a, b, c) {
  if (a <= 0 || b <= 0 || c <= 0) return 'invalid';
  if (a + b <= c || a + c <= b || b + c <= a) return 'invalid';
  if (a === b && b === c) return 'equilateral';
  if (a === b || b === c || a === c) return 'isosceles';
  return 'scalene';
}
const triangle = {
  id: 'triangle',
  title: 'triangle(a, b, c)',
  signature: 'String triangle(int a, int b, int c)',
  spec: 'Classifies three side lengths as "scalene", "isosceles", "equilateral" or "invalid" (not a triangle).',
  args: ['a', 'b', 'c'],
  ref: triRef,
  interface: {
    label: 'Interface-based IDM',
    explain: 'Each int on its own: "length of side" with blocks > 1, = 1, = 0, < 0 (values 2, 1, 0, −1). Base Choice tests, base = "> 1".',
    chars: [
      { name: 'length of a', blocks: ['>1*', '=1', '=0', '<0'] },
      { name: 'length of b', blocks: ['>1*', '=1', '=0', '<0'] },
      { name: 'length of c', blocks: ['>1*', '=1', '=0', '<0'] },
    ],
    tests: [[2, 2, 2], [2, 2, 1], [2, 2, 0], [2, 2, -1], [2, 1, 2], [2, 0, 2], [2, -1, 2], [1, 2, 2], [0, 2, 2], [-1, 2, 2]]
      .map((args, i) => ({ args, covers: i === 0 ? 'base test' : 'one side varied' })),
  },
  functionality: {
    label: 'Functionality-based IDM',
    explain: 'The input is a triangle: "geometric classification" with blocks scalene, isosceles-not-equilateral, equilateral, invalid.',
    chars: [{ name: 'geometric classification', blocks: ['scalene', 'isosceles (not equilateral)', 'equilateral', 'invalid'] }],
    tests: [
      { args: [4, 5, 6], covers: 'scalene' },
      { args: [3, 3, 4], covers: 'isosceles, not equilateral' },
      { args: [3, 3, 3], covers: 'equilateral' },
      { args: [3, 4, 8], covers: 'invalid' },
    ],
  },
  bugs: [
    {
      id: 'noineq', label: 'Forgets the triangle inequality',
      code: 'if (a <= 0 || b <= 0 || c <= 0) return "invalid"; // and nothing else',
      fn(a, b, c) { if (a <= 0 || b <= 0 || c <= 0) return 'invalid'; if (a === b && b === c) return 'equilateral'; if (a === b || b === c || a === c) return 'isosceles'; return 'scalene'; },
    },
    {
      id: 'bc', label: 'Isosceles test forgets b == c',
      code: 'if (a == b || a == c) return "isosceles";',
      fn(a, b, c) { if (a <= 0 || b <= 0 || c <= 0) return 'invalid'; if (a + b <= c || a + c <= b || b + c <= a) return 'invalid'; if (a === b && b === c) return 'equilateral'; if (a === b || a === c) return 'isosceles'; return 'scalene'; },
    },
    {
      id: 'eq', label: 'Equilateral test only checks a == b',
      code: 'if (a == b) return "equilateral";',
      fn(a, b, c) { if (a <= 0 || b <= 0 || c <= 0) return 'invalid'; if (a + b <= c || a + c <= b || b + c <= a) return 'invalid'; if (a === b) return 'equilateral'; if (b === c || a === c) return 'isosceles'; return 'scalene'; },
    },
    {
      id: 'degenerate', label: 'Uses < instead of <= (flat triangles pass)',
      code: 'if (a + b < c || a + c < b || b + c < a) return "invalid";',
      fn(a, b, c) { if (a <= 0 || b <= 0 || c <= 0) return 'invalid'; if (a + b < c || a + c < b || b + c < a) return 'invalid'; if (a === b && b === c) return 'equilateral'; if (a === b || b === c || a === c) return 'isosceles'; return 'scalene'; },
    },
  ],
};

export const IDM_EXAMPLES = { indexOf, triangle };

/** Run one IDM's tests against the reference and a bug. */
export function runIdm(example, which, bugId) {
  const idm = example[which];
  const bug = example.bugs.find((b) => b.id === bugId);
  return idm.tests.map((t) => {
    const expected = run(example.ref, t.args);
    const actual = bug ? run(bug.fn, t.args) : expected;
    return { input: `(${t.args.map(fmt).join(', ')})`, covers: t.covers, expected, actual, fails: expected !== actual };
  });
}

/** For each bug: does each IDM's test set reveal it? */
export function bugMatrix(example) {
  return example.bugs.map((b) => ({
    id: b.id, label: b.label,
    interface: runIdm(example, 'interface', b.id).some((r) => r.fails),
    functionality: runIdm(example, 'functionality', b.id).some((r) => r.fails),
  }));
}
