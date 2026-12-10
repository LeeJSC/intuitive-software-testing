// Instrumentation for coverage (book §8.1). Pure logic.
// Each program has hand-written instrumented listings (lines starting with '+' are probes the
// tool inserts) and a run(args, rec) that executes the program and fires the same probes.

export function makeRecorder() {
  return {
    nodeCover: {}, edgeCover: {}, defCover: {}, useCover: {}, caccCover: {},
    node(i) { this.nodeCover[i] = (this.nodeCover[i] || 0) + 1; },
    edge(i) { this.edgeCover[i] = (this.edgeCover[i] || 0) + 1; },
    def(x, i) { this.defCover[x] = i; },
    use(i, x) { const k = `${i},${x},${this.defCover[x]}`; this.useCover[k] = (this.useCover[k] || 0) + 1; },
    cacc(i) { this.caccCover[i] = (this.caccCover[i] || 0) + 1; },
    reset() { this.nodeCover = {}; this.edgeCover = {}; this.defCover = {}; this.useCover = {}; this.caccCover = {}; },
    // defCover holds the *last* def of the current run only; the cover arrays persist across runs
    startRun() { this.defCover = {}; },
  };
}

export const PROGRAMS = {
  min: {
    title: 'min(A, B)',
    params: [{ name: 'A', type: 'int', value: 3 }, { name: 'B', type: 'int', value: 5 }],
    modes: ['node', 'edge'],
    nodes: [1, 2, 3],
    edges: [{ id: 1, from: 1, to: 2 }, { id: 2, from: 2, to: 3 }, { id: 3, from: 1, to: 3 }],
    listing: {
      node: [
        'int min(int A, int B) {',
        '+  nodeCover[1]++;',
        '   int m = A;',
        '   if (A > B) {',
        '+    nodeCover[2]++;',
        '     m = B;',
        '   }',
        '+  nodeCover[3]++;',
        '   return m;',
        '}',
      ],
      edge: [
        'int min(int A, int B) {',
        '   int m = A;',
        '   if (A > B) {',
        '+    edgeCover[1]++;   // edge 1→2',
        '     m = B;',
        '+    edgeCover[2]++;   // edge 2→3',
        '   }',
        '+  else {             // the tool must ADD an else:',
        '+    edgeCover[3]++;   // edge 1→3 had no statement to hold a probe',
        '+  }',
        '   return m;',
        '}',
      ],
    },
    run({ A, B }, rec) {
      rec.node(1); let m = A;
      if (A > B) { rec.edge(1); rec.node(2); m = B; rec.edge(2); } else { rec.edge(3); }
      rec.node(3); return m;
    },
  },
  uses: {
    title: 'f(x, y, a, b) — All-Uses probes',
    params: [{ name: 'x', type: 'int', value: 4 }, { name: 'y', type: 'int', value: 7 }, { name: 'a', type: 'bool', value: true }, { name: 'b', type: 'bool', value: true }],
    modes: ['uses'],
    duPairs: [{ x: 'x', d: 1, u: 4 }, { x: 'x', d: 1, u: 5 }, { x: 'y', d: 1, u: 6 }, { x: 'y', d: 2, u: 6 }],
    listing: {
      uses: [
        'int f(int x, int y, boolean a, boolean b) {   // node 1: def(x), def(y)',
        '+  defCover[x] = 1;  defCover[y] = 1;',
        '   if (a) {',
        '     y = 0;                                    // node 2: def(y)',
        '+    defCover[y] = 2;',
        '   }',
        '   int out;                                    // node 3: decision on b',
        '   if (b) {',
        '+    useCover[4, x, defCover[x]]++;',
        '     out = x * 2;                              // node 4: use(x)',
        '   } else {',
        '+    useCover[5, x, defCover[x]]++;',
        '     out = x - 1;                              // node 5: use(x)',
        '   }',
        '+  useCover[6, y, defCover[y]]++;',
        '   return out + y;                             // node 6: use(y)',
        '}',
      ],
    },
    run({ x, y, a, b }, rec) {
      rec.startRun();
      rec.def('x', 1); rec.def('y', 1);
      if (a) { y = 0; rec.def('y', 2); }
      let out;
      if (b) { rec.use(4, 'x'); out = x * 2; } else { rec.use(5, 'x'); out = x - 1; }
      rec.use(6, 'y');
      return out + y;
    },
  },
  cacc: {
    title: 'two predicates — CACC probes',
    params: ['A', 'B', 'C', 'D', 'E'].map((n) => ({ name: n, type: 'bool', value: true })),
    modes: ['cacc'],
    caccReqs: [
      { id: 1, pred: 'A && B', tr: 'A=F, B=T (A major, false side)' },
      { id: 2, pred: 'A && B', tr: 'A=T, B=T (A and B major, true side)' },
      { id: 3, pred: 'A && B', tr: 'A=T, B=F (B major, false side)' },
      { id: 4, pred: 'C && (D || E)', tr: 'C=F, (D||E)=T (C major, false side)' },
      { id: 5, pred: 'C && (D || E)', tr: 'C=T, (D||E)=T (C major, true side) — 3 ways' },
      { id: 6, pred: 'C && (D || E)', tr: 'C=T, D=F, E=F (D or E major, false side)' },
      { id: 7, pred: 'C && (D || E)', tr: 'C=T, D=T, E=F (D major, true side)' },
      { id: 8, pred: 'C && (D || E)', tr: 'C=T, D=F, E=T (E major, true side)' },
    ],
    listing: {
      cacc: [
        'void g(boolean A, boolean B, boolean C, boolean D, boolean E) {',
        '+  CACC_Mark_1(A, B);          // evaluates every clause, no short circuit',
        '   if (A && B) { ... }',
        '+  CACC_Mark_2(C, D, E);',
        '   if (C && (D || E)) { ... }',
        '}',
        '',
        'void CACC_Mark_1(boolean A, boolean B) {',
        '  if (!A) { if (B) CACCCover[1]++; }',
        '  else    { if (B) CACCCover[2]++; else CACCCover[3]++; }',
        '}',
        'void CACC_Mark_2(boolean C, boolean D, boolean E) {',
        '  if (!C)       { if (D || E) CACCCover[4]++; }',
        '  else if (!D)  { if (!E) CACCCover[6]++; else { CACCCover[5]++; CACCCover[8]++; } }',
        '  else          { if (!E) { CACCCover[5]++; CACCCover[7]++; } else CACCCover[5]++; }',
        '}',
      ],
    },
    run({ A, B, C, D, E }, rec) {
      if (!A) { if (B) rec.cacc(1); } else if (B) rec.cacc(2); else rec.cacc(3);
      if (!C) { if (D || E) rec.cacc(4); } else if (!D) { if (!E) rec.cacc(6); else { rec.cacc(5); rec.cacc(8); } } else if (!E) { rec.cacc(5); rec.cacc(7); } else rec.cacc(5);
      return (A && B) + ',' + (C && (D || E));
    },
  },
};

export function coerceArgs(program, raw = {}) {
  const args = {};
  for (const p of program.params) {
    const v = raw[p.name] ?? p.value;
    args[p.name] = p.type === 'bool' ? (v === true || v === 'true' || v === 1) : (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : 0);
  }
  return args;
}

/** Summarise coverage for display: list of { label, count } test requirements for a mode. */
export function coverageRows(program, mode, rec) {
  if (mode === 'node') return program.nodes.map((n) => ({ label: `node ${n}`, count: rec.nodeCover[n] || 0 }));
  if (mode === 'edge') return program.edges.map((e) => ({ label: `edge ${e.id}: ${e.from}→${e.to}`, count: rec.edgeCover[e.id] || 0 }));
  if (mode === 'uses') return program.duPairs.map((p) => ({ label: `DU pair [${p.d}, ${p.u}] for ${p.x}`, count: rec.useCover[`${p.u},${p.x},${p.d}`] || 0 }));
  if (mode === 'cacc') return program.caccReqs.map((r) => ({ label: `#${r.id} ${r.pred}: ${r.tr}`, count: rec.caccCover[r.id] || 0 }));
  return [];
}
