# Coverage map: package `graphs` (Chapter 2, Graph Coverage, book pp. 27–100)

Modules on the main path:
`graphs-basics` (order 30), `graphs-structural` (31), `graphs-dataflow` (32),
`graphs-source-code` (33), `graphs-design` (34), `graphs-specs` (35), `graphs-algebra` (36).

## Book section → concept ids

| Book section | Pages | Concept ids |
|---|---|---|
| §2.1 Overview: graphs, initial/final nodes, paths, length, subpaths, reachability (syntactic vs semantic), SESE graphs, test paths, path(t)/path(T), deterministic vs nondeterministic mapping, visiting and touring | 27–32 | `graph-model`, `syntactic-semantic-reach`, `sese-graph`, `test-path`, `test-requirements-on-graphs` |
| §2.2 Graph coverage (Def. 2.32, graph coverage of a TR) | 32–33 | `test-requirements-on-graphs` |
| §2.2.1 NC (formal and standard definitions), EC, EPC | 33–35 | `node-coverage`, `edge-coverage`, `edge-pair-coverage` |
| §2.2.1 Simple paths, prime paths, PPC | 35–36 | `simple-paths`, `prime-paths`, `prime-path-coverage` |
| §2.2.1 SRTC, CRTC | 36 | `round-trip-coverage` |
| §2.2.1 CPC, SPC | 36 | `complete-path-coverage`, `specified-path-coverage` |
| §2.2.1 Figs. 2.7–2.8 (prime paths with loops, why PPC deals with loops) | 37 | `prime-path-coverage`, `prime-paths` |
| §2.2.1 Tours, sidetrips, detours (Defs. 2.36–2.38, Fig. 2.9) | 38–39 | `tours-sidetrips-detours` |
| §2.2.1 Infeasibility and best-effort touring (Def. 2.39) | 39 | `best-effort-touring` |
| §2.2.1 Finding prime paths: the algorithm and Fig. 2.10 (`!` and `*` marks, test path construction) | 39–43 | `prime-paths`, `prime-path-coverage` (widget `gr-prime-paths`) |
| §2.2.2 Defs, uses, def-clear, reaches (Fig. 2.11) | 44–45 | `defs-and-uses` |
| §2.2.2 du-paths, def-path sets, def-pair sets, du-tours (Figs. 2.12–2.13) | 45–48 | `du-paths` |
| §2.2.2 ADC, AUC, ADUPC (Fig. 2.14) | 48–50 | `all-defs-coverage`, `all-uses-coverage`, `all-du-paths-coverage` |
| §2.2.3 Subsumption among graph criteria (Fig. 2.15, data flow assumptions) | 50–51 | `graph-subsumption` |
| §2.3.1 Structural coverage on source code: basic blocks, CFGs for if, if-else, while, for, case (Figs. 2.16–2.20); statement and branch coverage | 52–54 | `cfg-construction`, `cfg-loops`, `cfg-switch-exceptions` |
| §2.3.2 Data flow on source code: defs and uses in code, local and global uses, arrays, objects | 54–56 | `data-flow-source-code` |
| §2.3.2 TestPat example (Fig. 2.21, Tables 2.1–2.5), the infeasible du-path, prefix optimisation | 56–60 | `testpat-dataflow` (widget `gr-dataflow`, program `testpat`) |
| §2.4 Design elements: intro | 65 | `call-graphs` |
| §2.4.1 Call graphs, method and call coverage (Fig. 2.22) | 65 | `call-graphs` |
| §2.4.1 Inheritance hierarchies, OO call coverage, all object call (Figs. 2.23–2.24) | 66–67 | `inheritance-coverage` |
| §2.4.2 Caller, callee, interface, coupling kinds, last-defs, first-uses, coupling du-paths (Figs. 2.25–2.27) | 67–69 | `coupling-du-pairs` (our own Fig. 2.27 analogue: two last-defs, two first-uses, binding at the transfer is not a use) |
| §2.4.2 All-Coupling-Def/Use/du-Paths; Quadratic example (Fig. 2.28); no transitive pairs; arrays | 70–72 | `design-graph-coverage` |
| §2.4.2 Advanced: full vs coupling inter-procedural, OO direct/indirect du-pairs (same instance context), web and distributed (Figs. 2.29–2.31) | 72–73 | `interprocedural-du-pairs` (our own inline drawing of the direct and indirect shapes; links to practice `oo-coupling-dataflow`) |
| §2.5 Specifications: intro | 75 | `sequencing-constraints` |
| §2.5.1 Sequencing constraints, File ADT (Fig. 2.32), static checks, dynamic test requirements | 75–77 | `sequencing-constraints` (widget `gr-sequencing`) |
| §2.5.2 FSMs: pre/post-state, trigger, guard; state, transition and transition-pair coverage; data flow trouble on FSMs (elevator door, Fig. 2.33) | 77–79 | `fsm-testing` (widget `gr-fsm`, with a guarded transition that is blocked while moving) |
| §2.5.2 Deriving FSMs: four strategies, Stutter (Figs. 2.34–2.39) | 79–85 | `deriving-fsms` (plus an own spec-based `gr-fsm` word checker) |
| §2.6 Use cases, ATM actor and use cases, activity graphs (Figs. 2.41–2.42) | 87–90 | `use-case-graphs` |
| §2.6.1 Use case scenarios (SPC) | 90–91 | `use-case-graphs`, `specified-path-coverage` |
| §2.7 Path products, sums, loops (A*, A+, A^n, bounded loops), λ, ∅, algebraic laws (Figs. 2.43–2.45) | 91–94 | `path-expressions` (notation and exponent-law tables; Figs. 2.44–2.45 as a ∅-versus-λ comparison with our own examples) |
| §2.7.1 Reducing graphs to path expressions (Figs. 2.46–2.54) | 94–96 | `path-expression-reduction` (widget `gr-path-expression`) |
| §2.7.2–2.7.3 Applications; deriving test inputs | 96 | `path-expression-tests` |
| §2.7.4 Counting paths, maximum path length, edge weights (Fig. 2.55) | 97–98 | `counting-paths` |
| §2.7.5 Minimum number of paths to reach all edges (optimistic 1 versus conservative W(A) for loops; Fig. 2.55's assumption stated) | 98 | `counting-paths` |
| §2.7.6 Complementary operations analysis (Fig. 2.56) | 98–100 | `complementary-operations` (widget `gr-complementary`: our stack client, plus Fig. 2.56 rebuilt with two helper nodes in place of parallel edges) |
| §2.8 Bibliographic notes | 100–103 | one aside, “Where the criteria come from”, in `graph-subsumption` |

## Book criteria → concept id

| Criterion | Acronym | Book | Concept id |
|---|---|---|---|
| Node Coverage (statement / basic block coverage on code; state coverage on FSMs) | NC | Crit. 2.1 (Defs. 2.33–2.34), p. 33 | `node-coverage` |
| Edge Coverage (branch coverage on code; transition coverage on FSMs) | EC | Crit. 2.2, p. 34 | `edge-coverage` |
| Edge-Pair Coverage (transition-pair coverage on FSMs) | EPC | Crit. 2.3, p. 35 | `edge-pair-coverage` |
| Prime Path Coverage | PPC | Crit. 2.4, p. 35 | `prime-path-coverage` |
| Simple Round Trip Coverage | SRTC | Crit. 2.5, p. 36 | `round-trip-coverage` |
| Complete Round Trip Coverage | CRTC | Crit. 2.6, p. 36 | `round-trip-coverage` |
| Complete Path Coverage | CPC | Crit. 2.7, p. 36 | `complete-path-coverage` |
| Specified Path Coverage | SPC | Crit. 2.8, p. 36 | `specified-path-coverage` |
| All-Defs Coverage | ADC | Crit. 2.9, p. 48 | `all-defs-coverage` |
| All-Uses Coverage | AUC | Crit. 2.10, p. 48 | `all-uses-coverage` |
| All-du-Paths Coverage | ADUPC | Crit. 2.11, p. 48 | `all-du-paths-coverage` |
| Method coverage / call coverage (call graphs) | — | p. 65 | `call-graphs` |
| OO call coverage / all object call | — | p. 67 | `inheritance-coverage` |
| All-Coupling-Def / All-Coupling-Use / All-Coupling-du-Paths | — | p. 70 | `design-graph-coverage` |

## Widgets

| Type | Teaches | Used in |
|---|---|---|
| `gr-graph` (shared, SPEC §7) | view / path / coverage modes. Path checks (path, simple, prime, test path, round trip) with challenges and tour targets; coverage for NC, EC, EPC, PPC, SRTC, CRTC, CPC, SPC, ADC, AUC, ADUPC with direct/sidetrip/detour touring, a variable filter, and the book's test-construction method ("Suggest") | most lessons |
| `gr-prime-paths` | the book's prime path algorithm step by step (`!`/`*` marks), then building test paths; optional `predict` mode where the learner marks each new length before checking | `prime-paths`, `prime-path-coverage` |
| `gr-code-to-cfg` | code ↔ CFG mapping for if, if-else, while, for, do-while, break, switch, fall-through, try/catch; animated runs | `cfg-construction`, `cfg-loops`, `cfg-switch-exceptions` |
| `gr-dataflow` | defs and uses on real code (TestPat, plus our own avgPositive), du-path tables, ADC/AUC/ADUPC counters, custom input runs; optional numbered `challenge` strip with a checked goal | data flow and source code lessons |
| `gr-subsumption` | the Fig. 2.15 diagram, with proof chains for "yes" and counterexamples found live for "no" | `graph-subsumption` |
| `gr-fsm` | firing events, state/transition/transition-pair coverage; transitions marked `blocked` (guard can never hold) are shown greyed and left out of the counts | `fsm-testing`, `deriving-fsms` |
| `gr-path-expression` | the reduction algorithm step by step; counting paths, longest path and minimum paths under loop bounds | algebra lessons |
| `gr-sequencing` | static search for paths that break sequencing constraints | `sequencing-constraints` |
| `gr-complementary` | creator/destructor balance along paths; underflow and leftover anomalies | `complementary-operations` |

The algorithms live in DOM-free modules (`core.js`, `pathexpr.js`, `subsume.js`, `layout.js`, `programs.js`) and are checked against the book's worked examples in `js/widgets/graphs/_tests.mjs`: Fig. 2.10 counts and prime paths, Fig. 2.14 TR counts, TestPat's du-path counts per variable and Table 2.4 test paths, Fig. 2.46 and 2.55 path expressions and counts, Fig. 2.56 C/D products and the rebuilt Fig. 2.56 graph (underflow round the loop, CCCC left over without it), the door FSM's blocked transition, the coupling-only graph's four requirements, and every arrow and non-arrow of Fig. 2.15.

## Notes on treatment

- **Def-pair sets are keyed by use location.** When a use sits on a decision edge, the widgets key the def-pair set by the edge rather than by its end node. The book simplifies to end nodes, but with that simplification AUC no longer guarantees EC. With the finer keying, TestPat's AUC report flags exactly one pair, du(5, (3,4), isPat), as unreachable. Its only du-path is the infeasible [5,6,10,3,4] the book discusses. The lessons say so.
- **Self-loops and PPC ⇒ EPC.** With a self-loop, the edge pair [n, n, n] is not a simple path, so a PPC test set can miss it. The book's diagram is kept, and an aside in `graph-subsumption` mentions this corner case next to the book's own caveat about PPC ⇒ ADUPC and sidetrips. The subsumption widget's graph library avoids self-loops.
- **Defs on edges** (FSMs) are mentioned, not developed, as in the book.
- **Nondeterminism** in test-path mappings and FSMs gets a short treatment (in `test-path` and an aside in `fsm-testing`).
- **OO inter-procedural flow** (§2.4.2 advanced topic) is summarised in `interprocedural-du-pairs` and linked to practice's `oo-coupling-dataflow`, where the later chapter develops it.
- **The Quadratic and Stutter programs** are summarised, not reproduced: their coupling pair count (13) and state count (12 combinations of the state variables, of which only 6 are reachable, as in the book's Fig. 2.38) are given in prose. The worked graphs are our own (caller/callee coupling graph, a three-variable state-variable miniature). The TestPat matcher is rebuilt in our own code with the book's node numbering, so the counts can be checked.
- **Other examples are our own**: avgPositive, the call graph, the inheritance hierarchy, the file-writer sequencing graph, the elevator door FSM (simplified), the ATM activity graph, and the stack client for complementary operations. Book figures rebuilt as graphs (2.6–2.10, 2.14, 2.15, 2.43, 2.46, 2.55, 2.56) are drawn by the widgets. Figs. 2.27 and 2.30 are replaced by our own analogues. No figures are copied.
- **Book exercises** are not reproduced. All exercises and quizzes are original.
- **Bibliographic notes** (§2.8) are treated lightly, as one aside in `graph-subsumption`: FSM edge and pair coverage in the 1970s (Huang; Pimont and Rault), McCabe's CFGs, Osterweil and Fosdick, Rapps and Weyuker's All-Defs/All-Uses, Frankl and Weyuker, and touring by Ammann, Offutt and Huang.
- **“In practice today” asides** (SPEC v1.1) appear in `edge-coverage`, `cfg-construction`, `all-uses-coverage`, `call-graphs`, `fsm-testing` and `complementary-operations`. They name tool categories (branch coverage tools, compiler data flow warnings, model-based testing tools, resource-leak checkers) and give no links.
- **“Catch it” predicts** in `prime-path-coverage`, `all-uses-coverage` and `all-du-paths-coverage` each show a small program whose bug a weaker criterion can miss but the stronger one must find. Each claim is checked by a script.
- **Edge weights** (§2.7.4) use our own call-edge example. For minimum paths, the lessons give both loop values the book allows (1 optimistic, W(A) conservative). Fig. 2.55's “2” is presented as the result of the book's assumption that after d the same edge is taken again.
