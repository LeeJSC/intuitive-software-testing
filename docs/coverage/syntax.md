# Coverage map: package `syntax` (Chapter 5, Syntax-Based Testing, book pp. 169–212; p. 168 is the tail of Ch. 4)

The path has five modules: `syntax-grammars` (order 50), `syntax-mutation-core` (51), `syntax-program-mutation` (52), `syntax-integration-oo` (53) and `syntax-spec-input` (54).
Chapter 8 §8.2 (building mutation tools) belongs to the `practice` package. This package links to it as `mutation-tool-building` and does not repeat it.

## Book section → concept ids

| Book section | Pages | Concept ids |
|---|---|---|
| Ch. 5 intro (the syntax is the model) | 170 | `syntax-based-testing` |
| §5.1 Syntax-based coverage criteria (valid vs invalid; strings as tests or as aids) | 170 | `syntax-based-testing`, `syntax-flavours-compared` |
| §5.1.1 Regular expressions, BNF, nonterminals/terminals/productions, derivations, generators vs recognizers | 170–172 | `grammar-derivations`, `regex-and-fsm-grammars` |
| §5.1.1 Criteria TSC, PDC, DC; the counts of the stream example; PDC subsumes TSC | 172–173 | `bnf-coverage` |
| §5.1.2 Mutation testing: ground string, operator, mutant, valid/invalid, operator choice, killing, equivalence | 173–175 | `mutation-intuition`, `ground-string`, `mutation-operator`, `mutant`, `killing-mutants`, `equivalent-mutants` |
| §5.1.2 Criteria MC, MOC, MPC; mutation score | 175 | `mutation-coverage-criteria`, `mutation-score` |
| §5.1.2 Summary table of the four flavours | 176 | `syntax-flavours-compared` |
| §5.2 / §5.2.1 BNF grammars for programming languages (compiler testing) | 176 | `program-mutation` (aside), `syntax-flavours-compared` |
| §5.2.2 Program-based mutation, Figure 5.1 (Min and six mutants), O(Refs·Vars) | 176–178 | `program-mutation`, `mutant`, `equivalent-mutants` |
| §5.2.2 RIP link, strong vs weak killing, Defs 5.48–5.50, Criteria 5.35–5.36, worked mutants of Min/isEven | 177–180 | `killing-mutants`, `weak-mutation` (links `rip-model`) |
| §5.2.2 “Testing Programs with Mutation”, Figure 5.2 (process), ineffective tests, threshold | 180–181 | `mutation-testing-process`, `mutation-score` |
| §5.2.2 “Designing Mutation Operators”, Def 5.51, selective mutation, sampling | 181–182 | `selective-mutation`, `mutation-operator` |
| §5.2.2 Operators 1–11 (ABS AOR ROR COR SOR LOR ASR UOI UOD SVR BSR) | 182–185 | `java-mutation-operators` |
| §5.2.2 “Subsumption of Other Test Criteria”, Figure 5.3 | 186–189 | `mutation-subsumes-others` |
| §5.3 intro: integration faults, mismatched assumptions | 191–192 | `integration-mutation` |
| §5.3.1 BNF integration testing (no known use) | 192 | `integration-mutation`, `syntax-flavours-compared` |
| §5.3.2 Interface operators IPVR, IUOI, IPEX, IMCD, IREM | 192–193 | `integration-mutation` |
| §5.3.2 OO features, Table 5.1 (access levels), inheritance, polymorphism, overloading, static | 193–195 | `oo-features-for-mutation` |
| §5.3.2 OO mutation operators 1–20 (AMC … DCD) | 195–197 | `oo-mutation-operators` |
| §5.4 Specification-based grammars; §5.4.1 BNF (algebraic specs) | 197–198 | `specification-mutation`, `syntax-flavours-compared` |
| §5.4.2 Specification-based mutation: SMV, Figures 5.4–5.5, model checker, decidable equivalence | 198–201 | `specification-mutation`, `equivalent-mutants` |
| §5.5.1 Input grammars: regex to FSM (Figs 5.6–5.7), the bank grammar, writing grammars early | 201–203 | `input-grammars`, `regex-and-fsm-grammars` |
| §5.5.1 XML example (Figures 5.8–5.9), PDC on the schema | 203–204 | `input-grammars` |
| §5.5.2 Mutation for input grammars: invalid inputs and security, the four operators, mutating during derivation, screening with a recognizer, subset languages | 204–207 | `invalid-input-generation`, `equivalent-mutants` |
| §5.5.2 XML example: facet mutants | 207–208 | `xml-schema-mutation` |
| §5.6 Bibliographic notes | 210–212 | `mutation-intuition` (premise, coupling effect, competent programmer), `selective-mutation`, `mutation-testing-process`, `xml-schema-mutation` (data-based mutation) |
| §8.2 Building mutation tools (practice package) | — | linked as `mutation-tool-building` from `mutation-testing-process`, `oo-mutation-operators` and `program-mutation` |

