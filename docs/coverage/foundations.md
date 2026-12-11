# Coverage map — `foundations` package

Source: Ammann & Offutt, *Introduction to Software Testing* (1st ed.), Part 1 / Chapter 1 (pp. 1–24),
plus the background the later chapters assume but do not teach (the Refresher Toolkit).

Modules: `toolkit-logic` (0), `toolkit-graphs` (1), `toolkit-languages` (2), `toolkit-code` (3) — part `toolkit`;
`big-picture` (10, 11 core lessons) and `big-picture-context` (11, `optional: true`: the side trip
“Side Trip: Testing in Context”, 11 lessons) — part `path` (SPEC v1.2).

## Chapter 1: book section → concept ids

| Book section (pages) | Content | Concept ids |
|---|---|---|
| Ch. 1 intro (pp. 3–4) | software everywhere; testing as the primary evaluation method; Beizer’s “find a graph and cover it”; four abstract models | `why-test`, `four-structures` |
| §1.1 Activities of a test engineer (pp. 4–5, Fig. 1.1) | test engineer / test manager; design → instantiate → execute → evaluate; criteria as stopping rules; test design throughout development | `test-activities`, `why-test`, `coverage-criterion` |
| §1.1.1 Testing levels based on software activity (pp. 5–8, Fig. 1.2) | acceptance / system / integration / module / unit; unit vs module definitions; V-model; design tests early; Pentium, Ariane 5, Mars mission; regression testing; OO levels (intra-/inter-method, intra-/inter-class) | `testing-levels` (widget `fnd-v-model`) |
| §1.1.2 Beizer’s levels based on test process maturity (pp. 8–10) | levels 0–4, spell-checker analogy | `beizer-maturity` (widget `fnd-maturity-ladder`) |
| §1.1.3 Automation of test activities (p. 10) | cost of testing; revenue vs. excise tasks; benefits of automation; tool support for generation | `test-activities` |
| Exercises §1.1 | (own exercises, not the book’s) moving from level 2 to 4; specification ambiguity drives tests | `beizer-maturity` (exercise), `preconditions-postconditions` (exercise: five ambiguities of `union`, one test each) |
| §1.2 Limitations (p. 11) | presence not absence of failures; undecidability of finding all failures; “successful/effective” test | `testing-limits`, `undecidability` |
| §1.2 Defs 1.1–1.2 (pp. 11–12) | validation, verification, IV&V | `verification-vs-validation` |
| §1.2 Defs 1.3–1.5 (pp. 12–13) | fault, error, failure; doctor analogy; faults are human design mistakes | `fault-error-failure` |
| §1.2 numZero example (pp. 12–13) | program state incl. PC; error vs failure; state sequences | `fault-error-failure`, `program-state`, `rip-model` (rebuilt as `countZeros` in widget `fnd-fault-stepper`) |
| §1.2 Defs 1.6–1.8 (p. 13) | testing, test failure, debugging | `testing-vs-debugging` |
| §1.2 fault/failure (RIP) model (p. 13) | reachability, infection, propagation; faults of omission (PC) | `rip-model` (widget `fnd-fault-stepper`: `ticketPrice`, `maxOf`, `countZeros`, `absDiff`) |
| §1.2 Defs 1.9–1.10, 1.13–1.18 (pp. 13–15) | test case values, expected results, prefix/postfix, verification values, exit commands, test case, test set | `test-case-anatomy` (widget `fnd-test-anatomy`) |
| §1.2 Defs 1.11–1.12 (p. 14) | observability, controllability; embedded/web/distributed examples; simulation | `observability-controllability` |
| §1.2 Def 1.19 (p. 15) | executable test script; when not to automate | `test-case-anatomy`, `test-activities`, `junit-basics` |
| Exercises §1.2 | (own equivalents) find inputs that don’t reach / reach without infecting / infect without propagating / fail, first error state | `rip-model`, `fault-error-failure` (fault-stepper challenges + exercises) |
| §1.3 intro (pp. 16–17) | “complete/exhaustive testing” ill-defined; infinite inputs (compiler) | `testing-limits` |
| §1.3 Def 1.20 (p. 17) | test requirement; jelly beans; branch coverage & call coverage TRs; TR depends on artifact | `test-requirement` |
| §1.3 Defs 1.21–1.22 (pp. 17–18) | coverage criterion; coverage (T satisfies C) | `coverage-criterion` (widget `fnd-coverage-meter`) |
| §1.3 Def 1.23 (p. 18) | coverage level; 5/6 example | `coverage-level` |
| §1.3 infeasibility (p. 18) | infeasible TRs, dead code, undecidability, 100% impossible in practice | `infeasible-test-requirements` |
| §1.3 two uses of criteria; generators vs recognizers (pp. 18–19) | direct generation vs measurement (“metrics”); generator, recognizer; decidability; tools | `generator-vs-recognizer` |
| §1.3 Def 1.24 subsumption (pp. 19–20) | flavor/color/starts-with-C; superset vs many-to-one mapping; branch ⇒ statement; “Catch it”: a fault branch coverage finds and statement coverage misses | `subsumption` (widget `fnd-subsumption`) |
| §1.3.1 Infeasibility and subsumption (p. 20) | Interaction criterion, Fruits/Nuts, Pistachio; replacing infeasible TRs | `subsumption`, `infeasible-test-requirements` |
| §1.3.2 Characteristics of a good coverage criterion (pp. 20–21) | three issues; subsumption is rough; cost/benefit; “Catch it”: edge coverage misses a two-decision fault | `good-criterion-traits` |
| Exercises §1.3 | (own exercises) subsumption does not imply fault detection; other ways to compare criteria | `subsumption`, `good-criterion-traits` |
| §1.4 Older terminology (pp. 21–22), Defs 1.25–1.26 | black-box, white-box | `black-box-white-box` |
| §1.4 Defs 1.27–1.28 | top-down, bottom-up; OO class graphs with cycles | `top-down-bottom-up` |
| §1.4 Defs 1.29–1.30; “test strategy” | static, dynamic testing; term avoided | `static-vs-dynamic-testing` |
| §1.5 Bibliographic notes (pp. 22–24) | sources and history | attributions folded into lessons (Dijkstra/Howden in `testing-limits`, Offutt & Morell in `rip-model`, Beizer in `beizer-maturity`/`four-structures`, Liskov-style specs in `preconditions-postconditions`) |

