// Practice package: Chapters 6–9 of Ammann & Offutt (practical considerations, engineering
// criteria for technologies, building testing tools, challenges). Original writing; the
// book-section map is in docs/coverage/practice.md.

// ---- tiny block helpers (keep the content readable) ----
const L = (id, text) => `<a data-c="${id}">${text}</a>`;
const p = (html) => ({ t: 'p', html });
const hd = (text) => ({ t: 'h', text });
const list = (items, ordered = false) => ({ t: 'list', items, ordered });
const co = (kind, html, title) => (title ? { t: 'callout', kind, title, html } : { t: 'callout', kind, html });
const def = (term, html) => ({ t: 'definition', term, html });
const code = (lang, src, caption, highlight) => ({ t: 'code', lang, src, ...(caption ? { caption } : {}), ...(highlight ? { highlight } : {}) });
const table = (head, rows, caption) => (caption ? { t: 'table', head, rows, caption } : { t: 'table', head, rows });
const cmp = (...items) => ({ t: 'compare', items: items.map(([title, html]) => ({ title, html })) });
const steps = (title, items) => ({ t: 'steps', title, items: items.map(([t, html]) => ({ title: t, html })) });
const predict = (q, reveal) => ({ t: 'predict', q, reveal });
// whyNot (SPEC v1.1 §1): one sentence per choice explaining why it is wrong ('' for correct choices).
// Quizzes written without it get theirs from WHY_NOT at the end of this file (keyed by concept id, in quiz order).
const quiz = (q, choices, answer, why, whyNot) => ({ t: 'quiz', q, choices, answer, why, ...(whyNot ? { whyNot } : {}) });
// "In practice today" aside (SPEC v1.1 §2): tools named only, no URLs, at most one per lesson.
const today = (html) => ({ t: 'callout', kind: 'aside', title: 'In practice today', html });
const ex = (prompt, solution, hint) => (hint ? { t: 'exercise', prompt, hint, solution } : { t: 'exercise', prompt, solution });
const w = (type, config = {}, caption) => (caption ? { t: 'widget', type, config, caption } : { t: 'widget', type, config });

const modules = [
  {
    id: 'practice-integration',
    title: 'Putting Pieces Together: Integration',
    part: 'path',
    order: 60,
    blurb: 'Test components before the whole system exists: write stubs and drivers, decide what integration testing is really for, and pick a class integration order that needs the fewest stubs.',
    concepts: ['integration-testing', 'stubs-and-drivers', 'class-integration-test-order'],
  },
  {
    id: 'practice-regression',
    title: 'Change Without Fear: Regression Testing',
    part: 'path',
    order: 61,
    blurb: 'Re-test software after every change: what belongs in a regression suite, how to rerun only the tests that matter (safely), and how to keep the suite healthy as the software evolves.',
    concepts: ['regression-testing', 'regression-test-selection', 'regression-suite-evolution'],
  },
  {
    id: 'practice-oracles',
    title: 'Is That the Right Answer? Test Oracles',
    part: 'path',
    order: 62,
    blurb: 'Every criterion eventually needs a verdict. Learn four ways to decide whether an output is correct when nobody hands you the expected value: direct verification, redundant computation, consistency checks and data redundancy.',
    concepts: ['test-oracles', 'oracle-direct-verification', 'oracle-redundant-computation', 'oracle-consistency-checks', 'oracle-data-redundancy'],
  },
  {
    id: 'practice-oo',
    title: 'Objects, Inheritance and the Yo-Yo',
    part: 'path',
    order: 63,
    blurb: 'See why inheritance, polymorphism and dynamic binding create faults that unit tests miss, trace execution with the yo-yo graph, and recognise the nine inheritance fault and anomaly types.',
    concepts: ['oo-testing-issues', 'yo-yo-graph', 'oo-fault-types', 'itu-fault', 'state-definition-faults', 'construction-faults', 'state-visibility-anomaly'],
  },
  {
    id: 'practice-oo-dataflow',
    title: 'Data Flow Through Polymorphic Calls',
    part: 'path',
    order: 64,
    blurb: 'Extend coupling data flow to objects: indirect definitions and uses, coupling sequences, binding triples, and the four OO coupling criteria (ACS, APC, ACDU, APCDU).',
    concepts: ['oo-coupling-dataflow', 'coupling-sequences', 'oo-coupling-criteria'],
  },
  {
    id: 'practice-web',
    title: 'Testing Web Applications and Web Services',
    part: 'path',
    order: 65,
    blurb: 'Model static sites as graphs, find inputs for dynamic web apps (user-session data, bypass testing), understand the strange control flow of the web, and test services through their XML messages.',
    concepts: ['web-testing', 'web-client-side-testing', 'web-server-side-testing', 'web-services-testing'],
  },
  {
    id: 'practice-gui-realtime',
    title: 'GUIs, Real-Time and Embedded Software',
    part: 'path',
    order: 66,
    blurb: 'Turn GUIs into event graphs you can cover, and test real-time software for timeliness: deadlines, the probe effect, reproducibility, and mutants that perturb time itself.',
    concepts: ['gui-testing', 'real-time-testing', 'real-time-test-issues', 'timeliness-testing'],
  },
  {
    id: 'practice-tools',
    title: 'Building Testing Tools',
    part: 'path',
    order: 67,
    blurb: 'Look inside coverage and mutation tools: insert probes for node, edge, data flow and logic coverage, and compare the interpretation, separate-compilation, schema and reflection architectures for mutation.',
    concepts: ['instrumentation', 'dataflow-instrumentation', 'logic-instrumentation', 'mutation-tool-building', 'mutant-schemata', 'reflection-mutation', 'mutation-cost-reduction'],
  },
  {
    id: 'practice-process',
    title: 'Testing Across the Lifecycle and Test Plans',
    part: 'path',
    order: 68,
    blurb: 'Start testing on day one: what testers do in every development phase, how to manage test artifacts, and what goes into mission, strategic and tactical test plans.',
    concepts: ['test-process-lifecycle', 'lifecycle-early-phases', 'lifecycle-late-phases', 'test-artifact-management', 'test-plans', 'test-plan-contents'],
  },
  {
    id: 'practice-challenges',
    title: 'Challenges and the Road Ahead',
    part: 'path',
    order: 69,
    blurb: 'Test for emergent properties such as safety and security, measure testability with the RIP model, and see where testing research and practice are heading.',
    concepts: ['emergent-properties', 'safety-security-test-strategies', 'testability', 'testability-technologies', 'future-of-testing', 'automatic-test-data-generation'],
  },
];

const concepts = [];

// =====================================================================================
// Module: practice-integration
// =====================================================================================
concepts.push(
  {
    id: 'integration-testing',
    title: 'Integration Testing',
    module: 'practice-integration',
    kind: 'lesson',
    hook: 'Two parts that each work perfectly can still fail together. Integration testing hunts for faults in the seams: interfaces, assumptions, data passed across.',
    aliases: ['integration test', 'component integration', 'software component'],
    prereqs: ['testing-levels'],
    related: ['stubs-and-drivers', 'class-integration-test-order', 'coupling-du-pairs', 'integration-mutation', 'top-down-bottom-up'],
    bookRef: '§6.2, pp. 217–218',
    takeaways: [
      'Integration testing targets <b>incompatibilities and interfaces</b> between components that already work on their own.',
      'Testing an already-integrated component is <i>not</i> integration testing: the target is the seam, not the whole.',
      'A <b>component</b> is anything testable on its own: method, class, module, package, even a code fragment.',
      'Integration usually happens on an <b>incomplete</b> system, so scaffolding (stubs, drivers) is needed.',
    ],
    peek: [
      p('Integration testing checks that independently working components <b>work together</b>: the interfaces between them, the data they pass, the assumptions one makes about the other. It is usually done piece by piece on an incomplete system, so it needs ' + L('stubs-and-drivers', 'stubs and drivers') + '.'),
    ],
    body: [
      co('analogy', 'Two contractors build half a bridge each. Both halves pass inspection. They meet in the middle and are 40&nbsp;cm apart vertically: one used metres above sea level, the other above the river bed. Nothing was wrong with either half; the fault lives in the <i>agreement</i> between them.', 'The bridge that does not meet'),
      p('Software has the same problem. A method that returns a price in cents and a caller that expects euros will both pass their unit tests. The failure appears only when they are connected. That seam is what integration testing is for.'),
      predict('A <code>Thermostat</code> class passes all its unit tests and a <code>Heater</code> class passes all of its. <code>Thermostat</code> calls <code>heater.setPower(p)</code> with <code>p</code> in 0..100 (a percentage); <code>Heater.setPower</code> expects watts, 0..2000. Which kind of testing can find this, and why can neither unit test?', 'Only a test that runs <i>both</i> components together, with the real call between them, can see the mismatch. Each unit test checks its component against <i>its own</i> idea of the interface, and those two ideas disagree. This is a classic interface fault, found by integration testing (or by a review of the interface).'),
      def('Integration testing', 'Testing for <b>incompatibilities and interface faults</b> between components that work correctly on their own: the testing needed to combine subcomponents into a bigger working component. It is not the same as testing a component that has already been integrated.'),
      def('Component (in this sense)', 'Any piece of a program that can be tested independently of the complete system: a method, class, module, package or even a code fragment.'),
      co('book', 'The book places integration testing on the ' + L('testing-levels', 'V-model') + ' between module and system testing, and treats it as the level where the coupling ideas pay off: ' + L('coupling-du-pairs', 'coupling du-pairs') + ' (graph criteria across call sites) and ' + L('integration-mutation', 'integration mutation') + ' (mutating parameters and calls) are both integration-level criteria.'),
      hd('What makes it practical'),
      list([
        'It is usually done on an <b>incomplete</b> system: maybe only two of many components, or the system is being assembled piece by piece.',
        'Missing pieces are replaced by scaffolding: ' + L('stubs-and-drivers', 'stubs (for callees) and drivers (for callers)') + '.',
        'The order in which pieces are added matters, because it decides how much scaffolding you must write: see ' + L('class-integration-test-order', 'the CITO problem') + ' and ' + L('top-down-bottom-up', 'top-down vs bottom-up') + '.',
        'Object-oriented software shifts complexity from algorithms inside methods to the <i>connections</i> between classes, so integration matters even more there (' + L('oo-testing-issues', 'OO testing issues') + ').',
      ]),
      co('pitfall', 'Running the whole system end to end is <i>system</i> testing. It exercises interfaces only incidentally and makes failures hard to localise. Integration tests aim at specific interfaces, one connection at a time.'),
      quiz('Which of these is an integration fault?', [
        'A sort routine that loses duplicates',
        'A caller passes a date as dd/mm/yyyy to a method that parses mm/dd/yyyy',
        'A loop that runs one time too many inside one method',
        'A user interface that is hard to learn',
      ], 1, 'The date-format mismatch lives in the agreement between caller and callee; each side may be right by its own spec. The others are faults (or usability issues) inside a single component.'),
      ex('<code>Checkout.total(items, region)</code> calls <code>TaxService.rate(region)</code> and multiplies. List three assumptions the two sides must share, and one integration test for each.', 'For example: (1) <b>units</b>: is the rate 0.20 or 20? Test: region "EU" with one item of 10.00 must total 12.00, not 210.00. (2) <b>unknown regions</b>: does rate() return 0, throw, or return null? Test: an unsupported region, checking that total() reacts as specified rather than crashing on null. (3) <b>region codes</b>: "EU" vs "eu" vs "EUR". Test: the codes Checkout actually sends must be the ones TaxService recognises. Each test runs the real pair, aimed at one seam.', 'Think about units, unexpected values and naming: what could each side take for granted?'),
    ],
  },
  {
    id: 'stubs-and-drivers',
    title: 'Stubs, Mocks and Drivers',
    module: 'practice-integration',
    kind: 'lesson',
    hook: 'Testing a piece before its neighbours exist? A stub fakes the parts it calls; a driver fakes the part that calls it. Together they are test scaffolding.',
    aliases: ['test stub', 'test driver', 'mock object', 'scaffolding'],
    prereqs: ['integration-testing'],
    related: ['class-integration-test-order', 'top-down-bottom-up', 'junit-basics', 'test-case-anatomy'],
    bookRef: '§6.2.1, p. 218',
    takeaways: [
      'A <b>stub</b> replaces a <i>called</i> component; a <b>driver</b> replaces the <i>calling</i> component.',
      'Stub returns range from constants to random values, table lookups, user-typed values, or objects collected from the program.',
      'A <b>mock</b> is a stub that also <b>verifies</b> that the class under test made the right calls.',
      'Top-down integration needs stubs; bottom-up integration needs drivers.',
    ],
    peek: [
      p('<b>Stub</b> = a fake <i>callee</i>: it stands in for a component the unit under test calls, returning canned values. <b>Mock</b> = a stub that also checks it was called correctly. <b>Driver</b> = a fake <i>caller</i>: it sets up inputs, calls the unit and checks results (the simplest one is a <code>main()</code> or a JUnit test).'),
    ],
    body: [
      co('analogy', 'A film crew shoots an actor’s close-up before the co-star is cast. A script supervisor reads the co-star’s lines off-camera (a <b>stub</b>: something that answers so the scene can run). The director says "action" and decides when to stop (a <b>driver</b>: something that starts the scene and judges it).'),
      w('prc-stubs-drivers', { strategy: 'top-down' }, 'Step through top-down, then bottom-up integration of a small call hierarchy.'),
      predict('In the widget, why does top-down integration of this hierarchy need 5 stubs and 0 drivers, while bottom-up needs 0 stubs and 5 drivers?', 'Top-down starts with the real <code>Main</code>, which calls things that do not exist yet: every component below it must first appear as a stub. Bottom-up starts with the leaves, which call nothing, but nothing real calls them yet: every non-root component needs a driver until its real caller arrives. Each of the 5 non-root components needs exactly one kind of scaffolding.'),
      def('Test stub', 'A skeletal or special-purpose implementation of a component, used to develop or test a component that <b>calls</b> it or otherwise depends on it. It replaces a called component.'),
      def('Mock', 'A special-purpose replacement class that adds <b>behaviour verification</b>: it checks that the class under test made the correct calls to it (right methods, right arguments, right order).'),
      def('Test driver', 'A component or test tool that replaces the component that <b>controls and/or calls</b> the software under test.'),
      hd('What should a stub return?'),
      p('The stub’s answers are rarely what the real component would return (otherwise you would not need a stub), but they may have to satisfy constraints, for example "a valid customer id". Options, from simplest to smartest:'),
      list([
        'a <b>constant</b> for every call;',
        '<b>random</b> values (of the right type and range);',
        'values from a <b>lookup table</b> keyed by the arguments;',
        'values <b>typed by the tester</b> while the test runs;',
        'objects of the right type <b>collected from earlier executions</b> and offered as defaults (some tools do this automatically).',
      ]),
      code('java', `// A stub: canned answers so Checkout can be tested before TaxService exists
class TaxServiceStub implements TaxService {
  public double rate(String region) { return region.equals("EU") ? 0.20 : 0.0; }  // table lookup
}

// A mock: also checks HOW it was used
class AuditLogMock implements AuditLog {
  int calls = 0; String lastEvent;
  public void record(String event) { calls++; lastEvent = event; }
  void verify() { assert calls == 1 && lastEvent.startsWith("ORDER"); }
}

// A driver: the simplest is a main() (or a JUnit test) that creates objects and exercises them
public static void main(String[] args) {
  Checkout c = new Checkout(new TaxServiceStub(), new AuditLogMock());
  System.out.println(c.total(List.of(new Item("book", 10.0)), "EU"));   // expect 12.0
}`, 'Stub, mock and driver for a Checkout class.'),
      co('key', 'Drivers can hard-code test values or read them from a file or the tester; techniques from earlier chapters fit naturally inside a driver, e.g. sequences of calls that respect ' + L('sequencing-constraints', 'sequencing constraints') + ' or follow an ' + L('fsm-testing', 'FSM') + '. Tools have generated both stubs and drivers since the 1980s, and frameworks built on ' + L('junit-basics', 'JUnit') + ' made mocks mainstream.'),
      co('pitfall', 'Stubs are code, so they can be wrong, and writing them is a major cost of integration testing. A stub that returns values the real component never would can make tests pass that will fail after integration. That cost is why the ' + L('class-integration-test-order', 'integration order') + ' is chosen to minimise stubs.'),
      quiz('You are unit testing <code>ReportBuilder</code>, which calls <code>Database.query()</code>. The database is not available. You also need something that calls <code>ReportBuilder.build()</code> with test inputs and checks the output. What do you write?', [
        'A driver for Database and a stub for the test harness',
        'A stub (or mock) for Database and a driver that calls build()',
        'Two drivers',
        'Two stubs',
      ], 1, 'Database is <i>called</i> by the unit, so it is replaced by a stub (a mock if you also want to check the queries). The thing that <i>calls</i> the unit is a driver.'),
      today('Hand-written stubs and mocks like the ones above are now mostly generated by mocking frameworks: Mockito for Java, unittest.mock for Python, Jest and Sinon for JavaScript, Moq for .NET. A one-line <code>when(tax.rate("EU")).thenReturn(0.20)</code> is a table-lookup stub, and <code>verify(audit).record(...)</code> is the mock’s behaviour check. The book’s warning still applies: a stub that returns values the real component never would makes tests pass that integration will fail.'),
      ex('A small system: <code>App</code> calls <code>Auth</code> and <code>Store</code>; <code>Auth</code> calls <code>Db</code>; <code>Store</code> calls <code>Db</code> and <code>Cache</code>. How many stubs does top-down integration need, and how many drivers does bottom-up need? Why is Db counted once?', 'Top-down: 4 stubs (Auth, Store, Db, Cache) and 0 drivers. Bottom-up: 0 stubs and 4 drivers (Db, Auth, Cache, Store). Every non-root component needs exactly one piece of scaffolding. Db is called by two components, but one Db stub serves both callers, and it is thrown away as soon as the real Db is integrated.', 'Each component other than the root needs one stub (top-down) or one driver (bottom-up).'),
    ],
  },
  {
    id: 'class-integration-test-order',
    title: 'Class Integration Test Order (CITO)',
    module: 'practice-integration',
    kind: 'lesson',
    hook: "Which class integration order needs the fewest stubs? Without cycles, a topological sort; with cycles, you must choose which dependencies to break.",
    aliases: ['CITO', 'integration order', 'class integration order', 'break the cycle'],
    prereqs: ['stubs-and-drivers', 'directed-graphs'],
    related: ['integration-testing', 'graph-paths-and-cycles', 'lifecycle-early-phases', 'oo-testing-issues'],
    bookRef: '§6.2.2, pp. 218–219; bib. notes p. 233',
    takeaways: [
      'Classes depend on each other by <b>use</b>, <b>inheritance</b> and <b>aggregation</b>; if A depends on B, test B first so A can use the real B.',
      'Without cycles the order is a <b>topological sort</b> of the dependency graph.',
      'Every cycle must lose at least one edge (test one class with a <b>stub</b> for a class it depends on); one stub can break several cycles, so choose the breaks that cost least.',
      'Stubs are not equally hard: a stub for a parent class (inheritance) is usually much costlier than one for a used class.',
    ],
    peek: [
      p('CITO: order class integration so that as few (or as cheap) stubs as possible are needed. Draw "A depends on B" as an edge A&nbsp;→&nbsp;B. If the graph is acyclic, integrate in reverse topological order (dependencies first). Each cycle forces you to break one edge, i.e. test one class with a stub.'),
      w('prc-cito', {}),
    ],
    body: [
      p('If class <code>A</code> calls methods of <code>B</code>, and <code>B</code> is already tested, you can test <code>A</code> with the <i>real</i> <code>B</code>. If <code>B</code> is not ready, you must write a ' + L('stubs-and-drivers', 'stub') + ' for it. So the order in which classes are integrated decides how much scaffolding you write.'),
      co('intuition', 'Getting dressed is a dependency graph: socks before shoes, shirt before jacket. Any order that respects the arrows works (a topological sort). Now imagine "the jacket must go on before the shirt, and the shirt before the jacket": a cycle. You can only proceed by cheating once, e.g. holding a stand-in jacket in place. In testing, that stand-in is a stub.'),
      w('prc-cito', {}, 'Arrows X → Y mean X depends on Y. Red arrows lie on cycles. Click arrows to break them.'),
      predict('In the widget, the cluster D→E→F→G→D also contains the 2-cycle E⇄F. What is the fewest number of edges you can break to remove both cycles from that cluster, and which?', 'One: break <b>E→F</b>. Both cycles use that edge (D→E→<b>F</b>→G→D and E⇄F), so a single stub for F, used while testing E, removes both. Together with one break in {A,B,C} the whole graph needs just 2 stubs. "Cheapest stubs" agrees: weighted cost 2.'),
      def('Class integration test order (CITO) problem', 'Choose an order in which to integrate and test classes that <b>minimises the stubbing</b> required (stub creation is considered a major cost of integration testing). Classes are nodes of a dependency graph; an edge A→B means A uses, inherits from, or aggregates B.'),
      steps('Solving CITO', [
        ['1. Build the dependency graph', 'One node per class; an edge for every use, inheritance or aggregation relationship.'],
        ['2. No cycles? Sort.', 'Test classes that depend on nothing first, then classes that depend only on tested ones: a ' + L('directed-graphs', 'topological sort') + ' (Kung et al. showed this is exactly the acyclic case).'],
        ['3. Cycles? Find them.', 'Compute strongly connected components (SCCs). Every SCC with more than one class contains at least one cycle.'],
        ['4. Break cycles', 'Remove dependency edges inside SCCs until none remain. Each removed edge A→B means "test A with a stub of B". Kung et al. broke ties randomly; later work chooses the breaks with the lowest total stub cost.'],
        ['5. Sort the rest', 'The remaining graph is acyclic: topological sort gives the integration order.'],
      ]),
      co('book', 'The book’s example is a three-class cycle: A uses B, B uses C, and C aggregates an A. Breaking any one edge suffices, and the question is which stub is cheapest. Design textbooks advise against cycles, but classes and relationships get added during design for performance or maintainability, so real class diagrams usually contain cycles by the time code exists.'),
      hd('Not all stubs cost the same'),
      list([
        'Early research counted stubs, assuming all are equally hard (Kung et al.; others).',
        'Briand et al. pointed out that stub cost varies and used a genetic algorithm to search for cheap orders; Malloy et al. first modelled stub complexity.',
        'A stub for a <b>parent</b> class is especially costly: you end up stubbing most inherited member functions.',
        'Abdurazik and Offutt used <b>coupling</b> information (how the stubbed class couples with others) to find cheaper orders.',
      ]),
      co('aside', 'In practice, the book notes, CITO is often solved pragmatically: integrate classes as soon as they come out of unit testing. Planning the order early (during intermediate design, see ' + L('lifecycle-early-phases', 'testing across the lifecycle') + ') can even influence the detailed design.'),
      quiz('Classes: P uses Q, Q uses R, R uses P, and S uses P. What is the minimum number of stubs, and is S affected?', [
        '0 stubs; topological sort works directly',
        '1 stub; S is integrated after P because it depends on P but is on no cycle',
        '2 stubs, one for each cycle through S',
        '3 stubs, one per edge of the cycle',
      ], 1, 'There is one cycle P→Q→R→P; breaking any single edge (one stub) makes the graph acyclic. S depends on P but nothing depends on S, so it simply comes after P in the order.'),
      ex('Draw the dependency graph: <code>Order</code> aggregates <code>Line</code>; <code>Line</code> uses <code>Product</code>; <code>Product</code> uses <code>PriceRule</code>; <code>PriceRule</code> uses <code>Order</code> (to read the order total). <code>Invoice</code> uses <code>Order</code>. Give an integration order with one stub, and justify which edge you break.', 'The cycle is Order→Line→Product→PriceRule→Order. Breaking <code>PriceRule→Order</code> is attractive because PriceRule only needs one value (the total) from Order, so its stub is trivial (return a fixed total). Order: PriceRule (with an Order stub), Product, Line, Order, Invoice. Breaking the aggregation Order→Line would be worse: the Line stub would have to behave like real order lines.', 'Find the single cycle first, then ask which class needs the least from the class it depends on.'),
    ],
  },
);

// =====================================================================================
// Module: practice-regression
// =====================================================================================
concepts.push(
  {
    id: 'regression-testing',
    title: 'Regression Testing',
    module: 'practice-regression',
    kind: 'lesson',
    hook: 'Re-testing changed software to make sure what used to work still works. It is most of the testing effort in industry, and it must be automated.',
    aliases: ['regression test', 'regression suite', 'regression test set'],
    prereqs: ['test-case-anatomy'],
    related: ['regression-test-selection', 'regression-suite-evolution', 'oracle-redundant-computation', 'gui-testing', 'node-coverage'],
    bookRef: '§6.1, pp. 215–216',
    takeaways: [
      'Regression testing = re-testing software that has been modified; small changes often break distant parts.',
      '<b>Unautomated regression testing is equivalent to no regression testing.</b>',
      'The suite has a Goldilocks size: big enough to cover the functionality, small enough to run between changes (often overnight).',
      'Coverage criteria are a good yardstick for a regression suite, e.g. method-call (node) coverage reveals never-called methods.',
    ],
    peek: [
      p('Regression testing re-runs tests after a change to check that the software did not "regress". It dominates commercial testing effort, must be <b>automated</b> (capture/replay tools, version control for test sets, scripts that run, compare and report), and has to be sized so it can run as often as the software changes.'),
    ],
    body: [
      co('intuition', 'You fix a leaking tap and the doorbell stops working. Absurd in a house, routine in software: components share data, libraries and assumptions, so a change in one place can break a place you never touched. Regression tests are the "did anything else break?" check after every change.'),
      predict('Team 1 runs its 2,000 regression tests by hand before each of two yearly releases. Team 2 runs 200 automated tests on every commit, dozens of times a day. Which team catches more regressions, and why?', 'Almost certainly Team 2. A regression is cheapest to find right after the change that caused it, when the cause is obvious. Team 1’s big suite runs twice a year, after hundreds of changes have piled up, and a manual run of 2,000 tests is so painful that it gets skipped or skimmed. Frequency beats size, and only automation makes frequency possible.'),
      def('Regression testing', 'The process of <b>re-testing software that has been modified</b>, to check that existing functionality still works (and that the new or modified functionality works too).'),
      co('key', 'Regression tests <b>must be automated</b>. A regression suite is run hundreds of times; if a person has to run and check it by hand, it will not be run, which is the same as not having it.', 'The non-negotiable rule'),
      hd('The automation toolbox'),
      list([
        '<b>Capture/replay</b> tools record user interactions with a GUI and replay them after a change (see ' + L('gui-testing', 'GUI testing') + ').',
        '<b>Version control</b> keeps each version’s test set with that version of the system.',
        '<b>Scripting</b> obtains the inputs, runs the software, collects outputs, compares actual with expected results and produces reports (today: ' + L('junit-basics', 'JUnit') + '-style frameworks plus continuous integration).',
      ]),
      hd('How big should the suite be? The Goldilocks problem'),
      cmp(
        ['Too big', 'Cannot finish between changes. Many teams run regression tests nightly on the day’s changes and read results in the morning; if the run is not done, development stalls. Buying machines helps, but eventually a test’s marginal value is not worth its cost.'],
        ['Too small', 'Does not cover enough functionality; too many faults slip past it to the customer.'],
        ['Just right', 'Covers the functionality according to some criterion and still runs within the change cycle.'],
      ),
      hd('What goes in it?'),
      list([
        '<b>A test per field problem report</b>: many organisations add a test for every bug a customer reports, so that customers never see the same bug twice. Bonus: each such test has a traceable reason to exist.',
        '<b>Tests chosen by coverage criteria</b>: the criteria of this book make excellent yardsticks. If ' + L('node-coverage', 'node coverage') + ' on the call graph (method-call coverage) shows some methods are never invoked, either decide they are dead code for this application or add a test that calls them.',
      ]),
      w('prc-regression-selector', { initialChanges: [4], strategy: 'all' }, 'Notice the coverage gap reported under the table: one function is never called by any test. Change it, and no test can notice.'),
      co('book', 'The book also observes that regression testing is the most common industrial form of ' + L('oracle-redundant-computation', 'redundant computation') + ': the previous release acts as the oracle for the new one.'),
      quiz('Which statement about regression testing matches the book?', [
        'It is only needed when external functionality changes',
        'A regression suite that is adequate for one version is adequate for all later versions',
        'Unautomated regression testing is effectively no regression testing',
        'It should include every test ever written',
      ], 2, 'Automation is essential. Even refactorings with no visible change need regression testing; adequacy must be re-checked for each version; and keeping every test makes the suite too slow (the Goldilocks problem).'),
      ex('In the widget above, each test lists the functions it calls. (a) Which function does no test call? (b) Ignoring that function, choose the fewest tests that together call every other function at least once (method-call coverage).', '(a) <code>legacyExport</code>: a change there is invisible to the whole suite. (b) Two tests suffice, and two are needed: no single test calls both <code>applyDiscount</code> and <code>sendEmail</code>. The pairs that work are {t3, t5} and {t5, t7}; t5 is the only test that sends e-mail, and t3 is cheaper than t7.', 'Find the functions that only one or two tests call; those tests are forced.'),
    ],
  },
  {
    id: 'regression-test-selection',
    title: 'Selecting Regression Tests',
    module: 'practice-regression',
    kind: 'lesson',
    hook: "A test that never runs the changed code behaves exactly as before, so skipping it is safe. Selection is judged on inclusiveness, precision and efficiency.",
    aliases: ['regression test selection', 'safe selection', 'modification-revealing', 'inclusiveness', 'precision (regression)'],
    prereqs: ['regression-testing', 'call-graphs'],
    related: ['du-paths', 'data-flow-source-code', 'instrumentation', 'regression-suite-evolution'],
    bookRef: '§6.1, p. 217; bib. notes p. 233',
    takeaways: [
      'A test that does not visit any modified code behaves identically before and after the change: omitting it is <b>safe</b>.',
      '<b>Inclusiveness</b> = share of modification-revealing tests selected (safe = 100%). <b>Precision</b> = share of non-revealing tests omitted.',
      '<b>Efficiency</b>: selecting must cost less than just running the omitted tests. <b>Generality</b>: how widely the technique applies.',
      'Data flow selection reruns tests that touch new, modified or deleted DU pairs; it needs instrumentation.',
    ],
    peek: [
      p('Instead of rerunning everything, rerun the tests that can see the change. A technique is <b>safe</b> (100% inclusive) if it never drops a modification-revealing test, <b>precise</b> to the extent it drops tests that cannot reveal the change, <b>efficient</b> if choosing is cheaper than running, and <b>general</b> if it works in many situations (Rothermel and Harrold).'),
    ],
    body: [
      co('intuition', 'A delivery company re-routes one street. Which drivers need new directions? Only the ones whose routes use that street. Everyone else drives exactly as yesterday, guaranteed. Regression test selection asks the same question of tests: whose execution "route" passes through the changed code?'),
      p('Rerunning everything is always correct but often too slow. The research literature (and many tools) therefore <b>select a subset</b> of the suite. The key observation is simple and powerful:'),
      co('key', 'If a test’s execution does not visit anything that was modified, the test must behave exactly the same before and after the modification. Such a test can be omitted <b>safely</b>.'),
      w('prc-regression-selector', { initialChanges: [1], strategy: 'safe' }, 'Each test lists the functions it executes. Compare Safe, Minimal, Random and Retest-all for each change.'),
      predict('<b>Catch it.</b> The change to <code>roundMoney()</code> (banker’s rounding) is faulty. Selection S1 = {t1} is what <i>Minimal</i> picks: the cheapest test that runs roundMoney(). Selection S2 = {t1, t2, t3, t4, t5, t7, t8} is what <i>Safe</i> picks: every test that runs it. Which selection finds the fault, and why does the other miss it even though it does run <code>roundMoney()</code>?', 'Only S2, through t3. Executing changed code is necessary, not sufficient, for revealing the change. Only <code>t3</code> has a price ending in half a cent, the input that makes the new rounding differ. Minimal picks the cheapest test that reaches <code>roundMoney()</code> (t1, the empty cart), so it reaches the change but never infects the state: the ' + L('rip-model', 'RIP model') + ' at work. Safe selection keeps every test that reaches the change, so t3 is kept.'),
      def('Selection technique qualities (Rothermel & Harrold)', '<b>Inclusive</b>: the degree to which it includes the <i>modification-revealing</i> tests; inclusiveness below 100% = <b>unsafe</b>.<br><b>Precise</b>: the degree to which it omits tests that are <i>not</i> modification-revealing.<br><b>Efficient</b>: the degree to which deciding the subset is cheaper than just running the omitted tests.<br><b>General</b>: the degree to which it applies to a wide variety of practical situations.'),
      table(['Strategy', 'Safe?', 'Precise?', 'Comment'], [
        ['Retest all', 'yes', 'no (precision 0)', 'the baseline: correct but slow'],
        ['Traversal-based (rerun tests that execute changed code)', 'yes', 'partly', 'reruns tests that reach the change even if they cannot reveal it (try the pure refactoring)'],
        ['Data flow (tests touching new, modified or deleted DU pairs)', 'not necessarily', 'not necessarily', 'polynomial in program size; needs data flow information and instrumentation at data flow graph level'],
        ['Minimisation / random subset', 'no', 'often high', 'cheap, but can drop the only revealing test'],
      ], 'Selection strategies and the four qualities.'),
      p('Techniques in the literature include linear equations, symbolic execution, path analysis, ' + L('data-flow-source-code', 'data flow analysis') + ', program and system dependence graphs, modification analysis, firewalls, cluster identification, slicing, graph walks and modified-entity analysis. All of them need to know which tests touch which code, which is exactly what ' + L('instrumentation', 'coverage instrumentation') + ' records.'),
      co('pitfall', 'Safe selection is only as good as its traces. Changes to configuration files, databases, global state or reflection may affect tests that never "visit" the changed source text. Safety arguments assume the traces capture every way a change can influence a test.'),
      quiz('A selection technique reruns 40 of 100 tests. All 5 modification-revealing tests are among the 40. What are its inclusiveness and precision?', [
        '100% inclusive, 60/95 ≈ 63% precise',
        '40% inclusive, 60% precise',
        '100% inclusive, 100% precise',
        '5% inclusive, 40% precise',
      ], 0, 'All 5 revealing tests were selected: inclusiveness 5/5. There are 95 non-revealing tests and 60 of them were omitted: precision 60/95. A perfectly precise technique would have rerun only the 5.'),
      today('Selection is what large continuous-integration setups do on every commit. Build systems such as Bazel and Gradle rerun only the tests whose build dependencies changed, and "test impact analysis" features in CI and IDE tools map changed code to the tests that covered it last time. That is traversal-based selection, with the same blind spots: configuration files, data and reflection that the dependency graph does not see.'),
      ex('Select the change to <code>computeTax()</code> in the widget. The revealing tests are t2 and t7. (a) Which tests does Safe select? (b) Compute inclusiveness and precision for Safe, and for Minimal (which selects only t2).', '(a) Safe selects the tests that execute computeTax(): {t2, t3, t4, t5, t7}. (b) There are 6 non-revealing tests (t1, t3, t4, t5, t6, t8). Safe: inclusiveness 2/2 = 100%; it omits t1, t6, t8, so precision 3/6 = 50%. Minimal: inclusiveness 1/2 = 50% (it misses t7, although t2 still reveals this fault); precision 6/6 = 100%.', 'Inclusiveness counts revealing tests kept; precision counts non-revealing tests dropped.'),
    ],
  },
  {
    id: 'regression-suite-evolution',
    title: 'Keeping a Regression Suite Healthy',
    module: 'practice-regression',
    kind: 'lesson',
    hook: "A failing regression test means the change or the test is broken. Even a passing suite needs re-analysis: each version changes what \"adequate\" means.",
    aliases: ['test suite maintenance', 'corrective perfective adaptive preventive'],
    prereqs: ['regression-testing'],
    related: ['regression-test-selection', 'coverage-criterion', 'test-artifact-management', 'lifecycle-late-phases'],
    bookRef: '§6.1, pp. 216–217',
    takeaways: [
      'When a regression test fails, first decide: is the <b>software change</b> faulty, or is the <b>test</b> out of date?',
      'Corrective, perfective, adaptive and preventive changes all need regression testing, even refactorings.',
      'Structure-based suites go stale when the implementation is restructured; interface changes can break every test at once.',
      'Adding tests is cheap one at a time; removing tests is risky; use the same criteria to decide both.',
    ],
    peek: [
      p('Regression suites decay. After each change, triage failures (bad change or bad test?), and even if all pass, re-check adequacy: restructuring can leave structure-derived tests covering little of the new code, and interface changes can invalidate every scripted test. Automate test maintenance, not just test execution.'),
    ],
    body: [
      co('analogy', 'A smoke detector that has not been tested since the kitchen was rebuilt may be in the wrong room now. It is not broken; the house changed around it. A regression suite is the same: it was adequate for the code it was designed against.'),
      hd('When tests fail'),
      p('The first step is triage: is the <b>change</b> to the software faulty, or is the <b>regression test</b> itself broken (for example, it encodes behaviour that was deliberately changed)? Either way there is work to do: fix the code or update the test.'),
      hd('When tests pass'),
      p('Still not done. A regression suite satisfactory for one version is not necessarily satisfactory for the next. Changes are commonly classified as:'),
      table(['Kind of change', 'Example', 'Regression testing needed?'], [
        ['Corrective', 'fix a reported bug', 'yes, plus a new test for the bug'],
        ['Perfective', 'make it faster or nicer', 'yes'],
        ['Adaptive', 'move to a new OS, library or database', 'yes'],
        ['Preventive', 'restructure / refactor to ease future changes', 'yes, and re-analyse the suite'],
      ]),
      predict('A team refactors a module completely (preventive maintenance); the external behaviour is unchanged and all 300 regression tests pass. Their tests were originally chosen to achieve ' + L('edge-coverage', 'edge coverage') + ' of the old code. Is the suite still adequate?', 'Probably not. The tests were derived from the structure of the <i>old</i> implementation; the new code has different branches, so edge coverage of the new code may now be low. "All tests pass" says nothing about what the tests no longer exercise. Re-measure coverage on the new code and add tests.'),
      hd('Evolving the suite'),
      list([
        '<b>External interface changes hurt most</b>: move an input from one drop-down menu to another and every captured GUI script needs updating; add one new output and every stored expected result is out of date. Automated support for <i>maintaining</i> tests matters as much as for running them.',
        '<b>Adding</b> a few tests is easy and cheap, but the cost accumulates until the suite is unwieldy.',
        '<b>Removing</b> tests is dicey: sooner or later the field reports a fault that a removed test would have caught.',
        '<b>Flaky tests</b>, which pass and fail on the same code because of timing, ordering or shared state, are the modern form of the ' + L('real-time-test-issues', 'reproducibility problem') + '. A suite with flaky tests trains people to ignore failures, so quarantine and fix them rather than rerunning until green.',
        'Use the same ' + L('coverage-criterion', 'coverage criteria') + ' that guided construction to decide what to add or drop, and keep track of each test’s criteria-based source (' + L('test-artifact-management', 'test artifact management') + ').',
      ]),
      quiz('After an update, 12 regression tests fail. All 12 compare against a report layout that marketing deliberately redesigned. What is the right response?', [
        'Revert the redesign, because regression tests must pass',
        'Delete the 12 tests',
        'Update the expected results, after confirming the new layout is the intended behaviour',
        'Ignore the failures',
      ], 2, 'This is a broken test, not a broken change: the oracle encodes outdated behaviour. Confirm the intent, then update the expected outputs (ideally with tool support). Deleting them would lose their checking power.'),
      ex('Classify each change as corrective, perfective, adaptive or preventive, and say what it means for the regression suite: (a) the shop moves from MySQL to PostgreSQL; (b) a bug where coupons applied twice is fixed; (c) checkout is rewritten from one 400-line method into six small ones; (d) receipts are generated twice as fast.', '(a) <b>Adaptive</b>: rerun everything; database-specific tests (dates, collation) need attention. (b) <b>Corrective</b>: rerun, and add a test for the coupon bug so customers never see it again. (c) <b>Preventive</b>: rerun, then re-measure coverage on the new structure and add tests for branches the old suite no longer exercises. (d) <b>Perfective</b>: rerun; add a performance check if speed is now a requirement.', 'Ask why each change was made: to fix, to improve, to adapt to the environment, or to ease future change.'),
    ],
  },
);