## Book criteria and definitions → concept id

| Book item | Acronym | Page | Concept id |
|---|---|---|---|
| Criterion 5.29 Terminal Symbol Coverage | TSC | 172 | `bnf-coverage` |
| Criterion 5.30 Production Coverage | PDC | 172 | `bnf-coverage` |
| Criterion 5.31 Derivation Coverage | DC | 172 | `bnf-coverage` |
| Criterion 5.32 Mutation Coverage | MC | 175 | `mutation-coverage-criteria` |
| Criterion 5.33 Mutation Operator Coverage | MOC | 175 | `mutation-coverage-criteria`, `invalid-input-generation` |
| Criterion 5.34 Mutation Production Coverage | MPC | 175 | `mutation-coverage-criteria`, `invalid-input-generation` |
| Criterion 5.35 Strong Mutation Coverage | SMC | 178 | `weak-mutation`, `mutation-coverage-criteria` |
| Criterion 5.36 Weak Mutation Coverage | WMC | 179 | `weak-mutation`, `mutation-coverage-criteria` |
| Definition 5.45 Ground string | — | 173 | `ground-string` |
| Definition 5.46 Mutation operator | — | 173 | `mutation-operator` |
| Definition 5.47 Mutant | — | 173 | `mutant` |
| Definition 5.48 Killing mutants | — | 177 | `killing-mutants` |
| Definition 5.49 Strongly killing mutants | — | 178 | `killing-mutants`, `weak-mutation` |
| Definition 5.50 Weakly killing mutants | — | 179 | `weak-mutation` |
| Definition 5.51 Effective mutation operators | — | 182 | `selective-mutation` |
| Mutation score | — | 175 | `mutation-score` |

## Widgets

