# Coverage map — package `practice` (Chapters 6–9, book pp. 215–292)

Chapter 6 "Practical Considerations", Chapter 7 "Engineering Criteria for Technologies",
Chapter 8 "Building Testing Tools", Chapter 9 "Challenges in Testing Software".
The List of Criteria and the Bibliography at the end of `ch9.txt` are out of scope.

Modules (main path): `practice-integration` (order 60), `practice-regression` (61), `practice-oracles` (62),
`practice-oo` (63), `practice-oo-dataflow` (64), `practice-web` (65), `practice-gui-realtime` (66),
`practice-tools` (67), `practice-process` (68), `practice-challenges` (69). 48 concepts in total.

## Book section → concept ids

| Book section | Pages | Concept ids |
|---|---|---|
| §6.1 Regression testing (Goldilocks problem, automation, failing vs passing suites, coverage re-analysis) | 215–217 | `regression-testing`, `regression-suite-evolution` |
| §6.1 Regression test selection (traces, change impact, inclusive / precise / efficient / general) | 217 | `regression-test-selection` (widget `prc-regression-selector`) |
| §6.2 Integration and testing (integration testing, component interfaces) | 217–218 | `integration-testing` |
| §6.2.1 Stubs and drivers (stub return strategies, mocks, test harness) | 218 | `stubs-and-drivers` (widget `prc-stubs-drivers`) |
| §6.2.2 Class integration test order (CITO, cycles, stub cost) | 218–219 | `class-integration-test-order` (widget `prc-cito`) |
| §6.3 Test process intro (quality cannot be tested in; test actions / design / influence) | 219–220 | `test-process-lifecycle` |
| §6.3.1–6.3.4 Requirements, system design, intermediate design, detailed design (Tables 6.1–6.4) | 220–223 | `lifecycle-early-phases` |
| §6.3.5–6.3.8 Implementation, integration, deployment, operation and maintenance (Tables 6.5–6.8) | 223–225 | `lifecycle-late-phases` |
| §6.3.9 Summary (ethics, managing test artifacts, criteria-based source) | 225 | `test-artifact-management` |
| §6.4 Test plans (IEEE 829 definition; mission, strategic, tactical) | 225–226 | `test-plans` |
| §6.4 Sample system-test and tactical unit-test plan outlines | 226–230 | `test-plan-contents` |
| §6.5 Identifying correct outputs (oracle problem) | 230 | `test-oracles` (widget `prc-oracle-lab`) |
| §6.5.1 Direct verification of outputs | 230 | `oracle-direct-verification` |
| §6.5.2 Redundant computations (N-version, TCAS) | 231 | `oracle-redundant-computation` |
| §6.5.3 Consistency checks (internal and external, assertions) | 231–232 | `oracle-consistency-checks` |
| §6.5.4 Data redundancy (identities across runs) | 232–233 | `oracle-data-redundancy` |
| §6.6 Bibliographic notes (regression selection, CITO, oracle sources) | 233–234 | mentioned in `regression-test-selection`, `class-integration-test-order`, `oracle-redundant-computation` |
| §7.1 / §7.1.1 Unique issues with OO software (abstraction, extension vs refinement, subtype vs subclass, PCS, four class-testing levels) | 235–237 | `oo-testing-issues` |
| §7.1.2 Yo-yo graph | 237–240 | `yo-yo-graph` (widget `prc-yoyo`) |
| §7.1.2 Table 7.1 OO faults overview | 240 | `oo-fault-types` |
| §7.1.2 ITU (inconsistent type use, Stack/Vector) | 240–242 | `itu-fault` |
| §7.1.2 SDA, SDIH, SDI, IISD | 241–244 | `state-definition-faults` (widget `prc-yoyo`, presets `sda`, `sdih`; IISD shown in code with the breaking method) |
| §7.1.2 ACB1, ACB2, IC | 244–246 | `construction-faults` (widget `prc-yoyo`, preset `acb`) |
| §7.1.2 SVA | 246–247 | `state-visibility-anomaly` |
| §7.1.2 Testing inheritance, polymorphism and dynamic binding (type family, i-def / i-use) | 247–249 | `oo-coupling-dataflow` |
| §7.1.2 Analyzing polymorphic paths (coupling sequences and sets, indirect-def / transmission / indirect-use sub-paths, transmission sets, Table 7.4 coupling paths, binding triples Table 7.5) | 249–254 | `coupling-sequences` (worked example: numbered Java code, coupling path traced for types B and A, predicted for C, exercise for a new class; widget `prc-coupling`) |
| §7.1.2 OO testing criteria (Defs 7.52–7.56) | 254–256 | `oo-coupling-criteria` (widget `prc-coupling`: book preset for ACS/APC, `defuse` preset with two coupling variables and two last-defs where ACDU/APCDU differ; two Catch-it examples) |
| §7.2 Web applications and web services (issues, deployment, stateless HTTP) | 256–257 | `web-testing` |
| §7.2.1 Static hypertext web sites (graph of pages, edge coverage) | 257 | `web-testing` (shared widget `gr-graph`, EC) |
| §7.2.2 Dynamic web apps, client side (action sequences, user session data, bypass testing) | 257–258 | `web-client-side-testing` (widget `prc-bypass`) |
| §7.2.2 Dynamic web apps, server side (connection types, operational transitions, atomic sections) | 258–259 | `web-server-side-testing` (atomic-section page P1–P5 with its graph in `gr-graph`, edge-coverage exercise) |
| §7.2.3 Web services (XML, SOAP, WSDL, UDDI, message grammars) | 260 | `web-services-testing` |
| §7.3 / §7.3.1 GUIs (functional kinds, FSM, VFSM, CIS, novice GA, event-flow graphs) | 260–262 | `gui-testing` (shared widget `gr-graph`, EPC) |
| §7.4 Real-time and embedded software (deadlines, periodic/aperiodic/sporadic, offset, WCET, response time) | 262–263 | `real-time-testing` (widget `prc-realtime`) |
| §7.4 Issues with testing real-time systems (probe effect, reproducibility, controllability) | 263 | `real-time-test-issues` |
| §7.4 Timeliness faults and testing for timeliness (model approaches, 8 timeliness mutation operators) | 263–265 | `timeliness-testing` |
| §7.5 Bibliographic notes (origins: class-testing levels, yo-yo graph and OO fault catalogue, VeriWeb action sequences, user session data, bypass testing, GUI and real-time work) | 265–267 | attributions mentioned in `oo-testing-issues`, `yo-yo-graph`, `web-client-side-testing`, `gui-testing`, `timeliness-testing`; the reading list itself is not reproduced |
| §8 intro, §8.1, §8.1.1 Instrumentation; node and edge coverage | 268–271 | `instrumentation` (widget `prc-instrumenter`) |
| §8.1.2 Data flow coverage instrumentation | 271–272 | `dataflow-instrumentation` |
| §8.1.3 Logic coverage (CACC) instrumentation | 272–273 | `logic-instrumentation` |
| §8.2 Building mutation tools (language-system tasks, kills, infinite loops) | 272–274 | `mutation-tool-building` (widget `prc-schemata`) |
| §8.2.1 Interpretation, §8.2.2 Separate compilation | 274–275 | `mutation-tool-building` |
| §8.2.3 Schema-based approach (MSG) | 275–276 | `mutant-schemata` (widget `prc-schemata`) |
| §8.2.4 Java reflection, §8.2.5 Modern mutation system (muJava, OpenJava) | 276–277 | `reflection-mutation` |
| §8.3 Bibliographic notes (do fewer, smarter, faster) | 277–279 | `mutation-cost-reduction` |
| §9 intro, §9.1 Emergent properties: safety and security | 280–283 | `emergent-properties` |
| §9.1 Assumptions (Ariane, phone DOS, web service reuse), §9.1.1 Classes of test cases | 282–284 | `safety-security-test-strategies` (widget `prc-bypass`) |
| §9.2 Software testability (RIP sensitivity, four uses) | 284–285 | `testability` (widget `prc-testability`) |
| §9.2.1 Testability for common technologies (OO, web) | 285–286 | `testability-technologies` |
| §9.3 Test criteria and the future of testing (economics, four structures) | 286–288 | `future-of-testing` |
| §9.3.1 Going forward with testing research (criteria engineering, comparisons, automation, test data generation) | 288–290 | `future-of-testing`, `automatic-test-data-generation` |
| §9.4 Bibliographic notes (Butler and Finelli, Leveson; Voas sensitivity model; inadequacy of subsumption; grammar- and UML-based generation) | 290–292 | `emergent-properties`, `testability`, `future-of-testing`, `automatic-test-data-generation` |