// =====================================================================================
// Module: practice-oracles
// =====================================================================================
concepts.push(
  {
    id: 'test-oracles',
    title: 'The Oracle Problem',
    module: 'practice-oracles',
    kind: 'lesson',
    hook: "A coverage criterion picks the inputs, not whether the output is right. Deciding correctness is the oracle problem, and it can be surprisingly hard.",
    aliases: ['test oracle', 'oracle problem', 'identifying correct outputs'],
    prereqs: ['test-case-anatomy', 'rip-model'],
    related: ['oracle-direct-verification', 'oracle-redundant-computation', 'oracle-consistency-checks', 'oracle-data-redundancy', 'observability-controllability'],
    bookRef: '§6.5, p. 230',
    takeaways: [
      'An <b>oracle</b> decides whether a program behaved correctly on a test input.',
      'Every criterion eventually needs one; it is often the hardest part of a test.',
      'Four families: <b>direct verification</b>, <b>redundant computation</b>, <b>consistency checks</b>, <b>data redundancy</b>.',
      'Cheap oracles are partial: they catch some faults and miss others.',
    ],
    peek: [
      p('The oracle problem: given an input and the program’s output, how do we know the output is correct? Options: verify the output directly, compare with another implementation, check consistency (ranges, invariants), or exploit relations between outputs on related inputs (data redundancy).'),
    ],
    body: [
      co('intuition', 'A calculator app says sqrt(2) = 1.4142135623730951. Is the last digit right? Your weather model predicts 63% rain. Is that right? Most of this book is about <i>choosing</i> inputs. But a test without a trustworthy verdict is just a program run.'),
      p('In ' + L('test-case-anatomy', 'test-case anatomy') + ', each test has <b>expected results</b>. For many programs nobody can write those down: simulations, numerical code, optimisers, machine learning, compilers. Even when someone can, it may be too costly to do for thousands of generated tests.'),
      def('Test oracle', 'A mechanism (person, program or rule) that decides whether the program’s behaviour on a test is <b>correct</b>. The <b>oracle problem</b> is the difficulty of providing such a mechanism.'),
      w('prc-oracle-lab', { scenario: 'sort' }, 'Six implementations of sort, six candidate oracles. Look for a column with no MISSED cell.'),
      predict('In the lab, the oracle "output is non-decreasing" catches several faulty sorts. Which faulty sort does it miss, and what does that teach?', 'It misses "Ordered, but last item overwritten": the output is perfectly sorted but is not a permutation of the input (and it misses "drops duplicates" too). An oracle that checks only <i>part</i> of the specification is cheaper but blind to faults in the unchecked part.'),
      table(['Family', 'Idea', 'Strength', 'Weakness'], [
        [L('oracle-direct-verification', 'Direct verification'), 'check the output against the spec', 'complete when possible', 'checkers can be hard to write; some outputs are "just a number"'],
        [L('oracle-redundant-computation', 'Redundant computation'), 'compute the answer another way and compare', 'easy with a previous version or another algorithm', 'common-mode failures'],
        [L('oracle-consistency-checks', 'Consistency checks'), 'check necessary properties, ranges, invariants', 'cheap; internal checks catch errors before they propagate', 'incomplete'],
        [L('oracle-data-redundancy', 'Data redundancy'), 'relate outputs on related inputs', 'very powerful for mathematical functions; works with continuity', 'needs known relations'],
      ]),
      co('book', 'The book uses the phrase "identifying correct outputs" for this section. Weyuker first named the oracle problem in an early essay. Connect it with ' + L('observability-controllability', 'observability') + ': an oracle can only judge what it can observe.'),
      quiz('Why is "the program did not crash" a weak oracle?', [
        'It is not automated',
        'It checks only one tiny part of the specification, so most wrong outputs pass',
        'It produces false alarms on correct programs',
        'It requires a gold version',
      ], 1, 'Crash-freedom is a consistency check: necessary, cheap, fully automated, and extremely incomplete. Most faults produce wrong outputs, not crashes.'),
      ex('Pick the most practical oracle family for each program and say what it checks: (a) a matrix-inversion routine; (b) version 7 of a payroll engine, replacing version 6; (c) a random-number generator that must return values in [0, 1); (d) a compiler optimisation pass.', '(a) <b>Direct verification</b>: multiply A by the claimed inverse and check for the identity matrix (within rounding). (b) <b>Redundant computation</b>: run version 6 on the same inputs and investigate every difference. (c) <b>Consistency checks</b>: every value in [0, 1), plus statistical checks on the distribution; no single output is "right". (d) <b>Redundant computation</b> again: compile the same program with and without the pass and compare the programs’ outputs (differential testing).', 'For each, ask: can I check the answer directly, compute it another way, or only check properties it must have?'),
    ],
  },
  {
    id: 'oracle-direct-verification',
    title: 'Oracle: Direct Verification',
    module: 'practice-oracles',
    kind: 'lesson',
    hook: "Check the output against the specification itself: \"the result is an ordered permutation of the input\". Often easier than computing it, not always possible.",
    aliases: ['direct verification', 'output checker'],
    prereqs: ['test-oracles'],
    related: ['oracle-consistency-checks', 'oracle-redundant-computation'],
    bookRef: '§6.5.1, p. 230',
    takeaways: [
      'If the spec says what output goes with an input, automate a <b>checker</b> for it: one of the best oracles there is.',
      'A checker is <b>not another implementation</b>: a sort checker verifies "permutation + ordered" without sorting.',
      'Writing checkers can be hard; and some outputs (a probability from a Petri-net analysis) cannot be related back to the input at all.',
    ],
    peek: [
      p('Direct verification checks the output against the specification: for sort, "same multiset of elements, and in order". Humans can do it (expensive); automated checkers are better. Checkers are different from (and sometimes no simpler than) the program, and for some outputs no checker is possible.'),
    ],
    body: [
      co('intuition', 'Solving a Sudoku is hard; checking a filled grid is easy. Factoring a big number is hard; multiplying the factors back is easy. Whenever checking is easier than computing, direct verification is the oracle of choice.'),
      code('text', `Input: structure S
  make a copy T of S
  sort S
  // S must be a permutation of T
  check |S| = |T|
  for each object x in S: check x occurs equally often in S and in T
  // S must be ordered
  for each index i except the last: check S[i] <= S[i+1]`, 'A direct-verification checker for sort, in the spirit of the book’s outline. It never sorts anything.'),
      predict('Why does the checker need <i>both</i> the permutation part and the ordering part? Give a faulty sort that passes each half alone.', 'Ordering alone accepts <code>[1,1,1]</code> for input <code>[3,1,2]</code> (or any sorted garbage). Permutation alone accepts the input unchanged. Only together do they pin down the specification.'),
      w('prc-oracle-lab', { scenario: 'sqrt', fixedScenario: true }, 'For square root, direct verification is easy: r ≥ 0 and r·r = x.'),
      def('Direct verification of outputs', 'Deciding correctness by checking the output against the specification’s stated relationship between input and output, by a person or (better) by an automated checker.'),
      co('pitfall', 'Writing checkers is real programming: the sort checker is neither a sort nor especially simple. And some outputs resist it entirely. The book’s example: analysing a Petri net yields the probability of being in each state. A probability like 0.3127 cannot be related back to the input net by inspection, so the next oracle families are needed.'),
      quiz('Which of these outputs can be directly verified cheaply?', [
        'The shortest path length between two cities in a road graph',
        'A claimed solution x to a system of linear equations Ax = b',
        'The 30-day forecast of a climate model',
        'The steady-state probabilities of a large Markov chain',
      ], 1, 'Plug x back in and check Ax = b (up to rounding). The others require recomputation (shortest path: you can check the path exists, but not that none shorter exists, without more work) or have no simple input-output relation.'),
      ex('Write a direct-verification checker (pseudocode) for <code>dedupe(list)</code>, which must return the distinct elements of the list in order of first occurrence. Your checker must not call dedupe or reimplement it.', 'Check four things. (1) Every output element occurs in the input. (2) No element occurs twice in the output. (3) Every input element occurs in the output. (4) Order: for consecutive output elements x, y, the first index of x in the input is smaller than the first index of y. Together these pin down the specification; drop any one and some faulty dedupe passes (e.g. without (4), returning the distinct elements sorted).', 'Split the specification into parts (what is in the output, how often, in what order) and check each.'),
    ],
  },
  {
    id: 'oracle-redundant-computation',
    title: 'Oracle: Redundant Computation',
    module: 'practice-oracles',
    kind: 'lesson',
    hook: 'Compute the answer a second way (a gold version, another algorithm, the previous release) and compare. Works well, but two versions can fail the same way.',
    aliases: ['redundant computation', 'gold version', 'multiversion testing', 'differential testing', 'common-mode failure'],
    prereqs: ['test-oracles'],
    related: ['regression-testing', 'oracle-direct-verification'],
    bookRef: '§6.5.2, pp. 231; bib. notes p. 234',
    takeaways: [
      'Run the program P and an executable spec or other version S; investigate any difference.',
      'If P and S fail <b>identically</b> the failure goes unnoticed; independent development does not give independent failures, because some inputs are just harder.',
      'Industry’s most common form: regression testing against the <b>previous release</b>.',
      'Different algorithms make good partners: test binary search against linear search.',
    ],
    peek: [
      p('Redundant computation: compare P(t) with S(t) from another implementation (gold version, other algorithm, last release). Disagreement means at least one is wrong. The catch: <b>common-mode failures</b>; versions written independently still tend to fail on the same hard inputs.'),
    ],
    body: [
      p('Write <i>P</i> for the program under test and <i>P(t)</i> for its output on test <i>t</i>. If the specification <i>S</i> is executable, it gives <i>S(t)</i>, and we demand <i>S(t) = P(t)</i>. (If S allows several outputs, the requirement is that P(t) is <i>one of</i> the outputs S allows.)'),
      cmp(
        ['P and S agree, both right', 'test passes, correctly'],
        ['P and S disagree', 'investigate: at least one is wrong, and you may find faults in both'],
        ['P and S agree, both wrong', 'the failure is <b>invisible</b>: a common-mode failure'],
      ),
      w('prc-oracle-lab', { scenario: 'sort', fixedScenario: true }, 'Compare the "gold sort" column with the "2nd team’s sort" column.'),
      predict('The "2nd team’s sort" oracle misses exactly the faulty sort that compares numbers as text, and it raises false alarms on the correct sort. Why both?', 'The second team made the <i>same</i> mistake (comparing as strings, so 10 comes before 9). On the faulty implementation P and S agree, wrongly: a common-mode failure. On the correct implementation they disagree, and the investigation reveals the fault in the oracle. Disagreements are valuable either way.'),
      co('key', 'Some authors suggest developing S independently of P. That is hard in practice, and experiments (Knight and Leveson) and theory (Eckhardt and Lee; Littlewood and Miller) show that independently developed versions fail together far more often than independence would predict: some inputs are simply <b>harder</b> to get right, and they trip everyone.'),
      hd('Where it shines'),
      list([
        '<b>Regression testing</b>: the executable "spec" is the previous release. Multiversion software works better for testing than for fault tolerance: any difference is a good test.',
        '<b>Alternative algorithms</b>: binary search vs linear search; a fast sort vs a simple insertion sort; an optimised query vs a naive one.',
        'A trusted <b>gold version</b> (a reference implementation or library).',
      ]),
      quiz('Two teams independently implement a tax calculator and you compare them on 10,000 random inputs: no differences. What can you conclude?', [
        'Both are correct on those inputs',
        'Both are correct everywhere',
        'They agree on those inputs; they could still share failures, typically on the hardest cases',
        'At least one is wrong',
      ], 2, 'Agreement does not imply correctness. Common failures concentrate on hard inputs, and random inputs may rarely hit those.'),
      ex('Choose a partner computation (a second way to get the answer) for each, and name one input where both might fail the same way: (a) binary search in a sorted array; (b) an optimised median of a huge list; (c) a hand-tuned SQL query for "customers with no orders".', '(a) Linear search. Shared risk: both may mishandle duplicates (which index counts as "found"?). (b) Sort the list and take the middle element. Shared risk: even-length lists and NaN values, where the spec itself is unclear. (c) A naive query with a subquery or an anti-join written differently. Shared risk: NULL customer ids, which both SQL versions may silently treat the same wrong way.', 'Pick a slower but obviously correct algorithm; then look for inputs where the <i>specification</i> is ambiguous, since that is where both teams err alike.'),
    ],
  },
  {
    id: 'oracle-consistency-checks',
    title: 'Oracle: Consistency Checks and Invariants',
    module: 'practice-oracles',
    kind: 'lesson',
    hook: "You may not know the right answer, but a probability must lie in [0, 1]. Consistency checks test necessary properties; assertions catch errors early.",
    aliases: ['consistency check', 'consistency analysis', 'object invariant', 'representation invariant', 'assertion checking'],
    prereqs: ['test-oracles', 'rip-model'],
    related: ['preconditions-postconditions', 'testability', 'observability-controllability'],
    bookRef: '§6.5.3, pp. 231–232',
    takeaways: [
      'Consistency analysis checks <b>necessary</b> properties of outputs (ranges, sizes, types): cheap but incomplete.',
      '<b>Internal</b> checks (invariants, pre/postconditions) can detect a fault after only <b>reachability and infection</b>, without propagation.',
      'Assertions can be on during testing and off in operation.',
    ],
    peek: [
      p('Consistency checks reject outputs that are impossible: a negative probability, a list of the wrong length. They are incomplete. Placed <i>inside</i> the program as invariants and pre/postconditions, they catch infected states directly, so a fault is detected even if the error never propagates to the output (R and I of RIP suffice).'),
    ],
    body: [
      co('intuition', 'A cashier cannot recompute your entire receipt, but if the total is negative or less than the most expensive item, something is wrong. That check is incomplete (many wrong totals pass) but cheap and always applicable.'),
      def('Consistency check', 'A check that an output (or internal state) satisfies properties every correct result must have, without deciding that it is exactly right. Typically incomplete.'),
      hd('External vs internal checks'),
      p('Recall the ' + L('rip-model', 'RIP model') + ': a fault must be <b>R</b>eached, <b>I</b>nfect the state, and the infection must <b>P</b>ropagate to the output. External checks see only outputs, so they need all three. Internal checks examine the state where the infection happens, so they need only <b>R</b> and <b>I</b>.'),
      code('java', `class UniqueBag {
  private Object[] items; private int size;
  // representation invariant: no duplicates, 0 <= size <= items.length
  private boolean repOk() {
    if (size < 0 || size > items.length) return false;
    for (int i = 0; i < size; i++)
      for (int j = i + 1; j < size; j++)
        if (items[i].equals(items[j])) return false;
    return true;
  }
  public void add(Object x) {
    // ... insertion code ...
    assert repOk() : "invariant broken after add";   // checked during testing only
  }
}`, 'An object invariant checked with an assertion (Java: enable with -ea while testing).'),
      list([
        'Object-oriented checks are organised around <b>object invariants</b> (on the abstraction and on the representation) and method ' + L('preconditions-postconditions', 'pre- and postconditions') + '; programmers trained in the <b>contract model</b> (Meyer, Liskov) write them as they code.',
        '<b>Assertion facilities</b> turn the checks on for testing and off, if necessary for performance, in operation.',
        'They raise ' + L('testability', 'testability') + ' by converting hidden state errors into observable events.',
      ]),
      w('prc-oracle-lab', { scenario: 'sine', fixedScenario: true }, 'The range check (−1 ≤ sin x ≤ 1) costs nothing and almost never fires: consistency checks are necessary conditions only.'),
      quiz('A test reaches a fault and corrupts an internal counter, but the counter is reset before the method returns, so the output is right. Which oracle can still detect the fault?', [
        'Comparing the output with a gold version',
        'An invariant assertion checked right after the counter is updated',
        'Data redundancy on the outputs',
        'None: if the output is right, the fault is undetectable',
      ], 1, 'The infection never propagates, so every output-based oracle passes. An internal check at the infected state sees it: RI without P.'),
      ex('Write <code>repOk()</code> for a <code>SortedIntList</code> that stores <code>int[] a</code> and <code>int size</code>, keeping elements ascending (duplicates allowed). Where would you call it?', '<code>boolean repOk() { if (a == null || size &lt; 0 || size &gt; a.length) return false; for (int i = 1; i &lt; size; i++) if (a[i-1] &gt; a[i]) return false; return true; }</code> Call it as an assertion at the end of every public method that changes the list (insert, remove, clear) and at the end of the constructor. Then a fault that breaks the order is detected at the method that caused it, even if no later output reveals it.', 'List what must always be true of the fields, then check each with a loop or comparison.'),
    ],
  },
  {
    id: 'oracle-data-redundancy',
    title: 'Oracle: Data Redundancy (Identities and Related Inputs)',
    module: 'practice-oracles',
    kind: 'lesson',
    hook: "Judge outputs by running other inputs: sin(a+b) must equal sin a cos b + cos a sin b. Relations between runs work even when exact answers are unknown.",
    aliases: ['data redundancy', 'metamorphic testing', 'metamorphic relation', 'identity check'],
    prereqs: ['test-oracles'],
    related: ['oracle-consistency-checks', 'oracle-redundant-computation', 'input-domain'],
    bookRef: '§6.5.4, pp. 232–233',
    takeaways: [
      'Use identities among outputs: sin²x + cos²x = 1; add-then-remove leaves a bag unchanged.',
      'Even stronger: identities relating the program to itself on <b>different inputs</b> (sin(a+b) with random a): very hard for a faulty program to fool.',
      'Compensating faults (cos implemented with the same faulty sin) can hide from weak identities.',
      'For inputs with continuity (TCAS), nearby inputs should usually give the same output: instability is a warning.',
    ],
    peek: [
      p('Data redundancy judges a result by how the program behaves on <b>other inputs</b>: identities (sin²+cos²=1), relations between runs (sin(a+b) = sin a cos b + cos a sin b for random a), or stability on nearby inputs. Today this idea is often called <i>metamorphic testing</i>.'),
    ],
    body: [
      co('intuition', 'You cannot check whether a scale is accurate without a reference weight. But you can weigh two apples separately and then together: if the sum disagrees, the scale is broken, and you never needed to know the true weights.'),
      p('Checking one value of <code>sin(x)</code> is hard: it is just a number. But <code>sin</code> must satisfy identities, and identities can be checked using only the implementation under test.'),
      w('prc-oracle-lab', { scenario: 'sine', fixedScenario: true }, 'cos x is computed as sin(π/2 − x) with the SAME implementation, as the book suggests. Which identity catches the sign fault?'),
      predict('The implementation with the wrong sign for x &gt; π passes sin²x + cos²x = 1 on every input. Why? And why does the addition identity catch it?', 'Squaring destroys the sign: (−sin x)² = sin²x, so the identity cannot see a sign error. The addition identity relates the value at x to values at <i>other</i> points a and x−a, chosen at random; some of those lie on the other side of π, where the sign convention differs, and the relation breaks. Relations across different inputs are much harder to fool.'),
      def('Data redundancy', 'Evaluating the correctness of an output by considering how the program behaves on <b>other inputs</b>, via identities that relate outputs (and, most powerfully, relations between the inputs and between the corresponding outputs).'),
      list([
        '<b>Identities on one input</b>: sin²x + cos²x = 1. Helps, but compensating faults (cos implemented via the same faulty sin) can slip through.',
        '<b>Identities on objects</b>: add an element to a bag then remove it: no change. For a set the effect depends on whether the element was there before.',
        '<b>Relations across inputs</b>: sin(a+b) = sin a cos b + cos a sin b. Pick a at random, set b = x − a, repeat as often as you like. Even a malicious implementer has a vanishingly small chance of passing (Blum and Kannan, Lipton).',
        '<b>Continuity</b>: if the input space has a notion of "nearby", outputs should often vary piecewise continuously.',
      ]),
      co('book', 'The book’s large example is <b>TCAS</b>, the airborne collision-avoidance system, whose vertical "resolution advisories" are: stay level, climb or descend. Re-run it with slightly perturbed aircraft positions: usually the advisory should not change. An advisory that flips for tiny perturbations is unstable; a pilot should not trust it, and engineers might treat such inputs as failures.'),
      today('Two mainstream practices are data redundancy by another name. <b>Property-based testing</b> (QuickCheck for Haskell, Hypothesis for Python, jqwik for Java, fast-check for JavaScript) generates hundreds of random inputs and checks properties such as "decode(encode(x)) = x" or "sorting twice equals sorting once", then shrinks any failure to a minimal example. <b>Metamorphic testing</b>, used for search engines, compilers and machine-learning models, checks relations between runs on related inputs.'),
      co('pitfall', 'Data redundancy checks <i>relations</i>, not values. A consistently wrong program can satisfy a relation: in the sort lab, a sort that sorts <i>descending</i> passes "sort(reversed input) = sort(input)" because it is wrong in the same way on both runs.'),
      ex('Propose two data-redundancy oracles for a function <code>shortestPath(graph, s, t)</code> that returns a path length.', 'Examples: (1) <b>Symmetry</b> for undirected graphs: d(s,t) = d(t,s). (2) <b>Triangle inequality</b>: for any node v, d(s,t) ≤ d(s,v) + d(v,t), and equality holds for nodes on the returned path. (3) <b>Monotonicity</b>: adding an edge never increases d(s,t); increasing an edge weight never decreases it. (4) <b>Relabelling</b>: renaming the nodes does not change the answer.', 'Think about what must stay the same, or change predictably, when the input graph is transformed.'),
    ],
  },
);

