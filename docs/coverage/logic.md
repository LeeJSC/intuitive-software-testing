# Coverage map: the `logic` package

Source: Ammann & Offutt, *Introduction to Software Testing* (1st ed.), Chapter 3, Logic Coverage (pp. 104–149).

Modules, all with part `path`:

| order | module | concepts |
|---|---|---|
| 40 | `logic-predicates` | `predicates-and-clauses`, `predicate-coverage`, `clause-coverage`, `combinatorial-coverage` |
| 41 | `logic-active` | `determination`, `active-clause-coverage`, `gacc`, `cacc`, `racc`, `cacc-vs-racc`, `mcdc` |
| 42 | `logic-inactive` | `inactive-clause-coverage`, `logic-infeasibility`, `logic-subsumption` |
| 43 | `logic-computing` | `finding-determination`, `constant-determination`, `finding-satisfying-values` |
| 44 | `logic-code` | `logic-in-programs`, `internal-variables`, `tritype-walkthrough`, `short-circuit-logic`, `predicate-transformation`, `thermostat-practice` |
| 45 | `logic-specs-fsms` | `logic-from-specifications`, `logic-in-fsms` |
| 46 | `logic-dnf` | `dnf-basics`, `karnaugh-maps`, `implicant-coverage`, `unique-true-points`, `near-false-points`, `dnf-fault-classes`, `fault-detection-hierarchy` |
| 47 | `logic-review` | `logic-criteria-cheatsheet` |

Total: 33 concepts in 8 modules, using 9 widgets.

## Book section → concept ids

