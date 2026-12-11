// Ready-made input domain models for the isp-combinator widget (pure data).
// Block "value" = a representative test value for that block (optional).

const side = (n) => ({
  name: `Side ${n}`,
  blocks: [
    { label: '> 1', value: '2' }, { label: '= 1', value: '1' },
    { label: '= 0', value: '0' }, { label: '< 0', value: '-1' },
  ],
  base: [0],
});

export const PRESETS = {
  abc: {
    title: 'Abstract: [A,B] × [1,2,3] × [x,y]',
    chars: [
      { name: 'P', blocks: ['A', 'B'], base: [0] },
      { name: 'Q', blocks: ['1', '2', '3'], base: [0] },
      { name: 'R', blocks: ['x', 'y'], base: [0] },
    ],
    constraints: [],
  },
  triangle: {
    title: 'Triangle sides (4 blocks each)',
    chars: [side(1), side(2), side(3)],
    constraints: [],
  },
  'triangle-mbcc': {
    title: 'Triangle sides, two base choices for Side 1',
    chars: [{ ...side(1), base: [0, 1] }, side(2), side(3)],
    constraints: [],
  },
  'triangle-geo': {
    title: 'Triangle: geometry + sign of Side 1 (with constraints)',
    chars: [
      { name: 'Geometric class', blocks: [{ label: 'scalene', value: '(4,5,6)' }, { label: 'isosceles, not equilateral', value: '(3,3,4)' }, { label: 'equilateral', value: '(3,3,3)' }, { label: 'invalid', value: '(3,4,8)' }], base: [0] },
      { name: 'Side 1 vs 0', blocks: [{ label: '> 0', value: '4' }, { label: '= 0', value: '0' }, { label: '< 0', value: '-4' }], base: [0] },
    ],
    // a side ≤ 0 can only ever be an invalid triangle
    constraints: [
      { kind: 'requires', a: [1, 1], b: [0, 3] },
      { kind: 'requires', a: [1, 2], b: [0, 3] },
    ],
  },
  search: {
    title: 'Searching a list (with infeasible pairs)',
    chars: [
      { name: 'List shape', blocks: ['empty', 'one element', 'several, unsorted', 'several, sorted, not all equal', 'several, all equal'], base: [2] },
      { name: 'Occurrences of x', blocks: ['0', 'exactly 1', 'more than 1'], base: [1] },
    ],
    // an empty list contains x zero times; one element cannot hold x twice; all-equal elements give 0 or > 1
    constraints: [
      { kind: 'requires', a: [0, 0], b: [1, 0] },
      { kind: 'never', a: [0, 1], b: [1, 2] },
      { kind: 'never', a: [0, 4], b: [1, 1] },
    ],
  },
  web: {
    title: 'Web shop checkout (5 characteristics)',
    chars: [
      { name: 'OS', blocks: ['Windows', 'macOS', 'Linux'], base: [0] },
      { name: 'Browser', blocks: ['Chrome', 'Firefox', 'Safari', 'Edge'], base: [0] },
      { name: 'Device', blocks: ['phone', 'tablet', 'desktop'], base: [2] },
      { name: 'Payment', blocks: ['card', 'voucher', 'invoice'], base: [0] },
      { name: 'Cart', blocks: ['1 item', 'many items', 'empty'], base: [0] },
    ],
    constraints: [
      { kind: 'never', a: [1, 2], b: [0, 0] },
      { kind: 'never', a: [1, 2], b: [0, 2] },
    ],
  },
};