// =====================================================================================
// Module: practice-oo
// =====================================================================================
concepts.push(
  {
    id: 'oo-testing-issues',
    title: 'What Is Different About Testing OO Software',
    module: 'practice-oo',
    kind: 'lesson',
    hook: "In OO code complexity moves from inside methods to the connections between classes. Which method runs is decided at run time, so tests must consider types.",
    aliases: ['object-oriented testing', 'polymorphic call set', 'PCS', 'substitution principle', 'subtype inheritance', 'subclass inheritance', 'inter-method testing', 'intra-class testing', 'extension method', 'refining method'],
    prereqs: ['oo-essentials', 'integration-testing'],
    related: ['yo-yo-graph', 'oo-fault-types', 'class-integration-test-order', 'oo-mutation-operators', 'inheritance-coverage', 'testability-technologies'],
    bookRef: '§7.1, §7.1.1, pp. 236–237',
    takeaways: [
      'OO shifts complexity from algorithms in units to <b>how components connect</b>: less unit, more integration testing.',
      'A call <code>x.m()</code> may run any method in its <b>polymorphic call set</b>; the choice depends on the actual (dynamic) type.',
      'Subtype inheritance should obey the <b>substitution principle</b>; subclass inheritance only reuses code, a rich source of faults.',
      'Four levels: intra-method, inter-method, intra-class, inter-class. Inheritance and polymorphism problems need <b>inter-class</b> testing.',
    ],
    peek: [
      p('OO testing focuses on interactions: inheritance, polymorphism and dynamic binding mean the code that runs for <code>x.m()</code> depends on the actual type of <code>x</code> (its <b>polymorphic call set</b>). Classes are the basic unit; test levels are intra-method, inter-method, intra-class and inter-class.'),
    ],
    body: [
      co('intuition', 'Phoning "customer service" connects you to whichever agent is on shift. You wrote one number, but a different person (with different habits) may answer each time. A polymorphic call is like that: one line of source, several possible methods, chosen at run time.'),
      code('java', `class W { void m() {...}  void n() {...} }
class V extends W { void m() {...} }          // overrides m
class X extends W { void m() {...}  void n() {...} }

void f(boolean b) {
  W o;                       // declared type W
  if (b) o = new V();        // actual type V ...
  else   o = new W();        // ... or W
  o.m();                     // which m() runs depends on b
}`, 'A version of the book’s Figure 7.1: the declared type of o is W; its actual type is decided at run time.'),
      predict('Tests of <code>f</code> call it with <code>b = true</code> and <code>b = false</code>. Which versions of <code>m()</code> can the line <code>o.m()</code> run, and would a test suite for class W alone ever execute V’s version?', 'Here, V::m() (b true) or W::m() (b false). Tests of W alone never create a V, so V::m() is never run through this call site. Note that X::m() could also run if some other code assigned a new X() to o: the declared type W allows W, V or X. One source line, several bodies; that is why OO testing must think about types, not just lines.'),
      def('Polymorphic method; polymorphic call set (PCS)', 'If B inherits from A and both define <code>m()</code>, <code>m()</code> is polymorphic. For a call <code>x.m()</code> where <code>x</code> is declared as A, the set of methods that may execute is its <b>polymorphic call set</b>, here {A::m(), B::m()}.'),
      hd('Ways to inherit'),
      table(['Term', 'Meaning'], [
        ['<b>Extension</b> method', 'a new method name in the child that overrides nothing; the child <i>extends</i> its parent'],
        ['<b>Refining</b> method', 'overrides a parent method with new behaviour, does not call the overridden method, and stays semantically consistent with it'],
        ['<b>Subtype</b> inheritance', 'any B can replace an A for any client of A: the <b>substitution principle</b> (Liskov), an "is-a" relation (a chair is a piece of furniture)'],
        ['<b>Subclass</b> inheritance', 'B reuses A’s code without promising to meet A’s specification'],
      ]),
      co('key', 'Professionals use both kinds. For subtype inheritance, test that substitution really holds. Subclass inheritance has no firm guiding principle, which gives testers ample opportunity to find faults.'),
      hd('Unique issues'),
      list([
        'Methods are small and simple, so path-based unit criteria find less.',
        'The execution path depends on the <b>dynamic</b> type, unknown until run time (static analysis faces ' + L('undecidability', 'undecidable') + ' questions).',
        'Inheritance, polymorphism and dynamic binding introduce new fault types (' + L('oo-fault-types', 'OO fault types') + ').',
      ]),
      table(['Level', 'What is tested', 'Traditional name'], [
        ['Intra-method', 'one method', 'unit testing'],
        ['Inter-method', 'several methods of one class, in concert', 'module testing'],
        ['Intra-class', 'one class, usually as sequences of calls to its methods', '—'],
        ['Inter-class', 'several classes at once, to see how they interact', 'a kind of integration testing'],
      ], 'Four levels of class testing (Harrold & Rothermel; Gallagher & Offutt added inter-class).'),
      co('book', 'Most OO testing research addresses two problems: the ' + L('class-integration-test-order', 'integration order (CITO)') + ' and new or refined criteria, which are refinements of the book’s graph, logic and syntax criteria, e.g. ' + L('oo-coupling-criteria', 'OO coupling criteria') + ' and the OO ' + L('oo-mutation-operators', 'mutation operators') + '. The graph-coverage view of the same problem (covering each method in each class that can receive a call) is ' + L('inheritance-coverage', 'inheritance and polymorphism coverage') + '.'),
      quiz('Faults due to polymorphism and dynamic binding cannot be found at which level(s)?', [
        'Inter-class only',
        'Intra-method, inter-method and intra-class levels, because they need several classes coupled by inheritance',
        'Any level finds them equally',
        'System level only',
      ], 1, 'These faults arise from interactions among classes in a hierarchy (which version runs, whose state it touches), so they need inter-class testing.'),
      ex('Using the W/V/X code above, give the polymorphic call set of <code>o.m()</code> and of <code>o.n()</code> when o is declared as W, and again when o is declared as V. How many tests (one actual type each) does it take to run every member of the PCS of <code>o.m()</code> declared as W?', 'Declared W: PCS(o.m()) = {W::m, V::m, X::m}; PCS(o.n()) = {W::n, X::n} (V does not override n, so a V runs W::n). Declared V: PCS(o.m()) = {V::m}; PCS(o.n()) = {W::n}. Running every member of PCS(o.m()) for declared W takes 3 tests, one each with actual type W, V and X.', 'For each class the variable may hold, find the nearest class (itself or an ancestor) that defines the method.'),
    ],
  },
  {
    id: 'yo-yo-graph',
    title: 'The Yo-Yo Graph',
    module: 'practice-oo',
    kind: 'lesson',
    hook: 'With overriding, execution bounces up and down the inheritance hierarchy. The yo-yo graph draws one level per actual type and shows which versions really run.',
    aliases: ['yo-yo effect', 'yoyo graph', 'yo-yo'],
    prereqs: ['oo-testing-issues', 'call-graphs'],
    related: ['oo-fault-types', 'state-definition-faults', 'defs-and-uses'],
    bookRef: '§7.1.2, pp. 237–240',
    takeaways: [
      'The yo-yo graph shows, for each actual type, all new, inherited and overridden methods and the <b>actual</b> calls made.',
      'Bold arrows = calls that happen; light arrows = calls the source names but overriding redirects.',
      'Overriding one method can silently skip definitions an inherited method relies on: a data flow anomaly.',
    ],
    peek: [
      p('Execution can "bounce" up and down an inheritance hierarchy (the yo-yo effect). The yo-yo graph draws the hierarchy once per actual type, with an arrow per call; it makes visible which overriding version runs and where state that an ancestor expects is never defined.'),
      w('prc-yoyo', { actual: 'C' }),
    ],
    body: [
      co('intuition', 'Reading OO code is like reading a book where some paragraphs say "see the version of this paragraph in the sequel, if you are reading the sequel". Follow a single call and you jump between volumes, sometimes back and forth. That is the yo-yo effect.'),
      p('The widget runs the book’s three-class hierarchy. Here it is as Java, so you can check every bounce against the source (method bodies reduced to their calls, definitions and uses):'),
      code('java', `class A {                       // state t, u, v, w
  void d() { g(); }
  void g() { h(); }
  void h() { u = 1; w = 2; i(); }   // defines u and w
  void i() { use(u); j(); }
  void j() { use(w); v = 3; }       // defines v
  void l() { use(v); }
}
class B extends A {             // adds x
  void h() { x = 4; i(); }          // overrides h: no longer sets u, w
  void i() { use(x); super.i(); }
  void k() { l(); }
}
class C extends B {             // adds y
  void i() { y = 5; super.i(); }
  void j() { use(y); k(); }         // overrides j: no longer sets v
  void l() { use(v); }
}`, 'The yo-yo hierarchy (after the book’s Figure 7.2). A call to <code>o.d()</code> starts at the top.'),
      w('prc-yoyo', { actual: 'C' }, 'Choose the actual type, then step. Dashed arrows: the method the caller’s source names but that is overridden.'),
      predict('With actual type B, call <code>o.d()</code>. Which methods run, and which use of state has no preceding definition?', 'A::d → A::g → <b>B::h</b> → B::i → A::i (via super) → A::j. B::h overrides A::h and does not define A.u or A.w, so A::i’s use of u and A::j’s use of w have no definition: a data flow anomaly that never appears when testing A alone.'),
      def('Yo-yo graph', 'A graph defined on an inheritance hierarchy. Each class gets a <b>level</b> showing all its new, inherited and overridden methods; arrows go from caller to callee. The level for a class shows the calls actually made when the object has that actual type: bold arrows are actual calls, light arrows are calls that cannot happen because of overriding.'),
      co('book', 'For actual type C the book traces: A::g to B::h to C::i, back up through B::i to A::i, back down to C::j, up to B::k, and down to C::l. That is the yo-yo. Step through it above and you will also see C::l use A.v, which only A::j defines and which C’s own j() replaced.'),
      co('key', 'The graph is a testing tool, not just a picture: every level is a different integration of the same source, and every bounce is an interface between classes. Inter-class tests should exercise each level, and data flow along the bounces is exactly what ' + L('oo-coupling-dataflow', 'OO coupling data flow') + ' formalises.'),
      quiz('With actual type C, how many different classes’ methods run during the single call o.d()?', ['1', '2', '3', 'It cannot be known statically'], 2, 'A (d, g, i), B (h, i, k) and C (i, j, l): all three levels. For a <i>given</i> actual type it is known; what cannot be known statically is which actual type a variable will hold.'),
      ex('A developer "fixes" B’s anomaly by adding class <code>D extends B</code> that overrides only <code>h() { u = 1; w = 2; i(); }</code>. Trace <code>o.d()</code> for actual type D (list the methods in order) and name every use of state that has no preceding definition.', 'A::d → A::g → <b>D::h</b> (defines u, w) → B::i → A::i (via super) → A::j. The uses of u and w are now fine, but <b>B::i uses B.x</b>, which only B::h defined, and D::h overrides B::h. Fixing one missing definition by overriding introduced another: exactly why each level of the hierarchy needs its own inter-class tests.', 'D inherits i() from B. Which variable does B::i read, and which method used to define it?'),
    ],
  },
  {
    id: 'oo-fault-types',
    title: 'Inheritance and Polymorphism Faults: The Catalogue',
    module: 'practice-oo',
    kind: 'lesson',
    hook: 'Nine named faults and anomalies (ITU, SDA, SDIH, SDI, IISD, ACB1, ACB2, IC, SVA) that arise when descendants are used through their ancestors.',
    aliases: ['OO fault types', 'inheritance faults', 'polymorphism anomalies', 'data flow anomaly'],
    prereqs: ['yo-yo-graph', 'defs-and-uses'],
    related: ['itu-fault', 'state-definition-faults', 'construction-faults', 'state-visibility-anomaly', 'oo-mutation-operators'],
    bookRef: '§7.1.2, Table 7.1, pp. 240–247',
    takeaways: [
      'All nine assume a descendant is used <b>polymorphically</b> where an ancestor is expected.',
      'Most are <b>data flow anomalies</b>: a state variable used without a consistent prior definition along the actual call sequence.',
      'Groups: type use (ITU), state definition (SDA, SDIH, SDI, IISD), construction (ACB1, ACB2, IC), visibility (SVA).',
    ],
    peek: [
      table(['Acronym', 'Fault / anomaly'], [
        ['ITU', 'Inconsistent type use (context swapping)'], ['SDA', 'State definition anomaly'], ['SDIH', 'State definition inconsistency due to state variable hiding'],
        ['SDI', 'State defined incorrectly'], ['IISD', 'Indirect inconsistent state definition'], ['ACB1 / ACB2', 'Anomalous construction behaviour 1 / 2'],
        ['IC', 'Incomplete (failed) construction'], ['SVA', 'State visibility anomaly'],
      ]),
    ],
    body: [
      p('Inheritance helps reuse, but anecdotal evidence says inheritance problems are among the hardest to detect, diagnose and correct. Alexander and Offutt catalogued them. Every entry assumes the fault shows up through ' + L('oo-testing-issues', 'polymorphism') + ': an instance of a descendant is used in a context that expects the ancestor.'),
      co('intuition', 'Nearly all of these are the same story told nine ways: the author of the parent class assumed "when my method n() runs, v was set by my method m()". Some descendant breaks that assumption: by overriding m(), by hiding v, by constructing in a different order, or by calling things the parent never saw.'),
      predict('Before reading the catalogue: parent class P has <code>m()</code>, which sets field <code>v</code>, and <code>n()</code>, which reads it. List as many ways as you can in which a subclass could make P’s <code>n()</code> read a wrong or missing <code>v</code>.', 'The catalogue’s answers: override m() and forget to set v (SDA); declare its own field v so the override sets the wrong one (SDIH); set v, but to a different value (SDI); add a new method that changes v, called from an override (IISD); call m() or n() during construction before the fields exist (ACB1, ACB2, IC); or keep v private so only a chain of super calls can set it (SVA). Using one object both as the child and as the parent breaks it too (ITU).'),
      table(['Acronym', 'Name', 'One-line intuition', 'Lesson'], [
        ['ITU', 'Inconsistent type use (context swapping)', 'the same object is used as a Stack, then as a Vector, then as a Stack again', L('itu-fault', 'ITU')],
        ['SDA', 'State definition anomaly (possible postcondition violation)', 'an overriding method forgets to define state that ancestor methods rely on', L('state-definition-faults', 'state definition faults')],
        ['SDIH', 'State definition inconsistency (state variable hiding)', 'a child declares its own v, hiding the parent’s v; inherited methods still read the parent’s', L('state-definition-faults', 'state definition faults')],
        ['SDI', 'State defined incorrectly (possible postcondition violation)', 'the override defines the same variable, but computes it differently', L('state-definition-faults', 'state definition faults')],
        ['IISD', 'Indirect inconsistent state definition', 'a new (extension) method, called from an override, changes inherited state', L('state-definition-faults', 'state definition faults')],
        ['ACB1', 'Anomalous construction behaviour (1)', 'parent constructor calls an overridden method that uses the child’s not-yet-built state', L('construction-faults', 'construction faults')],
        ['ACB2', 'Anomalous construction behaviour (2)', 'parent constructor calls an overridden method that uses parent state not yet built', L('construction-faults', 'construction faults')],
        ['IC', 'Incomplete construction', 'a state variable is left undefined (or wrong) after construction', L('construction-faults', 'construction faults')],
        ['SVA', 'State visibility anomaly', 'private parent state can only be set through the chain of overridden methods', L('state-visibility-anomaly', 'SVA')],
      ], 'Table 7.1 of the book, with intuitions.'),
      co('key', 'Because they are data flow anomalies across method boundaries, the natural criteria are ' + L('oo-coupling-criteria', 'polymorphic coupling criteria') + ', and the natural fault models are the OO ' + L('oo-mutation-operators', 'mutation operators') + ' (hiding variable deletion, overriding method deletion, super keyword deletion, and so on).'),
      ex('Classify each snippet with one acronym from the table. (a) <code>class Shape { Shape() { draw(); } }</code> and <code>class Circle extends Shape { Point c = new Point(); void draw() { c.plot(); } }</code>. (b) <code>class Account { int cents; }</code> and <code>class Savings extends Account { int cents; void deposit(int x) { cents += x; } }</code>, where Account’s methods report <code>cents</code>. (c) <code>Savings.applyInterest()</code> overrides the parent’s, sets the balance, but rounds it to whole euros. (d) A <code>Stack</code> object is passed to a method that takes a <code>Vector</code> and removes element 0, then popped again.', '(a) <b>ACB1</b>: Shape’s constructor calls the overridden draw(), which uses Circle’s field c before Circle’s initialiser has run (c is null). (b) <b>SDIH</b>: Savings declares its own cents, hiding Account’s; deposit() updates the copy that Account’s methods never read. (c) <b>SDI</b>: the same state is defined, just not equivalently; no variable is left undefined. (d) <b>ITU</b>: one object used as a Stack, then as a Vector, then as a Stack again.', 'Ask: is a constructor involved? Is there a second variable with the same name? Is a definition missing, or present but different? Is one object used in two type contexts?'),
      quiz('Which statement is true of all nine?', [
        'They can be found by unit testing a single class',
        'They only occur in C++',
        'They appear when a descendant instance is used where an ancestor instance is expected',
        'They are always detected by the compiler',
      ], 2, 'The catalogue assumes substitution of descendants for ancestors; that is what makes them invisible to single-class tests. Most apply to all OO languages, though details vary.'),
    ],
  },
  {
    id: 'itu-fault',
    title: 'ITU: Inconsistent Type Use (Context Swapping)',
    module: 'practice-oo',
    kind: 'lesson',
    hook: "A Stack that inherits from Vector works as a Stack and as a Vector, but not when one object is used as both. Inherited methods can break the child’s rules.",
    aliases: ['ITU', 'inconsistent type use', 'context swapping'],
    prereqs: ['oo-fault-types'],
    related: ['oo-testing-issues', 'state-definition-faults'],
    bookRef: '§7.1.2, Fig. 7.4, Table 7.2, pp. 240–242',
    takeaways: [
      'In ITU the descendant overrides <b>nothing</b>, so used as the ancestor it behaves exactly like the ancestor.',
      'Trouble comes when one instance is used in <b>several contexts</b> (as C, then as T, then as C) and ancestor methods break the descendant’s integrity constraints.',
      'Classic example: <code>java.util.Stack</code> extends <code>Vector</code>.',
    ],
    peek: [
      p('ITU: a descendant (Stack) adds extension methods but overrides nothing from its ancestor (Vector). Each use alone is fine; swapping contexts on the same object (push as a Stack, remove-from-middle as a Vector, pop as a Stack) violates the Stack’s rules.'),
    ],
    body: [
      code('java', `void f(Stack s) {
  s.push("s1"); s.push("s2"); s.push("s3");
  g(s);              // s is passed where a Vector is expected
  s.pop();           // "s3": still looks fine
  s.pop();           // "s1" -- but "s2" was pushed after it: LIFO is broken
  s.pop();           // the stack is already empty: failure
}
void g(Vector v) {
  v.removeElementAt(v.size() - 2);   // legal for a Vector: removes from the middle
}`, 'A variant of the book’s Table 7.2. Stack inherits removeElementAt from Vector and overrides nothing.'),
      predict('Neither <code>Stack</code> nor <code>Vector</code> has a bug in isolation. Where exactly does the fault "live", and which line is the first failure?', 'It lives in the <i>design</i> that lets a Stack be used as a Vector (subclass rather than subtype inheritance). The first pop still returns "s3", so the infection hides for a moment; the second pop returns "s1" although "s2" was pushed later, violating the stack integrity constraint; the third pop fails outright because the stack is empty.'),
      def('Inconsistent type use (ITU)', 'A descendant class C overrides no inherited method, so an instance of C used where ancestor T is expected behaves exactly like a T. Anomalous behaviour arises when the same instance is used in multiple contexts (coerced to T, then back to C) and C’s extension methods and T’s methods both define the inherited state, leaving it inconsistent with C’s constraints.'),
      table(['Method', 'Calls', 'Effect on Vector’s array'], [
        ['Vector::insertElementAt', '—', 'def, use'], ['Vector::removeElementAt', '—', 'def, use'],
        ['Stack::push', 'Vector::insertElementAt', 'def, use (indirectly)'], ['Stack::pop', 'Vector::removeElementAt', 'def, use (indirectly)'],
      ], 'Both classes define the same state through different rules (Figure 7.4).'),
      co('key', 'Test for ITU by deliberately <b>swapping contexts</b>: create a descendant object, pass it to code written for the ancestor, then keep using it as the descendant and check the descendant’s invariants (an ' + L('oracle-consistency-checks', 'invariant check') + ' after each call is the ideal oracle).'),
      quiz('Which change to the design removes the ITU risk in the Stack example?', [
        'Make Stack override every Vector method to throw an exception',
        'Make Stack hold a Vector as a private field (composition) instead of inheriting from it',
        'Make pop() synchronised',
        'Add more push tests',
      ], 1, 'With composition, a Stack is no longer a Vector, so no client can use it as one. (Overriding everything to throw is possible but breaks substitutability, a different problem.)'),
      ex('<code>class SortedList extends ArrayList&lt;Integer&gt;</code> adds <code>insert(int x)</code>, which puts x in order, and overrides nothing. Write a context-swapping test that reveals an ITU failure: the call sequence and the check.', 'For example: <code>SortedList s = new SortedList(); s.insert(5); s.insert(9);</code> then pass it as a plain list, <code>List&lt;Integer&gt; l = s; l.add(0, 42);</code> (legal for ArrayList), then use it as a SortedList again: <code>s.insert(7);</code> and check the invariant "s is ascending". It fails: if insert puts x before the first larger element, the list becomes [7, 42, 5, 9]. Neither class has a bug alone; the swap of contexts broke SortedList’s rule.', 'Create the descendant, use an inherited ancestor method that ignores the descendant’s rule, then use it as the descendant and check its invariant.'),
    ],
  },
  {
    id: 'state-definition-faults',
    title: 'State Definition Faults: SDA, SDIH, SDI and IISD',
    module: 'practice-oo',
    kind: 'lesson',
    hook: 'An ancestor method expects state set by another ancestor method. Overriding, hiding or extending in a descendant can skip, shadow or corrupt that definition.',
    aliases: ['SDA', 'SDIH', 'SDI', 'IISD', 'state definition anomaly', 'state variable hiding', 'state defined incorrectly', 'indirect inconsistent state definition'],
    prereqs: ['oo-fault-types', 'du-paths'],
    related: ['yo-yo-graph', 'oo-coupling-dataflow', 'oo-mutation-operators'],
    bookRef: '§7.1.2, Fig. 7.5–7.6, pp. 241–244',
    takeaways: [
      '<b>SDA</b>: a refining method does not define inherited state the way the overridden one did; later ancestor uses find no definition.',
      '<b>SDIH</b>: a child’s local variable hides the inherited one; the child defines its own copy, inherited methods read the original.',
      '<b>SDI</b>: the override defines the same variable, but not semantically equivalently: a behaviour anomaly rather than a data flow one.',
      '<b>IISD</b>: an extension method, reachable from an override, defines inherited state inconsistently.',
    ],
    peek: [
      p('Four ways a descendant breaks the parent’s def-use assumptions. SDA: the override skips a definition. SDIH: a hiding variable soaks up the definition. SDI: the definition is computed differently. IISD: a new method reached from an override changes inherited state.'),
    ],
    body: [
      p('Setting (Figure 7.5): class <b>W</b> has state <code>v</code> and <code>u</code>; <code>W::m()</code> defines v, <code>W::n()</code> uses v, and <code>m(); n()</code> is a valid call sequence. <b>X</b> extends W and refines <code>n()</code> (still using v). <b>Y</b> extends W, adds state <code>w</code>, and refines <code>m()</code>.'),
      code('java', `class W { protected int v, u;
  void m() { v = 1; }                 // def v
  void n() { use(v); } }              // use v
class X extends W { int x;
  void n() { use(v); x = 2; } }       // consistent: still relies on m() having set v
class Y extends W { int w;
  void m() { w = 3; } }               // SDA: forgot to define v!

W o = new Y();  o.m();  o.n();        // n() uses v, but no m() defined it
                                      // (Java quietly reads the default 0: no crash, just a wrong answer)`, 'SDA in miniature. Because Java gives fields a default value, the anomaly produces no exception, which is one reason such faults escape tests.'),
      predict('Call <code>m(); n()</code> on an instance of Y, and then on an instance where Y declares its own <code>int v</code> and <code>Y::m()</code> sets it. Do the two situations differ?', 'First case (SDA): Y::m() never defines W.v, so W::n()’s use of v has no definition. Second case (SDIH): Y::m() defines <i>Y’s</i> v, which hides W’s; the inherited W::n() still reads W.v, which is still undefined. The code "looks" right in the second case, which makes it nastier.'),
      w('prc-yoyo', { preset: 'sda', actual: 'Y' }, 'SDA: W::run() is a template method that calls m() then n(). Step through actual types W, X and Y. Only Y, whose m() forgets W.v, breaks.'),
      w('prc-yoyo', { preset: 'sdih', actual: 'Y' }, 'SDIH: now Y declares its own v and Y::m() defines Y.v. Watch the log: the definition lands in Y.v, while the inherited W::n() still reads W.v.'),
      def('State definition anomaly (SDA)', 'The state interactions of a descendant are not consistent with its ancestor: a refining method does not provide definitions of inherited state variables consistent with those of the overridden method, so a data flow anomaly exists for some valid call sequence of the ancestor.'),
      def('State definition inconsistency due to state variable hiding (SDIH)', 'A descendant introduces a variable with the same name as an inherited one, hiding it. If a method that normally defines the inherited v is overridden and now defines the local v, inherited methods that use v see no definition.'),
      def('State defined incorrectly (SDI)', 'An overriding method defines the same state variable v as the overridden method, but its computation is not semantically equivalent, so state-dependent behaviour of the ancestor changes. Not a data flow anomaly, a potential behaviour anomaly.'),
      def('Indirect inconsistent state definition (IISD)', 'A descendant adds an extension method that defines an inherited state variable. Inherited methods cannot call it directly, but an <b>overriding</b> method can, introducing an effect on ancestor state that is not equivalent to the overridden method’s.'),
      code('java', `class T { protected int x, y;          // y starts at 0
  void m() { x = 0; }                   // T::m defines x only
  int n()  { return 100 / (y + 1); } }  // T's author relies on y never being -1
class D extends T {
  void e() { y = -1; }                  // extension method: defines inherited y
  void m() { x = 0; e(); } }            // override calls e(): y changes behind T's back

T o = new D();  o.m();  o.n();          // 100 / 0: ArithmeticException`, 'IISD (after the book’s Figure 7.6): T::m() cannot call e(), but D::m() can, and T::n() breaks.'),
      co('key', 'All four are invisible when each class is tested alone and visible only along the actual call sequences of a descendant used as its ancestor. The ' + L('yo-yo-graph', 'yo-yo graph') + ' shows those sequences; ' + L('oo-coupling-criteria', 'APC/APCDU') + ' force tests through them; and the ' + L('oo-mutation-operators', 'OO mutation operators') + ' model them: overriding method deletion and super keyword deletion mimic SDA, hiding variable deletion and insertion mimic SDIH.'),
      quiz('An override computes <code>balance</code> as before but rounds to whole euros, while the parent kept cents. No variable is left undefined. Which fault type is this?', ['SDA', 'SDIH', 'SDI', 'IISD'], 2, 'The same variable is defined by both versions, just not equivalently: state defined incorrectly. There is no data flow anomaly, but ancestor behaviour that depends on cents may change.'),
      ex('For the T/D code above, write the shortest test that reveals the IISD: what object, which calls, and what does it observe? Then say why every test of T alone passes.', '<code>T o = new D(); o.m(); o.n();</code> The call o.m() runs D::m(), which calls e() and sets y = −1; o.n() then computes 100 / 0 and throws ArithmeticException. With a real T, m() never touches y, so y stays 0 and n() returns 100: no test of T alone can ever reach the bad state.', 'The fault needs a D used through a T reference, and a call to n() after m().'),
    ],
  },
  {
    id: 'construction-faults',
    title: 'Construction Faults: ACB1, ACB2 and IC',
    module: 'practice-oo',
    kind: 'lesson',
    hook: "A parent constructor that calls an overridable method runs the child’s version before the child is built. Undefined state from constructors sets traps.",
    aliases: ['ACB1', 'ACB2', 'anomalous construction behavior', 'anomalous construction behaviour', 'incomplete construction'],
    prereqs: ['oo-fault-types'],
    related: ['yo-yo-graph', 'state-definition-faults', 'defs-and-uses'],
    bookRef: '§7.1.2, Fig. 7.7, Table 7.3, pp. 244–246',
    takeaways: [
      'In Java and C#, a polymorphic call inside a constructor runs the version <b>closest to the object being built</b>, even before the child’s fields are initialised.',
      '<b>ACB1</b>: the child’s override uses the child’s own state, not yet constructed. <b>ACB2</b>: it uses inherited state the parent constructor has not set yet.',
      'Calling polymorphic methods from constructors is unsafe and makes construction non-deterministic from the parent’s author’s view.',
      '<b>IC</b>: after construction some state is wrong or undefined (e.g. an abstract class expecting subclasses to set it later).',
    ],
    peek: [
      p('ACB1/ACB2: a parent constructor calls an overridable method; the child’s override runs before the child (ACB1) or the needed parent state (ACB2) is constructed. IC: a constructor leaves a state variable undefined or wrong, creating a data flow anomaly with the first method that uses it.'),
      w('prc-yoyo', { preset: 'acb' }),
    ],
    body: [
      code('java', `class C {
  C() { f(); }                    // constructor calls a polymorphic method
  void f() { /* C's own setup */ }
}
class D extends C {
  private int[] buffer = new int[10];   // initialised AFTER super() returns
  void f() { buffer[0] = 1; }           // runs during C() -- buffer is still null!
}
new D();   // NullPointerException inside C's constructor`, 'ACB1 in Java: field initialisers of D run after C’s constructor.'),
      w('prc-yoyo', { preset: 'acb' }, 'Actual type D: the yo-yo goes D() → C() → back down to D::f, which uses D.x before D() defines it. Then choose C: constructing a plain C runs C::f, and nothing goes wrong.'),
      predict('Why can the author of class C not prevent this, even in principle?', 'Because C’s author cannot know which subclasses will exist, which version of <code>f()</code> will run, or which state that version uses. The call in the constructor is dispatched on the actual type of the object being built. Any future subclass can introduce the anomaly.'),
      def('Anomalous construction behaviour 1 (ACB1)', 'The constructor of ancestor C calls a locally defined polymorphic method f(); descendant D overrides f(). Constructing a D runs D::f() from C’s constructor, before D’s state is constructed. A data flow anomaly arises if D::f() uses D’s state (unless defaults suffice) or if D::f()’s preconditions do not hold yet.'),
      def('Anomalous construction behaviour 2 (ACB2)', 'As ACB1, but the overriding D::f() uses state variables <b>inherited from C</b> that C has not yet constructed at the point its constructor calls f(). Whether it bites depends on the order in which C constructs its state and when it calls f().'),
      def('Incomplete (failed) construction (IC)', 'After construction, the object’s initial state is wrong or undefined: either a state variable gets an incorrect initial value, or its initialisation is overlooked, giving a data flow anomaly between the constructor and each method that first uses the variable.'),
      code('java', `abstract class AbstractFile {
  FileHandle fd;                        // not initialised by any constructor
  abstract void open();                 // intent: subclasses define fd here
  void read()  { fd.read(); }           // uses fd
  void write() { fd.write(); }          // uses fd
}
class SocketFile extends AbstractFile {
  void open() { fd = new Socket(); }    // fine, IF open() is always called first
}`, 'IC in the style of the book’s Table 7.3: read() straight after construction fails.'),
      co('pitfall', 'In C++ uninitialised members hold garbage; in Java they hold defaults (null, 0), which can hide IC until the first dereference. Either way, the data flow anomaly exists in the design, and a new subclass that forgets to set <code>fd</code> brings it to life.'),
      p('Language matters for ACB1. In Java and C#, a virtual call inside a base constructor runs the descendant’s override, as shown above. In C++ it runs the <i>base</i> class’s own version, because during the base constructor the object is still only a base object; the book hedges with "most common object-oriented languages" for this reason.'),
      today('Static analysers flag the ACB pattern directly: SonarQube and SpotBugs both have rules against calling overridable methods from a constructor, and IDEs such as IntelliJ IDEA warn about it as you type. A test still needs the right subclass to show the failure; the rule just points at where to look.'),
      quiz('In ACB2, which state does the overriding method use before it is constructed?', ['The child’s own new variables', 'Variables inherited from the parent', 'Static variables only', 'Local variables of the constructor'], 1, 'ACB1 is about the child’s own state; ACB2 is about state inherited from the parent that the parent constructor has not initialised yet.'),
      ex('Fix the ACB1 in the C/D Java example <b>without editing C</b>, then name one change to C that would remove the risk for every future subclass.', 'Inside D, make f() safe to run before D’s initialisers: <code>void f() { if (buffer == null) buffer = new int[10]; buffer[0] = 1; }</code> (or move the work out of f() into D’s constructor, after super()). For all future subclasses, change C: do not call an overridable method from its constructor (make f() private or final, or call it from a separate init() that clients invoke after construction).', 'D’s field initialiser runs only after C() returns. What must D::f() not assume?'),
    ],
  },
  {
    id: 'state-visibility-anomaly',
    title: 'SVA: State Visibility Anomaly',
    module: 'practice-oo',
    kind: 'lesson',
    hook: "With the parent’s state private, a grandchild can set it only via the chain of overridden methods. Skip one super call and the state silently goes stale.",
    aliases: ['SVA', 'state visibility anomaly'],
    prereqs: ['oo-fault-types'],
    related: ['state-definition-faults', 'oo-mutation-operators'],
    bookRef: '§7.1.2, Fig. 7.8, pp. 246–247',
    takeaways: [
      'Private state in A can only be defined by A’s own methods.',
      'An override in a descendant must call the overridden method (and so on up the chain) to keep A’s state right.',
      'If B also overrides, C::m() depends on B::m() calling A::m(): C has <b>no direct control</b>.',
    ],
    peek: [
      p('SVA: A has private v, set by polymorphic A::m(). If C (grandchild) overrides m(), the only way to set v is a super call chain C::m() → B::m() → A::m(). Every overriding method must call the one it overrides, or A’s state is not defined.'),
    ],
    body: [
      code('java', `class A { private int v;  void m() { v = compute(); } }
class B extends A { void m() { log(); super.m(); } }      // must call super.m()
class C extends B { void m() { check(); super.m(); } }    // relies on B doing so too`, 'The chain of super calls that keeps A.v defined.'),
      predict('B’s author removes <code>super.m()</code> from B::m() in a refactoring. C’s code is unchanged and correct. What happens to C instances?', 'C::m() calls B::m(), which no longer calls A::m(): A.v is never updated for B or C objects. C’s author cannot fix this locally because v is private to A; the anomaly is out of C’s control. Mutation operator "super keyword deletion" (and "overriding method deletion") model exactly this.'),
      def('State visibility anomaly (SVA)', 'State variables of ancestor A are private, and polymorphic A::m() defines A::v. A descendant that overrides m() cannot define v directly; it must call the overridden method. With several overriding levels, correctness depends on every override calling its parent’s version.'),
      co('key', 'The only way to be sure no anomaly arises when private state is present: <b>every overriding method calls the method it overrides</b>. Tests should exercise each level of the hierarchy and check the ancestor’s observable effects, an argument for good ' + L('testability-technologies', 'observability') + ' in class design.'),
      quiz('Why is SVA more dangerous with three levels than with two?', [
        'Private variables become public at the third level',
        'C::m() depends on B::m() calling A::m(), which C cannot see or control',
        'The compiler rejects three-level hierarchies',
        'It is not more dangerous',
      ], 1, 'With two levels the overrider calls the definer directly. With three, correctness depends on an intermediate class’s implementation detail.'),
      ex('The OO mutation operator "super keyword deletion" (SKD) removes <code>super.m()</code> from B::m(). Write a test, using only public methods, that kills that mutant. Assume A offers <code>int value()</code>, which returns v.', '<code>C c = new C(); c.m(); assertEquals(expected, c.value());</code> with an input where <code>compute()</code> gives a value other than v’s initial value. On the original, C::m() → B::m() → A::m() updates v. On the mutant the chain stops at B, v keeps its old value, and the assertion fails. A test that never checks v’s effect (or uses an input where compute() returns the initial value) lets the mutant live.', 'The test must reach C::m(), make A’s v change, and observe it.'),
    ],
  },
);