## Criteria (book “List of Criteria”) introduced in Chapter 1

Chapter 1 defines no named criteria from the List of Criteria. It uses illustrative ones:

| Criterion (as used in Ch. 1) | Page | Concept id |
|---|---|---|
| Flavor criterion, Color criterion, Starts-with-C criterion (jelly beans) | pp. 17–19 | `coverage-criterion`, `subsumption` |
| Interaction criterion (jelly beans, Fruits/Nuts) | p. 20 | `subsumption` |
| Branch coverage (informal; formal = Edge Coverage EC, Ch. 2) | pp. 17, 19–20 | `test-requirement`, `subsumption` → anchor `edge-coverage` (graphs) |
| Statement coverage (informal; formal = Node Coverage NC, Ch. 2) | pp. 18–20 | `subsumption` → anchor `node-coverage` (graphs) |
| Call coverage (informal) | p. 17 | `test-requirement` → anchor `call-graphs` (graphs) |

## Refresher Toolkit: background → where the book relies on it

| Refresher id | Background idea | Used by (book) |
|---|---|---|
| `math-notation` | cheat sheet: Σ, ∏, max/min, x<sub>i</sub>, \|S\|, ∈ ⊆ ∪ ∩ − ×, tuples, set-builder, ¬ ∧ ∨ ⊕ → ↔, ∀ ∃ (SPEC v1.1 §4) | formulas in §1.3 (TR, coverage), §2.1, §2.7.4, Ch. 3, §4.2 (∏ B<sub>i</sub>, 1 + Σ(B<sub>i</sub> − 1), max B<sub>i</sub>) |
| `sets` | notation, ×, tuples, partitions | §1.3 (TR), §2.1 (graph def), Ch. 4 (blocks) |
| `boolean-logic` | ¬ ∧ ∨ → ⊕ ↔, precedence, predicate/clause | Ch. 3 (§3.1 notation) |
| `truth-tables` | rows, 2ⁿ, book row order | Ch. 3 |
| `logical-equivalences` | De Morgan, distribution, absorption, xor | §3.1 (“usual rules of boolean algebra, not reviewed”), §3.2.4 |
| `implication` | →, contrapositive, ↔ / iff | §3.1, definitions throughout |
| `short-circuit-evaluation` | && / \|\| semantics; truth table with a “not evaluated” column | §3.1, §3.2.3, §3.3 |
| `counting-combinations` | product rule, 2ⁿ, C(n,k), explosion | §2.7.4, Ch. 3, §4.2 |
| `directed-graphs` | N, N₀, N<sub>f</sub>, E | §2.1 |
| `graph-paths-and-cycles` | path, length, cycle, simple path | §2.1–2.2 |
| `reachability` | reach(n), BFS, syntactic vs semantic | §2.1, §1.3 (dead code) |
| `uml-basics` | use case, activity, statechart, class, sequence | §2.4–2.6, Ch. 7 |
| `regular-expressions` | concatenation, choice, closure | §2.7, §5.1.1, §5.5 |
| `grammars-bnf` | ::=, terminals, nonterminals, derivation, superscripts | §5.1.1, Ch. 5 |
| `finite-state-machines` | states, events, guards, actions | §2.5.2, §3.5 |
| `xml-basics` | well-formed vs valid, schemas | §5.5, §7.2.3 |
| `undecidability` | halting problem; consequences | §1.2, §1.3, Ch. 5 (equivalent mutants) |
| `java-essentials` | arrays, loops, %, ==, static; operators at a glance (arithmetic, relational, conditional vs bitwise, shift `<< >> >>>`, compound assignment, unary, ternary); switch fall-through, do-while, break/continue | all code examples; Ch. 2 CFGs; §5.2.2 mutation operators (AOR, ROR, COR, SOR, LOR, ASR, UOI/UOD) |
| `variables-and-scope` | locals/fields, pass-by-value, aliasing, def/use | §2.2.2, §2.3.2, §2.4.2 |
| `call-stack` | frames, caller/callee, actual/formal params | §2.4 (call graphs, coupling) |
| `program-state` | variables + PC | §1.2 |
| `exceptions-and-control-flow` | throw/catch/finally, checked vs unchecked | §1.1.1 (Ariane), §2.3, §3.3 |
| `oo-essentials` | inheritance, overriding, overloading, polymorphism, dynamic binding | §2.4.2, §5.2.2, §7.1 |
| `preconditions-postconditions` | requires/effects contracts, invariants | Effects comments throughout, §3.4, §4.1.2 |
| `junit-basics` | @Test, assertions, fixtures | §1.1.1, §1.2 (executable scripts) |
| `http-web-basics` | requests, sessions, cookies, statelessness | §7.2 |