| Book section (pages) | Content | Concept ids (widgets) |
|---|---|---|
| §3.1 Overview (pp. 104–105) | logic expressions in source, specs, FSMs; where predicates come from; notation ∧ ∨ ¬ → ⊕ ↔; short-circuit operators | `predicates-and-clauses` (`lg-predicate-lab`), `short-circuit-logic` |
| §3.2 intro, Criteria 3.12–3.14 (pp. 106–108) | predicate and clause; PC, CC, CoC; CC and PC do not subsume each other (a ∨ b example); 2ⁿ cost of CoC | `predicates-and-clauses`, `predicate-coverage`, `clause-coverage`, `combinatorial-coverage` |
| §3.2.1 Active Clause Coverage, Defs 3.42–3.43 (pp. 108–109) | major/minor clauses, determination, ACC; the ambiguity of ACC (do the minor clauses have to stay fixed?) | `determination`, `active-clause-coverage` (`lg-predicate-lab`, `lg-xor-determiner`) |
| §3.2.1 Criteria 3.15–3.17 (pp. 109–112) | GACC (does not subsume PC; a ↔ b example), CACC, RACC; (a ∨ b) ∧ c examples; valve and water-level example where RACC is infeasible | `gacc`, `cacc`, `racc`, `cacc-vs-racc` |
| §3.2.1 MCDC remark (p. 109) and §3.7 notes | ACC ≈ early MCDC; unique-cause vs masking MCDC | `mcdc` (aside) |
| §3.2.2 Inactive Clause Coverage, Def 3.44, Criteria 3.18–3.19 (pp. 112–113) | ICC's four requirements; GICC and RICC; when ICC matters | `inactive-clause-coverage` |
| §3.2.3 Infeasibility and Subsumption (pp. 113–114, Fig. 3.1) | infeasible clause combinations from shared variables, short circuit; best-effort fallback; the subsumption graph | `logic-infeasibility`, `logic-subsumption` (`lg-subsumption`) |
| §3.2.4 Making a Clause Determine a Predicate (pp. 114–117) | p_c = p_{c=true} ⊕ p_{c=false}; worked examples; simplification; constant determination (p_c always true or never) | `finding-determination` (`lg-xor-determiner`), `constant-determination` |
| §3.2.5 Finding Satisfying Values (pp. 117–119) | turning TRs into concrete values; the "don't care" choices; worked example with relational clauses | `finding-satisfying-values` |
| §3.3 Structural Logic Coverage of Programs (pp. 120–127, Figs. 3.2–3.3, Tables 3.1–3.5) | decision points as predicates; reachability; internal variables; TriTyp: PC, CC, CACC; infeasible requirements in TriTyp | `logic-in-programs`, `internal-variables`, `tritype-walkthrough` (`lg-code-predicates`) |
| §3.3.1 Predicate Transformation Issues (pp. 127–129) | rewriting multi-clause predicates as nested ifs; duplicated code; branch coverage of the rewrite vs CACC on the original | `predicate-transformation` (`lg-transform`) |
| §3.3 practice (own) | extra program practice with a guard, an internal variable and coupled clauses | `thermostat-practice` (`lg-code-predicates`, `lg-predicate-lab`) |
| §3.4 Specification-Based Logic Coverage (pp. 131–134, Fig. 3.4, Table 3.6) | preconditions as predicates; cal(); conjunctions need n + 1 ACC tests; CC needs more than two tests when clauses share variables; incomplete preconditions | `logic-from-specifications` |
| §3.5 Logic Coverage of FSMs (pp. 134–138, Fig. 3.5, Table 3.7) | memory seat FSM; trigger ∧ guard; SCR before/after values; simultaneity; prefix/postfix/verification values; expected output = post- or pre-state; mapping problem | `logic-in-fsms` (`lg-fsm-guards`) |
| §3.6 DNF Criteria, definitions (pp. 138–140) | literal, term, DNF, implicant; book notation (adjacency, +, overbar); proper subterm, prime and redundant implicants, minimal DNF | `dnf-basics` (`lg-kmap`) |
| §3.6 Criterion 3.20 (pp. 139–140) | IC; negating a DNF; IC subsumes PC but not ACC | `implicant-coverage` (`lg-kmap`) |
| §3.6 Criterion 3.21 (pp. 140–142) | unique true points; UTPC; cost (up to exponential); UTPC does not subsume GACC (ac + bc̄ counterexample) | `unique-true-points` (`lg-kmap`, `lg-predicate-lab`) |
| §3.6 Criterion 3.22 (pp. 142–144) | near false points; CUTPNFP; ab + cd example (the book's 6 tests and a 5-test alternative); subsumes RACC; does not subsume UTPC | `near-false-points` (`lg-kmap`) |
| §3.6 Table 3.8 (pp. 142–143) | the nine DNF fault classes | `dnf-fault-classes` (`lg-fault-hunter`) |
| §3.6 Figure 3.6 (p. 143) | the fault detection hierarchy; UTPC detects TOF, CUTPNFP detects LOF and LRF; side conditions of the LIF/LRF arrows | `fault-detection-hierarchy` (`lg-fault-hierarchy`, `lg-fault-hunter`) |
| §3.6 Karnaugh Maps (pp. 144–146) | Gray-code layout, wrap-around, reading implicants; non-unique minimal DNF; reading UTPs and NFPs from the map | `karnaugh-maps` (`lg-kmap`) |
| Exercises (§§3.2–3.6) | replaced by original exercises, quizzes and predict blocks in every concept; no book exercise is reproduced | all |
| §3.7 Bibliographic Notes (pp. 147–149) | MCDC history (Chilenski and Miller); DNF criteria (Chen, Lau and Yu); fault hierarchy (Lau and Yu) | `mcdc`, `fault-detection-hierarchy` (book callout) |

## Criteria and definitions → concept ids

| Book item | Name (acronym) | Page | Concept id |
|---|---|---|---|
| Criterion 3.12 | Predicate Coverage (PC) | 106 | `predicate-coverage` |
| Criterion 3.13 | Clause Coverage (CC) | 106 | `clause-coverage` |
| Criterion 3.14 | Combinatorial Coverage (CoC) | 107 | `combinatorial-coverage` |
| Definition 3.42 | Determination | 108 | `determination` |
| Definition 3.43 | Active Clause Coverage (ACC) | 109 | `active-clause-coverage` |
| Criterion 3.15 | General Active Clause Coverage (GACC) | 109 | `gacc` |
| Criterion 3.16 | Correlated Active Clause Coverage (CACC) | 109 | `cacc` |
| Criterion 3.17 | Restricted Active Clause Coverage (RACC) | 110 | `racc` |
| Definition 3.44 | Inactive Clause Coverage (ICC) | 112 | `inactive-clause-coverage` |
| Criterion 3.18 | General Inactive Clause Coverage (GICC) | 112 | `inactive-clause-coverage` |
| Criterion 3.19 | Restricted Inactive Clause Coverage (RICC) | 112 | `inactive-clause-coverage` |
| Criterion 3.20 | Implicant Coverage (IC) | 139 | `implicant-coverage` |
| Criterion 3.21 | Unique True Point Coverage (UTPC) | 140 | `unique-true-points` |
| Criterion 3.22 | Corresponding Unique True Point and Near False Point Pair Coverage (CUTPNFP) | 142 | `near-false-points` |
| (Table 3.8) | ENF, TNF, TOF, LNF, LRF, LOF, LIF, ORF+, ORF* | 142–143 | `dnf-fault-classes` |
| (Fig. 3.1) | logic criteria subsumption | 114 | `logic-subsumption` |
| (Fig. 3.6) | fault detection hierarchy | 143 | `fault-detection-hierarchy` |

All criteria are also listed together in `logic-criteria-cheatsheet`.

## Notes: what is treated lightly, rebuilt or added

- **The thermostat example is original.** The 1st edition has no thermostat. `thermostat-practice` is my own practice method (`heaterOn`), labelled as an original example in the lesson.
- **TriTyp has been rebuilt.** `tritype-walkthrough` uses its own `triang()` listing, which has the book's ten decisions in the same order (book lines 42–76 map to P1–P10) and the same coded `triOut`. It uses early returns, and no book code is copied. The expected outputs in the tables were computed by running the widget's implementation. The book's tables are partly garbled in the text extraction, so they were not transcribed.
- **The FSM is the book's memory seat** (5 states, 24 transitions, per Table 3.7). The text only mentions the elevator from Chapter 2, so there is no other FSM example.
- **The cal() precondition has 11 clauses**, more than the lab's 6-clause limit. Its PC/CC/CACC tests are explained in prose, and a 4-clause slice is used in the lab.
- **Figure 3.6.** The text extraction garbles the figure; the printed page (p. 143) was checked by the reviewer. The site draws exactly the book's 11 arrows (after Lau and Yu): LIF→TOF, LIF→LRF, LRF→LNF, TOF→LNF, TOF→ORF+, LOF→LNF, LOF→ORF*, LNF→TNF, ORF*→TNF, TNF→ENF, ORF+→ENF, each re-checked by brute force. Eight hold for every predicate tried; the three out of LIF and LRF need side conditions (no term mentions every clause; insertions/replacements change f), shown with the exception b̄c̄ + ābc. The lesson also proves that CUTPNFP guarantees LRF detection (UTPC does not).
- **Predicate transformation.** The book's comparison table for the rewrites of (a ∧ b) ∨ c is garbled in the extraction. The `lg-transform` widget rebuilds both rewrites (simplified and fully expanded) and computes branch coverage against CACC itself.
- **MCDC** (`mcdc`): the ACC ambiguity, unique-cause ≈ RACC and masking ≈ CACC (with a lab comparing the two on one pair), and an "In practice today" note on DO-178C Level A and compiler MC/DC instrumentation. DO-178B/C details beyond that are not covered.
- **MUMCUT** is not named in the 1st edition. It is mentioned only as an aside beyond the book, in `near-false-points`.
- **UPIC** appears only in an exercise of the book (§3.6 exercise 6) and is never defined there, so it is not covered.
- **The bibliographic notes (§3.7)** are summarised only in `mcdc` and in the hierarchy's book callout.
- **Exercises.** None of the book's exercises is reproduced. All exercises, quizzes and predicts are original, and their answers were computed with the package's own engine (`js/widgets/logic/*.js`, tested by `js/widgets/logic/_tests.mjs`).
- **Best-effort fine print (Fig. 3.1).** `logic-subsumption` shows that on a ∨ b a GICC set can miss PC; the arrows GICC/RICC → PC hold only with the book's best-effort rule. The predicate lab prints a best-effort note when an ICC set is met without PC, and when RACC is infeasible but CACC is not.
- **Beyond the book ("In practice today" asides).** Branch-coverage tools and what they measure (`predicate-coverage`); JaCoCo's bytecode branches = the nested-if rewrite, with a fault example (`predicate-transformation`); DO-178C / compiler MC/DC (`mcdc`); static-analysis warnings for constant conditions (`constant-determination`); symbolic/concolic and search-based test generation for the internal variable problem (`internal-variables`); executable preconditions and property-based testing (`logic-from-specifications`); mutation tools as fault-class generators (`dnf-fault-classes`). Tool facts are stated without versions and were not checked online.
- **"Catch it" fault examples.** ACC vs PC/CC (`active-clause-coverage`), GICC vs CACC (`inactive-clause-coverage`), CACC vs bytecode branch coverage (`predicate-transformation`), UTPC vs IC (`unique-true-points`). No CACC-vs-RACC example: an exhaustive search over 3-clause predicates found no single-point fault that every RACC set catches but a smallest CACC set misses — their difference is about infeasibility, not detection.