// =====================================================================================
// Module: practice-oo-dataflow
// =====================================================================================
concepts.push(
  {
    id: 'oo-coupling-dataflow',
    title: 'OO Data Flow: Indirect Defs, Uses and Type Families',
    module: 'practice-oo-dataflow',
    kind: 'lesson',
    hook: "o.m() can define an object’s state with no assignment in sight. Indirect definitions and uses, over every method that might run, extend coupling to objects.",
    aliases: ['i-def', 'i-use', 'indirect definition', 'indirect use', 'type family', 'satisfying set', 'declared type', 'actual type'],
    prereqs: ['coupling-du-pairs', 'oo-testing-issues'],
    related: ['coupling-sequences', 'oo-coupling-criteria', 'state-definition-faults', 'interprocedural-du-pairs'],
    bookRef: '§7.1.2 (Testing inheritance, polymorphism and dynamic binding), pp. 247–249',
    takeaways: [
      '<code>A o = new B();</code>: A is the <b>declared</b> (base) type, B the <b>actual</b> (instantiated) type, always in A’s <b>type family</b>.',
      'Calling <code>o.m()</code> is an <b>indirect definition</b> (i-def) of o if m() defines a state variable, an <b>indirect use</b> (i-use) if it reads one.',
      'The <b>satisfying set</b> of a call = m() plus every method that overrides it; static analysis considers all of them.',
    ],
    peek: [
      p('Recall ' + L('coupling-du-pairs', 'coupling du-pairs') + ': a last-def in one method reaching a first-use in another. With objects, defs and uses happen <i>inside</i> called methods (i-defs, i-uses), and which method runs depends on the actual type, so analysis ranges over the call’s <b>satisfying set</b> within the declared type’s <b>type family</b>.'),
    ],
    body: [
      co('intuition', 'In <code>cart.add(item); total = cart.sum();</code> there is no visible assignment to the cart’s fields, yet <code>add</code> defined its state and <code>sum</code> used it. Data flow is hiding behind method calls, and with polymorphism we do not even know which <code>add</code> runs.'),
      predict('Suppose <code>DiscountCart extends Cart</code> overrides <code>add</code> and stores discounted prices in a second list, while <code>sum()</code> is inherited. A test suite exercises <code>cart.add(item); total = cart.sum();</code> thoroughly with a plain Cart. What has it never tested?', 'The def-use pair that exists only for a DiscountCart: the definitions made by DiscountCart::add reaching the uses in the inherited Cart::sum. Whether sum() reads the list that add() actually updated is a question about that pairing, and it is never asked unless some test binds cart to a DiscountCart. The same call site has different def-use pairs for different actual types.'),
      p('Recall from graph coverage: a <b>coupling-def</b> is a last definition in one method that can reach a first use, the <b>coupling-use</b>, in another; a <b>coupling path</b> is a def-clear path from one to the other (' + L('coupling-du-pairs', 'coupling du-pairs') + '; ' + L('interprocedural-du-pairs', 'beyond coupling') + ' sketches the full inter-procedural version). OO programs need three refinements.'),
      def('Declared vs actual type; type family', 'In <code>A o = new B();</code> the <b>declared</b> (base) type of o is A and its <b>actual</b> (instantiated) type is B, which must be A or a descendant. Every class defines a <b>type family</b>: itself and all its descendants. For W with children X and Z, and Y below X: family(W) = {W, X, Y, Z}, family(X) = {X, Y}, family(Y) = {Y}, family(Z) = {Z}.'),
      def('Indirect definition / use', 'An object o is <b>defined</b> when one of its state variables is defined. An <b>indirect definition (i-def)</b> of o occurs when a method m() called through o defines a state variable v; an <b>indirect use (i-use)</b> when m() references v.'),
      def('Satisfying set', 'For a polymorphic call to m() through reference o: the set of methods that override m(), plus m() itself. It is finite and can be computed statically.'),
      p('Example (book Figure 7.10): in a method with <code>o = FactoryForW(); o.m(); o.n();</code>, the satisfying set of <code>o.m()</code> is {W.m(), X.m(), Y.m(), Z.m()}, and'),
      code('text', `i-def(2, o, m()) = { (W.m(), {W.v}),  (X.m(), {W.v, X.x}),  (Y.m(), {W.v, Y.w}),  (Z.m(), {W.v}) }
i-use(2, o, m()) = { }                       -- no version of m() reads state
i-use(3, o, n()) = { (W.n(), {W.v}),  (Z.n(), {W.v}) }`, 'Each pair: a method that may run, and the state variables it defines (or uses).'),
      today('Everyday coverage tools (JaCoCo, Istanbul, coverage.py) report lines and branches; none measures i-defs, coupling sequences or the OO coupling criteria. The practical habit that approximates them is running one set of tests against every implementation of a type: an abstract test class that each subclass’s tests extend, or a JUnit 5 <code>@ParameterizedTest</code> fed with one instance of each subclass.'),
      co('key', 'The hard part of OO data flow is <b>static nondeterminism</b>: one call site can reach several methods, and dynamic binding hides which until run time. Considering the whole satisfying set is how analysis stays safe.'),
      quiz('o is declared as X in the family above (W ← X ← Y). Which actual types can o have?', ['W, X, Y, Z', 'X and Y', 'X only', 'W and X'], 1, 'family(X) = {X, Y}. A variable can refer only to instances of its declared type or its descendants.'),
      ex('Using the W/X/Y/Z example, let o be declared as <b>X</b> instead of W. Give (a) the satisfying set of <code>o.m()</code>, (b) i-def(2, o, m()), (c) the satisfying set of <code>o.n()</code> and i-use(3, o, n()), and (d) the variables that couple m() to n() when o’s actual type is Y.', '(a) family(X) = {X, Y}, so the satisfying set is {X.m(), Y.m()}: W.m() and Z.m() can no longer run. (b) {(X.m(), {W.v, X.x}), (Y.m(), {W.v, Y.w})}. (c) Neither X nor Y overrides n(), so both bind to W.n(): satisfying set {W.n()}, i-use(3, o, n()) = {(W.n(), {W.v})}. (d) Y.m() defines {W.v, Y.w}, W.n() uses {W.v}: they couple through {W.v}.', 'Restrict every set to the type family of X; a class that does not define a method runs its nearest ancestor’s version.'),
    ],
  },
  {
    id: 'coupling-sequences',
    title: 'Coupling Sequences and Binding Triples',
    module: 'practice-oo-dataflow',
    kind: 'lesson',
    hook: "f() calls o.m() then o.n(): m defines state, n uses it. Which methods really run, and which variables couple them, depends on the actual type of o.",
    aliases: ['coupling sequence', 'coupling method', 'antecedent method', 'consequent method', 'coupling set', 'context variable', 'transmission set', 'binding triple', 'polymorphic coupling path', 'indirect-def sub-path', 'transmission sub-path', 'indirect-use sub-path'],
    prereqs: ['oo-coupling-dataflow'],
    related: ['oo-coupling-criteria', 'yo-yo-graph', 'coupling-du-pairs', 'du-paths'],
    bookRef: '§7.1.2 (Analyzing polymorphic paths), pp. 249–254',
    takeaways: [
      'A <b>coupling sequence</b> s<sub>j,k</sub>: in coupling method f(), node j calls the <b>antecedent</b> m() (defines), node k the <b>consequent</b> n() (uses), through the same <b>context variable</b> o.',
      'The <b>coupling set</b> = variables i-defined by m() and i-used by n(): it depends on the actual type.',
      'Coupling paths = indirect-def sub-path × transmission sub-path × indirect-use sub-path.',
      'A <b>binding triple</b> (p, q, coupling set) exists for the declared type and for each family member that overrides m() or n().',
    ],
    peek: [
      p('Coupling sequence: f() calls o.m() (antecedent, at node j) then o.n() (consequent, at node k). Coupling set = i-defs(m) ' + L('math-notation', '∩') + ' i-uses(n) for the actual type of o. Binding triples list, for each relevant actual type, the m() and n() versions that run and their coupling variables.'),
      w('prc-coupling', {}),
    ],
    body: [
      co('analogy', 'A relay race. Runner m() carries a baton (a value stored in the object) and hands it to runner n() at the exchange zone, and both run in the same lane, the object o. Which runners actually run depends on the team you field (the actual type of o), and the handover fails if the baton is dropped or swapped in between.', 'The relay handover'),
      p('Recall ' + L('coupling-du-pairs', 'coupling du-pairs') + ': a <b>last definition</b> in one method reaching a <b>first use</b> in another along a ' + L('du-paths', 'def-clear path') + '. Here both hide inside methods called through one object.'),
      def('Coupling sequence', 'A pair of nodes (j, k) in a <b>coupling method</b> f() that call two methods in sequence through the same instance: the <b>antecedent</b> method m() at j defines a variable, and the <b>consequent</b> method n() at k uses it. The object reference o through which both are called is the <b>context variable</b>.'),
      predict('In f(), o is declared as A, and o’s actual type B overrides n() but not m(). Which versions run at nodes j and k, and could the variables that couple them differ from those coupling A.m() and A.n()?', 'Node j runs A.m() (B inherits it) and node k runs B.n(). Yes, the coupling can change completely: B.n() may read fields that A.n() never touched, so a definition in A.m() that never mattered for an A becomes the one that matters for a B. The variables that link the two calls depend on the actual type.'),
      def('Coupling set; coupling variables', 'For a coupling sequence s<sub>j,k</sub> and actual type t, the coupling set is the intersection of the variables i-defined by m() and i-used by n() as bound for t. Its members are the <b>coupling variables</b>.'),
      p('A coupling path is built from three pieces, and the set of coupling paths is the cross product of the three sets:'),
      list([
        '<b>indirect-def sub-path</b>: inside the antecedent m(), from the last (indirect) definition of a coupling variable to m()’s exit;',
        '<b>transmission sub-path</b>: inside f(), from node j to node k, with neither the coupling variable nor the context variable redefined (annotated with a <b>transmission set</b> such as [o, o.v] of variables kept def-clear);',
        '<b>indirect-use sub-path</b>: inside the consequent n(), from its entry to the first (indirect) use.',
      ], true),
      p('The book’s Figure 7.13 hierarchy as Java, with the interesting nodes named by letters:'),
      code('java', `class A {
  int u, v;
  void m() {
    v = 1;            // node e: last def of A.v
    u = 2;            // node f: last def of A.u
  }
  void n() {
    use(v);           // node g: first use of A.v
  }
}
class B extends A {
  void n() {
    use(u);           // node h: first use of A.u
  }
  void l() { use(v); }
}
class C extends B {
  void m() {
    u = 3;            // node i: last def of A.u
  }
}
void f(A o) {         // the coupling method
  o.m();              // node j: antecedent call
  // ...              // transmission: o, o.u and o.v are not redefined here
  o.n();              // node k: consequent call
}`, 'A coupling sequence s<sub>j,k</sub> in f(), and the three classes o may be bound to.'),
      steps('Tracing the coupling path for actual type B', [
        ['1. Bind', 'B does not override m(), so node j runs <b>A.m()</b>; B overrides n(), so node k runs <b>B.n()</b>. A.m() defines {A.u, A.v}, B.n() uses {A.u}: the coupling set is <b>{A.u}</b>.'],
        ['2. Indirect-def sub-path', 'Inside A.m(), from the last definition of A.u (node f) to the exit: <code>A.m(f), A.m(exit)</code>.'],
        ['3. Transmission sub-path', 'Inside f(), from the return of the call at j to the call at k: <code>f(j.return), f(k.call)</code>. Its transmission set is [o, A.u]: neither the context variable nor the coupling variable may be redefined on the way.'],
        ['4. Indirect-use sub-path', 'Inside B.n(), from its entry to the first use of A.u (node h): <code>B.n(entry), B.n(h)</code>.'],
        ['5. Concatenate', 'Coupling path for B: <code>A.m(f), A.m(exit), f(j.return), f(k.call), B.n(entry), B.n(h)</code>.'],
      ]),
      p('For actual type <b>A</b> the coupling set is {A.v} and the path is <code>A.m(e), A.m(exit), f(j.return), f(k.call), A.n(entry), A.n(g)</code>; it passes f, which does not redefine v. That is the book’s Table 7.4 row for A.'),
      predict('Now take actual type <b>C</b>. Which m() and n() run, what is the coupling set, and what is the coupling path? Why is the coupling set not {A.v}?', 'C overrides m(), so node j runs <b>C.m()</b>; C does not override n(), and its nearest ancestor that does is B, so node k runs <b>B.n()</b>. C.m() defines only A.u, B.n() uses A.u: coupling set {A.u}. Path: <code>C.m(i), C.m(exit), f(j.return), f(k.call), B.n(entry), B.n(h)</code>. A.v is not coupled because C.m() never defines it and B.n() never uses it: changing the actual type changed both methods and the variable that matters.'),
      w('prc-coupling', {}, 'The same bindings for every class in A’s family (plus D, which overrides neither method).'),
      def('Binding triple', 'For a coupling sequence, a triple (p, q, S): the antecedent and consequent methods that execute for a particular binding of the context variable to an instance of type t, and the resulting set S of coupling variables. There is one triple for the declared type (or, if abstract, its nearest concrete descendant) and one for each class in the family that defines an overriding method for m() or n().'),
      table(['t', 'p', 'q', 'coupling set'], [['A', 'A.m()', 'A.n()', '{A.v}'], ['B', 'A.m()', 'B.n()', '{A.u}'], ['C', 'C.m()', 'B.n()', '{A.u}']], 'Binding triples for the book’s example (Table 7.5).'),
      co('book', 'Table 7.4 notation: <code>A.m(e)</code> is node e inside A.m(); <code>f(j.return)</code> and <code>f(k.call)</code> are the return from the call at j and the call at k inside f(). Polymorphic coupling paths take each binding triple in turn, as you did for A, B and C.'),
      quiz('A new class G extends C and overrides only <code>l()</code>. Does it add a binding triple for this coupling sequence?', ['Yes, every family member gets one', 'No: it overrides neither m() nor n(), so it binds exactly like C', 'Only if l() uses A.u', 'Only if G is abstract'], 1, 'Only classes that override the antecedent or the consequent can change which methods run at j and k.'),
      ex('Add <code>class E extends B { void n() { use(u); /* node p */ use(v); /* node q */ } }</code>. Give E’s binding triple, and its coupling path for each coupling variable.', 'E does not override m(), so j runs A.m(); E overrides n(), so k runs E.n(). Triple: (A.m(), E.n(), {A.u, A.v}). One coupling path per variable: for A.u, <code>A.m(f), A.m(exit), f(j.return), f(k.call), E.n(entry), E.n(p)</code>; for A.v, <code>A.m(e), A.m(exit), f(j.return), f(k.call), E.n(entry), E.n(q)</code>. E is also a new feasible class for APC, because it overrides the consequent.', 'Bind first (which m() and n() run for an E?), intersect defs and uses, then build the three sub-paths once per coupling variable.'),
    ],
  },
  {
    id: 'oo-coupling-criteria',
    title: 'OO Coupling Criteria: ACS, APC, ACDU, APCDU',
    module: 'practice-oo-dataflow',
    kind: 'lesson',
    hook: "Four data flow criteria for polymorphism: cover every coupling sequence, with every relevant actual type, for every coupling variable, or all at once.",
    aliases: ['ACS', 'APC', 'ACDU', 'APCDU', 'All-Coupling-Sequences', 'All-Poly-Classes', 'All-Coupling-Defs-Uses', 'All-Poly-Coupling-Defs-Uses'],
    prereqs: ['coupling-sequences', 'all-uses-coverage'],
    related: ['graph-subsumption', 'oo-fault-types', 'coupling-du-pairs'],
    bookRef: '§7.1.2 (Object-oriented testing criteria), Defs. 7.53–7.56, pp. 254–256',
    takeaways: [
      '<b>ACS</b>: every coupling sequence in f() is covered by some test (no polymorphism considered).',
      '<b>APC</b>: every coupling sequence with <b>every class</b> in the context’s family that can change the binding.',
      '<b>ACDU</b>: every coupling variable’s last defs reach its first uses along some coupling path.',
      '<b>APCDU</b>: all coupling defs and uses, for every feasible class in the family. It contains ACDU’s requirements; it also covers APC whenever every feasible class has something to couple (the book itself gives no subsumption graph for these four).',
    ],
    peek: [
      table(['Criterion', 'Requires'], [
        ['ACS', 'each coupling sequence s<sub>j,k</sub> in f(): one test whose trace contains a coupling path of it'],
        ['APC', 'each s<sub>j,k</sub> and each feasible class in its context’s family: one test'],
        ['ACDU', 'each coupling variable v of each s<sub>j,k</sub>: a test executing a coupling path for v'],
        ['APCDU', 'each s<sub>j,k</sub>, each class, each coupling variable, each last-def/first-use pair: a test'],
      ]),
    ],
    body: [
      p('These criteria adapt ' + L('all-uses-coverage', 'Chapter 2’s data flow criteria') + ' to inheritance and polymorphism. Notation (' + L('math-notation', 'notation refresher') + '): f() is the method under test; s<sub>j,k</sub> is a coupling sequence in it, read "the pair of calls at nodes j and k"; T<sub>s<sub>j,k</sub></sub> is the set of tests created for it. In plain words, the four criteria ask for: one test per call pair (ACS), one per call pair and class (APC), one per variable and definition (ACDU), and all of those combined (APCDU).'),
      w('prc-coupling', {}, 'The book’s hierarchy from the previous lesson. Satisfy ACS with as few types as possible, then APC. Why does D never need a test?'),
      code('java', `class A { int u, v;   void m() { u = 1; v = 2; }   int n() { return 10 / v; } }
class B extends A {   int n() { return 10 / u; } }
class C extends B {   void m() { v = 5; } }     // fault: forgets to set u
int f(A o) { o.m(); return o.n(); }`, 'A faulty hierarchy for the next question.'),
      predict('<b>Catch it.</b> Test set S1 = { f(new A()) } satisfies ACS. Test set S2 = { f(new A()), f(new B()), f(new C()) } satisfies APC. Which set finds the fault in C, and why does the other miss it?', 'Only <b>S2</b>, on its <code>f(new C())</code> test: C.m() sets only v, so u keeps its default 0, and the inherited B.n() computes 10 / 0, an ArithmeticException. <code>f(new A())</code> returns 5 and <code>f(new B())</code> returns 10, both correct. ACS is already satisfied by the A test, because it drives a definition to a use; it never puts a C into o, so the faulty pairing (C.m(), B.n()) never runs. This is an ' + L('state-definition-faults', 'SDA') + ', caught only by type substitution.'),
      def('All-Coupling-Sequences (ACS)', 'For every coupling sequence s<sub>j,k</sub> in f(), there is at least one test t such that a coupling path induced by s<sub>j,k</sub> is a sub-path of the execution trace of f(t).'),
      def('All-Poly-Classes (APC)', 'For every coupling sequence s<sub>j,k</sub> in f() and every class in the family of types defined by the context of s<sub>j,k</sub>, there is at least one test t such that some coupling path of s<sub>j,k</sub> is a sub-path of the trace of f(t). The pair (s<sub>j,k</sub>, c) is <b>feasible</b> only if c is the declared type of the context variable, or a descendant that overrides the antecedent or consequent method.'),
      def('All-Coupling-Defs-Uses (ACDU)', 'For every coupling variable v in each coupling sequence s<sub>j,k</sub>, there is a coupling path induced by s<sub>j,k</sub> that is a sub-path of the trace of f(t) for at least one test t: every last definition of v in an antecedent reaches every first use in a consequent.'),
      def('All-Poly-Coupling-Defs-Uses (APCDU)', 'For every coupling sequence s<sub>j,k</sub> in f(), every class in the family defined by its context, every coupling variable v, and every node with a last definition of v and every node with a first use of v, at least one test executes a coupling path of s<sub>j,k</sub> connecting them.'),
      p('In the book’s hierarchy every class couples exactly one variable with one definition, so ACDU behaves like ACS and APCDU like APC. They differ when a coupling set has several variables, or a variable has several last definitions. The next hierarchy has both: A.m() defines u at node 1 and v on <i>both</i> branches of an if (nodes 3 and 4); A.n() uses u and v; B overrides n() to use only u; C overrides m() to define only u.'),
      w('prc-coupling', { preset: 'defuse', goal: 'apcdu' }, 'Each test is an actual type plus the branch taken inside m(). The second table lists one def-use row per (type, variable, last def, first use): ACDU needs the rows of A, APCDU the rows of every feasible class.'),
      code('java', `class A { int u, v;
  void m(boolean flag) {
    u = 1;                       // node 1
    if (flag) v = 100;           // node 3
    else      v = 0;             // node 4   fault: should be v = 1
  }
  int n() { int a = u * 1000;    // node 1: first use of u
            return a / v; }      // node 2: first use of v
}
int f(A o, boolean flag) { o.m(flag); return o.n(); }`, 'A fault on one of two last definitions.'),
      predict('<b>Catch it.</b> Test set S1 = { f(new A(), true) } satisfies ACS. Test set S2 = { f(new A(), true), f(new A(), false) } satisfies ACDU. Which set finds the fault, and why does the other miss it?', 'Only <b>S2</b>, on its <code>flag = false</code> test: the last definition of v at node 4 (v = 0) reaches the use at node 2, and 1000 / 0 throws ArithmeticException. S1 returns 10, which is correct. ACS is happy with one coupling path for the sequence; ACDU demands that <i>every</i> last definition of every coupling variable reaches its first use, so it forces the else branch through to n().'),
      hd('How they relate'),
      list([
        'ACS considers neither polymorphism nor multiple coupling variables.',
        'APC adds every relevant <b>instance context</b> (type substitution). ACDU adds every <b>coupling variable</b> and every last definition of it (def reaching use), for the declared type’s binding.',
        'APCDU merges both. It contains ACDU’s requirements, so it subsumes ACDU. It subsumes APC only when every feasible class has a non-empty coupling set: a class that overrides n() with a version that uses nothing m() defines is required by APC but adds no def-use row to APCDU.',
        'The book itself gives no subsumption graph for these four. Read the analogy with ' + L('graph-subsumption', 'All-du-Paths, All-Uses and All-Defs') + ' as the intended ordering, not a theorem.',
      ]),
      quiz('In the second hierarchy, for type A the coupling set is {u, v}; A.m() defines u once and v on both branches of an if (two last definitions); B and C each couple only u. Each test takes one branch of A.m(). What is the minimum number of tests for ACS / APC / ACDU / APCDU?', ['1 / 3 / 2 / 4', '1 / 3 / 3 / 3', '1 / 1 / 2 / 2', '3 / 3 / 4 / 4'], 0, 'ACS: any one test with A. APC: one test each for A, B and C. ACDU: both branches of A.m() so that both last definitions of v reach n(); u rides along on either. APCDU: those two A tests plus one for B and one for C.', [
        '',
        'APCDU is not "one test per class": A’s variable v has two last definitions, so A alone needs two tests. And ACDU needs 2, not 3, because u’s single definition rides along on either branch.',
        'APC is about classes, not variables: every feasible class (A, B and C) needs a test of its own, so APC cannot be satisfied by one test.',
        'ACS needs one coupling path through one test, not one test per class; one test per class is what APC asks for.',
      ]),
      ex('In the second widget, tick a set of tests that satisfies APCDU with as few tests as possible. Which tests did you pick, and which def-use row does each one add?', 'Four tests. <code>new A(), flag true</code>: rows (A, u, node 1 → node 1) and (A, v, node 3 → node 2). <code>new A(), flag false</code>: (A, v, node 4 → node 2). <code>new B()</code>, either branch: (B, u, A.m() node 1 → B.n() node 1). <code>new C()</code>: (C, u, C.m() node 1 → B.n() node 1). Dropping any one leaves a row uncovered; the widget reports "Goal met with 4 tests".', 'Start with the rows of A, then add the cheapest test for each other feasible class.'),
    ],
  },
);

// =====================================================================================
// Module: practice-web
// =====================================================================================
const SITE_GRAPH = {
  nodes: [
    { id: 'home', label: 'Home', initial: true }, { id: 'catalog', label: 'Catalog' }, { id: 'item', label: 'Item' },
    { id: 'cart', label: 'Cart' }, { id: 'about', label: 'About' }, { id: 'contact', label: 'Contact', final: true }, { id: 'thanks', label: 'Thanks', final: true },
  ],
  edges: [
    { from: 'home', to: 'catalog' }, { from: 'home', to: 'about' }, { from: 'catalog', to: 'item' }, { from: 'item', to: 'cart' },
    { from: 'item', to: 'catalog' }, { from: 'cart', to: 'thanks' }, { from: 'about', to: 'contact' }, { from: 'cart', to: 'home' },
  ],
  mode: 'coverage',
  criterion: 'EC',
  height: 300,
};

concepts.push(
  {
    id: 'web-testing',
    title: 'Testing Web Software: What Is Different, and Static Sites',
    module: 'practice-web',
    kind: 'lesson',
    hook: "Web apps run over stateless HTTP, are built from many small distributed parts, and users leave at the first failure. Static sites are graphs of pages and links.",
    aliases: ['web application testing', 'static web site', 'dynamic web page', 'web site graph', 'dead link'],
    prereqs: ['edge-coverage', 'http-web-basics'],
    related: ['web-client-side-testing', 'web-server-side-testing', 'web-services-testing', 'graph-model', 'testability-technologies'],
    bookRef: '§7.2, §7.2.1, pp. 256–257',
    takeaways: [
      'Web software is deployed on a server, reached over <b>stateless</b> HTTP; state must be managed explicitly (cookies, sessions, databases).',
      'Three problem areas: static hypertext sites, dynamic web applications, web services.',
      'A <b>static site</b> is modelled as a graph (pages = nodes, links = edges), built by breadth-first search from the home page, and tested with <b>edge coverage</b>.',
      'A web test case is a <b>sequence of interactions</b>: a path of transitions through the application.',
    ],
    peek: [
      p('Web apps: distributed, concurrent, many technologies, stateless HTTP, very high reliability expectations. Static sites are graphs (pages and links) explored by breadth-first search and covered with edge coverage; dead links and bad navigation are the target. Dynamic apps need more: see client-side and server-side testing.'),
    ],
    body: [
      co('intuition', 'A web shop is not one program. It is a browser running HTML and JavaScript, a web server, application code in several languages, a database and maybe other companies’ services, talking through a protocol that forgets everything between requests. Each piece may be well tested; the web adds new ways for them to go wrong together.'),
      predict('A shop’s server code passes every unit test. A customer adds an item, presses the browser’s Back button, then pays: the item is charged twice. Which part of the system "owns" this fault?', 'None of the parts alone. The browser did what browsers do, and each server component did what it was written to do; the failure lives in their interaction over a protocol that forgets everything between requests. That is the web’s testing problem in one sentence: state and control flow are spread across client, server and user, so tests must be <i>sequences</i> of interactions, not single calls.'),
      hd('What makes the web different'),
      list([
        '<b>Deployment</b>: software on a server, available to any client through HTTP requests, from anywhere: many kinds of users, locations, languages, abilities.',
        '<b>Competition</b>: if one site fails, users go to another. Reliability expectations are very high.',
        '<b>Structure</b>: many small components, distributed, concurrent, sharing memory in unusual ways, if at all.',
        '<b>Statelessness</b>: each HTTP request/response is independent, so state is managed explicitly with cookies, session objects and databases (' + L('http-web-basics', 'HTTP basics') + ').',
        '<b>Technology mix</b>: servlets, JSP, ASP, C#, Java, XML, JavaScript, Ajax, PHP, and more. Each component tests like ordinary software; their <i>interactions</i> are the open question.',
      ]),
      table(['Term', 'Meaning'], [
        ['Web page', 'HTML content viewable in one browser window, stored as a file or generated by software'],
        ['Web site', 'pages and software elements related by content and connected by links and other controls'],
        ['Static page', 'unvarying, the same for all users, usually an HTML file'],
        ['Dynamic page', 'created on demand by a program; may depend on earlier inputs, server state, user location, browser, OS, time of day'],
        ['Web application', 'a full program deployed over the web; its UI usually runs in the browser'],
      ]),
      hd('Static hypertext sites'),
      p('Early web testing validated links on the client side and the server side: link checkers, HTML validators, capture/playback, security, load and performance tools. They look for <b>dead links</b> (URLs that no longer resolve) and evaluate the navigation structure for invalid paths and missing shortcuts.'),
      p('Model: a ' + L('graph-model', 'graph') + ' with pages as nodes and links as edges. Build it by starting at the home page and recursively following links breadth-first; then traverse every edge: ' + L('edge-coverage', 'edge coverage') + '.'),
      w('gr-graph', SITE_GRAPH, 'A small site graph. Build navigation sequences (test paths) from Home until every link is covered.'),
      predict('Why does this graph-building approach break down for dynamic web applications?', 'Pages and links that appear only after particular form inputs, logins or server states are never found by blindly following static links. For dynamic sites, building the complete graph is <b>undecidable</b>: some screens appear only for rare inputs. Hence the client-side and server-side techniques in the next lessons.'),
      quiz('In the book’s view, what is a test case for a web application?', ['A single HTTP request', 'An HTML validator report', 'A sequence of interactions between client and server components: a path of transitions', 'A load profile'], 2, 'Tests are paths through the application’s transitions, which is why graph criteria apply once a suitable graph exists.'),
      ex('For the site graph above (Contact and Thanks are the final pages), write the fewest navigation sequences from Home that cover every link, and explain why fewer is impossible.', 'Two are enough, for example: (1) Home → Catalog → Item → Cart → Thanks; (2) Home → Catalog → Item → Catalog → Item → Cart → Home → About → Contact. One is impossible: Contact and Thanks have no outgoing links, so a sequence that follows About → Contact ends there and cannot also follow Cart → Thanks.', 'Each sequence ends at one final page. How many links lead into final pages with nowhere to go next?'),
    ],
  },
  {
    id: 'web-client-side-testing',
    title: 'Client-Side Web Testing: Action Sequences, User Sessions, Bypass Testing',
    module: 'practice-web',
    kind: 'lesson',
    hook: "Without server source, testers drive the pages: explore action sequences, replay real user sessions, and bypass the browser’s checks to attack the server.",
    aliases: ['bypass testing', 'user session data', 'action sequences', 'client-side validation', 'client-side testing'],
    prereqs: ['web-testing', 'invalid-input-generation'],
    related: ['web-server-side-testing', 'safety-security-test-strategies', 'boundary-values', 'input-domain'],
    bookRef: '§7.2.2 (Client-side testing), pp. 257–258',
    takeaways: [
      '<b>Action sequences</b>: explore the site nondeterministically from a URL, filling forms from pre-supplied data.',
      '<b>User-session data</b>: servers log the name-value pairs real users submit; replay and recombine them as tests.',
      '<b>Bypass testing</b>: craft requests that violate the client-side constraints (HTML attributes, JavaScript checks) and send them straight to the server.',
      'Limit: finding all screens is undecidable, so heuristic exploration can miss rare ones.',
    ],
    peek: [
      p('Client-side web testing works through the HTTP interface. Inputs come from exploration (action sequences), from logged real usage (user-session data), or from deliberately invalid values that bypass the page’s own validation (<b>bypass testing</b>): the server must never trust the browser.'),
      w('prc-bypass', {}),
    ],
    body: [
      co('intuition', 'A nightclub checks IDs at the front door. Bypass testing walks round to the kitchen entrance. If the bar inside assumes "everyone here was checked", underage guests get served. The browser’s input checks are the front door; the server must check again.'),
      p('Static link following fails once pages depend on form inputs, and generating a complete site graph becomes undecidable. So client-side testing needs ways to generate <b>inputs</b>:'),
      list([
        '<b>Action sequences</b>: start at a URL and explore nondeterministically, filling form fields with values pre-supplied by the tester (e.g. the VeriWeb tool, which prunes the graph to keep it manageable).',
        '<b>User-session data</b>: most web servers log, or can be set to log, the data users submit as name-value pairs. Replay those sessions, or recombine their values, as tests (Elbaum, Karre and Rothermel).',
        '<b>Bypass testing</b>: described below (Offutt et al.).',
      ]),
      def('Bypass testing', 'Generating inputs that intentionally <b>violate the validation rules and constraints</b> imposed by the web page (client-side script validation, HTML attributes such as maxlength, drop-down values, hidden fields), and submitting them <b>directly to the server</b> without letting the page validate them.'),
      w('prc-bypass', {}, 'Try to place a bad order via the page, then switch to the raw request. Finally run the systematic bypass tests.'),
      predict('The server rejected the bad e-mail politely but crashed or accepted bad data for almost everything else. What does that tell you about how the developer thought?', 'The developer validated on the server only what they thought of as "user input" (the e-mail) and trusted everything the page itself constrained: required fields, maxlength, drop-down values, numeric ranges, the hidden price. Bypass testing targets precisely those trusted constraints. Each one is a ' + L('invalid-input-generation', 'invalid input') + ' that the normal UI can never produce.'),
      table(['Constraint on the page', 'Bypass test', 'Typical consequence'], [
        ['required field', 'omit the parameter or send it empty', 'null-pointer crash, missing data stored'],
        ['maxlength=20', 'send 40 characters', 'database overflow, buffer problems'],
        ['drop-down list', 'send a value that is not in the list', 'unexpected branch, bad data'],
        ['JavaScript numeric check', 'send "abc", -3, 500', 'NaN totals, negative prices, oversold stock'],
        ['hidden field', 'change its value', 'price tampering'],
      ], 'Value-level and parameter-level bypass tests.'),
      co('key', 'Bypass testing is a security technique as much as a correctness one: query injection and buffer overflows start as inputs the UI was supposed to prevent (see ' + L('safety-security-test-strategies', 'testing for security') + ').'),
      co('pitfall', 'Both exploration and user-session approaches rely on heuristic searches for screens. Screens that appear only for rare inputs may never be found; server-side approaches that read the source can find more of them.'),
      quiz('Which input would a bypass test NOT need to try?', ['A quantity of -5 where JavaScript requires 1..10', 'A value for a drop-down not among its options', 'A valid order that the page already allows', 'A modified hidden field'], 2, 'Bypass tests specifically violate client-side constraints; valid inputs are normal functional tests.'),
      ex('A sign-up page has: <code>username</code> with maxlength=30 and required; <code>age</code> checked by JavaScript to be 18–120; <code>country</code> as a drop-down of 40 countries; and a hidden field <code>role=user</code>. Write one bypass test per constraint and the server behaviour each should check.', '(1) Omit username, and separately send 300 characters: the server must reject both, not crash or truncate silently. (2) age = 12, −1, "abc", 10<sup>9</sup>: each must be rejected server-side. (3) country = "Atlantis" or an empty string: rejected, not stored. (4) role = admin: the server must ignore or reject it; if the account becomes an admin, that is a privilege-escalation hole. Each request is sent straight to the server, skipping the page’s checks.', 'For each constraint the page enforces, send a request that breaks it and ask what the server alone does.'),
    ],
  },
  {
    id: 'web-server-side-testing',
    title: 'Server-Side Web Testing: Strange Control Flow and Atomic Sections',
    module: 'practice-web',
    kind: 'lesson',
    hook: "Users press Back, Refresh, edit URLs and hidden fields: control flow the program never chose. New connection types break CFGs, so web apps need new models.",
    aliases: ['operational transition', 'atomic section', 'server-side testing', 'dynamic form link', 'back button'],
    prereqs: ['web-testing', 'cfg-construction'],
    related: ['web-client-side-testing', 'call-graphs', 'data-flow-source-code'],
    bookRef: '§7.2.2 (Server-side testing), pp. 258–259',
    takeaways: [
      'Users can change control flow outside the program: back/forward buttons, refresh, URL rewriting, hidden-field edits, cookies off.',
      'Connection types: static links, dynamic &lt;A&gt; links, dynamic form links, dynamically created HTML, state-dependent GUIs, operational transitions, local, off-site and dynamic connections.',
      'Consequence: control flow, call, data flow and dependency graphs cannot model web apps accurately.',
      'An <b>atomic section</b> (HTML sent all-or-nothing) plays the role of a basic block, enabling graph criteria.',
    ],
    peek: [
      p('Server-side, the program does not control its own flow: users press back, refresh or rewrite URLs (<b>operational transitions</b>), and pages, links and scripts are generated dynamically. Traditional graphs fail. Research models use <b>atomic sections</b> (chunks of HTML sent whole) as the web’s basic blocks.'),
    ],
    body: [
      co('intuition', 'A traditional program is a train on tracks: it decides every switch. A web app is a taxi with a passenger who can shout "go back three streets", "take me to this address instead" or "pretend we never went there". The driver’s planned route (the CFG) no longer describes the trip.'),
      p('In traditional programs only test <i>inputs</i> influence control flow. Web apps lose that property: the flow is distributed across client and servers, and the user can break it without the "program controller" noticing.'),
      table(['Connection type', 'What it is'], [
        ['Static link', 'an HTML &lt;A&gt; tag to a fixed page'],
        ['Dynamic &lt;A&gt; link', 'a link that runs a server component, no form data, always HTTP GET'],
        ['Dynamic form link', 'a &lt;FORM&gt; that sends data to a component, GET or POST; the data drives back-end processing'],
        ['Dynamically created HTML', 'pages generated by components, content depends on inputs'],
        ['State-dependent dynamic GUI', 'content and form depend on server state (time, user, database, session); may include JavaScript and links, so different users effectively see different programs'],
        ['Operational transition', 'introduced by the user outside the HTML or software: back, forward, URL rewriting; hard to anticipate, frequent source of faults'],
        ['Local software connection', 'among back-end components on the server, e.g. method calls'],
        ['Off-site software connection', 'calls or messages to components at a remote site; little is known about them'],
        ['Dynamic connection', 'components installed during execution (J2SE, .NET can discover new ones); not even available before deployment'],
      ], 'Connections in web applications (Offutt and Wu).'),
      predict('A checkout flow is Cart → Address → Pay → Confirmation. Name two operational transitions that a CFG of the server code cannot represent, and a fault each could reveal.', 'Pressing <b>Back</b> from Confirmation to Pay and submitting again: double charge, if the server does not detect repeated submission. Typing the Confirmation <b>URL directly</b> (URL rewriting) without paying: an order confirmed for free, if the server trusts that pages are visited in order. Also: Refresh on Pay, editing a hidden field, turning cookies off mid-session.'),
      co('key', 'Given these connections, the standard models (control flow graphs, call graphs, data flow graphs and data dependency graphs) cannot faithfully capture a web app, because its potential control flow cannot be determined statically. New models are needed before the ' + L('four-structures', 'four structures') + ' and their criteria can be applied.'),
      def('Atomic section', 'A section of HTML (possibly including scripts such as JavaScript) with the property that if any part of it is sent to a client, all of it is. Atomic sections let web applications be modelled the way basic blocks and control flow graphs model ordinary programs, so the graph criteria apply.'),
      code('text', `P1  <html><h1>Shop</h1>                        always sent
    if (loggedIn)
P2    <p>Welcome back, NAME</p>                  one of these two
    else
P3    <form action="login">...</form>
    for (item : cart)
P4    <li>ITEM .... PRICE</li>                   once per cart item
P5  </html>                                      always sent`, 'A server page split into atomic sections P1–P5. Each is sent whole or not at all, like a basic block.'),
      p('The page’s possible outputs are paths through a graph over P1…P5: P1, then P2 or P3, then P4 zero or more times, then P5. Each test (a request with some login state and some cart) produces one such path, so ' + L('edge-coverage', 'edge coverage') + ' applies to the <i>pages the server can produce</i>, not just to its code.'),
      w('gr-graph', {
        nodes: [{ id: 'P1', label: 'P1 header', initial: true }, { id: 'P2', label: 'P2 welcome' }, { id: 'P3', label: 'P3 login form' }, { id: 'P4', label: 'P4 cart line' }, { id: 'P5', label: 'P5 end', final: true }],
        edges: [{ from: 'P1', to: 'P2' }, { from: 'P1', to: 'P3' }, { from: 'P2', to: 'P4' }, { from: 'P3', to: 'P4' }, { from: 'P2', to: 'P5' }, { from: 'P3', to: 'P5' }, { from: 'P4', to: 'P4' }, { from: 'P4', to: 'P5' }],
        mode: 'coverage', criterion: 'EC', height: 260,
      }, 'The atomic-section graph of the page above. Each test path is one page the server sends.'),
      list([
        'An early approach split <b>def-use pairs</b> across client pages and several server components (Liu et al.); it did not handle dynamic pages or operational transitions.',
        'Di Lucca and Di Penta modelled back/forward button transitions in the browser.',
        'At the time of the book, atomic-section models had not left the research literature.',
      ]),
      quiz('Which is an operational transition?', ['A form POST to a servlet', 'A method call between two server-side classes', 'The user editing the URL in the address bar', 'A JavaScript validation routine'], 2, 'Operational transitions are introduced by the user outside the control of the HTML or the software: back, forward, URL rewriting.'),
      ex('For the atomic-section page above, describe the fewest requests (login state and cart size) whose pages together cover every edge of the graph, and say why fewer will not do.', 'Four requests: logged in with an empty cart (P1 P2 P5); logged in with 2 or more items (P1 P2 P4 P4 … P5, which also covers the loop P4 → P4); a guest with an empty cart (P1 P3 P5); a guest with at least one item (P1 P3 P4 … P5). Fewer is impossible: each page passes through exactly one of P2 or P3 and leaves it by exactly one edge, and both P2 and P3 have two outgoing edges (to P4 and to P5), so each needs two pages.', 'Count the outgoing edges of P2 and P3, and remember each page visits only one of them.'),
    ],
  },
  {
    id: 'web-services-testing',
    title: 'Testing Web Services',
    module: 'practice-web',
    kind: 'lesson',
    hook: "A web service is a distributed application whose parts exchange XML. Testers usually see only messages, so grammar-based testing of messages fits naturally.",
    aliases: ['web service', 'SOAP', 'WSDL', 'UDDI', 'XML message testing'],
    prereqs: ['web-testing', 'input-grammars'],
    related: ['xml-basics', 'invalid-input-generation', 'bnf-coverage', 'emergent-properties'],
    bookRef: '§7.2.3, p. 260',
    takeaways: [
      'Generic definition: a <b>distributed, modular application whose components communicate by exchanging data in structured formats</b>.',
      'Design and source are usually unavailable, services span servers and companies: testing is client-side, through messages.',
      'Infrastructure: XML (messages), UDDI (directories), WSDL (describes operations), SOAP (transmits XML).',
      'Messages are described by XML schemas, i.e. grammars, so syntax-based criteria (valid and invalid messages) apply.',
    ],
    peek: [
      p('Web services exchange structured XML messages described by schemas. Since internals are hidden and partners may be other companies, testers generate valid and invalid <b>messages</b> from the schema grammar (syntax-based testing). Vocabulary: XML, SOAP (transport), WSDL (interface description), UDDI (directories).'),
    ],
    body: [
      co('analogy', 'Ordering parts from a supplier you have never visited: you only ever see their catalogue entry and the order forms you exchange. To test the relationship, you send them every kind of form, correct and malformed, and check the replies.'),
      predict('Your app calls a partner company’s currency-conversion service. You have no source code, no design and no access to their servers. What, concretely, can you still test?', 'The messages. You can send requests and check responses against the published description of the service: well-formed requests with valid values, boundary values, and deliberately malformed or invalid requests (missing fields, wrong types, out-of-range amounts), checking that the replies are correct or are proper error messages. The message format is a grammar, and grammars are something we know how to test from.'),
      def('Web service (generic)', 'A distributed, modular application whose components communicate by exchanging data in structured formats. (Common definitions tie it to XML and SOAP; the book stays technology-neutral.)'),
      hd('Why it is hard'),
      list([
        'Distributed, with unusual run-time behaviour.',
        'Design and implementation details are not available: only <b>client-side</b> testing is possible.',
        'One business process may combine several services on different servers, owned by different companies.',
        'Syntax of interactions can be verified by existing technology; whether two services behave correctly for <i>all possible</i> messages is much harder.',
      ]),
      table(['Technology', 'Role'], [
        ['XML', 'format for messages and data (' + L('xml-basics', 'XML basics') + ')'],
        ['SOAP', 'transmits and receives XML messages over the Internet'],
        ['WSDL', 'describes how to access a service and what operations it offers'],
        ['UDDI', 'directories that record services’ location and requirements so others can discover them'],
      ]),
      co('key', 'Inputs to service components are XML messages constrained by <b>XML schemas</b>, which are grammars. So ' + L('input-grammars', 'grammar-based input testing') + ' applies: generate valid messages to cover the schema (' + L('bnf-coverage', 'production coverage') + ') and mutate the schema to produce ' + L('invalid-input-generation', 'invalid messages') + ' (Offutt and Wu).'),
      code('text', `<order>                      valid:    <qty>2</qty>
  <item>T-shirt</item>       invalid:  <qty>-1</qty>       (violates minInclusive=1)
  <qty>2</qty>                         <qty>two</qty>      (violates xs:positiveInteger)
</order>                               (no <item>)         (violates minOccurs=1)`, 'Schema-driven valid and invalid messages for an order service.'),
      co('aside', 'The book notes a security angle: business logic in a web server often protects back-end databases; redeploying the same logic as a web service can remove that protection (see ' + L('emergent-properties', 'emergent properties') + ').'),
      quiz('A partner’s payment service publishes only a WSDL file and an XML schema. Which test design technique fits best?', ['Prime path coverage of its source', 'Grammar-based generation of valid and invalid messages from the schema', 'Logic coverage of its internal predicates', 'Data flow coverage across its classes'], 1, 'Without source, the schema (a grammar) is the richest model available.'),
      today('UDDI is gone and most new services speak REST with JSON rather than SOAP with XML. The key idea transfers unchanged: an OpenAPI description and its JSON Schemas are grammars, so tools such as Schemathesis and RESTler generate valid and invalid requests from them, and contract-testing tools such as Pact check that the messages two services exchange still match what each side expects.'),
      ex('The order schema above requires <code>&lt;item&gt;</code> (a string, exactly once) and <code>&lt;qty&gt;</code> (an integer from 1 to 99). Write three valid messages that differ in an interesting way and three invalid ones, each breaking a different rule.', 'Valid: qty = 1 (lower bound); qty = 99 (upper bound); a long item name with a non-ASCII character. Invalid: qty = 0 (below minInclusive); qty = 2.5 (not an integer); the item element missing (minOccurs) or appearing twice (maxOccurs). A good service rejects each invalid message with a clear fault response instead of processing it.', 'Valid messages: boundaries of each constraint. Invalid ones: mutate one rule of the schema at a time.'),
    ],
  },
);