## Book criteria → concept id

Chapters 6, 8 and 9 define no numbered coverage criteria. Chapter 7 defines the four OO coupling criteria:

| Criterion | Acronym | Book | Concept id |
|---|---|---|---|
| Satisfying set (supporting definition) | — | Definition 7.52, p. 255 | `oo-coupling-criteria` |
| All-Coupling-Sequences | ACS | Criterion 7.53, p. 255 | `oo-coupling-criteria` |
| All-Poly-Classes | APC | Criterion 7.54, p. 255 | `oo-coupling-criteria` |
| All-Coupling-Defs-Uses | ACDU | Criterion 7.55, p. 256 | `oo-coupling-criteria` |
| All-Poly-Coupling-Defs-and-Uses | APCDU | Criterion 7.56, p. 256 | `oo-coupling-criteria` |

Chapters 7 and 8 also apply earlier criteria (edge coverage to web graphs and GUI event-flow graphs,
CACC in instrumentation, all-uses in data flow instrumentation, mutation operators for timeliness);
those link to the owning packages' anchors (`edge-coverage`, `cacc`, `all-uses-coverage`,
`mutation-operator`, `java-mutation-operators`, …).

## Widgets

| Type | Teaches | Used in |
|---|---|---|
| `prc-regression-selector` | choose changes, compare selection strategies (all / safe / random / minimal) by inclusiveness, precision and cost | `regression-testing`, `regression-test-selection` |
| `prc-stubs-drivers` | step through top-down vs bottom-up integration, counting stubs and drivers | `stubs-and-drivers` |
| `prc-cito` | break dependency edges to make the class graph acyclic; cheapest breaks and resulting order | `class-integration-test-order` |
| `prc-oracle-lab` | four oracle families against buggy sort / sqrt / sine implementations | all five oracle concepts |
| `prc-yoyo` | trace a call through the yo-yo graph for each actual type; presets `acb` (constructor of the chosen actual type), `sda`, `sdih` | `yo-yo-graph`, `construction-faults`, `state-definition-faults` |
| `prc-coupling` | binding triples per test (actual type + branch); per-(type, variable, last def, first use) rows; ACS / APC / ACDU / APCDU verdicts with a minimum-tests goal | `coupling-sequences`, `oo-coupling-criteria` |
| `prc-bypass` | browser-validated form vs bypass tests sent straight to the server | `web-client-side-testing`, `safety-security-test-strategies` |
| `prc-realtime` | fixed-priority schedule timeline, response-time analysis, timeliness mutations (exec, interarrival, offset, probe) | the three real-time concepts |
| `prc-instrumenter` | run instrumented programs: node/edge probes, defCover/useCover, CACC marks | the three instrumentation concepts |
| `prc-schemata` | metamutant with AOR mutants selected at run time; cost of interpretation vs compilation vs schemata | `mutation-tool-building`, `mutant-schemata` |
| `prc-testability` | Monte-Carlo estimate of reach × infect × propagate per location; output design and input profile | `testability` |
| `gr-graph` (graphs package) | static site graph with edge coverage; atomic-section graph with edge coverage; GUI event-flow graph with edge-pair coverage | `web-testing`, `web-server-side-testing`, `gui-testing` |