| Type | Used in | What it teaches |
|---|---|---|
| `syn-mutation-lab` | `mutation-intuition`, `mutant`, `killing-mutants`, `weak-mutation`, `equivalent-mutants`, `mutation-score`, `program-mutation`, `selective-mutation`, `mutation-testing-process`, `mutation-subsumes-others` | It runs a real mini-Java engine. You can pick a method or write your own, choose operators and add tests. For each mutant it shows strong and weak kills, the RIP table with state snapshots, the score and equivalence marking. Per test it shows "new kills" in the book's process order (0 = ineffective) next to all kills. It also has an optional numbered challenge strip, a "search small inputs" helper, auto-marking of obvious +e/−0 equivalents, operator-name glosses and a legend, a stillborn list, and stacked table rows on phones. |
| `syn-bnf-deriver` | `grammar-derivations`, `bnf-coverage`, `regex-and-fsm-grammars`, `ground-string`, `mutation-coverage-criteria`, `input-grammars`, `invalid-input-generation` | It does a leftmost derivation by clicking, with random completion, an automatic PDC set, a TSC/PDC/DC/MOC/MPC panel, a recognizer, and mutated productions applied during a derivation. |
| `syn-operator-gallery` | `mutation-operator`, `java-mutation-operators`, `integration-mutation`, `oo-mutation-operators` | It is a catalogue of the program operators (generated live, matching the book's example counts), the interface operators, the 20 OO operators, the grammar operators and CR. |
| `syn-xml-mutator` | `input-grammars`, `xml-schema-mutation` | It covers the books schema: PDC messages, the book's 10 facet mutants (each with its invalid or boundary message, and the stillborn one), message mutation, and validation. |
| `syn-fsm-mutator` | `specification-mutation` | It shows the book's SMV machine. You click a constant to mutate it and get a breadth-first killing sequence. It also lists every mutant (exactly one is equivalent). |
| `gr-graph` (graphs package, reused) | `regex-and-fsm-grammars` | Our detailed bank FSM (after Fig. 5.7) with node and edge coverage: one stream covers all 12 edges, and the integer-digit self-loop forces a two-digit amount. |
| `syn-clause-mutants` | `mutation-subsumes-others` | It is our version of Figure 5.3: clause→true/false mutants, the truth-table rows that kill each one, and the resulting clause and GACC coverage. |

## Notes on treatment

- **Treated lightly, on purpose:**
  - §5.2.1 (compiler testing with BNF), §5.3.1 (no applications) and §5.4.1 (algebraic specifications). Each gets an aside or a row of the summary table, because the book itself only names them.
  - The bibliographic notes. Only the ideas that matter for learning are kept: the fundamental premise, the coupling effect, the competent programmer hypothesis, Budd's O(Refs·Vars), selective mutation and data-based mutation.
- **OO and interface operators are not executable.** The mini-Java engine handles a single method, so the integration and OO operators are taught with hand-written before/after examples in the gallery. The examples are ours, not the book's.
- **Outside the book:**
  - "In practice today" asides (tools named, no URLs): grammar-based fuzzing and property-based generators (`grammar-derivations`), PIT and Stryker reports (`mutation-score`), mutant schemata/switching, coverage-based test selection and CI on changed code (`mutation-testing-process`), JSON Schema/OpenAPI as today's XML Schema (`input-grammars`), grammar-based fuzzing with mutations (`invalid-input-generation`).
  - Two "Catch it" examples: TSC vs PDC on the clock grammar (`bnf-coverage`), and strong vs weak mutation masking with `zeroFix` (`mutation-subsumes-others`).
  - The aside in `oo-mutation-operators` maps the book's acronyms to muJava's. It is marked as our mapping.
  - The note on how our lab detects infinite loops (it follows the §8.2 practice).
- **Engine conventions:**
  - Java's `**` is kept from the book's Fortran heritage.
  - ABS skips literals.
  - BSR on a declaration or return gives `Bomb(); <stmt>`.
  - Our full operator set makes 46 compilable mutants of Min (Mothra made 44 for Fortran) and reports 3 stillborn ones. They are 2 SVR target replacements on line 3 (`a = a;`, `b = a;`) and 1 BSR bomb on line 3; all three leave `minVal` unassigned, which Java's definite-assignment rule rejects. SVR never proposes a right-hand side that is not yet definitely assigned (so `minVal = minVal;` is not even listed).
  - ABS and UOI wrap operands (variables, `a[i]`, `a.length`), not compound subexpressions; this matches the book's example counts.
  - The lab's "new kills" column follows the book's Figure 5.2 process: tests are run in order and a mutant that is already dead is not run again, so a test with 0 new kills is "ineffective". The cumulative "kills" column is shown next to it.
  - The lab's "search small inputs" helper and "auto-mark obvious equivalents" button give **evidence, not proof**: equivalence is undecidable for programs. Auto-marking covers only the syntactic patterns unary `+e` and `-0`.
- **All numbers in the lessons are computed by `js/widgets/syntax/_tests.mjs`.** This includes:
  - the grammar counts (the stream grammar has 13 terminals and 18 productions, and about 2.22·10⁹ strings from `action` alone; the clock grammar has 1440 strings);
  - the operator example counts;
  - the Figure 5.1 kill conditions;
  - the SMV transitions and killing sequence;
  - the XML facet mutants.
- **All exercises, programs (other than Min, Figure 5.1), grammars (other than stream and bank) and XML data are original.**