## Deliberately treated lightly

- **Bibliographic notes (§1.5)**: not a concept; key attributions are mentioned inside lessons.
- **The book’s exercises** are not reproduced; every quiz/exercise is original (fault-stepper programs `ticketPrice`, `maxOf`, `absDiff` are new; `countZeros` is an explicitly labelled rebuild of the book’s numZero, as the SPEC allows).
- **Real-world disasters** (Pentium, Ariane 5, Mars mission) are summarised in a few sentences each, enough to anchor the testing-level argument.
- **Formal criteria** named in passing (branch/statement/call coverage) are only previewed; they are owned by the graphs package (`edge-coverage`, `node-coverage`, `call-graphs`). The `fnd-subsumption` “graphs” preset previews book Fig. 2.15 (verified in `_tests.mjs`).
- **Course order** deliberately differs from the book (input space before graphs); `four-structures` explains this.

## Review-fix round (v1.1) notes

- **Core vs context.** *(Superseded by v1.2 below.)* Module membership and order were unchanged (SPEC v1.1 §7). Eleven Big Picture lessons were marked
  “Context lesson: skim on a first pass” (`testing-vs-debugging`, `observability-controllability`, `test-activities`,
  `testing-levels`, `verification-vs-validation`, `beizer-maturity`, `generator-vs-recognizer`, `good-criterion-traits`,
  `black-box-white-box`, `top-down-bottom-up`, `static-vs-dynamic-testing`); `why-test` names the core thread.
- **Definitions are paraphrased** (“in our words”); only the short Def. 1.6 is quoted, with attribution.
- **“In practice today” asides** (tools named, no URLs): `undecidability` (static analysers), `junit-basics`
  (JUnit 5, `@ParameterizedTest`, CI), `rip-model` (mutation tools), `coverage-level` (coverage tools and CI gates),
  `generator-vs-recognizer` (coverage tools vs test generators).
- `test-activities` notes that the criteria-based vs human-based split is made explicit in the book’s later edition.
- Claims added in this round are verified by a script (outside the repo) and, for widget logic, by `_tests.mjs`.

## Optional side trip (v1.2) notes

- **Big Picture split** (SPEC v1.2 §2). `big-picture` keeps the 11 core lessons: `why-test`, `testing-limits`,
  `fault-error-failure`, `rip-model`, `test-case-anatomy`, `test-requirement`, `coverage-criterion`, `coverage-level`,
  `infeasible-test-requirements`, `subsumption`, `four-structures`. The 11 context lessons moved, in the same relative order,
  to `big-picture-context` (“Side Trip: Testing in Context”, order 11, optional): `testing-vs-debugging`,
  `observability-controllability`, `test-activities`, `testing-levels`, `verification-vs-validation`, `beizer-maturity`,
  `generator-vs-recognizer`, `good-criterion-traits`, `black-box-white-box`, `top-down-bottom-up`, `static-vs-dynamic-testing`.
- Concept ids, prereqs and links are unchanged; only `module` fields moved. The main path runs `four-structures` → `input-domain`;
  the side trip's first lesson goes back to `four-structures` and its last lesson continues to `input-domain`.
- Each side-trip lesson's old “Context lesson” callout is now an “Optional side trip” aside naming where the core path continues
  (same link targets). `why-test` names the 11-lesson core thread and points to the side trip.