// =====================================================================================
// Module: practice-gui-realtime
// =====================================================================================
concepts.push(
  {
    id: 'gui-testing',
    title: 'Testing Graphical User Interfaces',
    module: 'practice-gui-realtime',
    kind: 'lesson',
    hook: "GUIs are event-driven: every click moves to a new state. Model them as state machines or event-flow graphs and apply graph coverage, fighting state explosion.",
    aliases: ['GUI testing', 'capture-replay', 'capture/replay', 'event-flow graph', 'event flow model', 'complete interaction sequence', 'variable finite state machine'],
    prereqs: ['fsm-testing', 'finite-state-machines'],
    related: ['regression-testing', 'use-case-graphs', 'edge-coverage', 'lifecycle-early-phases'],
    bookRef: '§7.3, §7.3.1, pp. 260–262',
    takeaways: [
      'Usability testing (how usable) is out of scope; <b>functional</b> GUI testing has four kinds: GUI system testing, regression testing (capture/replay), input validation testing, and GUI testing proper.',
      'Model the GUI as an <b>FSM</b> (event = transition); a path = a test; expected output = the final state. Problem: <b>state explosion</b>.',
      'Reductions: variable FSMs, per-task machines (complete interaction sequences), novice-user simulation with genetic algorithms, and the <b>event-flow model</b>.',
    ],
    peek: [
      p('GUI testing models the interface as a state machine or <b>event-flow graph</b> (events as nodes/transitions) and applies ' + L('edge-coverage', 'graph criteria') + '. Expected outputs are target states, so oracles can be automated. Regression testing of GUIs uses capture/replay tools.'),
    ],
    body: [
      p('GUIs can be half or more of a modern system’s source code, yet get little testing help. GUI testing splits into <b>usability testing</b> (how easy to use; important but out of the book’s scope) and <b>functional testing</b> (does it work as intended), which has four kinds:'),
      table(['Kind', 'What it means'], [
        ['GUI system testing', 'system testing performed through the GUI; the only new problem is automation'],
        ['Regression testing', 'retest the UI after changes; the common tool is <b>capture/replay</b>: record user input, replay it, report differences'],
        ['Input validation testing', 'how the software recognises and responds to invalid inputs (techniques are not GUI-specific)'],
        ['GUI testing', 'do all controls work? can users reach every screen they expect? are inappropriate navigations disallowed?'],
      ]),
      co('intuition', 'A text editor with Bold, Italic and Underline toggles already has 8 visual states; add a font menu with 20 fonts, 10 sizes and an open dialog, and the number of states explodes. That is the main obstacle to treating a GUI as a finite state machine.'),
      w('gr-graph', {
        nodes: [{ id: 'open', label: 'Open…', initial: true }, { id: 'pick', label: 'Pick file' }, { id: 'ok', label: 'OK' }, { id: 'cancel', label: 'Cancel', final: true }, { id: 'edit', label: 'Type text' }, { id: 'save', label: 'Save', final: true }],
        edges: [{ from: 'open', to: 'pick' }, { from: 'open', to: 'cancel' }, { from: 'pick', to: 'ok' }, { from: 'pick', to: 'cancel' }, { from: 'pick', to: 'pick' }, { from: 'ok', to: 'edit' }, { from: 'edit', to: 'edit' }, { from: 'edit', to: 'save' }],
        mode: 'coverage', criterion: 'EPC', height: 280,
      }, 'An event-flow graph: nodes are events, an edge e1→e2 means e2 can be performed right after e1. Cover all edge pairs (sequences of three events).'),
      hd('Approaches'),
      steps('From simple FSMs to event-flow graphs', [
        ['FSM model', 'Every user event (button press, text entry, navigation) is a transition to a new state; a path is a test case; the expected output is simply the final state. Apply ' + L('fsm-testing', 'graph criteria on FSMs') + '. Problem: thousands of states even for small GUIs.'],
        ['Variable FSMs', 'Add variables to the model to shrink the number of abstract states. Built by hand; mapping abstract states to concrete GUI states for automated oracles also by hand.'],
        ['Responsibilities and CISs', 'Partition by user tasks (<b>responsibilities</b>); each becomes a <b>complete interaction sequence</b> (CIS), a graph similar to (not the same as) a ' + L('use-case-graphs', 'use case') + ', and is covered with graph criteria. Defining tasks is easy; building the FSMs is costly manual work.'],
        ['Novice-user simulation', 'Experts produce a few short, direct input sequences (not very useful for testing); genetic algorithms mutate them to look like the indirect, wandering sequences of novices, which exercise the GUI more.'],
        ['Event-flow model', 'Encode each event with <b>preconditions</b> (states where it can run) and <b>effects</b> (the state change); represent all possible event sequences as directed graphs; generate goal-directed tests satisfying graph criteria. Expected outputs are the target states, so oracles are automated (Memon et al.).'],
      ]),
      predict('Why is "expected output = the final state of the model" such an attractive property for GUI testing?', 'It solves the ' + L('test-oracles', 'oracle problem') + ' for free: the model predicts the state each event sequence should reach, and a tool can compare the GUI’s actual state with it automatically. The price is the mapping between abstract model states and concrete GUI states.'),
      quiz('Capture/replay tools are mainly used for which kind of GUI testing?', ['Usability testing', 'Regression testing', 'Input validation testing', 'Model-based test generation'], 1, 'They record inputs and replay them after changes, reporting differences: regression testing. (Their scripts break when the interface layout changes, see ' + L('regression-suite-evolution', 'suite evolution') + '.)'),
      today('Pure capture/replay has largely given way to scripted GUI tests: Selenium, Playwright and Cypress for web pages, Espresso and XCUITest for mobile apps. Scripts find controls by role or label rather than screen position, so layout changes break fewer tests. Model-based ideas survive too: crawlers explore an app’s screens and build an event graph much like the event-flow model above.'),
      ex('An editor has Bold, Italic and Underline toggles, 20 fonts and 10 sizes. Treat every combination as a state of an FSM. How many states are there, and how many transitions if, in every state, the user may toggle any style or switch to any other font or size? What does that say about edge coverage of this model?', 'States: 2 × 2 × 2 × 20 × 10 = 1,600. From each state: 3 toggles + 19 other fonts + 9 other sizes = 31 transitions, so 1,600 × 31 = 49,600 transitions. Edge coverage would need tens of thousands of events for a trivial formatting bar: state explosion. That is why variable FSMs, per-task models and event-flow graphs abstract the state away.', 'Multiply the choices for states; count the moves available from one state.'),
    ],
  },
  {
    id: 'real-time-testing',
    title: 'Real-Time and Embedded Software: Time as a Requirement',
    module: 'practice-gui-realtime',
    kind: 'lesson',
    hook: "A correct answer delivered too late is wrong. Real-time tasks are periodic, aperiodic or sporadic, and whether deadlines hold depends on execution order.",
    aliases: ['real-time software', 'embedded software', 'periodic task', 'sporadic task', 'aperiodic task', 'worst-case execution time', 'response time', 'execution order'],
    prereqs: ['testing-levels'],
    related: ['real-time-test-issues', 'timeliness-testing', 'emergent-properties'],
    bookRef: '§7.4, pp. 262–263',
    takeaways: [
      'Real-time systems must respond to external stimuli within a <b>finite, specified time</b>; a time constraint on a response is a <b>deadline</b>.',
      '<b>Timeliness</b> = the ability to meet time constraints; faults can cause timeliness violations.',
      'Tasks are <b>periodic</b> (fixed frequency), <b>aperiodic</b> (any time) or <b>sporadic</b> (aperiodic with constraints such as minimum inter-arrival time); tasks may have an <b>offset</b>.',
      'Testers chase the longest (worst-case) execution time; response times depend on the <b>execution order</b> of concurrent tasks.',
    ],
    peek: [
      p('Real-time = correctness includes <b>when</b>. Tasks (periodic, aperiodic, sporadic) must finish by their deadlines; response time = activation to completion, which depends on the execution order chosen by the scheduler. Embedded systems run inside larger devices, interact with an <b>environment</b> via sensors and actuators, and are often safety-critical.'),
      w('prc-realtime', {}),
    ],
    body: [
      co('intuition', 'An airbag controller that computes the perfect inflation pressure 200 milliseconds after the crash has failed. For real-time software, "how long" is part of "correct".'),
      table(['Term', 'Meaning'], [
        ['Environment', 'the physical sub-systems and processes the system interacts with (items on a conveyor belt, other robot controllers)'],
        ['Time constraint', 'explicit requirement on response time or temporal behaviour; from the environment’s dynamics or from design/safety decisions'],
        ['Deadline', 'a time constraint on the response to a request (e.g. landing permission answered within 30 s)'],
        ['Timeliness', 'the ability of software to meet its time constraints'],
        ['Reactive', 'reacts to changes sensed in the environment and influences it through actuators'],
        ['Task / execution environment', 'a real-time application is a set of tasks; the execution environment is the RTOS, I/O devices and other software and hardware it needs'],
        ['Periodic task', 'activated at a fixed frequency: a period of 4 means activations at 0, 4, 8, …'],
        ['Aperiodic / sporadic task', 'can be activated at any time; with activation constraints (e.g. minimum inter-arrival time) it is sporadic'],
        ['Offset', 'time before the first instance of a task may be activated'],
        ['Response time', 'from activation until the task finishes; depends on the <b>execution order</b> of concurrent tasks'],
      ]),
      w('prc-realtime', {}, 'Three periodic tasks under a fixed-priority scheduler. Read each task’s worst response time, then apply a mutant.'),
      predict('T3 has execution time 3 and period (= deadline) 12, yet its worst response time is 10. Where do the other 7 time units go?', 'T3 has the lowest priority, so it is <b>preempted</b> by T1 (period 4, cost 1) and T2 (period 6, cost 2) whenever they are released. In the first 10 units T1 runs 3 times (3 units) and T2 twice (4 units): 3 + 3 + 4 = 10. Response time is a property of the whole task set and its execution order, not of T3 alone.'),
      co('key', 'The longest possible execution time ("worst-case execution time") is very hard to estimate analytically, so a common testing goal is to make the software run <b>as long as possible</b>, hoping to reach the worst case.'),
      quiz('A task is activated whenever a sensor fires, but never more often than once every 20 ms. What kind of task is it?', ['Periodic', 'Sporadic', 'Offset task', 'Hard'], 1, 'Aperiodic activation with a minimum inter-arrival time: sporadic.'),
      ex('Three periodic tasks, deadline = period, fixed priorities by shorter period, all released together at t = 0: T1 (period 5, execution 1), T2 (period 8, execution 2), T3 (period 20, execution 4). Compute each task’s worst response time. Does every deadline hold?', 'T1: 1 (highest priority, never preempted). T2: 2 + one T1 job = 3. T3: start with 4; in the first 4 units T1 and T2 release once each, 4 + 1 + 2 = 7; in the first 7 units T1 releases twice, T2 once, 4 + 2 + 2 = 8; in 8 units still two T1 jobs and one T2 job, so R = 8 (stable). Response times 1, 3, 8 against deadlines 5, 8, 20: all hold, with slack 4, 5 and 12.', 'Response time = own execution + all higher-priority work released before it finishes; iterate until the number stops changing.'),
    ],
  },
  {
    id: 'real-time-test-issues',
    title: 'Observing and Reproducing Real-Time Behaviour',
    module: 'practice-gui-realtime',
    kind: 'lesson',
    hook: "Watching a real-time system changes its timing (the probe effect), and the same inputs can behave differently. Leave probes in and demand high controllability.",
    aliases: ['probe effect', 'reproducibility', 'nondeterminism', 'built-in monitor'],
    prereqs: ['real-time-testing', 'observability-controllability'],
    related: ['instrumentation', 'timeliness-testing', 'testability'],
    bookRef: '§7.4 (Issues with testing real-time systems), p. 263',
    takeaways: [
      '<b>Observability</b> here = the ability to monitor or log behaviour, usually by inserting <b>probes</b>.',
      'The <b>probe effect</b>: probes change timing, so removing them can invalidate test results. Solution: leave probes in, with output to a channel of equal cost that is unused in operation.',
      '<b>Reproducibility</b> (same inputs, same behaviour) is hard: behaviour depends on load, hardware, scheduling.',
      'Nondeterministic, low-controllability systems need <b>statistical</b> testing: repeat the same inputs many times; at minimum, timed input sequences must be injectable repeatably.',
    ],
    peek: [
      p('Probes that observe a real-time system change its timing (probe effect), so keep them in the delivered system with output sent to an equivalent but unused channel. Real-time systems are often nondeterministic: reproducibility needs high controllability, otherwise repeat tests many times and reason statistically.'),
    ],
    body: [
      co('analogy', 'Heisenberg’s observer problem, engineering edition: clip a heavy thermometer onto a tiny wire and the wire cools. Add <code>printf</code> logging to a tight control loop and its deadlines move.'),
      w('prc-realtime', { op: 'probe' }, 'The "probe effect" option adds the cost of logging to every task. How large a probe can the schedule tolerate?'),
      predict('With one extra time unit of logging per job, deadlines are missed. If the team tests with logging, then removes it before shipping, are their test results still valid?', 'No. They tested a different timing behaviour. Removing probes changes execution times and therefore execution orders: the shipped system has never been tested. The standard fix is to leave probes in and direct their output to a channel that costs the same but is inaccessible in operation.'),
      def('Probe effect', 'Probes inserted to increase observability influence the temporal behaviour of a real-time system, so removing them can invalidate the test results.'),
      def('Reproducibility', 'The system repeatedly exhibits identical behaviour when stimulated with the same inputs. Very desirable for regression testing and debugging; hard to achieve in event-triggered and dynamically scheduled systems, whose behaviour depends on things not modelled as inputs (current load, varying hardware acceleration).'),
      list([
        'A special kind of probe is a <b>built-in monitor</b> (software or hardware) that stays in the system; with scarce resources (a spacecraft) logging is kept minimal.',
        'Nondeterministic software needs a high degree of ' + L('observability-controllability', 'controllability') + ' to test effectively.',
        'With low controllability, run the same test inputs many times and use statistics; the minimum requirement is to be able to inject a sequence of <b>timed</b> inputs the same way repeatedly.',
      ]),
      quiz('Which is the recommended way to handle the probe effect?', ['Remove all probes before release', 'Never use probes', 'Keep probes in the system and send their output to an equivalent-cost channel that is unused in operation', 'Test only on faster hardware'], 2, 'Keeping the probes keeps the tested timing; redirecting their output keeps them harmless.'),
      ex('In the widget’s task set (T1: period 4, execution 1; T2: period 6, execution 2; T3: period 12, execution 3), logging adds 1 unit to every job. Compute T2’s worst response time with the probes, and explain why T3 fails completely.', 'With probes T1 takes 2 and T2 takes 3. T2: 3 + one T1 job (2) = 5; but within 5 units T1 releases twice, so 3 + 4 = 7 &gt; 6: T2 misses its deadline. T3 (execution 4) never gets enough time: T1 now uses half of the processor (2 of every 4 units) and T2 half (3 of every 6), so together they leave nothing for T3. One "harmless" unit of logging per job turned a schedulable set into an overloaded one.', 'Recompute response times with every execution time + 1, and add up the share of the processor each task needs (execution / period).'),
    ],
  },
  {
    id: 'timeliness-testing',
    title: 'Testing for Timeliness: Faults, Models and Timing Mutants',
    module: 'practice-gui-realtime',
    kind: 'lesson',
    hook: "A timeliness fault may surface only under one execution order. Model-based approaches cover timed graphs; mutation perturbs times to make deadlines fail.",
    aliases: ['timeliness fault', 'timeliness error', 'timeliness failure', 'timeliness mutation', 'timed automata', 'execution time mutation operator', 'inter-arrival time mutation operator'],
    prereqs: ['real-time-testing', 'mutation-operator'],
    related: ['real-time-test-issues', 'fault-error-failure', 'killing-mutants', 'edge-coverage'],
    bookRef: '§7.4 (Timeliness faults; Testing for timeliness), pp. 263–265',
    takeaways: [
      '<b>Timeliness fault</b> (wrong code or configuration that can cause bad temporal behaviour) → <b>timeliness error</b> (internal deviation from timing assumptions) → <b>timeliness failure</b> (externally observable violated time constraint).',
      'The challenge is to find <b>execution orders</b> that turn timing faults into failures; schedulability analysis relies on assumptions that testing can check.',
      'Models: timed Petri nets, constraint graphs + process algebra, clock region graphs, temporal logic, timed automata; plus genetic algorithms and statically derived execution orders.',
      'Mutation-based timeliness testing: eight operators perturb task sets, execution and lock times, precedence, inter-arrival times and offsets.',
    ],
    peek: [
      p('Timeliness fault → error → failure mirrors ' + L('fault-error-failure', 'fault/error/failure') + ' in the time domain. Tests must find execution orders that expose timing faults. Most approaches build timed models and apply graph criteria; mutation-based testing creates <b>timing mutants</b> (e.g. +Δ execution time) and seeks tests that make them miss deadlines.'),
      w('prc-realtime', { op: 'exec' }),
    ],
    body: [
      predict('A task’s code has a loop that, for one rare sensor value, runs 3 extra iterations. Unit tests of the task, run alone on the target hardware, always finish well within its deadline. Is the task safe?', 'Not necessarily. Alone, the extra time is harmless; in the running system the task shares the processor with others, and if the rare value arrives just when higher-priority tasks are also busy, the extra iterations can push it past its deadline. Whether a timing fault becomes a timing failure depends on the <i>execution order</i>, which is why timeliness testing searches for bad orders rather than testing tasks one at a time.'),
      table(['', 'Definition', 'Example'], [
        ['Timeliness <b>fault</b>', 'a mistake in implementation or configuration that may cause incorrect temporal behaviour', 'a wrong branch condition makes a loop iterate too often; two tasks interfere through an unprotected shared resource; an interrupt handler delayed unexpectedly shortens inter-arrival times'],
        ['Timeliness <b>error</b>', 'the system internally deviates from its temporal assumptions (like a state error in RIP)', 'a task runs longer than its budget, unnoticed'],
        ['Timeliness <b>failure</b>', 'an externally observable violation of a time constraint; in hard real-time systems it has a penalty', 'the deadline is missed'],
      ], 'The timing analogue of fault, error and failure.'),
      co('key', 'Errors are hard to detect without extensive logging, and may become failures only for <b>specific execution orders</b>. Scheduling analysis and online admission control keep systems timely <i>if</i> their assumptions about tasks and activation patterns hold. Testing is more general: it samples execution orders to gain confidence in those assumptions.'),
      hd('Mutation-based timeliness testing'),
      p('Model potential timing faults as mutation operators; keep the mutants that could violate timeliness; construct tests that kill them (by model checking or genetic algorithms). Nilsson defined eight operators:'),
      table(['Operator', 'Changes'], [
        ['Task set', 'the points in time when a resource is taken'],
        ['Execution time', 'a task’s execution time ± a constant Δ'],
        ['Hold time shift', 'the interval during which a resource is locked'],
        ['Lock time', 'when a resource is locked (earlier/later)'],
        ['Unlock time', 'when a resource is unlocked'],
        ['Precedence constraint', 'adds or removes precedence relations between pairs of tasks'],
        ['Inter-arrival time', 'decreases the time between requests for a task by Δ'],
        ['Pattern offset', 'changes the offset between activation patterns by Δ'],
      ]),
      w('prc-realtime', { op: 'exec' }, 'Execution-time mutant on T3. Find the smallest Δ that makes a deadline fail: the test (simultaneous release) kills that mutant.'),
      predict('With T3’s execution time +2 every deadline is still met, but +3 misses. What does that tell the designers?', 'The task set has exactly 2 units of slack for T3 under the worst-case release pattern: any fault that lengthens T3 by 3 or more units (a loop iterating too long, a slower sensor read) becomes a timeliness failure. Mutants that survive mark perturbations the design tolerates; killed mutants mark where timing faults would bite.'),
      hd('Model-based approaches (mostly graph criteria)'),
      list([
        '<b>Timed Petri nets</b> + edge or path coverage to find inputs that violate time constraints.',
        '<b>Constraint graphs</b> for time constraints with a <b>process algebra</b> model of the system (only input constraints).',
        '<b>Clock region graphs</b>: a timed automaton is flattened into an ordinary input/output automaton; conformance tests per clock region.',
        '<b>Temporal logic</b>: timed input/output pairs combined and shifted in time; their number grows quickly.',
        '<b>Timed automata</b> + reachability analysis to choose transitions; state explosion is tamed by sampling with grid automata.',
        '<b>Genetic algorithms</b>: fitness from a test’s uniqueness and the exceptions it provokes; also used to search for worst- and best-case execution times.',
        '<b>Static execution orders</b>: derive all execution orders before operation and test each as a sequential program (only if activation times are fixed).',
      ]),
      quiz('A deadline is missed only when a sporadic interrupt arrives during a particular task’s critical section. What does this illustrate?', ['A timeliness failure that occurs only for some execution orders', 'The probe effect', 'A non-reproducible functional fault', 'A web operational transition'], 0, 'The timing fault becomes a failure only for specific execution orders, which is why testing searches the space of orders.'),
      ex('In the widget, apply the execution-time mutant to T1 and then to T2. What is the smallest Δ that makes a deadline fail in each case, and which task misses? Explain the difference.', 'T1 + 1 (execution 2) already makes <b>T3</b> miss; T2 needs + 2 (execution 4) before <b>T3</b> misses. In both cases the victim is the lowest-priority task, not the mutated one. T1 runs three times in T3’s window and T2 twice, so one extra unit of T1 costs T3 three units while one extra unit of T2 costs only two, and T3 had exactly 2 units of slack.', 'Count how many jobs of the mutated task fall inside T3’s worst response window.'),
    ],
  },
);

