// Demo configurations shared by widgets (demo configs) and _tests.mjs. Pure data.

export const REGRESSION_DEMO = {
  title: 'checkout() in a small web shop',
  functions: [
    { id: 'checkout', calls: ['parseCart', 'lookupPrice', 'applyDiscount', 'computeTax', 'formatReceipt', 'sendEmail'] },
    { id: 'parseCart', calls: [] },
    { id: 'lookupPrice', calls: [] },
    { id: 'applyDiscount', calls: ['roundMoney'] },
    { id: 'computeTax', calls: ['roundMoney'] },
    { id: 'roundMoney', calls: [] },
    { id: 'formatReceipt', calls: ['roundMoney'] },
    { id: 'sendEmail', calls: [] },
    { id: 'legacyExport', calls: ['roundMoney'] },
  ],
  tests: [
    { id: 't1', label: 'empty cart', covers: ['checkout', 'parseCart', 'formatReceipt', 'roundMoney'], cost: 1 },
    { id: 't2', label: 'one item, EU customer', covers: ['checkout', 'parseCart', 'lookupPrice', 'computeTax', 'roundMoney', 'formatReceipt'], cost: 1 },
    { id: 't3', label: '10% coupon, price ends in .5 cent', covers: ['checkout', 'parseCart', 'lookupPrice', 'applyDiscount', 'computeTax', 'roundMoney', 'formatReceipt'], cost: 1 },
    { id: 't4', label: 'tax-exempt charity', covers: ['checkout', 'parseCart', 'lookupPrice', 'computeTax', 'roundMoney', 'formatReceipt'], cost: 1 },
    { id: 't5', label: 'e-mail the receipt', covers: ['checkout', 'parseCart', 'lookupPrice', 'computeTax', 'roundMoney', 'formatReceipt', 'sendEmail'], cost: 2 },
    { id: 't6', label: 'malformed cart line', covers: ['checkout', 'parseCart'], cost: 1 },
    { id: 't7', label: 'bulk order, 100 items', covers: ['checkout', 'parseCart', 'lookupPrice', 'applyDiscount', 'computeTax', 'roundMoney', 'formatReceipt'], cost: 5 },
    { id: 't8', label: 'unicode product names', covers: ['checkout', 'parseCart', 'lookupPrice', 'formatReceipt', 'roundMoney'], cost: 1 },
  ],
  changes: [
    { fn: 'computeTax', label: 'computeTax(): new EU rate table', reveals: ['t2', 't7'] },
    { fn: 'roundMoney', label: 'roundMoney(): switch to banker’s rounding', reveals: ['t3'] },
    { fn: 'parseCart', label: 'parseCart(): pure refactoring, behaviour unchanged', reveals: [] },
    { fn: 'sendEmail', label: 'sendEmail(): new template drops the total', reveals: ['t5'] },
    { fn: 'legacyExport', label: 'legacyExport(): break the CSV header', reveals: [] },
  ],
};

export const CITO_DEMO = {
  classes: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
  deps: [
    { from: 'A', to: 'B', kind: 'use' },
    { from: 'B', to: 'C', kind: 'use' },
    { from: 'C', to: 'A', kind: 'aggregate' },
    { from: 'D', to: 'A', kind: 'use' },
    { from: 'D', to: 'E', kind: 'inherit' },
    { from: 'E', to: 'F', kind: 'use' },
    { from: 'F', to: 'E', kind: 'use' },
    { from: 'F', to: 'G', kind: 'use' },
    { from: 'G', to: 'D', kind: 'use' },
    { from: 'H', to: 'G', kind: 'use' },
    { from: 'H', to: 'C', kind: 'use' },
  ],
};

// The book's hierarchy behind its yo-yo example (§7.1.2): A <- B <- C.
export const YOYO_DEMO = {
  start: 'd',
  classes: [
    { name: 'A', parent: null, methods: {
      d: { calls: ['g'] },
      g: { calls: ['h'] },
      h: { defs: ['A.u', 'A.w'], calls: ['i'] },
      i: { uses: ['A.u'], calls: ['j'] },
      j: { uses: ['A.w'], defs: ['A.v'] },
      l: { uses: ['A.v'] },
    } },
    { name: 'B', parent: 'A', methods: {
      h: { defs: ['B.x'], calls: ['i'] },
      i: { uses: ['B.x'], calls: ['super.i'] },
      k: { calls: ['l'] },
    } },
    { name: 'C', parent: 'B', methods: {
      i: { defs: ['C.y'], calls: ['super.i'] },
      j: { uses: ['C.y'], calls: ['k'] },
      l: { uses: ['A.v'] },
    } },
  ],
};

