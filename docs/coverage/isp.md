# Coverage map — package `isp` (Chapter 4, Input Space Partitioning, book pp. 150–167)

Modules (main path): `isp-slicing` (order 20), `isp-modeling` (21), `isp-combining` (22).

## Book section → concept ids

| Book section | Pages | Concept ids |
|---|---|---|
| Ch. 4 intro: input domain, partitions, blocks, disjoint + complete, characteristics, file-order example | 150–152 | `input-domain`, `partitioning`, `characteristics-blocks` |
| §4.1 Input domain modeling (testable functions, parameters incl. state, IDM, combinations multiply) | 152–153 | `input-domain`, `characteristics-blocks`, `isp-combination-explosion` |
| §4.1.1 Interface-based IDM | 153–154 | `interface-based-idm` |
| §4.1.2 Functionality-based IDM | 154 | `functionality-based-idm` (widget `isp-idm-compare`) |
| §4.1.3 Identifying characteristics (pre/postconditions, relationships/aliasing, missing factors, spec vs code, findElement) | 154–155 | `identifying-characteristics`, `interface-based-idm`, `functionality-based-idm` |
| §4.1.4 Choosing blocks and values (strategies, special values, Tables 4.1–4.3, real vs int domain) | 156–157 | `choosing-blocks-values`, `boundary-values` |
| §4.1.4 Triangle geometric partition (Tables 4.4–4.6, boolean alternative) | 157–158 | `isp-triangle-example` |
| §4.1.5 Using more than one IDM | 158 | `multiple-idms` |
| §4.1.6 Checking the IDM | 158–159 | `checking-idm` |
| §4.2 Combination strategies criteria (intro) | 160 | `isp-combination-explosion` |
| §4.2 ACoC / ECC / PWC / TWC / BCC / MBCC | 160–163 | `all-combinations-coverage`, `each-choice-coverage`, `pair-wise-coverage`, `t-wise-coverage`, `base-choice-coverage`, `multiple-base-choice-coverage` |
| §4.2 Figure 4.2 subsumption | 163 | `isp-subsumption` |
| §4.3 Constraints among partitions (Table 4.7, two kinds, handling per criterion, sorting example) | 165–166 | `isp-constraints` |
| §4.4 Bibliographic notes (partition testing family, category partition, classification trees, AETG, IPO, orthogonal/covering arrays, variable strength, default testing, one invalid value per test) | 166–167 | asides in `characteristics-blocks`, `boundary-values`, `pair-wise-coverage`, `t-wise-coverage`, `base-choice-coverage`, `multiple-idms`, `checking-idm` (Chen et al.), `isp-workflow` |
| Capstone (whole chapter applied end to end) | — | `isp-workflow` |

## Book criteria → concept id

| Criterion | Acronym | Book | Concept id |
|---|---|---|---|
| All Combinations Coverage | ACoC | Criterion 4.23, p. 160 | `all-combinations-coverage` |
| Each Choice Coverage | ECC | Criterion 4.24, p. 160 | `each-choice-coverage` |
| Pair-Wise Coverage | PWC | Criterion 4.25, p. 161 | `pair-wise-coverage` |
| T-Wise Coverage | TWC | Criterion 4.26, p. 161 | `t-wise-coverage` |
| Base Choice Coverage | BCC | Criterion 4.27, p. 162 | `base-choice-coverage` |
| Multiple Base Choice Coverage | MBCC | Criterion 4.28, p. 162 | `multiple-base-choice-coverage` |

## Widgets

| Type | Teaches | Used in |
|---|---|---|
| `isp-partition-builder` | live gap/overlap check of a partition (numeric number line with int/real toggle, or a pool of candidate blocks over sample values) | `partitioning`, `choosing-blocks-values`, `isp-triangle-example`, `checking-idm` |
| `isp-combinator` | all six criteria on an editable IDM: generated tests, formula vs count, base choices, constraints (never/requires) with base-choice repair, pair-coverage heatmap, live "also satisfies" subsumption badges. Optional **build-it-yourself** view (`mode: 'build'`: the learner adds test rows; badges and heatmap judge the hand-made set against a `goal` such as "PWC in 6 tests"), **planted interaction fault** (`fault.when`: fails only when the listed blocks meet; "caught by" per criterion), and a numbered **challenge** strip | module 3 concepts; build view in `each-choice-coverage`, `pair-wise-coverage`, `base-choice-coverage`; planted faults in `isp-subsumption` |
| `isp-boundary-line` | off-by-one faults (operator / constant ±1) caught by chosen values | `input-domain` (cinema ages), `boundary-values` |
| `isp-idm-compare` | interface- vs functionality-based IDM on `indexOf` and `triangle`, planted bugs | `functionality-based-idm` |

## Notes on treatment

- **PWC/TWC lower bound.** The book states "(max Bᵢ)²" (and "(max Bᵢ)ᵗ"). That is exact only when the two (t) largest characteristics have equal size (true for TriTyp). The lessons and the widget give the tight bound (product of the two / t largest block counts) and explain the book's version; e.g. [A,B]×[1,2,3]×[x,y] needs only 6 pair-wise tests, not 9. The book's "PWC will need sixteen tests" for that example counts the 16 *pairs* (test requirements); the lesson says so.
- **MBCC base-test formation.** The book does not fix how multiple base choices are combined into M base tests; the widget uses M = max mᵢ base tests with the k-th base choice of each characteristic (cycling), which reproduces the book's TriTyp example (18 by formula, 16 distinct).
- **Pair-wise generation** in the widget is a deterministic greedy (AETG-style) algorithm, stated as non-minimal in the UI and lessons (it finds 16 for TriTyp, 6 for the abstract example, 10 where 9 is optimal for the shipping example).
- **Book exercises** were not reproduced; all exercises are original (some use the same skills, e.g. repairing a non-partition).
- **Table 4.7** is rebuilt with our own block labels; we avoid the book's overlap between "more than one, sorted" and "more than one, all identical" by labelling our block "several, sorted, not all equal", and we add an "empty" block so that list shape is complete (5 × 3 = 15 combinations, 4 infeasible pairs, 11 feasible).
- **Invalid-value IDMs (§4.1.5, p. 162, §4.4).** "One invalid value per test" is taught as a property of **base choice with a valid base**, not of each choice: ECC says nothing about how blocks combine and, on an all-invalid IDM, puts every invalid value into every test (shown in `multiple-idms` with a predict, a quiz and an exercise).
- **Fault detection, not only subsumption.** Two "Catch it" predicts (`pair-wise-coverage`: a two-ingredient fault ECC and BCC miss; `isp-subsumption`: a pair fault only PWC catches and a three-way fault around the base test only BCC catches) show what the incomparable branches buy. All claims are checked against the widget's generator in `js/widgets/isp/_tests.mjs`.
- **Test requirements per criterion** are tabulated in `isp-combination-explosion` (blocks, pairs, t-tuples, combinations, base test + variations), matching book exercise 4.2 #4.
- **In practice today** asides (tools named, no URLs): property-based testing (`partitioning`), mutation tools (`boundary-values`), pair-wise generators PICT/ACTS (`pair-wise-coverage`), parameterized tests (`isp-workflow`).
- **Bibliographic notes** (§4.4) are treated lightly, as asides; empirical studies cited there are not summarised.