// =====================================================================================
// Module: practice-tools
// =====================================================================================
concepts.push(
  {
    id: 'instrumentation',
    title: 'Instrumentation: How Coverage Tools Count (Node and Edge)',
    module: 'practice-tools',
    kind: 'lesson',
    hook: "A coverage tool inserts tiny probes, nodeCover[i]++, that record what ran without changing behaviour. Edge probes sometimes need an else the code never had.",
    aliases: ['coverage analysis tool', 'coverage probe', 'nodeCover', 'edgeCover'],
    prereqs: ['node-coverage', 'edge-coverage', 'cfg-construction'],
    related: ['dataflow-instrumentation', 'logic-instrumentation', 'real-time-test-issues', 'regression-test-selection'],
    bookRef: '§8 intro, §8.1, §8.1.1, pp. 268–271',
    takeaways: [
      'A <b>coverage analysis tool</b> takes a criterion, a program and tests, and reports the coverage achieved.',
      'An <b>instrument</b> is extra code that collects information without changing functional behaviour (but may change timing and concurrency).',
      'Node coverage: number the nodes, insert <code>nodeCover[i]++</code>; edge coverage: the same on edges. The arrays must <b>persist</b> across tests.',
      'Some edges have no statement to hold a probe (the missing <code>else</code>): the tool must add one. Probes implied by others can be omitted.',
    ],
    peek: [
      p('Instrumentation = inserting probes. Node coverage: <code>nodeCover[i]++</code> at each node; edge coverage: <code>edgeCover[i]++</code> on each edge (adding an explicit <code>else</code> where needed). Arrays are saved after each test so coverage accumulates; zeros are uncovered requirements.'),
      w('prc-instrumenter', { program: 'min' }),
    ],
    body: [
      co('intuition', 'A museum wants to know which rooms visitors actually enter. It does not follow every visitor; it puts a click-counter at every door. At closing time, any counter still at 0 marks a room nobody visited. Instrumentation is click-counters for code.'),
      p('Applying criteria by hand is hopelessly expensive, so coverage is measured by tools. A <b>coverage analysis tool</b> accepts a criterion, a program under test and a set of tests, and computes the coverage. Its core mechanism is instrumentation.'),
      def('Instrument', 'Additional program code that does not change the functional behaviour of the program but collects extra information, here, whether individual test requirements have been met. Instruments can affect timing (real-time systems) and concurrency, which need special care.'),
      w('prc-instrumenter', { program: 'min' }, 'Run min with A ≤ B, then with A &gt; B. Switch between node and edge instrumentation.'),
      predict('In edge mode, look at the probe for edge 1→3. Why did the tool have to add an <code>else</code> to the program?', 'In <code>if (A &gt; B) { m = B; }</code> the false branch has no statement: there is nowhere to put <code>edgeCover[3]++</code>. The tool inserts an explicit <code>else</code> block to hold the probe. (Without it you could only infer edge 3 indirectly.)'),
      steps('Instrumenting for node and edge coverage', [
        ['Number', 'Give every node (or edge) of the graph a unique id.'],
        ['Allocate', 'Create an array indexed by those ids: <code>nodeCover[]</code> (or <code>edgeCover[]</code>).'],
        ['Insert', 'At each node i insert <code>nodeCover[i]++;</code> (on each edge i, <code>edgeCover[i]++;</code>), adding <code>else</code> branches where an edge has no statement.'],
        ['Persist', 'Read the array before execution and save it to disk after each test, so results accumulate across tests.'],
        ['Report', 'Every 0 is an uncovered node/edge; a non-zero value counts how often it was reached.'],
      ]),
      list([
        'Probes can go at the start of each <b>basic block</b> or in front of each <b>statement</b>: the latter is less accurate but simpler, and common in commercial tools.',
        'They can be inserted in source, in executables, or in intermediate forms such as Java bytecode (reflection could also be used).',
        'Optimisation: omit probes whose coverage is <b>implied</b> by another (if every test that takes edge 3 must also take edge 5, edge 5 needs no probe).',
      ]),
      co('pitfall', 'Instruments cost time. In real-time code this changes behaviour (' + L('real-time-test-issues', 'the probe effect') + '). Careful design keeps them cheap: a single array increment per block.'),
      today('JaCoCo, the usual Java coverage tool, does exactly this in bytecode: as each class is loaded it inserts probes that set entries of a per-class boolean array, placed on edges of the bytecode’s control flow graph, and saves the arrays when the JVM exits. Istanbul does the same for JavaScript source, and V8 and coverage.py get the counts from the language runtime itself. "Branch coverage" in their reports is edge coverage of that graph.'),
      quiz('After running 20 tests, nodeCover = {5, 5, 0, 3, 2}. What does it tell you?', ['Node 3 was reached 0 times: it is uncovered (or infeasible)', 'Node 3 has a fault', 'The tests failed', 'Node 1 was reached by 5 different tests'], 0, 'Zeros are uncovered requirements. Counts are executions, not distinct tests (a loop can reach a node many times in one test).'),
    ],
  },
  {
    id: 'dataflow-instrumentation',
    title: 'Instrumenting for Data Flow (All-Uses)',
    module: 'practice-tools',
    kind: 'lesson',
    hook: "Remember where each variable was last defined (defCover[x] = i); at each use, record (use, variable, last def). Non-zero entries are covered DU pairs.",
    aliases: ['defCover', 'useCover', 'data flow instrumentation'],
    prereqs: ['instrumentation', 'all-uses-coverage', 'du-paths'],
    related: ['logic-instrumentation', 'regression-test-selection'],
    bookRef: '§8.1.2, pp. 271–272',
    takeaways: [
      'Two locations matter (def and use), so two arrays: <code>defCover[x] = i</code> at each def of x; <code>useCover[i, x, defCover[x]]++</code> at each use.',
      'Edges can hold uses too, so edges are numbered as well.',
      'The tool records which def reached each use <i>on this execution</i>; deciding which pairs are feasible needs separate static analysis.',
    ],
    peek: [
      p('All-uses instrumentation: at each definition of x at node i, <code>defCover[x] = i</code> (remember the last def); at each use of x at node/edge i, <code>useCover[i, x, defCover[x]]++</code>. A non-zero entry means that DU pair was toured.'),
      w('prc-instrumenter', { program: 'uses' }),
    ],
    body: [
      co('intuition', 'Every time someone writes on a shared whiteboard, they sign it ("written by node 2"). Whenever someone reads it, they note in a logbook whose signature they saw. The logbook ends up listing exactly the def-use pairs that occurred.'),
      w('prc-instrumenter', { program: 'uses' }, 'Four DU pairs: x from 1 to 4 and 5, y from 1 and from 2 to 6. Reach all four with as few runs as possible.'),
      predict('What is the minimum number of test runs that covers all four DU pairs, and why can one run never cover both y pairs?', 'Two runs: (a = T, b = T) covers [1,4] for x and [2,6] for y; (a = F, b = F) covers [1,5] and [1,6]. A single run reaches node 6 once, and at that moment defCover[y] holds exactly one last definition (1 or 2), so one run covers only one of the two y pairs.'),
      def('All-uses instrumentation', 'Number every node and edge. At each location i where x is defined, insert <code>defCover[x] = i;</code> (so defCover holds the <b>last</b> definition). At each node or edge i where x is used, insert <code>useCover[i, x, defCover[x]]++;</code>. After execution, non-zero entries are covered DU pairs; zeros are uncovered.'),
      co('book', 'In the book’s Figure 8.4, x and y are defined at node 1 and y is redefined at node 2; touring a path through node 2 to the use of y at node 6 records pair [2, 6], while a path avoiding node 2 records [1, 6]. The authors admit this is "a little hard to grasp at first" and recommend walking through small examples, which is what the widget is for.'),
      co('pitfall', 'The arrays record only what happened. Which definitions <i>can</i> reach which uses (and which pairs have def-clear paths at all) is a separate static analysis; pairs with no def-clear path simply stay 0 forever, indistinguishable from untested ones without that analysis (' + L('infeasible-test-requirements', 'infeasible requirements') + ').'),
      quiz('At a use of z on node 9, defCover[z] = 4. What does the probe record?', ['useCover[4, z, 9]++', 'useCover[9, z, 4]++: the def at 4 reached the use at 9', 'defCover[z] = 9', 'Nothing, because 4 ≠ 9'], 1, 'The index triple is (use location, variable, last def location).'),
    ],
  },
  {
    id: 'logic-instrumentation',
    title: 'Instrumenting for Logic Coverage',
    module: 'practice-tools',
    kind: 'lesson',
    hook: 'Before each predicate, call a marker that evaluates every clause separately (no short circuit) and ticks the CACC requirement the current truth values satisfy.',
    aliases: ['CACC instrumentation', 'CACCCover', 'clause recording'],
    prereqs: ['instrumentation', 'cacc'],
    related: ['dataflow-instrumentation', 'active-clause-coverage', 'logic-in-programs'],
    bookRef: '§8.1.3, pp. 272–273',
    takeaways: [
      'Logic criteria need more instrumentation: at each predicate, evaluate each clause <b>separately</b> and mark the requirements satisfied.',
      'One requirement may be satisfiable by several truth assignments (C && (D || E) has three ways to make C determine the predicate with C true).',
      'Alternative: just record the clause truth vector per predicate and analyse later; not safe with side effects or short-circuit guards, but decouples analysis from code.',
    ],
    peek: [
      p('Logic coverage probes: before a predicate, a marker method evaluates each clause independently and increments <code>CACCCover[k]</code> for each requirement the current values satisfy. Or record the clause truth values and compute ' + L('cacc', 'CACC') + ' coverage offline (unsafe when clauses have side effects or rely on short circuit).'),
      w('prc-instrumenter', { program: 'cacc' }),
    ],
    body: [
      p('For ' + L('cacc', 'CACC') + ', the predicate <code>A &amp;&amp; B</code> has three test requirements: (A,B) = (F,T), (T,T), (T,F). <code>C &amp;&amp; (D || E)</code> has five, numbered 4–8 below; requirement 5 (C true with D||E true) can be met three ways, so the marker ticks it from three places.'),
      w('prc-instrumenter', { program: 'cacc' }, 'Toggle the five clauses and Run until all eight CACC requirements are met. What is the fewest number of runs?'),
      predict('What is the minimum number of runs to meet all 8 requirements, given that each run evaluates both predicates once?', 'Predicate 1 needs 3 runs (its three requirements are mutually exclusive). Predicate 2: one run can tick 5 together with 7 or with 8, so 4 (C false), 5+7 (TTF), 5+8 (TFT) and 6 (TFF) need 4 runs. So 4 runs in total, pairing predicate-1 rows with predicate-2 rows, e.g. (FT,FTF), (TT,TTF), (TF,TFT), (TT,TFF).'),
      def('Logic coverage instrumentation', 'Whenever a predicate is reached, evaluate each clause <b>separately</b> (do not short-circuit) to determine which test requirements on the predicate are satisfied, and mark them in a coverage array. The evaluations live in separate marker methods called by the instrumented statement.'),
      cmp(
        ['Marker methods (book’s main approach)', 'Exactly mirrors the criterion; requirement bookkeeping is in the probe code. Must be written per predicate (by the tool).'],
        ['Record truth vectors', 'Store the combination of clause values each time; a separate analysis engine computes ACC coverage, reusable for data collected from <i>any</i> artifact. Not appropriate if clauses have side effects or rely on short-circuit evaluation, e.g. <code>i &lt; n &amp;&amp; a[i] &gt; 0</code>.'],
      ),
      co('pitfall', 'Evaluating every clause can crash or change the program: in <code>p != null &amp;&amp; p.ok()</code> the probe must not call <code>p.ok()</code> when <code>p</code> is null. Real tools must respect short-circuit guards and side effects.'),
      quiz('Why does the marker for <code>C &amp;&amp; (D || E)</code> increment requirement 5 in three different places?', ['A bug in the book', 'Requirement 5 (C true, D||E true) is satisfied by three clause assignments: TFT, TTF, TTT', 'To weight it more heavily', 'Because of short-circuit evaluation'], 1, 'The requirement is about C (major clause) being true while the minor clauses make C determine the predicate; three assignments of D and E do that.'),
    ],
  },
  {
    id: 'mutation-tool-building',
    title: 'Building Mutation Tools: Interpretation vs Separate Compilation',
    module: 'practice-tools',
    kind: 'lesson',
    hook: "A mutation tool is a language system: it parses, changes and runs programs, and counts crashes and hangs as kills. Interpreting is slow; compiling is costly.",
    aliases: ['mutation system', 'mutation testing tool', 'interpretation approach', 'separate compilation approach', 'Mothra', 'compilation bottleneck'],
    prereqs: ['mutant', 'killing-mutants'],
    related: ['mutant-schemata', 'reflection-mutation', 'mutation-cost-reduction', 'mutation-score'],
    bookRef: '§8.2, §8.2.1, §8.2.2, pp. 272–275',
    takeaways: [
      'Mutation cannot be done by just adding probes: programs must be parsed, mutated and executed.',
      'A crashing or non-terminating mutant is <b>dead</b>; the runtime must handle both.',
      '<b>Interpretation</b>: mutate an intermediate form, run it in a special interpreter; easy bookkeeping and infinite-loop detection, but ~10× slower and a whole language system to build.',
      '<b>Separate compilation</b>: each mutant is a full program, compiled and run; fast execution, but a compilation bottleneck and harder bookkeeping, loops and weak mutation.',
    ],
    peek: [
      p('Mutation tools are language systems. <b>Interpretive</b> tools (Mothra) mutate an intermediate form and interpret it: flexible, easy kill/loop handling, ~10× slower. <b>Separate compilation</b> compiles each mutant: runs fast, but compile time dominates for many mutants or quick tests. Today’s answer is ' + L('mutant-schemata', 'mutant schemata') + '.'),
    ],
    body: [
      co('intuition', 'Testing 1,000 slightly different recipes: you can have one chef who reads each recipe card and improvises (interpretation: flexible, slow), or print and bind 1,000 cookbooks (separate compilation: each runs fast, but printing dominates). The clever option comes next lesson.'),
      predict('A coverage tool instruments a program once and then just runs the tests. Why can a mutation tool for a 30-line method with 300 mutants and 40 tests not use that trick?', 'Coverage watches <i>one</i> program; mutation needs 300 <i>different</i> programs, each of which must be created, run against up to 40 tests and compared with the original: up to 12,000 executions, any of which may crash or loop forever. A probe can observe what happened, but it cannot turn the original into a mutant. So a mutation tool has to parse, change and execute programs: it is a language system.'),
      p('Mutation is widely regarded as the hardest criterion to satisfy and has empirically detected more faults than other criteria. It is all but impossible by hand, and harder to automate than coverage: simply inserting instruments does not work, because each mutant is a different program.'),
      co('key', 'A mutation testing system is largely a <b>language system</b>: the program must be parsed, the mutant generator must know the language, and the equivalence detector must understand its semantics. At run time, two normally abnormal behaviours are normal: a mutant that <b>crashes</b> is dead (good!), and a mutant in an <b>infinite loop</b> is dead too.'),
      hd('The interpretation approach'),
      list([
        'Parse the program into a special-purpose intermediate form (not a compiler’s IR); the mutant creator edits the intermediate form directly; a special interpreter runs it.',
        'Infinite loops: run each test on the original, count intermediate instructions, then kill a mutant that uses X times more (X has usually been 10).',
        '<b>Pros</b>: full control of execution; parsing and mutant creation are efficient; mutants need not be stored, only the rules for changing the intermediate form.',
        '<b>Cons</b>: you must build a complete language system (parser, interpreter, run-time engine), harder than a compiler; interpreted code runs about 10× slower (up to 30 minutes for all mutants of a 30-line program).',
      ]),
      hd('The separate compilation approach'),
      list([
        'Create each mutant as a complete source program, then compile, link and run it.',
        '<b>Pros</b>: mutants run at compiled speed (15–20× faster than interpretation when run time dominates).',
        '<b>Cons</b>: harder bookkeeping, run-time failures and infinite loops; a <b>compilation bottleneck</b> for large programs, and for small fast programs where compiling takes far longer than running; weak mutation is hard to apply.',
      ]),
      w('prc-schemata', { tab: 'cost' }, 'A toy cost model of the three architectures. Make the tests very fast, then very slow.'),
      predict('At the defaults (300 mutants, 40 tests, 3 s to compile, 0.02 s per run) interpretation is slowest: about 40 min, against about 19 min for separate compilation. Now drag <i>one test run</i> down to 0.002 s. Which architecture becomes the slowest, and why?', 'Separate compilation (≈924 s, 15.4 min), ahead of interpretation (≈241 s, 4 min) and schemata (≈31 s). Its 300 compiles × 3 s = 900 s do not shrink when runs get cheaper: that fixed cost is the <b>compilation bottleneck</b>. Interpretation’s 10× penalty multiplies only the run time, which is now tiny (12,000 runs × 0.002 s × 10 = 240 s). Schemata pay one compile. In this model the order flips once a run drops below about 0.008 s.'),
      quiz('An interpretive mutation tool runs a test on the original program in 500 instructions. A mutant has executed 5,001 instructions and is still running. What does the tool conclude (X = 10)?', ['Nothing yet', 'The mutant is equivalent', 'The mutant is presumed to be in an infinite loop and is marked dead', 'The test is invalid'], 2, '5,001 &gt; 10 × 500, so the mutant is treated as non-terminating, which counts as killed.'),
      ex('Use the widget’s model with 500 mutants, 50 tests, 2 s to compile one program and 0.01 s per compiled test run. Compute the cost of each architecture (interpretation: 10× per run plus a small parse; separate compilation: every mutant compiled; schemata: one compile, runs 15% slower). Then find the run time at which separate compilation overtakes interpretation.', '25,000 runs. Interpretation ≈ 0.4 + 25,000 × 0.01 × 10 ≈ 2,500 s; separate compilation = 500 × 2 + 25,000 × 0.01 = 1,250 s; schemata = 2 + 25,000 × 0.01 × 1.15 ≈ 290 s. Separate compilation becomes slower when 1,000 + 25,000 r &gt; 0.4 + 250,000 r, i.e. when a run takes less than about 0.0044 s: below that, the 1,000 s of compiling is the bottleneck.', 'Write each cost as a fixed part plus (number of runs × cost per run), then set two of them equal.'),
    ],
  },
  {
    id: 'mutant-schemata',
    title: 'Mutant Schemata (MSG): One Program Holding Every Mutant',
    module: 'practice-tools',
    kind: 'lesson',
    hook: "Replace each mutable spot with a metamethod call such as arithOp(a, b, 44). Compile the metamutant once; a run-time parameter decides which mutant is live.",
    aliases: ['mutant schema generation', 'metamutant', 'metamethod', 'program schema', 'abstract entity'],
    prereqs: ['mutation-tool-building', 'mutation-operator'],
    related: ['reflection-mutation', 'java-mutation-operators', 'equivalent-mutants'],
    bookRef: '§8.2.3, pp. 275–276',
    takeaways: [
      'A <b>program schema</b> is a template with <b>abstract entities</b> in place of some variables, types, constants or statements.',
      'A <b>mutant schema</b> = a <b>metamutant</b> + a <b>metamethod</b> set, all compilable source.',
      'Each mutable expression becomes a metamethod call carrying its location; a global parameter selects the live mutant; otherwise the original is computed.',
      'Compiled once with the normal compiler: near-compiled speed, far simpler and more portable than an interpreter.',
    ],
    peek: [
      p('MSG (Untch): encode all mutants in one source-level <b>metamutant</b>. <code>delta = newGuess - sqrt;</code> becomes <code>delta = arithOp(newGuess, sqrt, 44);</code>; arithOp checks which mutant is live and applies its operator at location 44, otherwise subtraction. Compile once, run every mutant at compiled speed.'),
      w('prc-schemata', {}),
    ],
    body: [
      co('analogy', 'Instead of printing 1,000 cookbooks, print one book in which every variable step says "see today’s instruction card, step 44". Change the card, and the same book becomes a different recipe. The book is the metamutant; the card is the live-mutant parameter.'),
      p('The book’s example statement is <code>delta = newGuess - sqrt;</code>. The arithmetic operator replacement operator (AOR) yields seven mutants: <code>+ * / ** %</code>, and the two operand-only versions <code>newGuess</code> and <code>sqrt</code>. They can be written generically as <code>delta = newGuess <i>arithOp</i> sqrt;</code> where <i>arithOp</i> is a <b>metaoperator</b> (an abstract entity), implemented by a metamethod.'),
      w('prc-schemata', {}, 'One compiled program; pick the live mutant and a test input. The tool kills mutants that loop 10× longer than the original.'),
      predict('Run every mutant on x = 16. One mutant survives. Which, and is it equivalent?', 'Mutant 5, <code>newGuess % guess</code>. Newton’s method converges from above, so newGuess ≤ guess and newGuess % guess = newGuess (large) until the iteration reaches its fixed point, where newGuess equals guess and the remainder is 0: the loop exits with exactly the right answer, one step later. It survives every input tried; it behaves as an ' + L('equivalent-mutants', 'equivalent mutant') + ' (proving that for all doubles would take more care).'),
      def('Program schema; mutant schema', 'A <b>program schema</b> is a template that syntactically resembles a program but contains free identifiers (<b>abstract entities</b>) in place of some variables, type identifiers, constants and statements; it is instantiated by substituting the entities. A <b>mutant schema</b> uses abstract entities for the program elements that mutants change and consists of a <b>metamutant</b> and a <b>metamethod set</b>, all syntactically valid, compilable constructs.'),
      code('java', `double delta = arithOp(newGuess, sqrt, 44);   // 44 = where in the program this call is

static double arithOp(double l, double r, int loc) {
  if (loc == liveLocation) switch (liveOperator) {
    case PLUS: return l + r;   case TIMES: return l * r;   /* ... */
  }
  return l - r;   // not the live mutant: compute the original expression
}`, 'The metamethod checks a global parameter and either applies the mutation at its location or computes the original.'),
      cmp(
        ['vs interpretation', 'No interpreter or run-time environment to build; uses the ordinary compiler and runs in the real operational environment; much faster and more portable.'],
        ['vs separate compilation', 'One compilation instead of one per mutant; slightly slower per run because of metamethod calls; avoids the compilation bottleneck.'],
      ),
      today('Current mutation tools use the same trick. Stryker (JavaScript, TypeScript, C#, Scala) calls it "mutant switching": all mutants are compiled into one instrumented program, and the active mutant is chosen at run time. PIT, the common Java tool, mutates bytecode instead of source and runs, for each mutant, only the tests whose coverage reaches the mutated line: ' + L('regression-test-selection', 'regression test selection') + ' applied to mutants.'),
      co('book', 'The book calls schema-based mutation "how a mutation tool should be built today". Its limitation: mutants that change program <b>structure</b> (such as deleting a variable declaration that hides an ancestor’s, the ' + L('oo-mutation-operators', 'OO operator') + ' HVD) affect every reference and cannot be expressed as a metamethod; that is where ' + L('reflection-mutation', 'reflection') + ' comes in.'),
      quiz('In a metamutant, what decides which mutant runs?', ['Recompiling with a flag', 'A run-time parameter checked by the metamethods', 'The order of the tests', 'The JVM chooses randomly'], 1, 'The metaprogram accepts a parameter naming the live mutant; each metamethod compares it with its own location.'),
      ex('Write the metamethod for the relational operator replacement operator at location 17, for the expression <code>x &lt; y</code>: it must return the original result unless location 17 is live, and then apply the live operator.', '<code>static boolean relOp(int l, int r, int loc) { if (loc == liveLocation) switch (liveOperator) { case LE: return l &lt;= r; case GT: return l &gt; r; case GE: return l &gt;= r; case EQ: return l == r; case NE: return l != r; case TRUE: return true; case FALSE: return false; } return l &lt; r; }</code> and the program line becomes <code>if (relOp(x, y, 17))</code>. One compile now holds all seven mutants of that comparison.', 'Copy the shape of arithOp: check the location, switch on the operator, and fall back to the original.'),
    ],
  },
  {
    id: 'reflection-mutation',
    title: 'Reflection, Bytecode Translation and Modern Mutation Systems',
    module: 'practice-tools',
    kind: 'lesson',
    hook: "Reflection lets a program inspect and change its own structure, so a mutation tool need not parse source. muJava pairs schemata with reflection.",
    aliases: ['compile-time reflection', 'load-time reflection', 'run-time reflection', 'bytecode translation', 'introspection'],
    prereqs: ['mutant-schemata', 'oo-mutation-operators'],
    related: ['mutation-tool-building', 'testability-technologies'],
    bookRef: '§8.2.4, §8.2.5, pp. 276–277; bib. notes p. 279',
    takeaways: [
      'Reflection: a program can (1) access its own structure and behaviour and (2) manipulate them, per rules from another program.',
      'Three flavours: <b>compile-time</b>, <b>load-time</b>, <b>run-time</b>. Java natively supports only <b>introspection</b> (looking, not changing).',
      '<b>Bytecode translation</b> edits class files: works without source, at load time; more stable than run-time reflection.',
      'A modern system: <b>MSG</b> for mutants that do not change structure + <b>reflection</b> for those that do (muJava uses OpenJava compile-time reflection).',
    ],
    peek: [
      p('Reflection gives a mutation tool the program’s structure without parsing, an API to change behaviour, and dynamic instantiation and invocation. It handles structural OO mutants (e.g. hiding variable deletion) that schemata cannot. Modern tools like muJava combine schemata and (compile-time) reflection.'),
    ],
    body: [
      co('intuition', 'Schemata work like a dimmer switch fitted at each light: great for adjusting values. But some mutants knock down a wall (delete a declaration, change inheritance). For those you need the building’s blueprint and the power to edit it: reflection.'),
      predict('A team wants to mutation-test a library they only have as compiled .class files, with no source code. Can a mutation tool still create mutants? How?', 'Yes. It can change the compiled form directly: inspect and rewrite the bytecode, typically as the JVM loads each class (load-time reflection, or bytecode translation). That is also how PIT, today’s common Java mutation tool, works: it never parses source. The price is that mutants are described in terms of bytecode, which can be harder to map back to a line a human wrote.'),
      def('Reflection', 'The ability of a program to (1) access its internal structure and behaviour, and (2) manipulate that structure, modifying its behaviour according to rules supplied by another program. Java and C# support it by giving access to the intermediate form (bytecode).'),
      table(['Flavour', 'When changes are made'], [['Compile-time reflection', 'when the program is compiled'], ['Load-time reflection', 'when the program is loaded into the execution system (the JVM)'], ['Run-time reflection', 'while the program executes (technology still developing when the book was written)']]),
      hd('Why reflection suits mutation'),
      list([
        'It provides an object representing the logical structure of a class: <b>no parsing</b> needed.',
        'It provides an API to <b>modify behaviour</b> during execution: mutated versions.',
        'It can <b>instantiate objects and invoke methods dynamically</b>: running tests against mutants.',
        'Some OO operators <b>cannot be schemata</b>: deleting a variable that hides an ancestor’s (HVD, one of the ' + L('oo-mutation-operators', 'class-level operators') + ') changes every reference to it.',
      ]),
      co('pitfall', 'Java’s built-in reflection API supports only <b>introspection</b>: asking an object for its class, listing methods, invoking them. It cannot change program behaviour directly, so mutation tools use add-on systems for compile-time or load-time reflection.'),
      def('Bytecode translation', 'Inspecting and modifying the intermediate representation of Java programs (bytecode) directly. It can process off-the-shelf programs and libraries without source, and can run at load time when the JVM loads a class. Less efficient than run-time reflection but, at the time, more stable.'),
      co('key', 'A modern mutation system uses <b>MSG for mutants that do not affect program structure</b> and <b>reflection for mutants that do</b>. Still more complex than statement or branch instrumentation, but much less code than an interpretive system. This is the design of muJava, which uses OpenJava for compile-time reflection.'),
      quiz('Which mutant needs reflection rather than a metamethod?', ['Replace a + b with a * b', 'Replace x &gt; 0 with x &gt;= 0', 'Delete a field declaration that hides an inherited field', 'Replace a constant 3 with 4'], 2, 'Deleting a hiding declaration changes what every reference to the name means: a structural change that cannot be confined to one expression.'),
    ],
  },
  {
    id: 'mutation-cost-reduction',
    title: 'Making Mutation Affordable: Do Fewer, Smarter, Faster',
    module: 'practice-tools',
    kind: 'lesson',
    hook: "Mutation costs many mutants × many runs. Do fewer (sample, select operators), do smarter (weak mutation, distribution), do faster (schemata, bytecode).",
    aliases: ['weak mutation tools', 'do fewer do smarter do faster', 'mutation cost reduction'],
    prereqs: ['mutation-tool-building'],
    related: ['killing-mutants', 'mutant-schemata', 'mutation-score'],
    bookRef: '§8.3 (bibliographic notes), pp. 277–279',
    takeaways: [
      '<b>Do fewer</b>: random mutant sampling (a 10% sample was only 16% less effective), Bayesian sequential sampling, <b>selective mutation</b> (only the most useful operators; almost no loss).',
      '<b>Do smarter</b>: distribute mutants over parallel machines (mutants are independent: near-linear speed-up), <b>weak mutation</b> (compare states right after the mutated code; saves 50%+), clever state reuse.',
      '<b>Do faster</b>: compiler-integrated patching, and mutant schemata (MSG), the current state of the art.',
    ],
    peek: [
      p('Three strategies cut mutation’s cost: do fewer (sampling, selective operators), do smarter (parallelism, weak mutation, reusing state), do faster (compiler-integrated patches, mutant schemata).'),
    ],
    body: [
      predict('A 300-mutant program with a 40-test suite means up to 12,000 mutant runs, for one small unit. Before reading on, name three quite different ways to cut that cost.', 'The research falls into three families. <b>Do fewer</b>: run only a sample of mutants, or only the most useful operators. <b>Do smarter</b>: run mutants in parallel (they are independent), compare states right after the mutated code instead of at the end (weak mutation), stop running tests on a mutant once it is killed. <b>Do faster</b>: avoid compiling each mutant separately (schemata, compiler-integrated patches). The table below maps the literature onto those three.'),
      p('The bibliographic notes of the tools chapter trace mutation tools from PIMS (Fortran IV: create mutants, accept tests, run, count kills) to Mothra (1987, an integrated toolset and the best-known mutation system). Most later advances attack cost along three lines.'),
      table(['Strategy', 'Technique', 'Idea and evidence'], [
        ['Do fewer', 'Mutant sampling', 'run a random sample of mutants; a 10% sample was only 16% less effective at assessing fault detection; samples of 10–40% studied (Wong)'],
        ['Do fewer', 'Sequential sampling', 'keep sampling until a Bayesian sequential probability ratio test says the evidence suffices (Sahinoglu and Spafford)'],
        ['Do fewer', 'Selective mutation', 'apply only the most critical operators (Wong and Mathur; Offutt et al.): almost the same coverage. The book’s operators follow this approach'],
        ['Do smarter', 'Parallel hardware', 'vector processors, SIMD, hypercube and network MIMD machines; mutants are independent, so communication is cheap; near-linear speed-up observed'],
        ['Do smarter', 'Weak mutation', 'compare internal states just after the mutated part (' + L('killing-mutants', 'weak killing') + '); tests almost as effective as strong mutation, ≥50% time saved. Leonardo compared states at four points: after the innermost expression, the statement, the basic block, each execution of the block'],
        ['Do smarter', 'Storing state', 'factor the cost of running a mutant over related mutant executions, trading space for time (Fleyshgakker and Weiss)'],
        ['Do faster', 'Separate compilation', 'Proteum: 15–20× faster than interpretation when run time dominates compile time; otherwise a compilation bottleneck'],
        ['Do faster', 'Compiler-integrated', 'a special compiler prepares code patches per mutant; applying a patch is cheap, but the compiler is expensive to build (DeMillo, Krauser, Mathur)'],
        ['Do faster', 'Mutant schemata', 'one metaprogram for all mutants (Untch): ' + L('mutant-schemata', 'MSG') + ', the state of the art'],
      ]),
      p('Today’s tools stack several of these. ' + L('selective-mutation', 'Selective mutation') + ' is the default operator set of most tools; PIT and Stryker run each mutant only against the tests that reach it and stop at the first kill; and both avoid compiling mutants one by one.'),
      predict('Why does parallel execution give nearly linear speed-up for mutation, when most programs parallelise poorly?', 'Each mutant-test execution is independent of every other: no shared state, no ordering. Workers only receive a mutant id and return "killed or alive", so communication is tiny. It is an "embarrassingly parallel" workload.'),
      quiz('Which technique trades some fault-finding power for speed by not requiring the infection to reach the output?', ['Selective mutation', 'Weak mutation', 'Mutant schemata', 'Bytecode translation'], 1, 'Weak mutation compares states right after the mutated code: reachability and infection, without propagation.'),
      ex('A project has 2,000 mutants and 500 tests. Estimate the worst-case number of mutant runs, then the number after each step: (a) selective mutation keeps 40% of the mutants; (b) each mutant runs only the tests that reach it, on average 25; (c) runs stop at the first kill, and 80% of mutants are killed by their first or second test (count 1.5 runs for those) while the rest run all 25.', 'Worst case: 2,000 × 500 = 1,000,000 runs. (a) 800 mutants × 500 = 400,000. (b) 800 × 25 = 20,000. (c) 640 killed mutants × 1.5 = 960 runs, plus 160 survivors × 25 = 4,000 runs: 4,960 in total, about 0.5% of the worst case. Survivors dominate the cost, because a mutant that is never killed must run every test that reaches it.', 'Apply the reductions one after another; in (c) split the mutants into killed-early and survivors.'),
    ],
  },
);