## Notes on depth and accuracy (review-fix round)

- The book states no subsumption relation among ACS, APC, ACDU and APCDU. The lesson presents APCDU ⊇ ACDU, and APCDU ⊇ APC only when every feasible class has a non-empty coupling set (a feasible class that couples nothing is required by APC but not by APCDU); the widget logic follows that reading.
- ACDU is taught as "every last def of every coupling variable reaches its first use, for the declared type's binding" (no type substitution), following the book's prose before Def. 7.55.
- The V-model pairing in `lifecycle-late-phases` follows ch. 1 and foundations `testing-levels`: requirements ↔ acceptance, architectural design ↔ system, subsystem design ↔ integration, detailed design ↔ module, implementation ↔ unit.
- "In practice today" asides (tools named only) are additions beyond the 2008 book: mocking frameworks, CI test selection, property-based and metamorphic testing, static rules for ACB, inheritance-aware test patterns, REST/OpenAPI, scripted GUI tools, JaCoCo, Stryker/PIT, ISO/IEC/IEEE 29119, fuzzing/EvoSuite/KLEE.
- Several modern-tool statements come from general knowledge, not from the book.

## Light treatment (by design)

- Model-based timeliness testing (timed automata, Petri nets) is research-only in the book; summarised in `timeliness-testing`, the hands-on part is mutation-based.
- GUI test generation by genetic algorithms and VFSM details are summarised in `gui-testing` rather than given a widget.
- Web services are covered at the level the book gives (one page): message grammars and links to syntax-based testing.
- Bibliographic notes (§6.6, §7.5, §8.3, §9.4) are summarised as asides; §8.3's cost-reduction themes have their own concept, `mutation-cost-reduction`.
- The sample test plan outlines (§6.4) are consolidated into one table, not reproduced section by section.