// ACB1: a constructor calls a polymorphic method that the subclass overrides.
// `ctor: true`: the call under test is the constructor of whichever actual type is chosen.
export const ACB_DEMO = {
  start: 'D()',
  ctor: true,
  initiallyDefined: [],
  classes: [
    { name: 'C', parent: null, methods: { 'C()': { seq: ['call:f', 'def:C.state'] }, f: { seq: ['def:C.state'] } } },
    { name: 'D', parent: 'C', methods: { 'D()': { seq: ['call:super()', 'def:D.x'] }, f: { seq: ['use:D.x'] } } },
  ],
};

// State definition anomaly (book Fig. 7.5): Y overrides m() and forgets to define W.v.
// W::run() is a template method that makes the valid call sequence m(); n().
export const SDA_DEMO = {
  start: 'run',
  classes: [
    { name: 'W', parent: null, methods: { run: { calls: ['m', 'n'] }, m: { defs: ['W.v'] }, n: { uses: ['W.v'] } } },
    { name: 'X', parent: 'W', methods: { n: { uses: ['W.v'], defs: ['X.x'] } } },
    { name: 'Y', parent: 'W', methods: { m: { defs: ['Y.w'] } } },
  ],
};

// SDIH: Y declares its own v (hiding W.v); Y::m() defines Y.v, the inherited W::n() still reads W.v.
export const SDIH_DEMO = {
  start: 'run',
  classes: [
    { name: 'W', parent: null, methods: { run: { calls: ['m', 'n'] }, m: { defs: ['W.v'] }, n: { uses: ['W.v'] } } },
    { name: 'X', parent: 'W', methods: { n: { uses: ['W.v'], defs: ['X.x'] } } },
    { name: 'Y', parent: 'W', methods: { m: { defs: ['Y.v'] } } },
  ],
};

export const SCAFFOLD_DEMO = {
  root: 'Main',
  components: [
    { id: 'Main', calls: ['UI', 'Billing'] },
    { id: 'UI', calls: ['Render'] },
    { id: 'Billing', calls: ['Tax', 'Ledger'] },
    { id: 'Render', calls: [] },
    { id: 'Tax', calls: ['Ledger'] },
    { id: 'Ledger', calls: [] },
  ],
};

export const RT_DEMO = {
  horizon: 24,
  tasks: [
    { id: 'T1', period: 4, exec: 1 },
    { id: 'T2', period: 6, exec: 2 },
    { id: 'T3', period: 12, exec: 3 },
  ],
};

// The book's Figure 7.13 hierarchy (A <- B <- C) plus D, which overrides neither m() nor n().
export const COUPLING_DEMO = {
  declared: 'A', antecedent: 'm', consequent: 'n',
  classes: [
    { name: 'A', parent: null, methods: { m: { defs: ['A.u', 'A.v'] }, n: { uses: ['A.v'] } } },
    { name: 'B', parent: 'A', methods: { n: { uses: ['A.u'] }, l: { uses: ['A.v'] } } },
    { name: 'C', parent: 'B', methods: { m: { defs: ['A.u'] } } },
    { name: 'D', parent: 'A', methods: { k: { defs: ['A.v'] } } },
  ],
};

// A variant where ACDU/APCDU differ from ACS/APC: for type A the coupling set is {A.u, A.v};
// A.m() defines u at node 1 and v on BOTH branches of an if (nodes 3 and 4: two last-defs).
// B (overrides n) and C (overrides m) couple only u. Minimum tests: ACS 1, APC 3, ACDU 2, APCDU 4.
// Locations: 'var@node' (node within the method). `paths`: alternative branches through the method.
export const DEFUSE_DEMO = {
  declared: 'A', antecedent: 'm', consequent: 'n',
  classes: [
    { name: 'A', parent: null, methods: {
      m: { defs: ['A.u@1'], paths: [{ label: 'flag true', defs: ['A.v@3'] }, { label: 'flag false', defs: ['A.v@4'] }] },
      n: { uses: ['A.u@1', 'A.v@2'] },
    } },
    { name: 'B', parent: 'A', methods: { n: { uses: ['A.u@1'] } } },
    { name: 'C', parent: 'B', methods: { m: { defs: ['A.u@1'] } } },
  ],
};