// =====================================================================================
// Module: practice-process
// =====================================================================================
concepts.push(
  {
    id: 'test-process-lifecycle',
    title: 'Testing as a Parallel Track Through Development',
    module: 'practice-process',
    kind: 'lesson',
    hook: 'Quality cannot be tested in at the end. Testing starts when development starts and runs beside every phase as test actions, test design and test influence.',
    aliases: ['test process', 'testing lifecycle', 'test action', 'test design (activity)', 'test influence'],
    prereqs: ['testing-levels', 'beizer-maturity'],
    related: ['lifecycle-early-phases', 'lifecycle-late-phases', 'test-plans', 'test-activities', 'verification-vs-validation'],
    bookRef: '§6.3 intro, pp. 219–220',
    takeaways: [
      'Postponing testing to the end compresses it, starves it of time and budget, and leaves only ad hoc test runs.',
      '"Quality cannot be tested in": testing must be a <b>parallel track</b> from the first development step.',
      'In each phase testing has three kinds of activity: <b>test actions</b> (test that phase’s artifacts), <b>test design</b> (prepare later tests), <b>test influence</b> (shape later development).',
      'Eight generic phases, from requirements to operation and maintenance, adaptable to any process model.',
    ],
    peek: [
      p('Integrate testing with development: in each phase (requirements, system design, intermediate design, detailed design, implementation, integration, deployment, maintenance) do <b>test actions</b> on that phase’s products, <b>test design</b> for later testing, and <b>test influence</b> on later development. Mature (level 4) organisations chain test plans from day one.'),
    ],
    body: [
      co('analogy', 'A building inspector who only shows up when the tower is finished can do little but condemn it. One who checks the soil report, the foundation pour and each floor as it rises prevents most problems. Testing works the same way.'),
      p('Many organisations postpone testing until implementation has started or ended. Then testing is compressed, the time and budget are gone (eaten by earlier problems), nobody has time to <i>plan</i> or <i>design</i> tests, and developers just run tests ad hoc. Such projects tend to produce very unreliable software.'),
      co('key', 'The old adage still holds: quality cannot be tested in. A tester arriving at the last minute cannot make a bad product good. Testing activities should start as soon as development starts and run in parallel with every stage; wise testers and ' + L('beizer-maturity', 'level 4 organisations') + ' build a chain of test plans and procedures from the first step on.'),
      def('Test actions, test design, test influence', '<b>Test actions</b>: testing the product or artifacts created in the current stage. <b>Test design</b>: using the current stage’s development artifacts, or testing artifacts from the previous stage, to prepare to test the final software. <b>Test influence</b>: using development or test artifacts to influence future development stages.'),
      steps('The eight stages (no particular process assumed)', [
        ['1. Requirements analysis and specification', 'Evaluate requirements; write test requirements and the high-level test plan; influence the architecture.'],
        ['2. System and software design', 'Verify requirements–design mapping; design system and acceptance tests; influence the interface design.'],
        ['3. Intermediate design', 'Avoid interface mismatches; write unit and integration test plans; build test support tools; decide the class integration order.'],
        ['4. Detailed design', 'Have all test materials ready when the modules are; create unit test cases and integration test specifications.'],
        ['5. Implementation', 'Effective, efficient unit testing; report problems; prepare integration and system testing.'],
        ['6. Integration', 'Integration testing as soon as needed components pass unit tests.'],
        ['7. System deployment', 'System, acceptance and usability testing.'],
        ['8. Operation and maintenance', 'Capture user problems; regression testing for every change.'],
      ]),
      p('Details: ' + L('lifecycle-early-phases', 'the design phases') + ' and ' + L('lifecycle-late-phases', 'implementation to maintenance') + '. Mistakes can be made in any stage, in handling information, or in passing it to the next stage; testing on a parallel track tries to find errors in each stage and stop them propagating, and gives a way to verify and trace consistency between stages (' + L('verification-vs-validation', 'verification') + ').'),
      quiz('During requirements analysis, a tester writes system test scenarios from the requirements document, to be run once the system exists. Which kind of activity is writing them?', ['Test action', 'Test design', 'Test influence', 'Test execution'], 1, 'Preparing tests that will run in a later stage is test design.', [
        'A test action tests the current stage’s own artifact; here nothing is being evaluated yet, the scenarios are prepared for later.',
        '',
        'Test influence means changing later development (for example, the architecture); writing scenarios does not do that by itself.',
        'Nothing is executed: there is no system to run the scenarios on yet.',
      ]),
      predict('While writing those scenarios the tester finds that two requirements contradict each other, reports it, and the architects change their plans as a result. Which of the three kinds of activity happened, and in what order?', 'All three. Writing scenarios was <b>test design</b>; using them to expose the contradiction evaluated the requirements, a <b>test action</b> on this stage’s artifact; feeding the finding back to the architects was <b>test influence</b>. The categories are distinct, but one piece of work often produces all of them.'),
    ],
  },
  {
    id: 'lifecycle-early-phases',
    title: 'Testing During Requirements and Design',
    module: 'practice-process',
    kind: 'lesson',
    hook: "Before code exists, testers check that requirements are testable, plan acceptance tests, choose criteria, prevent interface mismatches and set the CITO.",
    aliases: ['requirements testing', 'acceptance test plan', 'usability test design', 'testable requirements'],
    prereqs: ['test-process-lifecycle'],
    related: ['test-plans', 'class-integration-test-order', 'stubs-and-drivers', 'coverage-criterion'],
    bookRef: '§6.3.1–6.3.4, Tables 6.1–6.4, pp. 220–223',
    takeaways: [
      '<b>Requirements</b>: make sure requirements are correct, complete and testable before design starts; write test requirements and the project test plan.',
      '<b>System design</b>: verify the requirements–design mapping; design system tests, the acceptance test plan and usability tests; choose coverage criteria.',
      '<b>Intermediate design</b>: prevent interface mismatches; write unit and integration test plans; build stubs, drivers and measurement tools; decide CITO.',
      '<b>Detailed design</b>: be ready to test when modules are: unit test cases and integration test specifications written.',
    ],
    peek: [
      table(['Phase', 'Main test objective'], [
        ['Requirements', 'requirements testable, correct, complete; influence architecture'],
        ['System and software design', 'verify mapping to requirements; traceability; influence interface design'],
        ['Intermediate design', 'avoid interface mismatches; prepare unit testing'],
        ['Detailed design', 'be ready to test when modules are ready'],
      ]),
    ],
    body: [
      co('intuition', 'A requirement like "the system shall be fast" cannot be tested; "95% of searches return within 2 seconds under 1,000 concurrent users" can. The cheapest bug fix is the one made to a sentence in a requirements document.'),
      predict('A requirement is misunderstood. In project 1 a tester spots it while drafting acceptance tests during requirements analysis; in project 2 the customer spots it during acceptance testing. Apart from rewriting code, what makes the second case so much more expensive?', 'Everything built on the misunderstanding must be redone: the design decisions, the code, the unit and integration tests written against it, the documentation, and often other features that were shaped to fit it. Late discovery also arrives when time and budget are nearly gone. Testing work done early is cheap precisely because it prevents that pile-up.'),
      table(['Phase', 'Objectives', 'Activities'], [
        ['Requirements analysis and specification', 'ensure requirements are testable, correct, complete; influence the software architecture', 'set up testing requirements (criteria, support software, test plans at each level, test prototypes); clarify requirement items and test criteria; develop the project test plan'],
        ['System and software design', 'verify the requirements–design mapping; ensure traceability and testability; influence interface design', 'validate design and interfaces; design system tests; develop coverage criteria; design the acceptance test plan; design usability tests if needed'],
        ['Intermediate design', 'avoid interface mismatches; prepare for unit testing', 'specify system test cases; develop integration and unit test plans; build or collect test support tools; suggest the class integration order'],
        ['Detailed design', 'be ready to test when modules are ready', 'create test cases (unit); build test specifications (integration)'],
      ], 'Testing objectives and activities in the early phases (after the book’s Tables 6.1–6.4).'),
      hd('Highlights per phase'),
      list([
        '<b>Requirements</b>, action: evaluate each requirement (inspections, prototyping) <i>before</i> design starts. Design: test requirements stating criteria, a high-level test plan with scope and objectives per stage, and the support software needed. Influence: test scenarios expose ambiguous or inconsistent requirements and steer architects toward a testable design.',
        '<b>System and software design</b>, action: changes to requirements must show up in the design; validate design and interfaces. Design: the acceptance test plan (requirements, criteria, method); pick ' + L('coverage-criterion', 'coverage criteria') + ' for unit and integration testing. Influence: usability tests or interface prototypes to clarify what the customer wants.',
        '<b>Intermediate design</b>, action: most large-system problems are component interface mismatches; prevent them. Design: refine unit and integration plans with interface information; acquire or build ' + L('stubs-and-drivers', 'drivers, stubs') + ' and measurement tools. Influence: determine the ' + L('class-integration-test-order', 'class integration test order') + ' early enough to affect detailed design.',
        '<b>Detailed design</b>, action: all test materials ready when modules are written; refine detailed plans, generate unit test cases, write integration test specifications. Influence: on implementation and on unit and integration testing.',
      ]),
      quiz('In which phase should the class integration test order be determined, according to the book?', ['Requirements', 'Intermediate design', 'Implementation', 'Maintenance'], 1, 'Intermediate design breaks the system into components and classes; choosing CITO then lets it influence the detailed design.'),
      ex('Rewrite the requirement "The login page shall be secure and user friendly" into two testable requirements, and name one test you would design during requirements analysis for each.', 'For example: (1) "After 5 consecutive failed logins for an account, further attempts are refused for 15 minutes." Test: script 6 failed attempts and check the 6th is refused, and that a correct login works after 15 minutes. (2) "90% of first-time users in a usability study complete login within 30 seconds without help." Test: a usability session with 10 recruited users, timed. Both now have measurable pass/fail criteria.', 'A testable requirement says what to measure and what value passes.'),
    ],
  },
  {
    id: 'lifecycle-late-phases',
    title: 'Testing from Implementation to Maintenance',
    module: 'practice-process',
    kind: 'lesson',
    hook: "Once code exists: efficient unit tests, integration as soon as parts pass, system, acceptance and usability tests at deployment, regression tests after.",
    aliases: ['unit testing phase', 'usability testing'],
    prereqs: ['test-process-lifecycle'],
    related: ['regression-testing', 'integration-testing', 'testing-levels', 'lifecycle-early-phases'],
    bookRef: '§6.3.5–6.3.8, Tables 6.5–6.8, pp. 223–225',
    takeaways: [
      '<b>Implementation</b>: effective, efficient unit testing using the plans, criteria and tools prepared earlier; bugs are cheapest to fix here.',
      '<b>Integration</b>: start as soon as needed components pass unit testing; CITO can be solved pragmatically by integrating classes as they arrive.',
      '<b>Deployment</b>: system testing (against original objectives, functional and non-functional), acceptance testing (with customers), usability testing (with users).',
      '<b>Operation and maintenance</b>: capture user problems; regression-test every change.',
    ],
    peek: [
      table(['Phase', 'Objectives', 'Activities'], [
        ['Implementation', 'efficient unit testing; automatic test data generation', 'create test values, conduct unit tests, report problems'],
        ['Integration', 'efficient integration testing', 'perform integration testing'],
        ['System deployment', 'efficient system, acceptance, usability testing', 'perform them'],
        ['Operation and maintenance', 'efficient regression testing', 'capture user problems, regression test'],
      ]),
    ],
    body: [
      predict('The system passes every system test. Can acceptance testing still fail? Why?', 'Yes. System tests compare the system with its specification and design objectives; acceptance tests compare it with what the customer actually needs. If the specification itself is wrong or incomplete, a system can pass every system test and still be unacceptable. That is also why the customer must be involved in acceptance testing.'),
      table(['Phase', 'Objectives', 'Activities'], [
        ['Implementation', 'efficient unit testing; automatic test data generation', 'create test case values; conduct unit testing; report problems properly'],
        ['Integration', 'efficient integration testing', 'perform integration testing'],
        ['System deployment', 'efficient system, acceptance and usability testing', 'perform system, acceptance and usability testing'],
        ['Operation and maintenance', 'efficient regression testing', 'capture user problems; perform regression testing'],
      ], 'After the book’s Tables 6.5–6.8.'),
      list([
        '<b>Implementation</b> ("rubber hits the road"). Action: unit testing as specified by the unit test plan, criteria, cases and tools prepared earlier; its effectiveness depends mostly on the criterion and the test data. Save and report results and problems. Designers whose workload is lighter now can help testers. Design: prepare integration and system testing. Influence: thorough unit testing makes integration and system testing go early and smoothly; finding bugs now is much cheaper.',
        '<b>Integration</b>. Begins as soon as the components of a subsystem pass unit testing; looks for errors from unexpected interactions. The ' + L('class-integration-test-order', 'CITO') + ' problem is the main issue, often solved pragmatically by integrating classes as they come out of unit testing.',
        '<b>System deployment</b>. <b>System testing</b> compares the system with its original objectives (functional and non-functional requirements), using cases from the system and project test plans. <b>Acceptance testing</b> can start once system testing is complete; it checks the customer’s needs, with their involvement. <b>Usability testing</b> evaluates the user interface, with users.',
        '<b>Operation and maintenance</b>. Users find problems and want features; every change needs ' + L('regression-testing', 'regression testing') + ' to show the software keeps its old functionality and has the new.',
      ]),
      co('book', 'Compare these with the ' + L('testing-levels', 'V-model levels') + ': each early phase <i>designs</i> the tests that a matching level later runs. Requirements ↔ acceptance testing, architectural design ↔ system testing, subsystem design ↔ integration testing, detailed design ↔ module testing, implementation ↔ unit testing.'),
      quiz('Who should be involved in acceptance testing?', ['Only the developers', 'Only independent testers', 'The customers', 'Nobody: it is automated'], 2, 'Acceptance testing checks that the system satisfies the customers’ needs and should be done with their involvement (usability testing similarly involves users).'),
      ex('For each finding, name the phase and test level most likely to catch it first: (a) a method returns the wrong rounding for negative amounts; (b) two modules disagree about whether prices include tax; (c) the system meets its spec but the call-centre staff need four screens for one common task; (d) checkout takes 8 seconds under the specified load; (e) after a library upgrade, an old report crashes.', '(a) Implementation: unit testing. (b) Integration testing (an interface assumption), ideally prevented in intermediate design. (c) Deployment: usability and acceptance testing with real users. (d) Deployment: system testing of a non-functional requirement. (e) Operation and maintenance: regression testing after the change.', 'Ask where the fault lives (one unit, an interface, the whole system, the users’ needs, a change) and match it to a phase.'),
    ],
  },
  {
    id: 'test-artifact-management',
    title: 'Professional Ethics and Managing Test Artifacts',
    module: 'practice-process',
    kind: 'lesson',
    hook: "Put quality first, resist shortcuts, document objections. Keep test designs, tests, results and tools under version control, traced to their criteria.",
    aliases: ['test artifacts', 'test ethics', 'traceability of tests'],
    prereqs: ['test-process-lifecycle'],
    related: ['regression-suite-evolution', 'test-plans', 'test-requirement'],
    bookRef: '§6.3.9, p. 225',
    takeaways: [
      'Quality rests on individual professional ethics: if you do not know how to test it, do not build it.',
      'Fight shortcuts; if you lose the argument, document your objections: you gain respect.',
      'Version-control and publish test artifacts: test designs, tests, results, automated support.',
      'Record each test’s <b>criteria-based source</b>, so that when the source changes you know which tests to change.',
    ],
    peek: [
      p('Two closing lessons of the test process: <b>ethics</b> (put quality first, refuse to build what cannot be tested, document objections to shortcuts) and <b>artifact management</b> (version control for test designs, tests, results and tools, with traceability from each test to the criterion and artifact it came from).'),
    ],
    body: [
      p('The book ends its process discussion with two pieces of advice that are about people and organisation rather than criteria.'),
      hd('Ethics'),
      list([
        'Quality can be put first by developers and testers alike, if they so choose.',
        'When the process leaves the tester unsure how to test a feature, leave that feature unbuilt.',
        'Begin test activities early, and take a stand against shortcuts that will ultimately reduce quality. That will sometimes clash with time-driven management; document your objections. Even if you lose the argument, you gain respect.',
      ]),
      hd('Managing test artifacts'),
      list([
        'A lack of organisation is a sure recipe for failure.',
        'Put test artifacts under <b>version control</b>, make them easy to find, update them regularly.',
        'Artifacts include: test design documents, tests, test results, and automated support (scripts, stubs, drivers, tools).',
        'Keep track of each test’s <b>criteria-based source</b> (e.g. "covers prime path [1,2,4,1] of method <code>parse</code>" or "kills mutant AOR-17"). When that source changes, you can find the tests that must change (' + L('regression-suite-evolution', 'keeping the suite healthy') + ').',
      ]),
      code('java', `/** Source: Edge-Pair Coverage of the CFG of Cart.checkout(), TR [2,3,5] (design doc TD-12 v3).
 *  If checkout() is restructured, re-derive the TRs and revisit this test. */
@Test public void emptyCouponSkipsDiscount() { ... }`, 'Recording a test’s criteria-based source next to the test.'),
      quiz('Why record which test requirement a test was written for?', ['Compilers require it', 'So that when the artifact behind that requirement changes, you know which tests to revisit', 'To make tests run faster', 'To satisfy mutation coverage'], 1, 'Traceability from tests to their criteria-based source makes test maintenance targeted instead of guesswork.'),
    ],
  },
  {
    id: 'test-plans',
    title: 'Test Plans: Mission, Strategic and Tactical',
    module: 'practice-process',
    kind: 'lesson',
    hook: "A test plan says how tests were created, why, and how they will run: a short mission plan (why), a strategic plan (what, when), tactical plans (how, who).",
    aliases: ['test plan', 'IEEE 829', 'mission plan', 'strategic plan', 'tactical plan'],
    prereqs: ['test-process-lifecycle'],
    related: ['test-plan-contents', 'lifecycle-early-phases', 'test-artifact-management'],
    bookRef: '§6.4, pp. 225–226',
    takeaways: [
      'Content over form: a plan should say how the tests were created, why, and how they will be run.',
      'IEEE 829 (1983): a document describing the <b>scope, approach, resources and schedule</b> of intended testing, its items, features, tasks, owners and risks.',
      '<b>Mission</b> plan: why (one per organisation, 5–10 pages). <b>Strategic</b>: what and when (e.g. "unit tests achieve edge coverage"; 20–50+ pages). <b>Tactical</b>: how and who (one per product, a living document).',
    ],
    peek: [
      p('Test plans document scope, approach, resources and schedule (IEEE 829). Three general types: <b>mission</b> plan (why the organisation tests), <b>strategic</b> plan (what and when, e.g. "we always do edge coverage in unit testing"), <b>tactical</b> plan (how and who, per product, continually updated).'),
    ],
    body: [
      co('pitfall', 'Too much focus on documentation produces lots of meaningless reports while nothing useful gets done. That is why the book emphasises content, not form. But many companies and customers require plans, often in imposed templates, so testers must be able to write them.'),
      p('The best-known standard definition is old (ANSI/IEEE 829-1983) but still the most widely known. Paraphrased: a test plan is a document describing the <b>scope, approach, resources and schedule</b> of intended testing; it identifies the test items, the features to be tested, the testing tasks, who does each task, and the risks that need contingency planning.'),
      table(['Type', 'Tells', 'How many', 'Size and detail'], [
        ['<b>Mission</b> plan', 'why', 'usually one per organisation or group', 'very short (5–10 pages), least detailed: why the organisation exists'],
        ['<b>Strategic</b> plan', 'what and when', 'usually one per organisation (sometimes per project category)', '20–50+ pages; statements like "we will always do ' + L('edge-coverage', 'edge coverage') + ' during unit testing" or "integration testing will be driven by couplings"; seldom detailed enough for practitioners'],
        ['<b>Tactical</b> plan', 'how and who', 'usually one per product', 'most detailed; a living document that may start as a table of contents and grow over the product’s life, e.g. how each unit will be tested'],
      ]),
      quiz('"Every integration test suite shall satisfy All-Coupling-Sequences before release" belongs in which plan?', ['Mission plan', 'Strategic plan', 'Tactical plan', 'None'], 1, 'It is an organisation-wide "what" (and "when") statement about criteria, typical of a strategic plan. The tactical plan would say how and by whom it is done for a given product.'),
      quiz('Which plan is described as a living document?', ['Mission', 'Strategic', 'Tactical', 'All three equally'], 2, 'Tactical plans are continually added to throughout the life of the product.'),
      today('IEEE 829 was revised in 2008 and later superseded by ISO/IEC/IEEE 29119, whose part 3 covers test documentation (plans, specifications, reports) and was first published in 2013. Agile teams usually keep the content in lighter forms: a one-page test strategy, a "definition of done" that names the criteria, and test management or issue-tracking tools instead of long documents. The book’s point survives the change of format: content over form.'),
      ex('Sort these statements into mission, strategic or tactical plan: (a) "We test because our customers’ payroll depends on us being right." (b) "All units shall achieve branch coverage before integration." (c) "Priya writes the bypass tests for the new sign-up form by 12 May." (d) "Integration testing is driven by coupling du-pairs." (e) "The Android build is tested on the three most common screen sizes in the release candidate."', '(a) Mission: why the organisation tests. (b) Strategic: an organisation-wide what. (c) Tactical: how and who, for one product. (d) Strategic. (e) Tactical: a product-specific how.', 'Why = mission; organisation-wide what and when = strategic; product-specific how and who = tactical.'),
    ],
  },
  {
    id: 'test-plan-contents',
    title: 'What Goes Into a Test Plan',
    module: 'practice-process',
    kind: 'lesson',
    hook: "Items, features tested and not tested (and why), approach, pass/fail and suspension criteria, deliverables, tasks, environment, staffing, schedule, risks.",
    aliases: ['test plan outline', 'suspension criteria', 'test deliverables', 'pass/fail criteria'],
    prereqs: ['test-plans'],
    related: ['test-artifact-management', 'coverage-criterion', 'test-requirement'],
    bookRef: '§6.4 (sample outlines), pp. 226–230',
    takeaways: [
      'Core sections (IEEE 829 style): identifier, introduction, test items, features tested, features <b>not</b> tested (and why), approach, pass/fail criteria, suspension and resumption criteria, deliverables, tasks, environment, responsibilities, staffing and training, schedule, risks and contingencies, approvals.',
      'Deliverables include test cases (inputs and expected results), criteria satisfied, problem reports and coverage analysis.',
      'The <b>approach</b> section is where coverage criteria from this book belong.',
    ],
    peek: [
      list(['Test-plan identifier; introduction; test reference items', 'Features to be tested / not to be tested (why!)', 'Approach (criteria, activities, tools); pass/fail criteria; suspension and restart criteria', 'Deliverables; tasks; environmental needs; responsibilities; staffing and training; schedule; risks and contingencies; approvals']),
    ],
    body: [
      p('The book gives two sample outlines derived from many published templates, both based on IEEE 829-1983: a general one for system testing and a more detailed tactical one for unit testing.'),
      predict('A test plan template has sixteen sections, from "identifier" to "approvals". If you had time to write only three of them well, which three would carry the most testing content?', 'The <b>approach</b> (which criteria and tools, so tests can be derived and estimated), the <b>pass/fail criteria</b> (what counts as done), and the <b>features not to be tested</b>, with reasons (so gaps are visible decisions, not accidents). Most of the rest is management scaffolding: schedule, staffing, approvals.'),
      p('Their common skeleton:'),
      table(['Section', 'What to write'], [
        ['Purpose / introduction', 'what the software is for and the testing approach, so tester and client agree; strategies, scope, philosophy, entrance and exit criteria, tools; management information (resources, staff, schedule)'],
        ['Test-plan identifier', 'a unique name'],
        ['Test reference items', 'items referred to by the tests, with versions and dates; requirements and design specs, user, operations and installation guides, analysis and UML models'],
        ['Features to be tested', 'every feature and feature combination, and the test design for each'],
        ['Features not to be tested', 'every feature and significant combination left out, and, most importantly, <b>why</b>'],
        ['Approach', 'for each group of features: activities, <b>criteria</b> and tools, in enough detail to estimate each task’s duration'],
        ['Pass/fail criteria', 'the measure that decides whether an item passed: a coverage criterion? a number of known faults?'],
        ['Suspension and resumption', 'when testing stops and the software goes back to developers; what must be repeated to restart'],
        ['Deliverables', 'plan, design and case specifications, procedures, logs, trouble reports, summary reports, input and output data'],
        ['Testing tasks', 'tasks to prepare and perform testing, and their dependencies'],
        ['Environmental needs', 'hardware and facilities, communications and system software, mode of use (stand-alone, web-based…), other software, test tools, other needs'],
        ['Responsibilities', 'groups responsible for testing, fixing, and providing reference items and environment'],
        ['Staffing and training', 'knowledge and skills needed; training options'],
        ['Schedule', 'test milestones in the project schedule, extra milestones, time estimates per task'],
        ['Risks and contingencies', 'risky assumptions (e.g. specialist knowledge unavailable) and a contingency for each'],
        ['Approvals', 'names and titles of approvers, with space to sign and date'],
      ], 'A consolidated test plan outline.'),
      p('The general outline also names its <b>audience</b>: test staff and QA must be able to implement it; QA must be able to analyse results and advise management; developers must see what will be tested and under which conditions; marketing must know which hardware and software configurations were tested; managers must know when testing happens and ends. Its <b>deliverables</b>: test cases with inputs and expected results, test criteria satisfied, problem reports, and test coverage analysis.'),
      co('key', 'The book stresses that a plan’s content is how the tests were created, why, and how they will be run. The sections that carry that content are the <b>approach</b> (which ' + L('coverage-criterion', 'criteria') + '), <b>pass/fail criteria</b> and <b>features not tested</b>. The rest is management scaffolding.'),
      ex('For a small "currency converter" web app, write the <i>Approach</i>, <i>Features not tested</i> and <i>Pass/fail criteria</i> sections in three or four lines each.', '<b>Approach</b>: unit tests of conversion functions to Base Choice Coverage of an input domain model (amount, currency pair, rounding); CACC on the rate-validity predicate; bypass tests for the form; regression suite run in CI. <b>Not tested</b>: exchange-rate provider internals (third party; we test only its XML messages against the schema); load above 100 users (not a requirement this release). <b>Pass/fail</b>: all planned TRs covered or justified infeasible; no open severity-1/2 problem reports; converted amounts within 0.01 of the reference rates for the regression set.', 'Use criteria from earlier modules by name.'),
      quiz('Which section must explain WHY something will not be tested?', ['Approvals', 'Features not to be tested', 'Schedule', 'Environmental needs'], 1, 'Leaving features untested is a legitimate decision only if it is visible and justified.'),
    ],
  },
);

// =====================================================================================
// Module: practice-challenges
// =====================================================================================
concepts.push(
  {
    id: 'emergent-properties',
    title: 'Emergent Properties: Why Safety and Security Are Hard to Test',
    module: 'practice-challenges',
    kind: 'lesson',
    hook: "An engine is neither safe nor unsafe; only an airplane can be. Safety and security emerge from interactions, so they must be designed in, not tested in.",
    aliases: ['emergent property', 'safety case', 'testing for safety', 'testing for security'],
    prereqs: ['integration-testing', 'why-test'],
    related: ['safety-security-test-strategies', 'web-services-testing', 'real-time-testing', 'testability'],
    bookRef: '§9 intro, §9.1, pp. 280–283',
    takeaways: [
      '<b>Emergent properties</b> arise from assembling components into a system and exist in no component alone; safety and security are the classic examples.',
      'They are spreading because of <b>connectivity</b>, <b>complexity</b> and <b>extensibility</b>.',
      'Testing safety/security <i>functions</i> is ordinary testing; testing <i>for</i> safety/security means arguing that something bad will <b>not</b> happen: much harder.',
      'Completeness is hopeless: identify and rank hazards and threats, set requirements, design to meet them; testing them in afterwards rarely works.',
    ],
    peek: [
      p('Emergent properties (safety, security) belong to the whole system, not to components. Distinguish testing safety and security <i>functions</i> (normal testing) from testing <i>for</i> safety and security (showing bad things do not happen). Ultra-high quantitative targets are infeasible to demonstrate; qualitative safety cases and sound process are used instead.'),
    ],
    body: [
      co('analogy', 'An airplane engine does not fly, so it cannot be "safe to fly". Only the assembled airplane, with its software, engines, structure and crew, can. Likewise a web application’s security is not in the database server, the proxy or the crypto library alone, but in how they interact.'),
      def('Emergent property', 'A property that arises from collecting components into a single system and does not exist independently in any particular component. Safety and security are classic emergent properties.'),
      hd('Why it matters more and more'),
      list([
        '<b>Connectivity</b>: "free" Internet access tempts every application. A heating and air-conditioning controller that could only be operated physically was safe from remote attack; one managed centrally over the Internet is attackable from anywhere, and security bolted on later rarely suffices.',
        '<b>Complexity</b>: networked, distributed software is hard to build well and harder to assess.',
        '<b>Extensibility</b>: systems gain moving parts, some appearing on the fly, so they are not even well defined when assessed.',
      ]),
      cmp(
        ['Testing safety/security functions', 'An emergency shutdown feature, a user/password authentication function: test them like any other functionality. A <b>positive</b> argument: the good thing happens.'],
        ['Testing for safety/security', 'Are there situations where shutdown should happen but does not? Can someone become authenticated without going through authentication? A <b>negative</b> argument: the bad thing never happens.'],
      ),
      predict('Why is the negative argument ("no one can become authenticated without the login function") so much harder to test than the positive one?', 'A positive claim is shown by one or a few tests that make the good thing happen. A negative claim quantifies over <i>all</i> possible behaviours, including ones nobody imagined and ones chosen by clever adversaries. Testing can only sample; it cannot exhaust that space (' + L('why-test', 'testing shows the presence of failures, not their absence') + ').'),
      list([
        'Roughly: a system is <b>safe</b> if it is reasonably free of unacceptable hazards, and <b>secure</b> if it is reasonably robust against malicious threats.',
        'Insisting on completeness is hopeless. Instead: identify and rank hazards and threats, choose requirements that address them, then designs and implementations meant to meet the requirements. If that cannot be done without unduly compromising safety or security, the system is arguably better left unbuilt.',
        'Testers must carry out this analysis anyway, even when the project did not, or they will not know what they are testing for.',
        'Testing safety or security "into" a system afterwards is generally hopeless: if not provided for by design, the property is present only by accident.',
        'Quantitative safety targets can be beyond engineering: the oft-cited 10<sup>−9</sup> failures per 10-hour flight for avionics cannot be demonstrated by any testing, now or in future (Butler and Finelli). Practice uses qualitative <b>safety cases</b> that lean heavily on sound development processes.',
        'Security is harder still, because the adversary is a clever human.',
      ]),
      quiz('Which is an emergent property of a car?', ['The tensile strength of a brake cable', 'The fuel injector’s spray pattern', 'Whether the car can stop safely from 100 km/h in the rain', 'The firmware checksum of the engine controller'], 2, 'Stopping safely depends on brakes, tyres, ABS software, weight, road and driver interacting; none of the components has it alone.'),
    ],
  },
  {
    id: 'safety-security-test-strategies',
    title: 'Finding Tests for Safety and Security',
    module: 'practice-challenges',
    kind: 'lesson',
    hook: "Know what you test for, then attack assumptions: misuse cases, broken assumptions, configurations, invalid inputs. Backdoors need process, not tests.",
    aliases: ['misuse case', 'assumption violation testing', 'configuration testing', 'security testing'],
    prereqs: ['emergent-properties'],
    related: ['invalid-input-generation', 'web-client-side-testing', 'use-case-graphs', 'specification-mutation'],
    bookRef: '§9.1 (pp. 282–283), §9.1.1, pp. 283–284',
    takeaways: [
      'Document safety and security requirements and link them to the hazards and threats they address: otherwise testers do not know what to test.',
      'Some threats are untestable (a backdoor planted by a developer): address them by process, personnel practices and inspections.',
      'Profitable targets: the <b>assumptions</b> behind the safety and security model (Ariane 5 reused Ariane 4 assumptions).',
      'Four test classes: <b>misuse cases</b>, <b>assumption-violating</b> tests, <b>configuration</b> tests, <b>invalid input</b> tests. Bias toward the <b>usage</b> environment, not the development one.',
    ],
    peek: [
      list(['Develop <b>misuse cases</b> (use cases of unintended or malicious use)', 'Identify <b>assumptions</b> and violate them', 'Check <b>configuration</b> issues (inconsistent component versions)', 'Generate <b>invalid inputs</b> (overflows, injection), e.g. with grammar mutation']),
    ],
    body: [
      co('book', 'The book’s cautionary tale: Ariane 4’s designers made assumptions about the positions, velocities and accelerations the rocket would see early in flight, and placed exception handlers accordingly. The assumptions were valid for Ariane 4 but not for Ariane 5, which reused much of the control software. Documented assumptions are a gift to testers.'),
      predict('The reused Ariane 4 software had passed its tests, run on Ariane 4 flight data. What kind of test, designed before launch, could have revealed the problem?', 'A test that deliberately violates the old assumptions: feed the software the values expected on the new rocket’s trajectory (larger horizontal velocities than Ariane 4 ever produced) and check how the exception handling copes. Tests built from the old usage environment could never do it, because they respect the very assumption that broke. Assumption-violation tests are one of the four test classes below.'),
      p('First lesson: testers need a clear idea of <b>what to test for</b>. Explicit safety and security requirements, linked to the hazards and threats they address, make that possible. Second: not every threat is testable. Backdoor code inserted by a malicious developer has countless possible shapes; system testing has essentially no chance of finding it, so spend that effort on process, personnel practices and ' + L('static-vs-dynamic-testing', 'inspections') + ' instead.'),
      hd('Assumptions are fertile ground'),
      p('Example: a phone asks the user before downloading software. The strategy assumes users (1) <i>can</i> make an informed decision, (2) <i>are willing</i> to, and (3) are <i>able to say No</i>. A virus on a nearby phone that re-asks immediately after every "No" turns assumption 3 into a denial-of-service: eventually the user taps "OK" out of frustration. The flaw exists only at the level of phones, network and users together: an emergent property. Similarly, business logic in a web server may protect a database from malicious inputs; redeploy the logic as a ' + L('web-services-testing', 'web service') + ' without that server and the database is exposed again: reuse breaks assumptions.'),
      table(['Class of test', 'How'], [
        ['<b>Misuse cases</b>', 'like use cases but for unintended (including malicious) usage; best developed during requirements, where they can be eliminated or mitigated'],
        ['<b>Violated assumptions</b>', 'list the assumptions left after misuse analysis and design tests that break them'],
        ['<b>Configuration</b>', 'inconsistent versions of components used to build the system; mostly process-oriented, except when components are aware of their configuration data'],
        ['<b>Invalid inputs</b>', 'buffer overflows and query injection cause a great many breaches; every input from the environment can violate size or content assumptions; generation is easy to automate with ' + L('invalid-input-generation', 'syntax-based (mutation) techniques') + ' and ' + L('web-client-side-testing', 'bypass testing') + ''],
      ]),
      w('prc-bypass', { mode: 'bypass' }, 'Invalid input tests in action: inputs the page "made impossible" reach the server anyway.'),
      co('key', 'Developers make the provisions for safety and security, but operations specialists and administrators use the system, with different skills, training and mental models; users barely know there is software inside. We need systems safe and secure in <b>practice</b>, so bias tests toward the <b>usage</b> environment rather than the development environment.'),
      ex('Write two misuse cases and one assumption-violation test for an online exam system.', 'Misuse 1: a student opens the exam in two browser tabs to see questions early, then submits from the first tab. Misuse 2: a student replays a captured "submit" request after the deadline (bypass the client clock). Assumption violation: the system assumes the student’s clock is correct and uses client time to enforce the deadline; test by setting the client clock back two hours and submitting late. Each targets a negative property ("no one submits after the deadline").', 'Think like a dishonest student, and list what the designers took for granted.'),
      quiz('Which threat is best addressed by process and inspections rather than testing?', ['SQL injection in a search box', 'A deliberately hidden backdoor inserted by an insider', 'Buffer overflow in a file parser', 'A misconfigured library version'], 1, 'A backdoor’s trigger can be anything; tests cannot sample that space meaningfully. The others have well-understood input or configuration patterns that tests can probe.'),
    ],
  },
  {
    id: 'testability',
    title: 'Testability: The RIP Sensitivity Model',
    module: 'practice-challenges',
    kind: 'lesson',
    hook: "How likely is testing to reveal a fault, if there is one? Per location: P(reach) × P(infect) × P(propagate). The weakest location sets the testability.",
    aliases: ['software testability', 'sensitivity analysis', 'usage distribution', 'operational profile'],
    prereqs: ['rip-model', 'observability-controllability'],
    related: ['testability-technologies', 'oracle-consistency-checks', 'mutation-intuition', 'emergent-properties'],
    bookRef: '§9.2, pp. 284–285',
    takeaways: [
      'Testability: an estimate of a conditional probability: <b>given</b> that an artifact contains a fault, how likely is testing to reveal it.',
      'The <b>sensitivity</b> of a location = P(reach) × P(infect) × P(propagate) under a usage distribution of inputs; testability = the <b>minimum</b> sensitivity over all locations.',
      'Reachability is under the tester’s control (skew the input distribution) ≈ <b>controllability</b>; propagation ≈ <b>observability</b>.',
      'Raise propagation: more outputs (avoid collapsing state into one boolean) and <b>assertions</b> enabled during testing.',
    ],
    peek: [
      p('Voas’s model: for each location, sensitivity = P(execution reaches it) · P(a fault there infects the state) · P(the infection propagates to output), with inputs drawn from a usage distribution. Testability = minimum sensitivity. Low reach → improve controllability (input profile); low propagation → improve observability (more outputs, assertions).'),
      w('prc-testability', {}),
    ],
    body: [
      co('intuition', 'Some bugs survive enormous test suites, not because the tests are bad but because the code hides them: a fault in a rarely executed branch, or one whose effects get washed out before anything visible happens. Testability measures how well code hides its faults.'),
      def('Software testability', 'An estimate or measurement of a conditional probability: assuming a software artifact contains a fault, the probability that testing will reveal it.'),
      def('Sensitivity of a location; testability of an artifact', 'For a fault at a given location to cause a failure, execution must <b>reach</b> the location, the fault must <b>infect</b> the state there, and the error must <b>propagate</b> to an output (the ' + L('rip-model', 'RIP model') + '). The <b>sensitivity</b> of the location is the probability that all three happen, for inputs sampled from a usage distribution. The <b>testability</b> of the artifact is the <b>minimum</b> sensitivity over all its locations.'),
      w('prc-testability', {}, 'Faults are planted at L1, L2 and L3 in turn; 2000 random inputs estimate each probability.'),
      predict('With the boolean output and uniform inputs, testability is about 3% and set by L2. Which two changes in the widget raise it, and which probability does each change?', 'L2 runs only when a &gt; 90 (reach ≈ 10%), and the boolean <code>m &gt; 3</code> hides most of its infections (propagation ≈ 1/3). Raising the lower bound of a to 80 (skewing the <b>input distribution</b>) raises reach to about 45% and testability to about 12%: controllability. Returning <code>m</code> (or <code>s</code> and <code>m</code>) instead of a boolean makes propagation from L2 100%: observability; testability then rises to about 10% with uniform inputs, now limited only by reach.'),
      table(['Factor', 'How to estimate', 'Who controls it'], [
        ['Reachability', 'directly, by running inputs from the distribution and counting', 'the tester: change the input distribution to send more tests to the location (controllability). Low controllability keeps reach low however the distribution is skewed'],
        ['Infection', 'needs a fault model and an infection model, e.g. ' + L('mutation-intuition', 'mutants') + ' at the location, comparing program states', 'the code at the location'],
        ['Propagation', 'perturb the state at the location and see whether the change persists to the outputs', 'the design: low observability, low propagation'],
      ]),
      hd('Re-engineering for propagation'),
      list([
        '<b>Output dimensionality</b>: a method with a single boolean output collapses all internal state into one bit, so most infections cannot propagate. Ask designers for additional outputs that expose more state.',
        '<b>Assertion checking</b>: assertions turn internal state inconsistencies into observable events (usually exceptions); they need only be enabled during testing (' + L('oracle-consistency-checks', 'internal consistency checks') + ').',
      ]),
      hd('What testability estimates are for'),
      list([
        'Low testability: testing alone will not verify the artifact well; use alternatives (formal analysis for critical code, reviews otherwise).',
        'Improve low-testability artifacts: such investments are almost always worth it.',
        'High testability: test results are trustworthy indicators of quality.',
        'Low, unimprovable testability with no alternative: a solid argument to management that the artifact is an undue risk.',
      ], true),
      quiz('A location is reached by 50% of inputs, a fault there infects the state 40% of the time when reached, and 10% of infections propagate. What is its sensitivity?', ['50%', '10%', '2%', '0.5%'], 2, '0.5 × 0.4 × 0.1 = 0.02. Roughly 1 test in 50 reveals a fault at this location.'),
      ex('A method has three locations with (reach, infect, propagate) = L1 (0.9, 0.5, 0.8), L2 (0.1, 0.6, 0.3), L3 (0.6, 0.2, 0.5). Compute each sensitivity and the method’s testability. A designer can either double L3’s infection probability or raise L2’s propagation to 0.6 by returning more state. Which helps testability, and by how much?', 'Sensitivities: L1 = 0.36, L2 = 0.018, L3 = 0.06. Testability = the minimum = 0.018 (L2). Improving L3 changes nothing, because L2 is still the weakest. Raising L2’s propagation to 0.6 gives 0.1 × 0.6 × 0.6 = 0.036: testability doubles, to 0.036 (L2 is still the minimum, ahead of L3 at 0.06).', 'Multiply the three probabilities per location, then take the minimum. Only the weakest location matters.'),
    ],
  },
  {
    id: 'testability-technologies',
    title: 'Testability of OO and Web Software',
    module: 'practice-challenges',
    kind: 'lesson',
    hook: 'Objects hide their state behind interfaces and inheritance spreads it across classes, so observability is low. Web apps hide almost everything from the client.',
    aliases: ['OO testability', 'web testability', 'get methods for testing'],
    prereqs: ['testability', 'oo-testing-issues'],
    related: ['reflection-mutation', 'web-server-side-testing', 'observability-controllability', 'state-visibility-anomaly'],
    bookRef: '§9.2.1, pp. 285–286',
    takeaways: [
      'OO: state lives in instance variables accessed only indirectly; a stack lets you see only the top element: <b>low observability</b>.',
      'Inheritance makes it worse: a subclass’s override updates state that lives in the superclass, whose source may not even be available.',
      'Remedies: extra <b>get methods</b> for testers (needs cooperation), or <b>reflection</b> to read private state (hard to interpret, brittle when the implementation changes).',
      'Web apps: proxy, session manager, application logic, database, all invisible to the client and spread across machines and companies: controllability and observability are extremely low.',
    ],
    peek: [
      p('OO software has low observability: encapsulated state (you only see a stack’s top), spread across a hierarchy. Improve it with test-only accessors or reflection-based tools (at a maintenance cost). Web applications have very low controllability and observability: the client sees almost none of the server’s distributed state.'),
    ],
    body: [
      code('java', `Stack s = new Stack();
s.push("a"); s.push("b"); s.push("c");
assertEquals("c", s.top());      // observable
// Were "a" and "b" stored correctly?  The interface (rightly) gives no way to look.

class CountingStack extends Stack {
  int pushes;
  void push(Object o) { pushes++; super.push(o); }   // most of the state it changes is in Stack
}`, 'Encapsulation is good design and bad observability (after the book’s stack example).'),
      predict('A test of <code>CountingStack</code> pushes 1,000 items and checks <code>pushes == 1000</code> and the top element. Which faults could still escape?', 'Anything that corrupts elements below the top (overwriting index 0, losing items when the array grows) stays invisible until enough pops expose it. The state is in the superclass, accessed only through <code>top()</code>, so propagation is poor. Popping everything and checking order raises observability for this test, at the cost of a longer test.'),
      cmp(
        ['Add get methods', 'Developers expose the full state for testers. Reasonable when tests are written with or before the class; but testers often inherit code not built to testability guidelines.'],
        ['Reflection-based tools', 'Read private instance variables (e.g. Java reflection) even without source. But interpreting raw captured values is nontrivial, and every implementation change can break such tests (they may not even run).'],
      ),
      co('key', 'For web applications, consider the typical server: a proxy talks to each client, a session manager oversees all clients, application logic processes requests, and data flows to and from a back-end database. From the client almost all of this is meant to be invisible, and it is distributed across hardware and organisations. Achieving high testability there was, at the time of the book, still a research topic (see ' + L('web-server-side-testing', 'server-side web testing') + ').'),
      quiz('Why can inheritance lower observability for the subclass under test?', ['Subclasses cannot have tests', 'State the subclass updates may live in the superclass, possibly without available source', 'Inheritance forbids get methods', 'Subclasses always run slower'], 1, 'Overrides typically call super methods that update ancestor state; that state may be private and not visible to the subclass’s tests.'),
      ex('Propose two ways to make the CountingStack test above observe the elements below the top, one that needs the developers’ cooperation and one that does not. Name a cost of each.', 'With cooperation: add a test-only accessor such as <code>List&lt;Object&gt; snapshot()</code> (or make a package-private field visible to tests); cost: it widens the interface and may be misused or go stale. Without cooperation: pop every element and check the sequence c, b, a, then push them back; cost: a longer, state-changing test that relies on pop being correct. (Reading the private array by reflection is a third option, but breaks when the implementation changes.)', 'One option changes the class; the other uses only the existing interface.'),
    ],
  },
  {
    id: 'future-of-testing',
    title: 'Test Criteria and the Future of Testing',
    module: 'practice-challenges',
    kind: 'lesson',
    hook: "Web and embedded software made quality an economic must. Testing now needs engineered criteria, cost-benefit evidence and automation, not more criteria.",
    aliases: ['future of software testing', 'testing research directions', 'economics of testing'],
    prereqs: ['four-structures', 'subsumption'],
    related: ['automatic-test-data-generation', 'graph-subsumption', 'logic-subsumption', 'isp-subsumption', 'mutation-subsumes-others', 'emergent-properties'],
    bookRef: '§9.3, §9.3.1, pp. 286–289',
    takeaways: [
      'In the 1980s bundled, shrink-wrapped and contract software (dominated by one big government buyer) gave little incentive to test well.',
      'The Web made markets competitive ("vote with your mouse"); embedded software is everywhere; security vulnerabilities are mostly software faults: reliability requirements keep rising.',
      'The book’s view: criteria are defined on <b>four models</b> (graphs, logic, input space, syntax) that can come from any artifact; it presents 36 criteria and argues few more are needed.',
      'Open needs: engineer criteria for new technologies, quantify "how much better, how much more expensive", compare criteria that subsumption cannot order, automate (especially test data generation), and integrate tools into compilers and IDEs.',
    ],
    peek: [
      p('Testing’s future, per the book: economics now reward quality (web competition, embedded everywhere, security). Do not invent many new criteria; instead engineer existing ones for new technologies, measure their cost-effectiveness experimentally (subsumption says nothing about "how much better"), automate them (test data generation is the big open problem) and fit them into developers’ tools.'),
    ],
    body: [
      predict('In the 1980s much software came bundled with hardware or was paid for before anyone could try it. Why did that make high-end test criteria economically hard to justify, and what changed with the web?', 'When customers pay first and switching is hard, a supplier gains little from extra quality, and problems found later can even be billed as more work. On the web a user who meets a failure goes to a competitor within seconds, embedded software sits in products sold by the million, and security holes are mostly software faults. Quality became a market requirement, so thorough testing started to pay for itself.'),
      hd('Why the economics changed'),
      cmp(
        ['Then (1980s)', 'Software came bundled with computers, shrink-wrapped (pay before trying), or by contract, largely for one dominant purchaser (the US Department of Defense). When problems were found, suppliers could often get more money to fix them; few standards, shifting requirements. High-end criteria usually cost more than they were economically worth; safety-critical software was a tiny market.'],
        ['Now', 'The Web lets users switch sites in seconds; billions of users who never bought the software tolerate few errors (would a shop that ships wrong products survive?). "It is better to be late and better than early and worse" on the web. Embedded software is in phones, cameras, appliances, cars. Most security vulnerabilities are software faults, and anything networked is exposed.'],
      ),
      co('key', 'The book’s central view: instead of treating unit, module, integration and system testing as different worlds, define criteria on <b>four models</b> of software (' + L('four-structures', 'graphs, logical expressions, input spaces, syntax') + ') that can be built from any artifact at any level. Once you have a graph, the same criteria cover it, wherever it came from.'),
      hd('Research and practice directions'),
      list([
        '<b>Fewer new criteria.</b> The book presents 36 criteria; many related ones exist; most research of the past 30 years invented criteria, and the field does not need many more.',
        '<b>Engineering criteria for new technologies</b>, as Chapter 7 did for OO, web, GUI and real-time software.',
        '<b>Which criterion, when?</b> ' + L('subsumption', 'Subsumption') + ' graphs (' + L('graph-subsumption', 'graphs') + ', ' + L('logic-subsumption', 'logic') + ', ' + L('isp-subsumption', 'input space') + ') say edge coverage guarantees node coverage, but managers ask "how much better?" and "how much more expensive?". Hundreds of experiments have not answered that.',
        '<b>Comparing incomparable criteria</b>, e.g. data flow vs mutation, needs replicated experiments. Several 1990s studies together convinced researchers that ' + L('mutation-subsumes-others', 'mutation') + ' finds more faults, but none used large industrial software or said much about cost (beyond "mutation needs more tests").',
        '<b>Automation</b>: most criteria tools never left the lab; commercial tools must be robust, efficient and usable (criteria-based tools such as Agitar and Certess were only recently succeeding commercially at the time).',
        '<b>Process integration</b>: tools built into compilers (like early dead-code detection) or IDEs such as Eclipse become accessible to developers.',
        '<b>Test data generation</b>: the major outstanding automation problem (' + L('automatic-test-data-generation', 'next lesson') + ').',
      ]),
      quiz('According to the book, what does the field need least?', ['Experimental evidence about the cost and benefit of criteria', 'Many more new coverage criteria', 'Better automation of existing criteria', 'Ways to apply criteria to new technologies'], 1, 'The authors argue the existing criteria suffice; the gaps are engineering, evidence, automation and adoption.'),
      quiz('Edge coverage subsumes node coverage. What does subsumption NOT tell a manager?', ['That every test set satisfying EC also satisfies NC', 'How many more faults EC finds, and at what extra cost', 'That NC requirements are implied by EC requirements', 'Anything about the relation between the two'], 1, 'Subsumption is a guarantee about requirements, not a measure of effectiveness or cost; that needs experiments.'),
    ],
  },
  {
    id: 'automatic-test-data-generation',
    title: 'Automatic Test Data Generation: Random, Analysis-Based, Search-Based',
    module: 'practice-challenges',
    kind: 'lesson',
    hook: "Finding inputs that satisfy test requirements is hard to automate. Random is easy but \"faults ain’t fish\"; analysis is precise but limited; search gets stuck.",
    aliases: ['test data generation', 'random testing', 'symbolic evaluation', 'search-based testing', 'genetic algorithm testing'],
    prereqs: ['future-of-testing', 'test-requirement'],
    related: ['logic-in-programs', 'finding-satisfying-values', 'input-grammars', 'syntactic-semantic-reach'],
    bookRef: '§9.3.1, pp. 289–290; bib. notes p. 291',
    takeaways: [
      '<b>Random</b> generation: simple, but faults cluster in tricky regions ("faults ain’t fish") and structured inputs are hard to generate randomly.',
      '<b>Analysis-based</b>: symbolic evaluation, constraints, slicing; solve with constraint solvers or heuristics. Hard parts: the <b>internal variable problem</b>, loops, pointers, arrays and aliases; mostly for units.',
      '<b>Search-based</b> (genetic algorithms): easy and flexible, uses less information; struggles with predicates like x + y = z; more successful at system level.',
    ],
    peek: [
      p('Three approaches to generating inputs automatically: random (cheap; misses clustered faults; poor for structured data), analysis-based (symbolic evaluation + constraint solving; trouble with internal variables, loops, pointers), and search-based (genetic algorithms; flexible; stuck on narrow conditions such as x + y = z).'),
    ],
    body: [
      p('Every criterion produces ' + L('test-requirement', 'test requirements') + '; someone must then find inputs that satisfy them. Research has tried since the early days; useful commercial tools remained rare, not for lack of interest but because the problem is hard.'),
      co('analogy', 'Dick Lipton’s quip that "faults ain’t fish": they are not scattered uniformly like fish in a school, waiting for a random net. They clump in troublesome code and hard-to-define regions of the input space, exactly where random inputs rarely land.'),
      table(['Approach', 'How', 'Strengths', 'Problems'], [
        ['Random', 'sample the input space', 'simplest to implement; cheap', 'faults are not uniformly distributed; structured data (addresses, product records) is hard to generate randomly'],
        ['Analysis-based', 'symbolic evaluation (often with constraints and slicing), static or dynamic; solve with exact methods (constraint solving, linear programming) or heuristics', 'uses detailed program information to target specific requirements', 'the <b>internal variable problem</b>, loops, indeterminate memory (pointers, arrays, aliases); mostly applied to small units; dynamic analysis is most promising'],
        ['Search-based', 'genetic algorithms and other metaheuristics guided by a fitness function', 'easy to implement, very flexible', 'uses less information, gets stuck on hard-to-hit values (x + y = z); so far more successful at system level than unit level'],
      ]),
      def('Internal variable problem', 'Test requirements often constrain variables that are not inputs ("X must exceed Y at line 5306"), so the generator must find <i>input</i> values that indirectly force the internal values. This is the ' + L('logic-in-programs', 'reachability problem of logic coverage') + ' in its automated form.'),
      predict('A search-based generator must cover the true branch of <code>if (x + y == z)</code>, with x, y, z independent integers in [−10<sup>6</sup>, 10<sup>6</sup>]. Why is that hard for search and easy for analysis?', 'For search, almost every input gives "false", and unless the fitness function measures <i>how far</i> x + y is from z, the landscape is flat: no gradient leads to the narrow solution plane. A constraint solver just solves x + y = z (pick any x, y; set z = x + y). It gets worse when several such predicates must hold to reach a statement.'),
      today('Since the book, all three rows have practical tools. <b>Random + search</b>: coverage-guided fuzzers such as AFL++ and libFuzzer combine Chapter 8’s instrumentation with mutation of inputs, and find security bugs at scale. <b>Search-based unit tests</b>: EvoSuite evolves whole JUnit test suites for Java classes. <b>Analysis-based</b>: KLEE uses symbolic execution with constraint solvers. <b>Structured random data</b>: property-based tools (Hypothesis, QuickCheck) use programmer-written generators, and their properties are ' + L('oracle-data-redundancy', 'data-redundancy oracles') + '.'),
      co('book', 'Grammar-based generation (35+ years old) is being revived for XML-based software such as web services (' + L('input-grammars', 'input grammars') + '), and model-based generation now often starts from UML rather than formal specifications.'),
      quiz('Which approach struggles most with the internal variable problem?', ['Random testing, because it ignores the code', 'Analysis-based generation, which must relate internal values back to inputs through the program’s computations', 'Capture/replay', 'Mutation analysis'], 1, 'Analysis-based techniques explicitly need to solve for inputs that produce required internal values; random testing does not try (it just hopes), which is its own weakness.'),
      ex('Integers x and y are drawn uniformly from 0 to 999. A branch is taken only when x == y. (a) What is the chance that one random test takes it, and about how many random tests give a 50% chance? (b) Design a fitness function that gives a search-based generator a gradient towards the branch. (c) What would a constraint solver do?', '(a) 1/1,000 per test (y must match x). The chance of no hit in n tests is 0.999<sup>n</sup>, which falls to 0.5 at about n = 693. (b) Fitness = |x − y| (smaller is better): every step that brings x and y closer is rewarded, and 0 means the branch is taken. A plain "taken / not taken" fitness is flat almost everywhere. (c) Solve x = y directly: pick any x and set y = x, in one step.', 'For (a), the probability of at least one hit in n tests is 1 − (1 − p)<sup>n</sup>.'),
    ],
  },
);

// ---- whyNot for quizzes written without one (SPEC v1.1 §1): concept id -> one array per quiz, in order.
const WHY_NOT = {
  'integration-testing': [['Losing duplicates is wrong inside the sort itself; a unit test of the sort finds it, no second component is involved.', '', 'An off-by-one loop is a fault inside one method, the classic target of unit testing.', 'Hard-to-learn interfaces are a usability problem, not a fault in the agreement between two components.']],
  'stubs-and-drivers': [['Backwards: Database is called by the unit (so it needs a stub), and the harness calls the unit (so it is the driver).', '', 'A driver replaces a caller; Database is a callee, so it needs a stub.', 'A stub replaces a callee; whatever calls build() with test inputs is a caller, i.e. a driver.']],
  'class-integration-test-order': [['P → Q → R → P is a cycle, so a plain topological sort cannot start: one edge must be broken.', '', 'S lies on no cycle (nothing depends on S), and there is only one cycle in this graph.', 'Breaking any one edge of a cycle makes it acyclic; you never need to stub every edge.']],
  'regression-testing': [['Refactorings and internal changes can break behaviour too; every change needs regression testing.', 'Each version changes the code the suite was designed against, so adequacy must be re-checked.', '', 'Keeping every test makes the suite too slow to run between changes: the Goldilocks problem.']],
  'regression-test-selection': [['', 'Inclusiveness counts revealing tests kept (5 of 5), not the share of the suite rerun.', 'Precision would be 100% only if all 95 non-revealing tests were omitted; 35 of them were rerun.', 'Both numbers are ratios within their own group (revealing, non-revealing), not of the 100 tests.']],
  'regression-suite-evolution': [['The redesign was deliberate; the tests, not the product, encode outdated behaviour.', 'Deleting them throws away checks that are still useful once their expected results are updated.', '', 'Ignored failures train the team to ignore every failure, including real regressions.']],
  'test-oracles': [['Crash detection is about as automated as an oracle can be; automation is not the weakness.', '', 'It almost never raises false alarms; its problem is the opposite, missed failures.', 'It needs no other implementation at all; that is what makes it cheap.']],
  'oracle-direct-verification': [['You can check that the returned path exists and has that length, but not cheaply that no shorter path exists.', '', 'A forecast cannot be checked against its input; the truth arrives 30 days later.', 'Such probabilities have no simple input-output relation to check without recomputing them.']],
  'oracle-redundant-computation': [['Agreement is not correctness: both versions can be wrong in the same way.', 'Agreement on a sample says nothing certain about all other inputs.', '', 'No difference was found, so nothing shows that either is wrong.']],
  'oracle-consistency-checks': [['The output is right, so comparing it with a gold version passes: the infection never propagated.', '', 'Data redundancy also relates outputs, and the outputs are right.', 'Internal checks observe the state where the infection happened, so detection is still possible.']],
  'oo-testing-issues': [['Inter-class testing is exactly the level that can find them, so it is not where they are missed.', '', 'Single-method and single-class tests never combine the classes whose interaction causes these faults.', 'System tests may hit them by chance, but they are aimed at inter-class testing, not only at system level.']],
  'yo-yo-graph': [['Methods of A, B and C all run; one class would mean no overriding is involved.', 'Count again: C::i, C::j and C::l run as well as A’s and B’s methods.', '', 'For a given actual type the sequence is fixed and can be traced, as the widget does.']],
  'oo-fault-types': [['They arise only when a descendant is used through an ancestor, which tests of one class never do.', 'They apply to Java, C# and other OO languages; details (such as constructor dispatch) differ, but not the idea.', '', 'All of them compile fine; they are semantic anomalies, not type errors.']],
  'itu-fault': [['Throwing from every inherited method breaks substitutability: the Stack would no longer behave as a Vector at all.', '', 'Synchronisation concerns concurrency, not the inherited methods that break the stack rule.', 'More push tests still never use the Stack as a Vector, which is where the problem lives.']],
  'state-definition-faults': [['SDA leaves a variable undefined; here every variable is defined, just differently.', 'SDIH needs a second variable with the same name hiding the first; there is only one balance.', '', 'IISD involves a new extension method changing inherited state; this is the override itself.']],
  'construction-faults': [['That is ACB1: the child’s own fields not yet initialised.', '', 'Static fields are initialised when the class loads, before any constructor runs.', 'Constructor locals are invisible to the overriding method.']],
  'state-visibility-anomaly': [['Access modifiers do not change with depth; v stays private to A.', '', 'Three-level hierarchies are perfectly legal.', 'It is more dangerous: correctness now depends on an intermediate class C cannot see or change.']],
  'oo-coupling-dataflow': [['That is family(W); W and Z are not descendants of X.', '', 'Y extends X, so a variable declared X may also hold a Y.', 'W is an ancestor of X, and a variable cannot hold an instance of its declared type’s ancestor.']],
  'coupling-sequences': [['Only classes that override the antecedent or consequent can change which methods run at j and k.', '', 'What l() uses is irrelevant: l() is called by neither node j nor node k.', 'Being abstract does not change which m() and n() an instance would run.']],
  'web-testing': [['One request is one step; web tests need sequences because state carries across requests.', 'A validator report checks static HTML; it does not exercise the application’s behaviour.', '', 'A load profile is a performance-testing input, not a functional test case.']],
  'web-client-side-testing': [['Sending −5 where the page enforces 1..10 is a classic bypass test.', 'Values outside the drop-down list are exactly what bypass tests try.', '', 'Changing a hidden field (such as a price) is one of the most important bypass tests.']],
  'web-server-side-testing': [['A form POST is a dynamic form link, chosen by the page’s HTML, not by the user outside it.', 'A server-side method call is a local software connection.', '', 'JavaScript validation is client-side code, not a transition the user introduces.']],
  'web-services-testing': [['Prime path coverage needs a control flow graph built from source, which you do not have.', '', 'Logic coverage needs the internal predicates, which are hidden inside the service.', 'Data flow coverage also needs the source code and its definitions and uses.']],
  'gui-testing': [['Usability testing studies how easy the GUI is to use, with people; replaying scripts does not measure that.', '', 'Input validation testing needs designed invalid inputs, not replays of recorded sessions.', 'Model-based generation derives tests from a model; capture/replay only records and replays.']],
  'real-time-testing': [['A periodic task is released at fixed intervals, not whenever a sensor fires.', '', 'An offset delays the first release of a task; it is not a kind of activation pattern.', 'Hard vs soft describes the consequence of missing a deadline, not when the task is activated.']],
  'real-time-test-issues': [['Removing probes changes the timing that was tested, so the shipped system is untested.', 'Without probes there is too little observability to test a real-time system at all.', '', 'Faster test hardware changes timing too, so the results do not carry over to the target.']],
  'timeliness-testing': [['', 'The probe effect is about observation changing timing; here the cause is an interrupt during a critical section.', 'The failure is a missed deadline, a timing failure, and it occurs reliably for that execution order.', 'Operational transitions are user actions in web applications, not real-time scheduling.']],
  'instrumentation': [['', 'A zero means the node never ran; it says nothing about whether its code is correct.', 'Coverage counts say what ran, not whether outputs were right.', 'Counts are executions, not tests: one test looping through node 1 five times also gives 5.']],
  'dataflow-instrumentation': [['The index order is (use location, variable, last def), so 9 comes first.', '', 'defCover is updated only at definitions; node 9 uses z.', 'Different locations are the normal case: the probe records which def (4) reached the use (9).']],
  'logic-instrumentation': [['It is deliberate: the requirement has three satisfying assignments.', '', 'Coverage arrays count whether requirements are met; there is no weighting.', 'The marker evaluates clauses separately precisely to avoid short-circuit effects.']],
  'mutation-tool-building': [['The budget (10 × 500 = 5,000 instructions) has already been exceeded.', 'Equivalence means identical behaviour on every input; running far longer than the original is different behaviour.', '', 'The test is fine; it is the mutant that misbehaves.']],
  'mutant-schemata': [['Recompiling per mutant is separate compilation, exactly what schemata avoid.', '', 'Test order does not select mutants; every test runs against the live mutant.', 'The selection is deterministic: a parameter names the live mutant.']],
  'reflection-mutation': [['An arithmetic operator change fits in a metamethod such as arithOp.', 'A relational operator change fits in a metamethod, like relOp.', '', 'Constant replacement changes one expression, which a metamethod can handle.']],
  'mutation-cost-reduction': [['Selective mutation saves time by using fewer operators, not by skipping propagation.', '', 'Schemata speed up execution but still check outputs (strong killing).', 'Bytecode translation is a way to create mutants, not a weaker kill condition.']],
  'lifecycle-early-phases': [['During requirements the classes do not exist yet, so there is no class graph to order.', '', 'By implementation the order should already be known, early enough to influence detailed design.', 'In maintenance integration is long over.']],
  'lifecycle-late-phases': [['Developers cannot judge whether the system meets the customer’s needs on their own.', 'Independent testers help, but acceptance is about the customer’s needs, so the customer must take part.', '', 'Acceptance is a judgement by the customer; automation can support it but not replace it.']],
  'test-artifact-management': [['No compiler needs it; it is a maintenance aid for people.', '', 'Traceability does not change how fast tests run.', 'It helps for every criterion, not just mutation.']],
  'test-plans': [
    ['The mission plan says why the organisation tests, not which criteria apply before release.', '', 'A tactical plan describes how and by whom one product is tested; this is an organisation-wide rule.', 'It is a typical strategic statement: what is done, and when.'],
    ['The mission plan is short and stable: it states why the organisation tests.', 'The strategic plan changes rarely; it sets organisation-wide policy.', '', 'Only the tactical plan grows with the product; the others are stable.'],
  ],
  'test-plan-contents': [['Approvals record who signed the plan, not what was left out.', '', 'The schedule gives milestones and durations, not scope decisions.', 'Environmental needs list hardware and software for testing, not untested features.']],
  'emergent-properties': [['A cable’s strength belongs to the cable itself and can be tested alone.', 'The spray pattern is a property of the injector alone.', '', 'A checksum is a property of the firmware image alone.']],
  'safety-security-test-strategies': [['Injection follows known input patterns, so invalid-input tests probe it well.', '', 'Overflows come from oversized inputs, which tests can generate systematically.', 'Configuration tests check component versions, so testing helps here.']],
  'testability': [['50% is only the reach probability; infection and propagation must happen too.', '10% is only the propagation probability.', '', 'That would be one more factor of 4 smaller than 0.5 × 0.4 × 0.1.']],
  'testability-technologies': [['Subclasses can be tested like any class; the problem is what the tests can observe.', '', 'Nothing forbids get methods; adding them needs the developers’ cooperation.', 'Speed is not the issue; visibility of state is.']],
  'future-of-testing': [
    ['The book calls for exactly this evidence: how much better, how much more expensive.', '', 'Automation is one of the book’s main calls to action.', 'Engineering criteria for new technologies is what Chapter 7 does, and the book wants more of it.'],
    ['Subsumption does guarantee this: every EC-adequate set is NC-adequate.', '', 'It does say this: EC’s requirements imply NC’s.', 'It says something precise: EC is at least as strong as NC in its requirements.'],
  ],
  'automatic-test-data-generation': [['Random testing does not try to reach internal values at all, so the problem never arises for it (its weakness is luck).', '', 'Capture/replay records existing inputs; it does not generate inputs for requirements.', 'Mutation analysis judges tests; it is not a test data generation approach.']],
};
for (const c of concepts) {
  const lists = WHY_NOT[c.id];
  if (!lists) continue;
  let k = 0;
  for (const b of c.body) if (b.t === 'quiz' && !b.whyNot) { if (lists[k]) b.whyNot = lists[k]; k++; }
}

export default { modules, concepts };
