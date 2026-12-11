// Graph coverage (Ammann & Offutt, ch. 2). Owner: graphs package. See docs/coverage/graphs.md.
// Original explanations; the book's classic examples are rebuilt and credited.

// ---------------------------------------------------------------- graph config helpers (JSON-only data)
const E = (list) => list.map(([from, to, label]) => (label ? { from, to, label } : { from, to }));
const N = (ids, init = [], fin = []) => ids.map((id) => ({ id, initial: init.includes(id), final: fin.includes(id) }));

// book Fig. 2.10 (prime-path example)
const FIG210 = { nodes: N(['0', '1', '2', '3', '4', '5', '6'], ['0'], ['6']), edges: E([['0', '1'], ['0', '4'], ['1', '2'], ['1', '5'], ['2', '3'], ['3', '1'], ['4', '4'], ['4', '6'], ['5', '6']]) };
// double diamond (Fig. 2.3)
const DD = { nodes: N(['n0', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6'], ['n0'], ['n6']), edges: E([['n0', 'n1'], ['n0', 'n2'], ['n1', 'n3'], ['n2', 'n3'], ['n3', 'n4'], ['n3', 'n5'], ['n4', 'n6'], ['n5', 'n6']]) };
// loop graph (Fig. 2.7b)
const LOOP = { nodes: N(['n0', 'n1', 'n2', 'n3', 'n4'], ['n0'], ['n2']), edges: E([['n0', 'n1'], ['n1', 'n2'], ['n1', 'n3'], ['n3', 'n4'], ['n4', 'n1']]) };
// if (no else) (Fig. 2.6)
const IFG = { nodes: N(['n0', 'n1', 'n2'], ['n0'], ['n2']), edges: E([['n0', 'n1', 'x<y'], ['n0', 'n2', 'x>=y'], ['n1', 'n2']]) };
// small loop for touring (Figs. 2.8/2.9)
const TOUR = { nodes: N(['s0', 'a', 'b', 'c', 'd', 'sf'], ['s0'], ['sf']), edges: E([['s0', 'a'], ['a', 'b'], ['b', 'c'], ['c', 'b'], ['b', 'd'], ['c', 'd'], ['d', 'sf']]) };

const modules = [
  {
    id: 'graphs-basics', title: 'Graphs as Maps of Behaviour', part: 'path', order: 30,
    blurb: 'Turn any software artifact into a graph, read tests as paths through it, and say precisely what a graph test requirement is.',
    concepts: ['graph-model', 'syntactic-semantic-reach', 'test-path', 'sese-graph', 'test-requirements-on-graphs'],
  },
  {
    id: 'graphs-structural', title: 'Covering Structure: Nodes, Edges, Paths', part: 'path', order: 31,
    blurb: 'Climb the ladder of structural criteria — nodes, edges, edge pairs, prime paths, round trips, complete paths — and learn how loops and infeasible paths are tamed with sidetrips and best-effort touring.',
    concepts: ['node-coverage', 'edge-coverage', 'edge-pair-coverage', 'complete-path-coverage', 'specified-path-coverage', 'simple-paths', 'prime-paths', 'prime-path-coverage', 'round-trip-coverage', 'tours-sidetrips-detours', 'best-effort-touring'],
  },
  {
    id: 'graphs-dataflow', title: 'Following the Data: Defs, Uses, du-Paths', part: 'path', order: 32,
    blurb: 'Track values from where they are stored to where they are read, and test those flows with All-Defs, All-Uses and All-du-Paths. Then see how every graph criterion fits in one subsumption picture.',
    concepts: ['defs-and-uses', 'du-paths', 'all-defs-coverage', 'all-uses-coverage', 'all-du-paths-coverage', 'graph-subsumption'],
  },
  {
    id: 'graphs-source-code', title: 'Graphs from Source Code', part: 'path', order: 33,
    blurb: 'Draw control flow graphs for any Java construct, find defs and uses in real statements, and work a full data-flow analysis of a pattern matcher.',
    concepts: ['cfg-construction', 'cfg-loops', 'cfg-switch-exceptions', 'data-flow-source-code', 'testpat-dataflow'],
  },
  {
    id: 'graphs-design', title: 'Graphs from Design: Calls and Couplings', part: 'path', order: 34,
    blurb: 'Lift graph coverage to integration testing: call graphs, inheritance hierarchies, and data flowing across method boundaries through last-defs and first-uses.',
    concepts: ['call-graphs', 'inheritance-coverage', 'coupling-du-pairs', 'design-graph-coverage', 'interprocedural-du-pairs'],
  },
  {
    id: 'graphs-specs', title: 'Graphs from Specifications and Use Cases', part: 'path', order: 35,
    blurb: 'Test against what the software is supposed to do: sequencing constraints, finite state machines (and four ways to derive one), and activity graphs from use cases.',
    concepts: ['sequencing-constraints', 'fsm-testing', 'deriving-fsms', 'use-case-graphs'],
  },
  {
    id: 'graphs-algebra', title: 'Graphs as Algebra: Path Expressions', part: 'path', order: 36,
    blurb: 'Write a whole graph as one regular-expression-like formula, then use it to derive tests, count paths, bound path lengths and hunt for create/destroy anomalies.',
    concepts: ['path-expressions', 'path-expression-reduction', 'path-expression-tests', 'counting-paths', 'complementary-operations'],
  },
];

const concepts = [];
const C = (c) => concepts.push(c);

// =====================================================================================================
// MODULE graphs-basics
// =====================================================================================================
C({
  id: 'graph-model', title: 'The Graph Model', module: 'graphs-basics', kind: 'lesson',
  hook: 'Draw the software as bubbles and arrows: nodes are places it can be, edges are the moves between them. Tests become walks.',
  aliases: ['graph abstraction', 'N0', 'subgraph'],
  prereqs: ['directed-graphs', 'test-requirement'],
  related: ['four-structures', 'test-path', 'syntactic-semantic-reach'],
  bookRef: '§2.1, pp. 27–30',
  takeaways: [
    'A graph for testing is <b>N</b> (nodes), <b>N<sub>0</sub></b> (initial nodes), <b>N<sub>f</sub></b> (final nodes) and <b>E ⊆ N × N</b> (edges). N<sub>0</sub> and N<sub>f</sub> must be non-empty.',
    'A <b>path</b> is a node sequence where each adjacent pair is an edge; its <b>length</b> is its number of edges (length 0 is allowed).',
    'A <b>subpath</b> is a contiguous piece of a path. The graph is an abstraction — one artifact can have many useful graphs.',
  ],
  peek: [
    { t: 'p', html: 'A testing graph has nodes <b>N</b>, edges <b>E ⊆ N×N</b>, a non-empty set of <b>initial</b> nodes N<sub>0</sub> (where every test starts) and of <b>final</b> nodes N<sub>f</sub> (where every test ends). A <b>path</b> [n<sub>1</sub>, …, n<sub>M</sub>] follows edges; its <b>length</b> = number of edges. A <b>subpath</b> is a contiguous piece of a path.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', title: 'Testers find a graph, then cover it', html: 'Think of a metro map. Stations are <b>nodes</b>, tracks are <b>edges</b>, a journey is a <b>path</b>. A single journey cannot show you the whole network — but a well-chosen set of journeys can make sure you have ridden every line. Graph coverage is exactly that idea applied to software: map the artifact, then pick journeys (tests) that “cover” the map in some well-defined sense.' },
    { t: 'p', html: 'The map can come from almost anything: source code (<a data-c="cfg-construction">control flow graphs</a>), a design (<a data-c="call-graphs">call graphs</a>), a specification (<a data-c="fsm-testing">state machines</a>), even a use case (<a data-c="use-case-graphs">activity graphs</a>). This is the first of the book\'s <a data-c="four-structures">four structures</a>; if nodes and arrows feel rusty, the <a data-c="directed-graphs">directed graphs</a> refresher has the basics. The graph is <i>not</i> the artifact; it is a deliberately simplified view, and the same program can have several quite different graphs.' },
    { t: 'h', text: 'Try it: walk the map' },
    { t: 'widget', type: 'gr-graph', config: { ...FIG210, mode: 'path', challenge: 'path', height: 280 }, caption: 'Click nodes to build a path. Clicking a node that is not a successor is refused — a path must follow edges.' },
    { t: 'definition', term: 'Graph (for testing)', html: 'A graph G is: a set <b>N</b> of nodes; a set <b>N<sub>0</sub> ⊆ N</b> of initial nodes; a set <b>N<sub>f</sub> ⊆ N</b> of final nodes; a set <b>E ⊆ N × N</b> of edges (each edge is an ordered pair of nodes; ⊆ and × are explained in the <a data-c="math-notation">notation refresher</a>). To generate tests, N, N<sub>0</sub> and N<sub>f</sub> must each contain at least one node. For an edge (n<sub>i</sub>, n<sub>j</sub>), n<sub>i</sub> is the <i>predecessor</i> and n<sub>j</sub> the <i>successor</i>.' },
    { t: 'definition', term: 'Path, length, subpath', html: 'A <b>path</b> is a sequence [n<sub>1</sub>, n<sub>2</sub>, …, n<sub>M</sub>] in which every adjacent pair (n<sub>i</sub>, n<sub>i+1</sub>) is in E. Its <b>length</b> is the number of edges, M − 1; a single node is a path of length 0. A <b>subpath</b> of p is a contiguous subsequence of p (p itself included). More on paths and cycles: <a data-c="graph-paths-and-cycles">refresher</a>. A path goes <i>from</i> its first node <i>to</i> its last node (or from/to its first/last edge).' },
    { t: 'compare', items: [
      { title: 'Multiple initial nodes', html: 'Allowed — N<sub>0</sub> is a set. A class with several public entry points is a natural example.' },
      { title: 'No initial node', html: 'Useless for testing: every test must start somewhere. The book rejects such graphs.' },
      { title: 'Final nodes', html: 'Always identified, at least one. Some criteria only care that tests end in <i>some</i> node; then N<sub>f</sub> = N.' },
    ] },
    { t: 'callout', kind: 'book', title: 'Notation map', html: 'Nodes are also called <i>vertices</i> (graph theory), <i>statements</i> or <i>basic blocks</i> (code). Edges are <i>arcs</i> or <i>branches</i>. In drawings, initial nodes have an incoming arrow from nowhere and final nodes a thick or double border. A <b>subgraph</b> keeps a subset N<sub>sub</sub> of nodes, with N<sub>0</sub> ∩ N<sub>sub</sub>, N<sub>f</sub> ∩ N<sub>sub</sub> and the edges (N<sub>sub</sub>×N<sub>sub</sub>) ∩ E.' },
    { t: 'h', text: 'Worked example' },
    { t: 'p', html: 'In the graph above (a version of the book\'s Fig. 2.10): [0, 1, 2, 3, 1] is a path of length 4; [0, 2] is <i>not</i> a path (no edge from 0 to 2); [4, 4, 6] is a path that uses the <b>self-loop</b> (4, 4) — an edge from a node to itself, common in state machines. [1, 2, 3] is a subpath of [0, 1, 2, 3, 1].' },
    { t: 'callout', kind: 'pitfall', html: 'Length counts <b>edges</b>, not nodes. [a, b, c] has length 2. Mixing this up breaks every “paths of length up to k” criterion later.' },
    { t: 'quiz', q: 'Which of these must a test-generating graph have?', choices: ['At least one cycle', 'At least one initial and at least one final node', 'Exactly one final node', 'No self-loops'], answer: 1, why: 'N<sub>0</sub> and N<sub>f</sub> must be non-empty: tests start in an initial node and end in a final node. Cycles, several final nodes and self-loops are all allowed.', whyNot: ['Cycles are allowed but not required: the loop-free double diamond is a fine testing graph.', '', 'N<sub>f</sub> is a set: a method with several return statements can have several final nodes.', 'Self-loops are allowed and common in state machines, e.g. [4, 4] in Fig. 2.10.'] },
    { t: 'exercise', prompt: 'A graph has N = {1,2,3,4}, N<sub>0</sub> = {1}, N<sub>f</sub> = {4}, E = {(1,2),(2,3),(3,2),(3,4)}. Is [2, 3, 2, 3, 4] a path? What is its length? Name a subpath of length 2.', hint: 'Check each adjacent pair against E.', solution: 'Yes: (2,3), (3,2), (2,3), (3,4) are all edges. Length 4. Subpaths of length 2 include [2,3,2], [3,2,3] and [2,3,4].' },
  ],
});

C({
  id: 'syntactic-semantic-reach', title: 'Reachability: Syntactic vs Semantic', module: 'graphs-basics', kind: 'lesson',
  hook: 'An arrow on the map does not mean a real input can take you there. Syntactic reach is about arrows; semantic reach is about actual executions.',
  aliases: ['syntactically reachable', 'semantically reachable', 'reachG', 'reach(N0)'],
  prereqs: ['graph-model', 'reachability'],
  related: ['infeasible-test-requirements', 'best-effort-touring'],
  bookRef: '§2.1, pp. 29–30',
  takeaways: [
    'n is <b>syntactically reachable</b> from n<sub>i</sub> if some path in the graph leads there; <b>semantically reachable</b> if some input actually executes such a path.',
    '<b>reach<sub>G</sub>(x)</b> is the subgraph syntactically reachable from a node, edge or set; it includes x itself. Criteria are applied to reach<sub>G</sub>(N<sub>0</sub>).',
    'Syntactic reachability is easy (graph search); semantic reachability is undecidable in general — the root of infeasible test requirements.',
  ],
  peek: [
    { t: 'p', html: '<b>Syntactically reachable</b>: some path in the graph leads there. <b>Semantically reachable</b>: some input really executes such a path. reach<sub>G</sub>(x) is everything syntactically reachable from x (x included). Coverage criteria only count what is in reach<sub>G</sub>(N<sub>0</sub>).' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'A road map shows a road from your town to the lake. That is <b>syntactic</b> reachability. But the road is closed every winter, and you only travel in January: the lake is not <b>semantically</b> reachable for you. Graphs only know the roads; the program\'s logic decides which roads are open.' },
    { t: 'code', lang: 'java', src: 'x = 0;\nwhile (x < 10) {   // the loop ALWAYS runs: x starts at 0\n  x = x + 1;\n}\nprint(x);', caption: 'The CFG has an edge for “skip the loop body entirely”, but no input can take it.' },
    { t: 'p', html: 'Syntactic reachability is the plain graph question from the <a data-c="reachability">reachability refresher</a>: follow arrows from the start. The control flow graph of that code contains the path that tests the condition once and leaves immediately. Syntactically fine — semantically impossible. A test requirement asking for that path is an <a data-c="infeasible-test-requirements">infeasible test requirement</a>.' },
    { t: 'predict', q: 'A tool reports “node 7 is reachable from the start node”. Does that prove a test can execute node 7?', reveal: 'No. Tools compute <i>syntactic</i> reachability with a simple graph search. Whether any input executes a path to node 7 is semantic, and in general undecidable — you may have to argue about the program\'s logic, or simply fail to find a test.' },
    { t: 'definition', term: 'Reachability', html: 'Node n (or edge e) is <b>syntactically reachable</b> from n<sub>i</sub> if a path goes from n<sub>i</sub> to n (or e). It is <b>semantically reachable</b> if at least one such path can be executed by some input. <b>reach<sub>G</sub>(x)</b> is the portion of G syntactically reachable from x, where x may be a node, an edge, or a set of nodes or edges; it always includes x itself.' },
    { t: 'list', items: [
      'reach<sub>G</sub>(n<sub>i</sub>) — everything reachable from one node.',
      'reach<sub>G</sub>(N<sub>0</sub>) — everything reachable from some initial node. Coverage criteria are defined on this part only: unreachable nodes can never be visited by a test.',
      'reach<sub>G</sub>([n<sub>i</sub>, n<sub>j</sub>]) — reachable from an edge; includes n<sub>i</sub> and the edge itself.',
    ] },
    { t: 'widget', type: 'gr-graph', config: { nodes: N(['n0', 'n1', 'n2', 'n3', 'n4', 'n5'], ['n0', 'n1'], ['n4', 'n5']), edges: E([['n0', 'n3'], ['n1', 'n3'], ['n3', 'n4'], ['n2', 'n5'], ['n4', 'n3']]), mode: 'coverage', criterion: 'NC', criteria: ['NC'], height: 240, try: 'try to visit n2 and n5. Why does the requirement list not even mention them?' }, caption: 'n2 has no incoming edge and is not initial, so neither n2 nor n5 is in reach(N0). Node coverage simply leaves them out.' },
    { t: 'callout', kind: 'aside', html: 'Unreachable nodes are rare in control flow graphs but common in call graphs of object-oriented programs, where many methods are never called from the chosen entry points.' },
    { t: 'quiz', q: 'Which statement is true?', choices: ['Semantic reachability implies syntactic reachability', 'Syntactic reachability implies semantic reachability', 'They are always the same for loop-free graphs', 'reach(n) never contains n itself'], answer: 0, why: 'If an execution reaches n, it follows a path of the graph, so n is syntactically reachable. The converse fails because of infeasible paths — even without loops (e.g. two if-statements testing the same condition in opposite ways).', whyNot: ['', 'Infeasible paths break this direction: a path can exist in the graph with no input that executes it.', 'Infeasible paths need no loop: two if-statements testing the same condition in opposite ways already make a loop-free path impossible.', 'By definition reach<sub>G</sub>(x) includes x itself.'] },
    { t: 'exercise', prompt: 'Graph: N<sub>0</sub> = {1}, edges (1,2), (2,3), (3,2), (4,3), (3,5), N<sub>f</sub> = {5}. Which nodes are in reach<sub>G</sub>(N<sub>0</sub>)? Which node will node coverage leave out, and why?', hint: 'Follow arrows forwards from node 1 only.', solution: 'reach<sub>G</sub>({1}) = {1, 2, 3, 5}. Node 4 only has an edge <i>out</i> (to 3); nothing leads into it and it is not initial, so no test path can visit it, and node coverage simply does not list it.' },
  ],
});

C({
  id: 'test-path', title: 'Test Paths', module: 'graphs-basics', kind: 'lesson',
  hook: 'A test case, seen through the graph, is one complete walk from an initial node to a final node.',
  aliases: ['test path', 'path(t)', 'path(T)', 'many-to-one mapping'],
  prereqs: ['graph-model', 'test-case-anatomy'],
  related: ['sese-graph', 'test-requirements-on-graphs'],
  bookRef: '§2.1, Def. 2.31, pp. 30–32',
  takeaways: [
    'A <b>test path</b> is a path (possibly of length 0) that starts in N<sub>0</sub> and ends in N<sub>f</sub>.',
    '<b>path(t)</b> is the test path executed by test case t; <b>path(T)</b> = { path(t) | t ∈ T }.',
    'Deterministic software: many test cases → one test path. Non-deterministic: many-to-many. A test path may also have <i>zero</i> test cases (infeasible).',
  ],
  peek: [
    { t: 'p', html: 'A <b>test path</b> starts at an initial node and ends at a final node (length 0 allowed). Each test case t executes one test path, <b>path(t)</b>; a test set T gives <b>path(T)</b>. Many inputs can share one test path; some test paths have no input at all (infeasible).' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'A <i>path</i> can start and end anywhere. A <b>test path</b> is a path that a real execution could leave behind: it begins where executions begin and stops where they stop.' },
    { t: 'definition', term: 'Test path (Def. 2.31)', html: 'A path p, possibly of length zero, that starts at some node in N<sub>0</sub> and ends at some node in N<sub>f</sub>.' },
    { t: 'widget', type: 'gr-graph', config: { ...DD, mode: 'path', challenge: 'test', height: 270 }, caption: 'Build a test path. How many different ones exist here? (Answer below.)' },
    { t: 'p', html: 'In this <a data-c="sese-graph">double-diamond</a> graph there are exactly four test paths: [n0,n1,n3,n4,n6], [n0,n1,n3,n5,n6], [n0,n2,n3,n4,n6], [n0,n2,n3,n5,n6]. [n1,n3,n4] is a path but not a test path — it does not start at n0.' },
    { t: 'h', text: 'From test cases to test paths' },
    { t: 'code', lang: 'java', src: '// n0: the decision\nif (a < b) {          // edge n0 -> n1\n  s1();               // n1, then on to n3\n} else if (a > b) {   // edge n0 -> n2\n  return;             // n2: the method exit (final node)\n}                     // a == b: edge n0 -> n3\ns2();                 // n3, then on to the exit n2', caption: 'Rebuild of the book\'s Fig. 2.5 idea: three branches leaving one decision node n0.' },
    { t: 'table', head: ['test case', 'input', 'path(t)'], rows: [['t1', 'a=0, b=1', '[n0, n1, n3, n2]'], ['t2', 'a=1, b=1', '[n0, n3, n2]'], ['t3', 'a=2, b=1', '[n0, n2]'], ['t4', 'a=5, b=9', '[n0, n1, n3, n2] — same as t1']], caption: 'Many inputs map to one test path: path(t1) = path(t4).' },
    { t: 'definition', term: 'path(t), path(T)', html: '<b>path<sub>G</sub>(t)</b> is the test path in G executed by test case t (subscript dropped when the graph is obvious). For a test set T, <b>path(T) = { path(t) | t ∈ T }</b>: the set of test paths executed by the tests in T (read “|” as “such that” and ∈ as “is in”; see <a data-c="math-notation">notation</a>).' },
    { t: 'compare', items: [
      { title: 'Deterministic software', html: 'Each test case executes exactly one test path; many test cases may share it (many-to-one).' },
      { title: 'Non-deterministic software', html: 'The same input may follow different paths on different runs (threads, timing): many-to-many. The book defers this to its later chapters.' },
    ] },
    { t: 'callout', kind: 'key', html: 'Criteria are stated in terms of test paths, but testing is done with test cases. The test path is a <i>model</i> of the test case in the abstraction the graph captures. If no input can drive a test path, that path corresponds to zero test cases.' },
    { t: 'quiz', q: 'Which of these are test paths in the double diamond (initial n0, final n6)?', choices: ['[n0, n1, n3, n5, n6]', '[n0, n2, n3]', '[n1, n3, n4, n6]', '[n0, n3, n4, n6]'], answer: [0], why: '[n0,n2,n3] stops at a non-final node; [n1,…] starts at a non-initial node; [n0,n3,…] uses a missing edge (n0,n3).', whyNot: ['', 'It stops at n3, which is not a final node.', 'It starts at n1, which is not an initial node.', 'There is no edge (n0, n3), so it is not even a path.'] },
    { t: 'exercise', prompt: 'Graph: N<sub>0</sub> = {1}, N<sub>f</sub> = {4}, edges (1,2), (2,3), (2,4), (3,4), (4,2). Write every test path that has at most 5 nodes.', hint: 'Start at 1, end at 4, and remember that the edge (4, 2) lets you go round again.', solution: 'Three: [1, 2, 4], [1, 2, 3, 4] and [1, 2, 4, 2, 4]. Note that 4 is final but still has an out-edge, so a test path may pass through 4 and come back. [1, 2, 4, 2] is a path but not a test path: it ends at 2.' },
  ],
});

C({
  id: 'sese-graph', title: 'Single-Entry/Single-Exit Graphs', module: 'graphs-basics', kind: 'lesson',
  hook: 'Most method-level graphs have one door in and one door out. That tidy shape is called SESE.',
  aliases: ['SESE', 'single entry single exit', 'double diamond'],
  prereqs: ['test-path'],
  related: ['cfg-construction'],
  bookRef: '§2.1, p. 30',
  takeaways: [
    'In a <b>SESE</b> graph N<sub>0</sub> = {n<sub>0</sub>} and N<sub>f</sub> = {n<sub>f</sub>}.',
    'n<sub>f</sub> must be reachable from every node, and nothing but n<sub>f</sub> is reachable from n<sub>f</sub> (no edges leave n<sub>f</sub>), unless n<sub>0</sub> = n<sub>f</sub>.',
    'The <b>double diamond</b> (two if-elses in sequence) is the classic SESE example: exactly 4 test paths.',
  ],
  peek: [
    { t: 'p', html: '<b>SESE</b>: exactly one initial node n<sub>0</sub> and one final node n<sub>f</sub>; n<sub>f</sub> is reachable from every node and has no outgoing edges (unless n<sub>0</sub> = n<sub>f</sub>). Typical of a method\'s control flow graph.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'A method usually starts at its first statement and finishes at one exit. If you merge all <code>return</code>s into a single exit node, the CFG becomes <b>single-entry, single-exit</b>. Every test path then runs from the same start to the same finish — which makes counting and comparing tests easy.' },
    { t: 'definition', term: 'SESE graph', html: 'A graph with N<sub>0</sub> = {n<sub>0</sub>} and N<sub>f</sub> = {n<sub>f</sub>} (possibly n<sub>0</sub> = n<sub>f</sub>) such that n<sub>f</sub> is syntactically reachable from every node in N, and no node except n<sub>f</sub> is syntactically reachable from n<sub>f</sub> — i.e. no edges start at n<sub>f</sub> — unless n<sub>0</sub> and n<sub>f</sub> are the same node.' },
    { t: 'widget', type: 'gr-graph', config: { ...DD, mode: 'view', height: 260, highlight: [{ label: 'p1', path: ['n0', 'n1', 'n3', 'n4', 'n6'] }, { label: 'p2', path: ['n0', 'n1', 'n3', 'n5', 'n6'] }, { label: 'p3', path: ['n0', 'n2', 'n3', 'n4', 'n6'] }, { label: 'p4', path: ['n0', 'n2', 'n3', 'n5', 'n6'] }] }, caption: 'The double diamond — the CFG of two if-else statements in a row. Click a chip to see each of its four test paths.' },
    { t: 'predict', q: 'Add a third if-else after the second. How many test paths will the triple diamond have?', reveal: '2 × 2 × 2 = 8. Independent decisions multiply — which is why “test every path” explodes so fast (see <a data-c="counting-paths">counting paths</a>).' },
    { t: 'callout', kind: 'pitfall', html: 'A graph with several <code>return</code> statements drawn as separate final nodes is not SESE. That is fine — the criteria work on any graph — but if you want SESE, add one shared exit node.' },
    { t: 'quiz', q: 'Which graph is NOT SESE?', choices: ['n0 → n1 → n2 with N0={n0}, Nf={n2}', 'n0 → n1, n0 → n2, N0={n0}, Nf={n1,n2}', 'A single node that is both initial and final', 'n0 → n1 → n0 with N0 = Nf = {n0}'], answer: 1, why: 'Two final nodes. (The last option is allowed: n0 = nf, so edges may leave nf.)', whyNot: ['One initial node, one final node, and nothing leaves n2: a textbook SESE graph.', '', 'n<sub>0</sub> = n<sub>f</sub> is explicitly allowed: one node is both entry and exit.', 'Allowed because n<sub>0</sub> = n<sub>f</sub>; in that case edges may leave n<sub>f</sub>.'] },
  ],
});

C({
  id: 'test-requirements-on-graphs', title: 'Visits, Tours and Graph Test Requirements', module: 'graphs-basics', kind: 'lesson',
  hook: 'A test path “visits” nodes and edges and “tours” subpaths. Every graph criterion is just a list of things to visit or tour.',
  aliases: ['graph coverage', 'structural graph coverage', 'data flow coverage'],
  prereqs: ['test-path', 'test-requirement', 'coverage-criterion'],
  related: ['tours-sidetrips-detours', 'node-coverage'],
  bookRef: '§2.1 pp. 31; §2.2, Def. 2.32, pp. 32–33',
  takeaways: [
    'p <b>visits</b> node n (edge e) if n (e) is in p; p <b>tours</b> subpath q if q is a subpath of p. Touring is reflexive.',
    'Graph criteria define test requirements (TR) as properties of test paths — usually “visit this” or “tour this”.',
    '<b>Graph coverage (Def 2.32)</b>: T satisfies criterion C on G iff every tr ∈ TR is met by at least one test path in path(T).',
  ],
  peek: [
    { t: 'p', html: 'A test path <b>visits</b> the nodes and edges it contains and <b>tours</b> every subpath it contains. A graph criterion lists test requirements (things to visit/tour); T satisfies it when <i>every</i> requirement is met by <i>some</i> path in path(T).' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'A traveller <b>visits</b> cities and <b>tours</b> routes. On the trip Paris → Lyon → Nice → Rome you visited Lyon, travelled the leg Lyon→Nice, and toured the route [Lyon, Nice, Rome]. You did <i>not</i> tour [Paris, Nice] — those cities were not consecutive on your trip.' },
    { t: 'definition', term: 'Visit and tour', html: 'Test path p <b>visits</b> node n if n is in p, and visits edge e if e is in p. Test path p <b>tours</b> subpath q if q is a subpath of p. Since every path is a subpath of itself, every path tours itself.' },
    { t: 'p', html: 'Example: [n0, n1, n3, n4, n6] in the double diamond visits n0 and n1, visits edges (n0,n1) and (n3,n4), and tours [n1, n3, n4] — among many others.' },
    { t: 'h', text: 'Test requirements on graphs' },
    { t: 'p', html: 'Recall from the big picture that a <a data-c="coverage-criterion">coverage criterion</a> is a recipe for producing <a data-c="test-requirement">test requirements</a>. For graphs, each requirement is a <i>predicate on test paths</i>: “visits n3”, “tours [n1, n3, n4]”. Graph criteria come in two families: <b>structural</b> (control flow) criteria about nodes, edges and paths, and <b>data flow</b> criteria about where values are defined and used.' },
    { t: 'definition', term: 'Graph coverage (Def. 2.32)', html: 'Given a set TR of test requirements for a graph criterion C, a test set T <b>satisfies C on graph G</b> exactly when each test requirement tr in TR is met by at least one test path p belonging to path(T).' },
    { t: 'callout', kind: 'key', html: 'Notice the quantifiers: <b>every</b> requirement, <b>some</b> path. One long test path can meet many requirements; a requirement needs only one path to meet it.' },
    { t: 'widget', type: 'gr-graph', config: { ...DD, mode: 'coverage', criterion: 'NC', criteria: ['NC', 'EC', 'EPC'], height: 250 }, caption: 'Build test paths and watch requirements light up. Switch criteria to see that the same paths can satisfy one criterion and not another.' },
    { t: 'callout', kind: 'aside', html: 'The book later relaxes “tour” to allow <a data-c="tours-sidetrips-detours">sidetrips and detours</a> — important when a loop cannot be skipped.' },
    { t: 'quiz', q: 'Path p = [1, 2, 3, 2, 4]. Which does p tour?', choices: ['[2, 3, 2]', '[1, 2, 4]', '[3, 2, 4]', '[2, 4]'], answer: [0, 2, 3], why: '[1,2,4] is not contiguous in p (1,2 is followed by 3). The others appear as contiguous pieces.', whyNot: ['', '[1, 2, 4] is not contiguous in p: after 1, 2 comes 3, not 4.', '', ''] },
    { t: 'exercise', prompt: 'On the double diamond, T = { [n0,n1,n3,n4,n6], [n0,n2,n3,n5,n6] }. Does T satisfy NC? EC? EPC (all paths of length up to 2)? For any criterion it misses, name the unmet requirements.', hint: 'Use the widget above and switch criteria.', solution: 'NC: yes, every node is visited. EC: yes, all eight edges are taken. EPC: no. Its eight requirements are the edge pairs [0,1,3], [0,2,3], [1,3,4], [1,3,5], [2,3,4], [2,3,5], [3,4,6], [3,5,6] (n dropped); T misses [n1,n3,n5] and [n2,n3,n4] — the “crossed” turns at n3.' },
  ],
});

// =====================================================================================================
// MODULE graphs-structural
// =====================================================================================================
C({
  id: 'node-coverage', title: 'Node Coverage (NC)', module: 'graphs-structural', kind: 'lesson',
  hook: 'Visit every reachable node at least once. In code: execute every statement.',
  aliases: ['NC', 'statement coverage', 'block coverage'],
  prereqs: ['test-requirements-on-graphs', 'syntactic-semantic-reach'],
  related: ['edge-coverage', 'cfg-construction'],
  bookRef: '§2.2.1, Crit. 2.1, Defs. 2.33–2.34, pp. 33–34',
  takeaways: [
    '<b>NC</b>: TR contains each reachable node in G (formally: the predicate “visit n” for each n ∈ reach<sub>G</sub>(N<sub>0</sub>)).',
    'Known as statement / basic-block coverage (code), state coverage (FSMs), method coverage (call graphs).',
    'Cheap and familiar, but weak: it can miss whole branches (e.g. the “else” of an if without else).',
  ],
  peek: [
    { t: 'p', html: '<b>Node Coverage (NC)</b>: TR = every node reachable from an initial node. T satisfies NC if every such node lies on some test path. Called statement coverage on code, state coverage on FSMs.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'The least you can ask of a test set: <i>did every piece of the program run at least once?</i> If a statement never ran, no test could possibly have revealed a fault in it.' },
    { t: 'widget', type: 'gr-graph', config: { ...DD, mode: 'coverage', criterion: 'NC', criteria: ['NC'], height: 250, try: 'satisfy node coverage with as few test paths as possible.' }, caption: 'Two test paths are enough for the double diamond.' },
    { t: 'definition', term: 'Node Coverage, formal (Def. 2.33)', html: 'For each node n ∈ reach<sub>G</sub>(N<sub>0</sub>), TR contains the predicate “visit n”.' },
    { t: 'definition', term: 'Criterion 2.1 — Node Coverage (NC)', html: 'TR contains each reachable node in G.' },
    { t: 'definition', term: 'Node Coverage, standard form (Def. 2.34)', html: 'Test set T satisfies node coverage on graph G iff each syntactically reachable node n in N is visited by some path p in path(T).' },
    { t: 'callout', kind: 'book', title: 'Three ways to say the same thing', html: 'The book uses the compact form (“TR contains each reachable node”) and leaves “contains the predicate visit n” implicit. The standard form folds the definition of coverage into the criterion. Practise rewriting criteria in the standard form — it makes the quantifiers explicit.' },
    { t: 'h', text: 'Where it falls short' },
    { t: 'widget', type: 'gr-graph', config: { ...IFG, mode: 'coverage', criterion: 'NC', criteria: ['NC', 'EC'], tests: [['n0', 'n1', 'n2']], height: 200 }, caption: 'An if without else (book Fig. 2.6). One test with x < y visits all three nodes. Switch to EC: the edge (n0, n2) was never taken.' },
    { t: 'p', html: 'If the fault is “we forgot to handle x ≥ y”, NC will never force a test that reveals it. That gap motivates <a data-c="edge-coverage">edge coverage</a>.' },
    { t: 'quiz', q: 'Commercial tools often report “statement coverage”. Which graph criterion is that?', choices: ['Node coverage on the CFG', 'Edge coverage on the CFG', 'Prime path coverage', 'All-Defs'], answer: 0, why: 'Statements (basic blocks) are the nodes of a control flow graph.', whyNot: ['', 'Edge coverage on the CFG is branch coverage: it also needs every empty else taken.', 'Prime path coverage is about loop paths; mainstream coverage tools do not report it.', 'All-Defs is a data flow criterion about defs reaching uses, not about executing statements.'] },
    { t: 'exercise', prompt: 'Rewrite node coverage in the standard form for a call graph. What does it ask of a test set?', solution: 'T satisfies method coverage iff for every method m reachable from the entry methods, some test calls m. Each method must be called at least once.' },
  ],
});

C({
  id: 'edge-coverage', title: 'Edge Coverage (EC)', module: 'graphs-structural', kind: 'lesson',
  hook: 'Take every branch: tour each reachable path of length up to 1.',
  aliases: ['EC', 'branch coverage'],
  prereqs: ['node-coverage'],
  related: ['edge-pair-coverage', 'predicate-coverage'],
  bookRef: '§2.2.1, Crit. 2.2, p. 34',
  takeaways: [
    '<b>EC</b>: TR contains each reachable path of length up to 1 — every edge, plus (for subsumption) every node.',
    'The “up to” makes EC subsume NC even for nodes with no edges. TR lists are written with only maximal paths.',
    'Called branch coverage (code), transition coverage (FSMs), call coverage (call graphs).',
  ],
  peek: [
    { t: 'p', html: '<b>Edge Coverage (EC)</b>: TR contains every reachable path of length ≤ 1 — i.e. every edge (and every node, so EC subsumes NC). Called branch coverage on code.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Every decision has (at least) two ways out. Edge coverage insists that each way out is actually taken by some test — the “else” included, even when the else is empty.' },
    { t: 'widget', type: 'gr-graph', config: { ...IFG, mode: 'coverage', criterion: 'EC', criteria: ['NC', 'EC'], height: 200 }, caption: 'The if-without-else: EC needs both [n0, n1, n2] and [n0, n2].' },
    { t: 'definition', term: 'Criterion 2.2 — Edge Coverage (EC)', html: 'TR contains each reachable path of length up to 1, inclusive, in G.' },
    { t: 'callout', kind: 'book', title: 'Why “up to 1” and not “each edge”?', html: 'Paths of length 0 are nodes; paths of length 1 are edges. Including both guarantees EC subsumes NC even in odd graphs, e.g. an isolated initial-and-final node with no edges: “each edge” would ignore it. To keep TR lists readable, the book writes only the <i>maximal</i> paths — a node that lies on some edge need not be listed separately.' },
    { t: 'widget', type: 'gr-graph', config: { ...FIG210, mode: 'coverage', criterion: 'EC', criteria: ['NC', 'EC'], height: 280 }, caption: 'Nine edges. Can you cover them with two test paths? (Remember the self-loop at 4.)' },
    { t: 'predict', q: 'In the graph above, can a single test path achieve edge coverage?', reveal: 'No. Node 0 has two out-edges, (0,1) and (0,4), and no edge returns to 0, so each test path takes only one of them. You need at least two test paths, e.g. [0,1,2,3,1,5,6] and [0,4,4,6].' },
    { t: 'callout', kind: 'aside', title: 'In practice today', html: 'Coverage tools report exactly these two criteria. JaCoCo (Java) reports line, instruction and branch coverage on bytecode; coverage.py reports lines by default and branches with <code>--branch</code>; gcov and llvm-cov do the same for C and C++. Line coverage is NC, branch coverage is EC. None of them reports prime paths or du-pairs: path counts explode, many paths are infeasible, and a percentage of them would be hard to act on.' },
    { t: 'callout', kind: 'pitfall', html: 'Edge coverage on a CFG is <i>not</i> the same as testing each condition inside a decision. <code>if (a &amp;&amp; b)</code> has two edges but four combinations of a and b — that territory belongs to <a data-c="predicate-coverage">logic coverage</a>.' },
    { t: 'quiz', q: 'For the if-else (diamond) n0→n1, n0→n2, n1→n3, n2→n3, how many paths are in the (maximal) EC TR?', choices: ['2', '3', '4', '6'], answer: 2, why: 'Four edges; every node lies on an edge, so the TR lists just the four edges.', whyNot: ['2 is the number of <i>test paths</i> needed, not the number of requirements.', 'The diamond has four edges, and each one is its own requirement.', '', '6 would mix in edge pairs; EC only asks for paths of length up to 1.'] },
  ],
});

C({
  id: 'edge-pair-coverage', title: 'Edge-Pair Coverage (EPC)', module: 'graphs-structural', kind: 'lesson',
  hook: 'Take every pair of consecutive edges: tour each reachable path of length up to 2.',
  aliases: ['EPC', 'two-trip', 'edge pair'],
  prereqs: ['edge-coverage'],
  related: ['prime-path-coverage', 'fsm-testing'],
  bookRef: '§2.2.1, Crit. 2.3, p. 35',
  takeaways: [
    '<b>EPC</b>: TR contains each reachable path of length up to 2 — every way to enter and leave each node.',
    'Catches faults that depend on <i>how</i> you arrived at a node. Originally defined for FSMs (transition-pair, two-trip).',
    'The idea generalises to length k, with diminishing returns; prime paths handle loops better.',
  ],
  peek: [
    { t: 'p', html: '<b>Edge-Pair Coverage (EPC)</b>: TR contains every reachable path of length ≤ 2, i.e. every pair of consecutive edges (plus shorter maximal paths). Also called transition-pair or two-trip coverage on FSMs.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Edge coverage checks each road. Edge-pair coverage checks each <b>turn at each junction</b>: for every node, every way of coming in combined with every way of going out. Bugs often hide in combinations (“we only fail if we came from the error path and then take the retry branch”).' },
    { t: 'definition', term: 'Criterion 2.3 — Edge-Pair Coverage (EPC)', html: 'TR contains each reachable path of length up to 2, inclusive, in G.' },
    { t: 'widget', type: 'gr-graph', config: { nodes: N(['1', '2', '3', '4'], ['1'], ['4']), edges: E([['1', '2'], ['2', '3'], ['3', '2'], ['2', '4']]), mode: 'coverage', criterion: 'EPC', criteria: ['NC', 'EC', 'EPC'], height: 230 }, caption: 'A small loop. Which edge pairs need the loop to be taken twice?' },
    { t: 'p', html: 'TR(EPC) here: [1,2,3], [1,2,4], [2,3,2], [3,2,3], [3,2,4]. The pair [3,2,3] forces a test through the loop at least twice, e.g. [1,2,3,2,3,2,4]. EC would be happy with one trip round the loop.' },
    { t: 'callout', kind: 'aside', title: 'Longer and longer?', html: 'You can define “each path of length up to k” for any k. Node coverage is k = 0, edge coverage k = 1. Returns diminish quickly and loops make the number grow; the book instead turns to <a data-c="prime-paths">prime paths</a>, which adapt their length to the graph.' },
    { t: 'callout', kind: 'pitfall', html: 'A self-loop (n, n) creates the pair [n, n, n]: the loop taken twice in a row. Edge pairs need not be simple paths.' },
    { t: 'quiz', q: 'A node has 3 incoming and 2 outgoing edges (no self-loops). How many edge pairs pass through it?', choices: ['5', '6', '3', '2'], answer: 1, why: 'Every incoming edge can be combined with every outgoing edge: 3 × 2 = 6.', whyNot: ['5 adds the incoming and outgoing edges; a pair combines one of each, so multiply.', '', '3 counts only the ways in.', '2 counts only the ways out.'] },
    { t: 'exercise', prompt: 'List the EPC requirements of the double diamond (edges n0→n1, n0→n2, n1→n3, n2→n3, n3→n4, n3→n5, n4→n6, n5→n6). How many test paths does EPC need, compared with 2 for EC?', hint: 'Count the ways to turn at n3: two ways in, two ways out.', solution: 'Eight edge pairs: [n0,n1,n3], [n0,n2,n3], [n1,n3,n4], [n1,n3,n5], [n2,n3,n4], [n2,n3,n5], [n3,n4,n6], [n3,n5,n6]. Each test path passes n3 once, so it takes exactly one of the four turns [n1/n2, n3, n4/n5]: EPC needs all <b>4</b> test paths, twice as many as EC.' },
  ],
});

C({
  id: 'complete-path-coverage', title: 'Complete Path Coverage (CPC)', module: 'graphs-structural', kind: 'lesson',
  hook: 'Test every path. The ultimate structural criterion — and impossible as soon as the graph has a loop.',
  aliases: ['CPC', 'path coverage'],
  prereqs: ['edge-pair-coverage', 'graph-paths-and-cycles'],
  related: ['specified-path-coverage', 'prime-path-coverage', 'counting-paths'],
  bookRef: '§2.2.1, Crit. 2.7, p. 36',
  takeaways: [
    '<b>CPC</b>: TR contains all paths in G.',
    'With a cycle there are infinitely many paths, so CPC is unsatisfiable — useless in practice for most code.',
    'On loop-free graphs it is finite but grows exponentially; its practical cousins are SPC and PPC.',
  ],
  peek: [
    { t: 'p', html: '<b>Complete Path Coverage (CPC)</b>: TR contains all paths in G. Any cycle makes this infinite, so CPC cannot be satisfied on graphs with loops; even loop-free graphs explode exponentially.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'If paths are where faults hide, why not test them all? Because a single loop that may run 0, 1, 2, … times gives one path per iteration count — infinitely many (<a data-c="graph-paths-and-cycles">paths and cycles</a>).' },
    { t: 'definition', term: 'Criterion 2.7 — Complete Path Coverage (CPC)', html: 'TR contains all paths in G.' },
    { t: 'widget', type: 'gr-graph', config: { ...LOOP, mode: 'coverage', criterion: 'CPC', criteria: ['CPC', 'PPC'], height: 240 }, caption: 'The loop graph (book Fig. 2.7b): CPC is infinite. Switch to PPC to see a finite alternative that two test paths can satisfy.' },
    { t: 'predict', q: 'The double diamond has 4 complete paths. How many would 10 if-else statements in a row have?', reveal: '2<sup>10</sup> = 1024 — and that is without a single loop. Path counts multiply across sequential decisions (see <a data-c="counting-paths">counting paths</a>).' },
    { t: 'callout', kind: 'key', html: 'CPC is the top of the <a data-c="graph-subsumption">subsumption hierarchy</a>: it subsumes everything, but is almost never achievable. The rest of the chapter is about choosing a sensible, finite subset of paths.' },
    { t: 'quiz', q: 'On which graph is CPC satisfiable by a finite test set?', choices: ['Any graph with a self-loop', 'Any graph without cycles', 'Any SESE graph', 'Only graphs with one test path'], answer: 1, why: 'Without cycles every path is simple, so there are finitely many paths. (Self-loops and other cycles give infinitely many.)', whyNot: ['A self-loop can be taken any number of times: infinitely many paths.', '', 'A SESE graph can still contain loops.', 'Too strict: any acyclic graph has finitely many paths, even if there are many test paths.'] },
  ],
});

C({
  id: 'specified-path-coverage', title: 'Specified Path Coverage (SPC)', module: 'graphs-structural', kind: 'lesson',
  hook: 'Someone hands you the list of paths that matter — usage scenarios, say — and you test exactly those.',
  aliases: ['SPC', 'specified paths', 'scenario coverage'],
  prereqs: ['complete-path-coverage'],
  related: ['use-case-graphs', 'path-expression-tests'],
  bookRef: '§2.2.1, Crit. 2.8, p. 36; §2.6.1',
  takeaways: [
    '<b>SPC</b>: TR contains a set S of test paths, where S is supplied as a parameter.',
    'Useful when a customer or analyst can name the important paths (use-case scenarios, paths from a path expression with bounded loops).',
    'Its strength depends entirely on S: it need not subsume even node coverage.',
  ],
  peek: [
    { t: 'p', html: '<b>Specified Path Coverage (SPC)</b>: TR is a given set S of test paths (e.g. usage scenarios). Only as good as the choice of S — a poor S may not even cover all nodes.' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'A driving examiner does not test every street. They hand you a route that contains the tricky manoeuvres they care about. SPC is that route list.' },
    { t: 'definition', term: 'Criterion 2.8 — Specified Path Coverage (SPC)', html: 'TR contains a set S of test paths, where S is supplied as a parameter.' },
    { t: 'widget', type: 'gr-graph', config: { ...DD, mode: 'coverage', criterion: 'SPC', criteria: ['SPC', 'NC', 'EC'], specified: [['n0', 'n1', 'n3', 'n4', 'n6'], ['n0', 'n1', 'n3', 'n5', 'n6']], height: 250 }, caption: 'Here S contains two scenarios that both go through n1. Satisfy SPC, then switch to NC: n2 was never visited.' },
    { t: 'list', items: [
      'Use cases: S = the scenarios of a use case (<a data-c="use-case-graphs">use-case graphs</a>).',
      'Path expressions: replace each loop exponent by a constant and list the resulting paths (<a data-c="path-expression-tests">deriving tests from path expressions</a>).',
      'If S = all paths, SPC becomes CPC.',
    ] },
    { t: 'callout', kind: 'pitfall', html: 'Because people choose S, SPC does not subsume NC or EC in general. In practice a sensible S covers every edge — check it!' },
    { t: 'quiz', q: 'Why is SPC not placed in the book\'s subsumption diagram?', choices: ['Its TRs depend on a human-chosen parameter S', 'It is always infinite', 'It is a data flow criterion', 'It subsumes CPC'], answer: 0, why: 'What SPC guarantees depends entirely on which paths are put in S.', whyNot: ['', 'S is a finite set chosen by the tester, so SPC is finite.', 'SPC is structural: it lists paths, not defs and uses.', 'SPC only equals CPC if S contains every path; in general it is far weaker.'] },
  ],
});

C({
  id: 'simple-paths', title: 'Simple Paths', module: 'graphs-structural', kind: 'lesson',
  hook: 'A path that never revisits a node (except that it may end where it began). The building blocks of every path.',
  aliases: ['simple path', 'internal loop'],
  prereqs: ['graph-model', 'graph-paths-and-cycles'],
  related: ['prime-paths', 'du-paths'],
  bookRef: '§2.2.1, p. 35',
  takeaways: [
    'A path is <b>simple</b> if no node appears more than once — except that the first and last node may be the same.',
    'Simple paths have no <i>internal</i> loops, but a simple path may itself be a loop.',
    'Any path can be built by composing simple paths; there are finitely many, but often a great many.',
  ],
  peek: [
    { t: 'p', html: 'A path is <b>simple</b> if no node repeats, except that the first and last node may coincide. So [1,2,3,1] is simple (a loop), [1,2,3,2] is not (internal repeat).' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Imagine a walk where you are not allowed to step on a station twice — except that you may finish where you started. That walk is a <b>simple path</b> (compare the plain paths of the <a data-c="graph-paths-and-cycles">paths and cycles</a> refresher). It may go round a loop <i>once</i>, but never twice, and never loop inside itself.' },
    { t: 'definition', term: 'Simple path', html: 'A path from n<sub>i</sub> to n<sub>j</sub> is <b>simple</b> if it never repeats a node, except that its first and last nodes are allowed to be the same node.' },
    { t: 'widget', type: 'gr-graph', config: { ...FIG210, mode: 'path', challenge: 'not-simple', height: 280 }, caption: 'Build a path that is NOT simple. Then try [1, 2, 3, 1]: simple, even though it starts and ends at 1.' },
    { t: 'table', head: ['path', 'simple?', 'why'], rows: [['[0, 1, 2, 3]', 'yes', 'no repeats'], ['[1, 2, 3, 1]', 'yes', 'only first = last'], ['[4, 4]', 'yes', 'the self-loop, first = last'], ['[0, 1, 2, 3, 1]', 'no', '1 repeats, and not as first-and-last'], ['[4, 4, 4]', 'no', '4 appears three times']] },
    { t: 'callout', kind: 'key', html: 'Simple paths are finite in number (none is longer than the number of nodes), so they give us a finite handle on graphs with loops. But even small graphs have many: the 7-node graph above has 32. Most are pieces of longer simple paths — the longest ones are the <a data-c="prime-paths">prime paths</a>.' },
    { t: 'quiz', q: 'Which paths are simple?', choices: ['[a, b, c, a]', '[a, b, a, c]', '[a]', '[b, c, b, c]'], answer: [0, 2], why: '[a,b,a,c] repeats a in the middle; [b,c,b,c] repeats b and c. A single node is a simple path of length 0.', whyNot: ['', 'a repeats in the middle (positions 1 and 3), not only as first and last node.', '', 'b and c both repeat inside the path.'] },
    { t: 'exercise', prompt: 'Graph: edges (1,2), (2,3), (3,1), (3,4). List every simple path that starts at node 1. Which of them are prime?', hint: 'Stop extending when the next node is already in the path — unless it is the first node, which closes a cycle.', solution: 'Five simple paths: [1], [1,2], [1,2,3], [1,2,3,1] and [1,2,3,4]. Only [1,2,3,1] (a cycle, it can never be extended) and [1,2,3,4] (4 has no successor, and nothing leads into 1 except from 3, already inside) are prime among these.' },
  ],
});

C({
  id: 'prime-paths', title: 'Prime Paths', module: 'graphs-structural', kind: 'lesson',
  hook: 'The maximal simple paths: simple paths you cannot stretch any further without repeating a node. Few, yet they contain every simple path.',
  aliases: ['prime path', 'maximal simple path', 'maximal length simple path'],
  prereqs: ['simple-paths'],
  related: ['prime-path-coverage', 'round-trip-coverage'],
  bookRef: '§2.2.1, Def. 2.35, pp. 35, 39–42',
  takeaways: [
    'A <b>prime path</b> is a simple path that is not a proper subpath of any other simple path.',
    'Equivalently: it is a simple cycle, or it cannot be extended at either end while staying simple.',
    'Book\'s algorithm: grow simple paths by length (mark <b>!</b> = cannot extend, <b>*</b> = cycle), then discard every path that is a subpath of another.',
  ],
  peek: [
    { t: 'p', html: 'A <b>prime path</b> is a <a data-c="simple-paths">simple path</a> that is not a proper subpath of any other simple path — a maximal simple path. Every simple path is contained in some prime path, so touring all primes tours all simple paths.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Take a simple path and keep stretching it — add a node in front, add one at the back — as long as it stays simple. When you are stuck at both ends (or you have closed a loop), you are holding a <b>prime path</b>. Every simple path lives inside at least one prime path, so the primes are a compact summary of all of them.' },
    { t: 'definition', term: 'Prime path (Def. 2.35)', html: 'A path from n<sub>i</sub> to n<sub>j</sub> is a <b>prime path</b> if it is simple and is not a proper subpath of any other simple path.' },
    { t: 'widget', type: 'gr-graph', config: { ...FIG210, mode: 'path', challenge: 'prime', height: 280 }, caption: 'Build a prime path. If yours is not prime, the checklist tells you how it could still be extended.' },
    { t: 'h', text: 'Finding all prime paths: the book\'s algorithm' },
    { t: 'steps', items: [
      { title: 'Length 0', html: 'List every node as a path of length 0. Mark a path with <b>!</b> if its last node has no successor that keeps it simple.' },
      { title: 'Extend', html: 'For each unmarked path, append every successor of its last node — unless that node is already in the path and is not the first node (appending the first node closes a cycle, which is allowed).' },
      { title: 'Mark', html: '<b>*</b> = the new path is a cycle (first = last): it can never be extended. <b>!</b> = it cannot be extended at the end. Marked paths stop growing.' },
      { title: 'Repeat', html: 'Continue with length 2, 3, … until no unmarked paths are left. This terminates: no simple path is longer than the number of nodes.' },
      { title: 'Screen', html: 'Keep only paths that are not proper subpaths of another simple path. Unmarked paths always go; marked ones go if they can be extended at the front.' },
    ] },
    { t: 'widget', type: 'gr-prime-paths', config: { ...FIG210, height: 260, predict: true }, caption: 'The book\'s Fig. 2.10 example: 32 simple paths (7, 9, 8, 7, 1 of lengths 0–4) of which 8 are prime. At each length, predict the marks before you check them.' },
    { t: 'p', html: 'The eight prime paths of this graph are [4,4]*, [0,4,6]!, [0,1,2,3]!, [0,1,5,6]!, [1,2,3,1]*, [2,3,1,2]*, [3,1,2,3]*, and [2,3,1,5,6]!. Note that [3,1,5,6] is marked ! but is <i>not</i> prime: it extends at the front to [2,3,1,5,6].' },
    { t: 'callout', kind: 'pitfall', html: 'A loop gives <b>one prime path per starting node</b>: [1,2,3,1], [2,3,1,2] and [3,1,2,3] are three different prime paths, because a path has a start. Touring the loop once covers only some of them.' },
    { t: 'quiz', q: 'In the graph n0→n1, n1→n2, n1→n3, n3→n4, n4→n1 (book Fig. 2.7b), which are prime paths?', choices: ['[n0, n1, n3, n4]', '[n1, n3, n4, n1]', '[n0, n1, n2]', '[n1, n3, n4]', '[n3, n4, n1, n2]'], answer: [0, 1, 2, 4], why: '[n1,n3,n4] extends to the cycle [n1,n3,n4,n1] (or to [n0,n1,n3,n4]), so it is not maximal. The full list is [n0,n1,n2], [n0,n1,n3,n4], [n1,n3,n4,n1], [n3,n4,n1,n3], [n4,n1,n3,n4], [n3,n4,n1,n2].', whyNot: ['', '', '', 'It can still be extended: to [n1, n3, n4, n1] at the end or [n0, n1, n3, n4] at the start, so it is not maximal.', ''] },
    { t: 'exercise', prompt: 'List the prime paths of the graph with edges (1,2), (2,3), (3,2), (2,4), initial 1, final 4.', hint: 'Look for simple cycles first (one per start node), then maximal acyclic paths.', solution: '[1,2,3], [1,2,4], [2,3,2], [3,2,3], [3,2,4]. ([1,2,3] cannot be extended: 3\'s only successor is 2, already inside.)' },
  ],
});

C({
  id: 'prime-path-coverage', title: 'Prime Path Coverage (PPC)', module: 'graphs-structural', kind: 'lesson',
  hook: 'Tour every prime path. It handles loops sensibly — skip, once, more than once — with a finite list of requirements.',
  aliases: ['PPC', 'prime path coverage'],
  prereqs: ['prime-paths', 'edge-pair-coverage'],
  related: ['round-trip-coverage', 'best-effort-touring', 'graph-subsumption'],
  bookRef: '§2.2.1, Crit. 2.4, pp. 35–36, 41–42',
  takeaways: [
    '<b>PPC</b>: TR contains each prime path in G.',
    'Loops get exercised in their essential ways: skipped, entered and left, and gone round from every node of the loop.',
    'Mechanical test generation: extend the longest untoured prime path to a test path; repeat; then drop redundant tests. Infeasible primes are replaced by their feasible subpaths.',
  ],
  peek: [
    { t: 'p', html: '<b>Prime Path Coverage (PPC)</b>: TR = all prime paths. Finite even with loops, and it subsumes edge-pair coverage (except for the self-loop corner case [n, n, n], see <a data-c="graph-subsumption">subsumption</a>) and all-du-paths. Generate tests by extending long prime paths to test paths.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Loops are where edge coverage gets lazy: one trip round is enough to see every edge. Prime paths include a full trip round the loop <i>starting from each of its nodes</i> and the ways of skipping or leaving it, so PPC forces tests that run loops zero times, and more than once, from every entry point.' },
    { t: 'definition', term: 'Criterion 2.4 — Prime Path Coverage (PPC)', html: 'TR contains each prime path in G.' },
    { t: 'widget', type: 'gr-graph', config: { ...FIG210, mode: 'coverage', criterion: 'PPC', criteria: ['EC', 'EPC', 'PPC'], height: 290 }, caption: 'Eight prime paths. Satisfy PPC yourself, or press “Suggest a test set” to apply the book\'s mechanical method.' },
    { t: 'h', text: 'From prime paths to test paths' },
    { t: 'steps', items: [
      { title: '1. Longest first', html: 'Take the longest prime path not yet toured, e.g. [2,3,1,5,6]. Extend it backwards to an initial node and forwards to a final node by shortest paths: [0,1,2,3,1,5,6]. It also tours [0,1,2,3] and [1,2,3,1].' },
      { title: '2. Work backwards through ties', html: 'Next longest untoured: [3,1,2,3] → [0,1,2,3,1,2,3,1,5,6], which also tours [2,3,1,2].' },
      { title: '3. Keep going', html: '[0,1,5,6] is already a test path; [0,4,6] too; [4,4] becomes [0,4,4,6].' },
      { title: '4. Optimise', html: 'The first test path\'s primes are all toured by the second, so drop it. Result: [0,1,5,6], [0,1,2,3,1,2,3,1,5,6], [0,4,6], [0,4,4,6] — four tests for eight requirements.' },
    ] },
    { t: 'callout', kind: 'pitfall', html: 'Eyeballing is error-prone: the easy mistake is to tour the loop [1,2,3] only once, which misses [2,3,1,2] and [3,1,2,3]. Use the mechanical method, or a tool.' },
    { t: 'h', text: 'What PPC catches that EC misses' },
    { t: 'code', lang: 'java', numbers: true, src: 'int sumNonNeg(int[] a) {            // spec: add up the elements that are >= 0\n  int s = 0; boolean neg = false;      // 1\n  for (int i = 0; i < a.length; i++) { // 2: loop test\n    if (a[i] < 0)                      // 3\n      neg = true;                      // 4  BUG: neg is never reset\n    if (!neg)                          // 5\n      s += a[i];                       // 6\n  }                                    // 7: i++, back to 2\n  return s;                            // 8\n}', caption: 'Node numbers are in the comments. Edges: 1→2, 2→3, 2→8, 3→4, 3→5, 4→5, 5→6, 5→7, 6→7, 7→2.' },
    { t: 'predict', q: '<b>Catch it.</b> Test set A = { [-1], [5] } satisfies edge coverage: between them the two tests take all ten edges. Test set B satisfies prime path coverage, so it must tour the prime path [5, 7, 2, 3, 5]. Which set finds the fault?', reveal: 'Only B. A\'s tests each run the loop once: [-1] returns 0 and [5] returns 5, both correct, so EC is happy. The prime path [5, 7, 2, 3, 5] means “skip the add at 5, go round the loop, and reach 5 again <i>without</i> passing 4” — a negative element followed by a non-negative one. A test such as [-1, 5] tours it, and the bug shows: it returns 0 instead of 5. The fault only appears on a <i>second</i> trip round the loop, which EC never demands. (Some of this graph\'s 29 primes are infeasible, such as those that pass 4 and then 6; best-effort touring drops those, but [5, 7, 2, 3, 5] is feasible.)' },
    { t: 'h', text: 'Infeasible prime paths' },
    { t: 'p', html: 'A single prime path can be infeasible even though most of its pieces are feasible (e.g. it skips a loop that always runs at least once). Dropping the whole requirement would lose those pieces. The book\'s fix: replace an infeasible prime path by its relevant <b>feasible subpaths</b>. Together with <a data-c="best-effort-touring">best-effort touring</a> this keeps PPC meaningful in practice.' },
    { t: 'callout', kind: 'key', html: 'PPC subsumes edge-pair coverage, the round-trip criteria and All-du-Paths (every du-path is simple, hence inside a prime path). Computing prime paths needs only the graph — far simpler than data flow analysis — which is a strong practical argument for PPC.' },
    { t: 'quiz', q: 'Why does PPC usually need more tests than EC on a graph with a loop?', choices: ['It requires tours that go round the loop starting at each of its nodes', 'It requires every path', 'It requires every def-use pair', 'It forbids sidetrips'], answer: 0, why: 'Each node of a loop starts its own round-trip prime path; [1,2,3,1] and [2,3,1,2] need the loop body to be traversed further than one trip.', whyNot: ['', 'That is complete path coverage. PPC asks only for the finitely many prime paths.', 'That is All-Uses, a data flow criterion.', 'With best-effort touring PPC allows sidetrips; forbidding them is not what costs the extra tests.'] },
    { t: 'exercise', prompt: 'For the graph (1,2), (2,3), (3,2), (2,4) with initial 1 and final 4, give a small test set satisfying PPC.', hint: 'The primes are [1,2,3], [1,2,4], [2,3,2], [3,2,3], [3,2,4].', solution: '[1,2,4] and [1,2,3,2,3,2,4]. The second tours [1,2,3], [2,3,2], [3,2,3] and [3,2,4].' },
  ],
});

C({
  id: 'round-trip-coverage', title: 'Round Trip Coverage (SRTC, CRTC)', module: 'graphs-structural', kind: 'lesson',
  hook: 'Leave a node and come back to it: round trips check that a sequence of actions returns the system to where it started.',
  aliases: ['SRTC', 'CRTC', 'round trip', 'simple round trip coverage', 'complete round trip coverage'],
  prereqs: ['prime-paths'],
  related: ['prime-path-coverage', 'fsm-testing'],
  bookRef: '§2.2.1, Crits. 2.5–2.6, pp. 35–36',
  takeaways: [
    'A <b>round trip path</b> is a prime path with nonzero length whose start node and end node coincide.',
    '<b>SRTC</b>: at least one round-trip path for each reachable node that begins one. <b>CRTC</b>: all round-trip paths for each reachable node.',
    'Both are special cases of PPC kept for historical reasons; in practice, prefer PPC.',
  ],
  peek: [
    { t: 'p', html: 'A <b>round trip</b> is a prime path of length ≥ 1 that starts and ends at the same node. <b>SRTC</b>: one round trip per node that has one. <b>CRTC</b>: all round trips. PPC subsumes both.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Open a document, edit it, undo every edit: are you back where you started? Starting in some state and following transitions back to the same state checks that certain inputs leave the system unchanged — the idea behind round-trip testing, popular for state machines.' },
    { t: 'definition', term: 'Round trip path', html: 'A prime path of nonzero length that starts and ends at the same node.' },
    { t: 'definition', term: 'Criterion 2.5 — Simple Round Trip Coverage (SRTC)', html: 'For every reachable node in G that is both the start and the end of some round-trip path, TR contains at least one round-trip path that begins and ends at that node.' },
    { t: 'definition', term: 'Criterion 2.6 — Complete Round Trip Coverage (CRTC)', html: 'TR contains all round-trip paths for each reachable node in G.' },
    { t: 'widget', type: 'gr-graph', config: { nodes: N(['0', '1', '2', '3', '4'], ['0'], ['4']), edges: E([['0', '1'], ['1', '2'], ['2', '1'], ['1', '3'], ['3', '1'], ['1', '4']]), mode: 'coverage', criterion: 'SRTC', criteria: ['SRTC', 'CRTC', 'PPC'], height: 250, try: 'switch between SRTC and CRTC and compare the requirement lists. Which node begins two different round trips?' }, caption: 'Two loops through node 1. Node 1 begins two round trips, [1,2,1] and [1,3,1]: SRTC is happy with either (3 requirements), CRTC wants both (4).' },
    { t: 'compare', items: [
      { title: 'SRTC', html: 'One round trip per node that has any. In a graph where node 1 begins two different round trips, either one will do.' },
      { title: 'CRTC', html: 'Every round trip. Subsumes SRTC.' },
      { title: 'PPC', html: 'All round trips <i>and</i> all non-cyclic prime paths. Subsumes both.' },
    ] },
    { t: 'callout', kind: 'pitfall', html: 'Round-trip criteria say nothing about the parts of the graph outside loops. On a loop-free graph SRTC and CRTC have no requirements at all — any test set satisfies them. That is why they sit on a side branch of the <a data-c="graph-subsumption">subsumption diagram</a>.' },
    { t: 'quiz', q: 'A graph has no cycles. Which statement is true?', choices: ['SRTC and CRTC have empty TR sets', 'CRTC equals CPC', 'SRTC needs one test per node', 'Round trips are the edges'], answer: 0, why: 'A round trip is a cycle; with no cycles there are none.', whyNot: ['', 'CPC on an acyclic graph is every path, while CRTC has nothing at all to ask for.', 'SRTC asks for round trips, and an acyclic graph has none.', 'A round trip starts and ends at the same node; an edge (a, b) with a ≠ b is not one.'] },
    { t: 'exercise', prompt: 'For the two-loop graph above (edges (0,1), (1,2), (2,1), (1,3), (3,1), (1,4)), list all round trips, write the SRTC and CRTC requirements, and give one test path that satisfies CRTC.', hint: 'A round trip from node 2 starts and ends at 2, so the loop has to be gone round twice.', solution: 'Round trips: [1,2,1], [2,1,2], [1,3,1], [3,1,3]. SRTC: one round trip for node 1 (either [1,2,1] or [1,3,1]), plus [2,1,2] and [3,1,3] — 3 requirements. CRTC: all 4. The single test [0,1,2,1,2,1,3,1,3,1,4] tours all four, because going round each loop twice tours the trip from 2 (and from 3) as well as the trip from 1.' },
  ],
});

C({
  id: 'tours-sidetrips-detours', title: 'Tours, Sidetrips and Detours', module: 'graphs-structural', kind: 'lesson',
  hook: 'If a loop cannot be skipped, a strict tour of a loop-skipping path is impossible. Sidetrips let the test wander off and come back.',
  aliases: ['sidetrip', 'detour', 'tour with sidetrips', 'tour with detours'],
  prereqs: ['test-requirements-on-graphs', 'simple-paths'],
  related: ['best-effort-touring', 'du-paths'],
  bookRef: '§2.2.1, Defs. 2.36–2.38, pp. 36–39',
  takeaways: [
    '<b>Tour</b>: q is a subpath of p. <b>Tour with sidetrips</b>: every <i>edge</i> of q is in p in the same order. <b>Tour with detours</b>: every <i>node</i> of q is in p in the same order.',
    'A sidetrip leaves q at a node and returns to the <i>same</i> node; a detour returns to a <i>later</i> node, skipping an edge of q.',
    'The book adopts sidetrips (to cope with infeasible requirements) and rejects detours (they change what the test exercises).',
  ],
  peek: [
    { t: 'p', html: '<b>Direct tour</b>: q appears in p as a contiguous piece. <b>With sidetrips</b>: q\'s edges appear in p in order — p may loop away from a node of q and return to that same node. <b>With detours</b>: only q\'s nodes appear in order, so edges of q may be skipped.' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'Your route is Amsterdam → Brussels → Paris. A <b>sidetrip</b>: in Brussels you pop over to Ghent and come back to Brussels, then continue to Paris on the planned road. A <b>detour</b>: from Brussels you drive to Ghent and from Ghent straight on to Paris — you reached every city, but never drove the Brussels–Paris road.' },
    { t: 'p', html: 'Requirement q = [a, b, d] asks us to go from a to b and then directly to d. Suppose the program\'s loop between b and c always runs at least once. Then <i>no</i> test path contains [a, b, d] as a piece, and strict touring makes the requirement infeasible.' },
    { t: 'widget', type: 'gr-graph', config: { ...TOUR, mode: 'path', tourTarget: ['a', 'b', 'd'], height: 230, try: 'build [s0, a, b, c, b, d, sf] (a sidetrip) and then [s0, a, b, c, d, sf] (a detour) and watch the three touring checks.' }, caption: 'Rebuild of the book\'s Figs. 2.8–2.9: the loop b → c → b, and an extra edge c → d.' },
    { t: 'definition', term: 'Tour (Def. 2.36)', html: 'Test path p tours subpath q iff q is a subpath of p.' },
    { t: 'definition', term: 'Tour with sidetrips (Def. 2.37)', html: 'Test path p tours subpath q with sidetrips iff every edge in q is also in p in the same order.' },
    { t: 'definition', term: 'Tour with detours (Def. 2.38)', html: 'Test path p tours subpath q with detours iff every node in q is also in p in the same order.' },
    { t: 'table', head: ['test path', 'direct', 'sidetrips', 'detours'], rows: [['[s0, a, b, d, sf]', '✓', '✓', '✓'], ['[s0, a, b, c, b, d, sf]', '✗', '✓ (sidetrip [b, c, b])', '✓'], ['[s0, a, b, c, d, sf]', '✗', '✗ — edge (b, d) never taken', '✓ (detour [b, c, d])']], caption: 'Touring q = [a, b, d]. Each relaxation accepts more test paths.' },
    { t: 'callout', kind: 'key', html: 'A sidetrip still executes every <i>edge</i> of the requirement, so whatever the requirement was meant to exercise still happens. A detour skips an edge — the test may behave very differently from what was intended (taking (c, d) is not taking (b, d)). Hence the book\'s position: allow sidetrips, not detours.' },
    { t: 'quiz', q: 'q = [1, 2, 3]. Which test paths tour q with a sidetrip but not directly?', choices: ['[0, 1, 2, 4, 2, 3, 5]', '[0, 1, 2, 3, 5]', '[0, 1, 4, 3, 5]', '[0, 1, 4, 1, 2, 3, 5]'], answer: [0], why: 'The first leaves 2 and returns to 2 (sidetrip [2,4,2]). The second tours directly. The third skips edges (1,2),(2,3) — at most a detour, but it misses node 2 entirely, so not even that. The last contains [1,2,3] contiguously: a direct tour (the earlier loop is before the tour starts).', whyNot: ['', 'It contains [1, 2, 3] as one contiguous piece: a direct tour.', 'It never visits node 2, so both edges of q are missing: not even a detour.', '[1, 2, 3] appears contiguously after the loop: a direct tour.'] },
    { t: 'exercise', prompt: 'Graph: edges (1,2), (2,3), (3,2), (2,4), (3,4), (4,5). Requirement q = [1, 2, 4]. For each test path say whether it tours q directly, with a sidetrip, or only with a detour: (a) [1,2,3,2,3,2,4,5], (b) [1,2,3,4,5], (c) [1,2,4,5].', hint: 'Sidetrip = every <i>edge</i> of q appears in order; detour = only every <i>node</i>.', solution: '(a) With a sidetrip: it leaves 2, goes round 3 twice, comes back to 2 and then takes the edge (2,4); not directly, since [1,2,4] is not one contiguous piece. (b) Only with a detour: it reaches 4 via 3, so the edge (2,4) is never taken. (c) Directly (and therefore also with sidetrips and detours).' },
  ],
});

C({
  id: 'best-effort-touring', title: 'Best-Effort Touring', module: 'graphs-structural', kind: 'lesson',
  hook: 'Meet each requirement as strictly as possible: directly if you can, with a sidetrip only if you must.',
  aliases: ['best effort touring', 'TRtour', 'TRsidetrip', 'infeasible prime path'],
  prereqs: ['tours-sidetrips-detours', 'infeasible-test-requirements'],
  related: ['graph-subsumption', 'prime-path-coverage'],
  bookRef: '§2.2.1, Def. 2.39, p. 39',
  takeaways: [
    'TR<sub>tour</sub> = requirements that can be toured directly; TR<sub>sidetrip</sub> = those that can be toured with sidetrips; TR<sub>tour</sub> ⊆ TR<sub>sidetrip</sub>.',
    '<b>Best-effort touring</b>: tour every TR<sub>tour</sub> requirement directly, and every TR<sub>sidetrip</sub> requirement directly or with a sidetrip.',
    'It maximises what is met while keeping each requirement as strict as feasible — and it keeps the subsumption results valid even with infeasible requirements.',
  ],
  peek: [
    { t: 'p', html: '<b>Best-effort touring</b>: requirements that some test could tour directly must be toured directly; those that can only be toured with sidetrips may use sidetrips. Meet as much as possible, each as strictly as possible.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Sidetrips rescue requirements that strict touring makes infeasible. But if a loop <i>can</i> be skipped, then skipping it is a different and valuable test — accepting a sidetrip there would let a lazy test set off the hook. So: strict where possible, relaxed only where necessary.' },
    { t: 'definition', term: 'Best effort touring (Def. 2.39)', html: 'Let TR<sub>tour</sub> be the subset of test requirements that can be toured and TR<sub>sidetrip</sub> the subset that can be toured with sidetrips (TR<sub>tour</sub> ⊆ TR<sub>sidetrip</sub>). A test-path set T achieves best-effort touring provided that, for every path p in TR<sub>tour</sub>, some path in T tours p directly, and for every path p in TR<sub>sidetrip</sub>, some path in T tours p either directly or with a sidetrip.' },
    { t: 'widget', type: 'gr-graph', config: { ...TOUR, mode: 'coverage', criterion: 'PPC', criteria: ['EPC', 'PPC'], touring: 'sidetrip', tests: [['s0', 'a', 'b', 'c', 'b', 'd', 'sf']], height: 230 }, caption: 'With sidetrips allowed, one test path already meets [s0, a, b, d, sf] (amber = met only by a sidetrip). Best-effort touring accepts that only if no test can skip the loop.' },
    { t: 'callout', kind: 'pitfall', html: 'Whether a requirement belongs to TR<sub>tour</sub> is a <i>semantic</i> question (can any input execute the direct tour?). Tools can only flag “met by sidetrip”; the tester decides whether a direct tour is feasible.' },
    { t: 'callout', kind: 'key', html: 'Why it matters for theory: with best-effort touring, “criterion A subsumes B” still holds when some requirements are infeasible — the book\'s <a data-c="graph-subsumption">subsumption diagram</a> assumes it, and the data flow criteria use it with def-clear sidetrips.' },
    { t: 'quiz', q: 'Under best-effort touring, a requirement that CAN be toured directly is met by a test that only tours it with a sidetrip. Is the requirement satisfied?', choices: ['No — feasible direct tours must be toured directly', 'Yes — sidetrips are always allowed', 'Only for data flow criteria', 'Only if the sidetrip is def-clear'], answer: 0, why: 'Sidetrips are a fallback for requirements in TR<sub>sidetrip</sub> but not TR<sub>tour</sub>.', whyNot: ['', 'Sidetrips are only a fallback for requirements that no test can tour directly.', 'Best-effort touring applies to all graph criteria, structural and data flow alike.', 'Def-clear sidetrips matter for requirements that need a sidetrip; this one can be toured directly, so it must be.'] },
  ],
});

// =====================================================================================================
// MODULE graphs-dataflow
// =====================================================================================================
// book Fig. 2.14: double diamond, x defined at 0 and used at 4 and 5
const DD14 = {
  nodes: [{ id: '0', initial: true, defs: ['x'] }, { id: '1' }, { id: '2' }, { id: '3' }, { id: '4', uses: ['x'] }, { id: '5', uses: ['x'] }, { id: '6', final: true }],
  edges: E([['0', '1'], ['0', '2'], ['1', '3'], ['2', '3'], ['3', '4'], ['3', '5'], ['4', '6'], ['5', '6']]),
};
// book Fig. 2.11 flavour: defs on a node, uses on decision edges
const DU211 = {
  nodes: [{ id: 'n0', initial: true, defs: ['a', 'b'] }, { id: 'n1' }, { id: 'n2', uses: ['a', 'b'], final: true }, { id: 'n3', defs: ['b'], final: true }],
  edges: [{ from: 'n0', to: 'n1', label: 'a<b', uses: ['a', 'b'] }, { from: 'n0', to: 'n2', label: 'a>b', uses: ['a', 'b'] }, { from: 'n0', to: 'n3', label: 'a=b', uses: ['a', 'b'] }, { from: 'n1', to: 'n3' }],
};

C({
  id: 'defs-and-uses', title: 'Defs, Uses and Def-Clear Paths', module: 'graphs-dataflow', kind: 'lesson',
  hook: 'A def stores a value; a use reads it. Data flow testing checks that values travel correctly from where they are written to where they are read.',
  aliases: ['def(n)', 'use(n)', 'def-clear', 'p-use', 'c-use'],
  prereqs: ['graph-model', 'program-state'],
  related: ['du-paths', 'data-flow-source-code'],
  bookRef: '§2.2.2, pp. 44–45',
  takeaways: [
    'A <b>def</b> is a location where a variable\'s value is stored; a <b>use</b> is a location where it is read. Each node and edge has def(·) and use(·) sets.',
    'A path from l<sub>i</sub> to l<sub>j</sub> is <b>def-clear</b> for v if no node or edge <i>strictly between</i> them defines v. Then the def at l<sub>i</sub> <b>reaches</b> the use at l<sub>j</sub>.',
    'Decisions use their variables on <i>every</i> out-edge. Code graphs have no defs on edges; FSMs may.',
  ],
  peek: [
    { t: 'p', html: '<b>def</b>: where v gets a value (assignment, input, parameter). <b>use</b>: where v\'s value is read. A path is <b>def-clear</b> for v if nothing between its ends redefines v; then the def <b>reaches</b> the use. A (def, use) connected this way is a <b>du-pair</b>.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Think of a variable as a parcel. A <b>def</b> puts a new parcel in the mailbox; a <b>use</b> opens the mailbox and reads it. A fault often means the wrong parcel was read: a stale value, or one overwritten on the way. Data flow testing makes tests carry each parcel from each sender to each reader.' },
    { t: 'definition', term: 'def and use', html: 'Let V be the variables of the artifact (what they hold at any moment is the <a data-c="program-state">program state</a>). Each node n and edge e <b>defines</b> a <a data-c="sets">subset</a> of V, def(n) or def(e), and <b>uses</b> a subset, use(n) or use(e). A <b>def</b> is a location where a value is stored into memory (assignment, input, …); a <b>use</b> is a location where a variable\'s value is accessed.' },
    { t: 'widget', type: 'gr-graph', config: { ...DU211, mode: 'view', height: 220 }, caption: 'In the style of the book\'s Fig. 2.11: a and b are defined at n0; the three-way decision uses both a and b on every out-edge.' },
    { t: 'p', html: 'Variables in a decision are <b>used on each out-edge</b> of the decision node (in code these are sometimes called <i>p-uses</i>, predicate uses; uses inside a node\'s computation, such as the right side of an assignment, are called <i>c-uses</i>, computation uses). Control flow graphs from code never have defs on edges; other graphs (FSMs) may have defs as side effects of transitions.' },
    { t: 'definition', term: 'Def-clear, reaches', html: 'A path from l<sub>i</sub> to l<sub>j</sub> is <b>def-clear with respect to v</b> if for every node n<sub>k</sub> and edge e<sub>k</sub> on the path with k ≠ i and k ≠ j, v is in neither def(n<sub>k</sub>) nor def(e<sub>k</sub>). If a def-clear path goes from l<sub>i</sub> to l<sub>j</sub> w.r.t. v, the def of v at l<sub>i</sub> <b>reaches</b> the use at l<sub>j</sub>. (A location is a node or an edge; the path is an ordinary <a data-c="graph-model">graph path</a>.)' },
    { t: 'code', lang: 'java', src: 'x = read();        // 1: def x\nif (x < 0)         // 2: use x (on both out-edges)\n  x = -x;          // 3: def x, use x\nprint(x);          // 4: use x', caption: 'Does the def at line 1 reach the use at line 4?' },
    { t: 'predict', q: 'In the snippet above, which defs of x reach the use at line 4?', reveal: 'Both. Path [1,2,4] (x ≥ 0) is def-clear from 1 to 4. Path [1,2,3,4] is not def-clear from 1 (3 redefines x) — but the def at 3 reaches 4. Note line 3 <i>uses</i> x before it defines it, so the def at 1 also reaches the use at 3.' },
    { t: 'callout', kind: 'pitfall', html: 'Two reasons a def may not reach a use: there is no path at all, or every path redefines the variable on the way. Only the first is visible without data flow analysis.' },
    { t: 'quiz', q: 'Path [1, 2, 3, 4]: node 1 defines v, node 3 uses and then defines v (as in v++), node 4 uses v. Is the path def-clear for v from 1 to 4?', choices: ['No, node 3 defines v', 'Yes, ends do not count', 'Yes, because node 3 uses v first', 'Only if node 2 uses v'], answer: 0, why: 'Node 3 is strictly between 1 and 4 and defines v. The def at 1 does reach the use at 3 (via [1,2,3]), and the def at 3 reaches 4.', whyNot: ['', 'Only the two end points are excluded; node 3 lies strictly between them.', 'Node 3 reads v first, but it still defines v, so nothing after it is def-clear from 1.', 'Uses never break def-clearness; only defs do.'] },
    { t: 'exercise', prompt: 'Code: <code>x = read(); y = 0;</code> (node 1) <code>while (x &gt; 0)</code> (node 2) <code>{ y = y + x; x = x - 1; }</code> (node 3) <code>print(y);</code> (node 4). Edges: (1,2), (2,3), (3,2), (2,4). Write def and use for each node (and the out-edges of the decision), then list every (def, use) pair of y that is connected by a def-clear path.', hint: 'Node 3 reads y and x before it writes them, so the def at 1 reaches the use at 3.', solution: 'def(1) = {x, y}; node 2 has no defs or uses itself, but both out-edges (2,3) and (2,4) use x; def(3) = {x, y} and use(3) = {x, y} (read before written); use(4) = {y}. Pairs for y: (1 → 3) via [1,2,3], (1 → 4) via [1,2,4] (the loop never runs), (3 → 3) via [3,2,3], and (3 → 4) via [3,2,4].' },
  ],
});

// small loop with two defs and two uses of x, for the du-path exercises
const DUX = { nodes: [{ id: '1', initial: true, defs: ['x'] }, { id: '2' }, { id: '3', defs: ['x'], uses: ['x'], note: 'uses x first, then defines it (as in x = x * 2)' }, { id: '4', uses: ['x'], final: true }], edges: E([['1', '2'], ['2', '3'], ['3', '2'], ['2', '4']]) };

C({
  id: 'du-paths', title: 'du-Paths, Def-Path Sets and Def-Pair Sets', module: 'graphs-dataflow', kind: 'lesson',
  hook: 'A du-path is a simple, def-clear route from a definition to a use. Group them by def or by (def, use) pair and you have the data flow test requirements.',
  aliases: ['du-path', 'du-pair', 'def-use pair', 'du association', 'def-path set', 'def-pair set', 'du tour', 'du(n,v)'],
  prereqs: ['defs-and-uses', 'simple-paths'],
  related: ['all-defs-coverage', 'all-uses-coverage', 'all-du-paths-coverage'],
  bookRef: '§2.2.2, pp. 45–48',
  takeaways: [
    'A <b>du-path</b> w.r.t. v is a <i>simple</i> path, def-clear for v, from a node defining v to a node (or edge) using v. Intervening uses are allowed.',
    'Def-path set <b>du(n<sub>i</sub>, v)</b>: all du-paths for v starting at n<sub>i</sub>. Def-pair set <b>du(n<sub>i</sub>, n<sub>j</sub>, v)</b>: those ending at the use n<sub>j</sub>. du(n<sub>i</sub>, v) is the union of its def-pair sets.',
    'p <b>du-tours</b> d w.r.t. v if p tours d and the toured portion is def-clear for v (def-clear sidetrips allowed).',
  ],
  peek: [
    { t: 'p', html: '<b>du-path</b>: simple, def-clear (for v) path from a def of v to a use of v. <b>du(n, v)</b> = all du-paths from the def at n (def-path set); <b>du(n, m, v)</b> = those ending at use m (def-pair set). A test <b>du-tours</b> a du-path if it tours it and the toured part is def-clear.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'For each parcel (def) and each reader (use) there may be several simple roads that do not pass another sender. Each such road is a <b>du-path</b>. Grouping the roads by sender gives the <i>def-path sets</i>; grouping by sender-and-reader gives the <i>def-pair sets</i>. The three data flow criteria pick from these groups in different amounts.' },
    { t: 'definition', term: 'du-path', html: 'A <b>du-path with respect to v</b> is a simple path that starts at a node n<sub>i</sub> with v ∈ def(n<sub>i</sub>), ends at a node n<sub>j</sub> with v ∈ use(n<sub>j</sub>), and is def-clear with respect to v along the way. (When the use is on an edge, the path ends with that edge.) It is always tied to one variable, must be <a data-c="simple-paths">simple</a>, and may contain other uses of v.' },
    { t: 'predict', q: 'In the loop below, x is defined at 1 and at 3, and used at 3 (before node 3 redefines it) and at 4. Before you look: how many du-paths does x have?', reveal: 'Four: [1,2,3], [1,2,4], [3,2,3] and [3,2,4]. Each (def, use) pair has exactly one simple def-clear route here, so there are four def-pair sets with one du-path each, grouped into two def-path sets: du(1, x) and du(3, x). [3,2,3] is allowed because a simple path may start and end at the same node.' },
    { t: 'widget', type: 'gr-graph', config: { ...DUX, mode: 'coverage', criterion: 'ADUPC', criteria: ['ADC', 'AUC', 'ADUPC'], showDefUse: true, height: 230, try: '1 · hover each node to read its defs and uses. 2 · predict the du-paths. 3 · build test paths until ADUPC is satisfied, then switch to ADC and AUC.' }, caption: 'A small loop with two defs and two uses of x. Hover a requirement to see its du-path on the graph.' },
    { t: 'definition', term: 'def-path set and def-pair set', html: '<b>du(n<sub>i</sub>, v)</b> — the def-path set — is the set of du-paths w.r.t. v that start at n<sub>i</sub>. <b>du(n<sub>i</sub>, n<sub>j</sub>, v)</b> — the def-pair set — is the set of du-paths w.r.t. v from n<sub>i</sub> to n<sub>j</sub>: all the simple ways a given def can reach a given use. So the def-path set du(n<sub>i</sub>, v) is the union (<a data-c="math-notation">∪</a>) of the def-pair sets du(n<sub>i</sub>, n<sub>j</sub>, v) over all uses n<sub>j</sub>.' },
    { t: 'widget', type: 'gr-dataflow', config: { program: 'avgpos', var: 'i', criterion: 'ADUPC', tests: [3], challenge: { steps: ['Keep variable i and ADUPC. Test t4 alone tours 6 of the 10 du-paths.', 'Hover the bold rows still marked “—” and read which route round the loop each one needs.', 'Tick at most two more tests (three in total) so that ADUPC reaches 10 / 10.'], goal: { var: 'i', criterion: 'ADUPC', maxTests: 3 } } }, caption: 'Our own program avgPositive(). The code on the left becomes the <a data-c="cfg-construction">control flow graph</a> on the right: each numbered node is a basic block of the code. Pick a variable to list its du-paths, grouped by def (def-path sets) and by (def, use) pair (def-pair sets).' },
    { t: 'p', html: 'For <code>i</code> defined at node 2 and used at node 6 (<code>i = i + 1</code>) there are two du-paths, [2,3,4,6] and [2,3,4,5,6]: one def-pair set with two members. Node 5 uses i but does not define it, so the second path stays def-clear.' },
    { t: 'callout', kind: 'aside', title: 'Why group by uses?', html: 'The book explains that grouping du-paths by <i>use</i> alone is not helpful, so there is no “use-path set”. The useful groups are by def (weak) and by def-use pair (the heart of data flow).' },
    { t: 'definition', term: 'du-tour', html: 'Test path p <b>du-tours</b> subpath d with respect to v when p tours d and the section of p that d maps onto is def-clear with respect to v. The book\'s data flow criteria allow <a data-c="tours-sidetrips-detours">sidetrips</a> where needed, as long as they are def-clear for v.' },
    { t: 'callout', kind: 'pitfall', html: 'Uses on a decision\'s out-edges count separately: a def reaching edge (3,4) and the same def reaching edge (3,7) are two different uses, with du-paths that end with those edges. (The book still names a du-path by its end nodes for simplicity.)' },
    { t: 'quiz', q: 'Why must du-paths be simple?', choices: ['To keep the number of du-paths finite and small', 'Because uses cannot repeat', 'Because loops never carry data', 'So they are always feasible'], answer: 0, why: 'With loops there would be infinitely many def-clear paths. Restricting to simple paths gives a finite set.', whyNot: ['', 'Uses can repeat: a du-path may contain other uses of v.', 'Loops carry data all the time (i = i + 1); simplicity is about keeping the set finite.', 'Simple paths can still be infeasible, like [5,6,10,3,4] in TestPat.'] },
    { t: 'exercise', prompt: 'Graph: edges (1,2), (2,3), (3,4), (4,2), (2,5). Variable v is defined at 1 and at 4, and used at 3 and at 5. List all du-paths for v and group them into def-pair sets.', hint: 'A du-path stops at its use and must not pass another def of v.', solution: 'From the def at 1: [1,2,3] (use 3) and [1,2,5] (use 5). From the def at 4: [4,2,3] and [4,2,5]. Four def-pair sets — du(1,3,v), du(1,5,v), du(4,3,v), du(4,5,v) — each with one du-path. [1,2,3,4,2,5] is not a du-path: it is not simple (2 repeats) and node 4 redefines v.' },
  ],
});

C({
  id: 'all-defs-coverage', title: 'All-Defs Coverage (ADC)', module: 'graphs-dataflow', kind: 'lesson',
  hook: 'Every definition must reach at least one of its uses.',
  aliases: ['ADC', 'all-defs'],
  prereqs: ['du-paths'],
  related: ['all-uses-coverage'],
  bookRef: '§2.2.2, Crit. 2.9, p. 48',
  takeaways: [
    '<b>ADC</b>: for each def-path set S = du(n, v), TR contains at least one path d in S.',
    'Each def must be shown to flow to <i>some</i> use. The weakest data flow criterion.',
    'Best-effort touring with def-clear sidetrips is assumed.',
  ],
  peek: [
    { t: 'p', html: '<b>All-Defs (ADC)</b>: for each def-path set du(n, v), tour at least one du-path. “Every def reaches at least one use.”' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'A value that is computed but never observed is a value nobody has checked. ADC demands that every computed value is at least once carried to a place that reads it.' },
    { t: 'definition', term: 'Criterion 2.9 — All-Defs Coverage (ADC)', html: 'For each def-path set S = du(n, v), TR contains at least one path d in S.' },
    { t: 'widget', type: 'gr-graph', config: { ...DD14, mode: 'coverage', criterion: 'ADC', criteria: ['ADC', 'AUC', 'ADUPC'], height: 260 }, caption: 'Book Fig. 2.14: one def of x (node 0), uses at 4 and 5. ADC needs a single test such as [0,1,3,4,6].' },
    { t: 'p', html: 'ADC is checked against the <a data-c="du-paths">def-path sets</a>: any one du-path per def will do, toured directly or with a def-clear sidetrip (<a data-c="best-effort-touring">best-effort touring</a>). It is the weakest of the three data flow criteria, and it does not even guarantee <a data-c="edge-coverage">edge coverage</a>: one test through Fig. 2.14 leaves half the branches untaken.' },
    { t: 'callout', kind: 'pitfall', html: 'The names mislead: All-<i>Defs</i> and All-<i>Uses</i> are not mirror images. ADC focuses on defs; AUC focuses on def-use <i>pairs</i>. You do not get AUC by replacing “def” with “use” in ADC.' },
    { t: 'quiz', q: 'Variable v has 3 defs, each reaching 4 uses. How many TRs does ADC have for v?', choices: ['3', '4', '12', 'At least 12'], answer: 0, why: 'One per def-path set, i.e. one per def. (AUC would have 12, one per pair.)', whyNot: ['', 'ADC counts defs, not uses.', '12 is the number of def-use pairs, which is what AUC counts.', '“At least 12” describes ADUPC, which counts every du-path of every pair.'] },
    { t: 'exercise', prompt: 'In the small loop from the du-paths lesson (edges (1,2), (2,3), (3,2), (2,4); x defined at 1 and 3, used at 3 and 4), find a single test path that satisfies All-Defs for x. Does it also satisfy All-Uses?', hint: 'Each def needs just one du-path; try going round the loop once.', solution: '[1,2,3,2,4] tours [1,2,3] (a du-path from the def at 1) and [3,2,4] (from the def at 3): All-Defs is met with one test. It does not satisfy All-Uses: the pairs (1 → 4) and (3 → 3) are not toured. Adding [1,2,4] and replacing the first test by [1,2,3,2,3,2,4] gives All-Uses.' },
  ],
});

C({
  id: 'all-uses-coverage', title: 'All-Uses Coverage (AUC)', module: 'graphs-dataflow', kind: 'lesson',
  hook: 'Every definition must reach every use it can reach — at least one way each.',
  aliases: ['AUC', 'all-uses'],
  prereqs: ['all-defs-coverage'],
  related: ['all-du-paths-coverage', 'edge-coverage'],
  bookRef: '§2.2.2, Crit. 2.10, p. 48',
  takeaways: [
    '<b>AUC</b>: for each def-pair set S = du(n<sub>i</sub>, n<sub>j</sub>, v), TR contains at least one path d in S.',
    'Tests each def–use pair once. Usually many more TRs than ADC.',
    'Under the book\'s assumptions (every decision uses a variable on each out-edge) AUC subsumes edge coverage.',
  ],
  peek: [
    { t: 'p', html: '<b>All-Uses (AUC)</b>: for each def-pair set du(n<sub>i</sub>, n<sub>j</sub>, v), tour at least one du-path. “Every def reaches every reachable use.” A better name would be All-Pairs.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'ADC asks each sender to deliver one parcel. AUC asks each sender to deliver to <i>every</i> reader that could possibly receive it. Different readers do different things with the value — each deserves a test. (Pairs come from the <a data-c="du-paths">def-pair sets</a>; compare <a data-c="edge-coverage">edge coverage</a>, which only asks for each branch.)' },
    { t: 'definition', term: 'Criterion 2.10 — All-Uses Coverage (AUC)', html: 'For each def-pair set S = du(n<sub>i</sub>, n<sub>j</sub>, v), TR contains at least one path d in S.' },
    { t: 'widget', type: 'gr-graph', config: { ...DD14, mode: 'coverage', criterion: 'AUC', criteria: ['ADC', 'AUC', 'ADUPC'], height: 260 }, caption: 'Fig. 2.14 again: two uses → two TRs, e.g. tests through 4 and through 5.' },
    { t: 'callout', kind: 'aside', title: 'In practice today', html: 'Coverage tools rarely report def-use pairs, but compilers compute them constantly: <i>reaching definitions</i> and def-use chains drive optimisations, and SSA form gives every def its own name. The same analysis powers warnings you already know: Java rejects a use with no def on some path (“variable might not have been initialized”), and linters flag a def that reaches no use (“value assigned but never used”) — the book\'s data flow assumptions 1 and 2, checked automatically.' },
    { t: 'callout', kind: 'book', html: 'The book notes the naming is traditional: “All-Pairs” would describe AUC better. Its footnote stresses that AUC is about pairs, not about uses on their own.' },
    { t: 'widget', type: 'gr-dataflow', config: { program: 'avgpos', var: 'count', criterion: 'AUC', tests: [0, 1] }, caption: 'Variable count. Which pair can no input ever cover? (Hint: after count = count + 1, can count be 0?)' },
    { t: 'p', html: 'The pair (def at 5, use on edge (7,8)) has the du-path [5,6,3,7,8] — but after node 5 count is positive, so the edge <code>count == 0</code> cannot be taken. That pair is an <a data-c="infeasible-test-requirements">infeasible requirement</a>: data flow analysis is syntactic, executions are semantic.' },
    { t: 'h', text: 'What AUC catches that EC misses' },
    { t: 'code', lang: 'java', numbers: true, src: 'int convert(boolean metric, boolean big, int x) {\n  int scale = 1;                 // 1: def scale\n  if (metric)                    // 2\n    scale = 1000;                // 3: def scale   BUG: should be 100\n  if (big)                       // 4\n    return x / scale;            // 5: use scale (integer division)\n  else\n    return x * scale;            // 6: use scale\n}', caption: 'Two defs of scale (1 and 3), two uses (5 and 6): four def-use pairs.' },
    { t: 'predict', q: '<b>Catch it.</b> Test set A = { (metric, big, x) = (true, true, 50), (false, false, 50) } takes every branch, so it satisfies edge coverage. Test set B satisfies All-Uses for scale. Which set finds the fault?', reveal: 'Only B. With A, (true, true, 50) computes 50 / 1000 = 0 — and the correct 50 / 100 is also 0 in integer division — while (false, false, 50) never touches the buggy def. Both pass. All-Uses needs every (def, use) pair of scale, including (def at 3, use at 6): metric true and big false. That test computes 50 × 1000 = 50000 instead of 5000 and fails. EC only asks for each branch on its own; AUC asks for each <i>def</i> to reach each <i>use</i>, which forces the one combination that exposes the wrong value.' },
    { t: 'quiz', q: 'Why does AUC subsume EC under the book\'s assumptions?', choices: ['Every out-edge of a decision carries a use, so some du-path must end with it', 'AUC requires all paths', 'Uses are nodes', 'It does not'], answer: 0, why: 'Assumption 3: each out-edge of a decision uses the decision variables. A du-path to each such edge-use must be toured, so every branch gets taken.', whyNot: ['', 'AUC asks for one du-path per (def, use) pair, not for all paths.', 'Uses can sit on nodes or on edges; that is not the reason.', 'It does, under the three data flow assumptions. Without assumption 3 it may not.'] },
    { t: 'exercise', prompt: 'For <code>convert()</code> above, list the four (def, use) pairs of <code>scale</code> and the values of (metric, big) that tour each one. Which pair exposes the bug?', hint: 'A pair needs a path from the def to the use with no other def of scale in between.', solution: '(def 1, use 5): metric false, big true. (def 1, use 6): false, false. (def 3, use 5): true, true. (def 3, use 6): true, false. All-Uses therefore needs all four combinations. Only (def 3, use 6) exposes the bug for a value like x = 50: 50 × 1000 = 50000 instead of 5000. (def 3, use 5) also uses the wrong scale, but integer division hides it for small x.' },
  ],
});

C({
  id: 'all-du-paths-coverage', title: 'All-du-Paths Coverage (ADUPC)', module: 'graphs-dataflow', kind: 'lesson',
  hook: 'Every definition must reach every use along every simple, def-clear route.',
  aliases: ['ADUPC', 'all-du-paths'],
  prereqs: ['all-uses-coverage'],
  related: ['prime-path-coverage', 'graph-subsumption'],
  bookRef: '§2.2.2, Crit. 2.11, pp. 48–50',
  takeaways: [
    '<b>ADUPC</b>: for each def-pair set S = du(n<sub>i</sub>, n<sub>j</sub>, v), TR contains every path d in S — i.e. every du-path.',
    'Only the quantifier changes from AUC: “at least one” becomes “every”. It pays off when a fault depends on the <i>route</i> a value took.',
    'Prime path coverage subsumes it (every du-path is simple), and primes are much easier to compute.',
  ],
  peek: [
    { t: 'p', html: '<b>All-du-Paths (ADUPC)</b>: tour every du-path of every def-pair set. AUC asks for one route per (def, use); ADUPC asks for all simple def-clear routes.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'The value may reach its reader by different routes, and the routes may matter: a value that passed through the “error-handling” branch might be read differently from one that came the normal way. ADUPC tests every <a data-c="simple-paths">simple</a> route, and <a data-c="prime-path-coverage">prime path coverage</a> in turn subsumes it.' },
    { t: 'definition', term: 'Criterion 2.11 — All-du-Paths Coverage (ADUPC)', html: 'For each def-pair set S = du(n<sub>i</sub>, n<sub>j</sub>, v), TR contains every path d in S.' },
    { t: 'widget', type: 'gr-graph', config: { ...DD14, mode: 'coverage', criterion: 'ADUPC', criteria: ['ADC', 'AUC', 'ADUPC'], height: 260 }, caption: 'Fig. 2.14: two routes to each of two uses → four du-paths; ADC needs 1 path, AUC 2, ADUPC 4.' },
    { t: 'table', head: ['criterion', 'Fig. 2.14 test requirements'], rows: [['All-Defs', '0-1-3-4'], ['All-Uses', '0-1-3-4, 0-1-3-5'], ['All-du-Paths', '0-1-3-4, 0-1-3-5, 0-2-3-4, 0-2-3-5']], caption: 'One possible choice for ADC and AUC; ADUPC has no choice.' },
    { t: 'widget', type: 'gr-dataflow', config: { program: 'avgpos', var: 'i', criterion: 'ADUPC', tests: [1, 2] }, caption: 'Switch between ADC, AUC and ADUPC with the same tests: the three counters show how the demands grow.' },
    { t: 'h', text: 'What ADUPC catches that AUC misses' },
    { t: 'code', lang: 'java', numbers: true, src: 'int ratio(int x, boolean a, boolean b) { // 1: defs x, a, b\n  int p, q;\n  if (a) p = 0;        // 2: use a, 3: def p\n  else   p = 1;        //       4: def p\n  if (b) q = 0;        // 5: use b, 6: def q\n  else   q = 1;        //       7: def q\n  return x / (p + q);  // 8: use x, p, q   BUG: divides by 0 when a and b are both true\n}', caption: 'The def of x at 1 reaches its use at 8 by four simple routes: through 3 or 4, then through 6 or 7.' },
    { t: 'predict', q: '<b>Catch it.</b> Test set A = { (a, b) = (true, false), (false, true) } satisfies All-Uses: every def of p, q, x, a and b reaches each of its uses at least once. Test set B satisfies All-du-Paths. Which set finds the fault?', reveal: 'Only B. A covers p = 0 and p = 1 and q = 0 and q = 1, each reaching node 8 — but never p = 0 <i>together with</i> q = 0. All-du-Paths demands every simple def-clear route for x from 1 to 8, including [1, 2, 3, 5, 6, 8]: a and b both true. That test divides by zero. The fault lives in a combination of routes, and only the criterion that asks for every route forces it.' },
    { t: 'callout', kind: 'key', title: 'What it costs', html: 'Each extra decision between a def and a use can double the number of du-paths: here x alone has 4 routes, and ten if-statements in a row would give 1024. On the book\'s TestPat example the widget lists 15 requirements for All-Defs (one per def) and 50 du-paths for All-du-Paths. In practice All-Uses is the usual compromise: it forces every def to meet every reader, and All-du-Paths is kept for the few flows where the route itself matters.' },
    { t: 'callout', kind: 'aside', title: 'Touring choices in the literature', html: 'Definitions in the literature differ on touring: some demand direct tours for All-du-Paths and allow sidetrips for the other two. The book recommends best-effort touring for all three, which keeps the subsumption relations intact even with infeasible requirements.' },
    { t: 'callout', kind: 'aside', title: 'Defs on edges', html: 'The development assumes defs on nodes (uses may sit on edges). With defs on edges a du-path from an edge to an edge might not be simple — it can share its first and last <i>edge</i> — so the definitions get messier. The book leaves that to the literature.' },
    { t: 'quiz', q: 'A def-pair set has 3 du-paths. How many TRs does it contribute to AUC and to ADUPC?', choices: ['1 and 3', '3 and 3', '1 and 1', '3 and 1'], answer: 0, why: 'AUC: at least one path of the set. ADUPC: every path.', whyNot: ['', 'AUC needs only one path of the set, not all three.', 'ADUPC needs every path of the set: 3, not 1.', 'Reversed: AUC is the weaker criterion.'] },
    { t: 'exercise', prompt: 'Graph: edges (1,2), (1,3), (2,4), (3,4); x is defined at 1 and used at 2 and at 4. List the du-paths and give minimal test sets for All-Uses and for All-du-Paths.', hint: 'Note that [1,2] is a prefix of [1,2,4].', solution: 'du-paths: [1,2] (use at 2), and [1,2,4], [1,3,4] (use at 4). All-Uses has 2 requirements and one test [1,2,4] tours both [1,2] and [1,2,4]. All-du-Paths has 3 requirements and needs two tests: [1,2,4] and [1,3,4].' },
  ],
});

C({
  id: 'graph-subsumption', title: 'Subsumption Among Graph Criteria', module: 'graphs-dataflow', kind: 'lesson',
  hook: 'One picture relates every graph criterion: which ones guarantee which others, and why some pairs are simply incomparable.',
  aliases: ['graph subsumption hierarchy', 'subsumption diagram', 'Figure 2.15'],
  prereqs: ['subsumption', 'prime-path-coverage', 'all-du-paths-coverage', 'best-effort-touring'],
  related: ['complete-path-coverage', 'round-trip-coverage', 'logic-subsumption'],
  bookRef: '§2.2.3, Fig. 2.15, pp. 50–51',
  takeaways: [
    'CPC → PPC; PPC → {ADUPC, EPC, CRTC}; ADUPC → AUC → ADC; AUC → EC; EPC → EC → NC; CRTC → SRTC (arrows = “subsumes”).',
    'Data flow results assume: every use is preceded by a def, every def reaches a use, and every decision uses the same (non-empty) variables on each out-edge.',
    'Structural results assume best-effort touring, so they survive infeasible requirements.',
  ],
  peek: [
    { t: 'p', html: 'Book Fig. 2.15: CPC ⇒ PPC ⇒ EPC ⇒ EC ⇒ NC; PPC ⇒ CRTC ⇒ SRTC; PPC ⇒ ADUPC ⇒ AUC ⇒ ADC, and AUC ⇒ EC. Everything else is incomparable (each pair has a counterexample).' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: '“A subsumes B” means: whatever test set satisfies A, it satisfies B too — on every graph. To show a <i>no</i>, one counterexample is enough: a graph and a test set that satisfies A but misses some B requirement.' },
    { t: 'widget', type: 'gr-subsumption', config: { a: 'AUC', b: 'EPC' }, caption: 'Pick any two criteria. For “yes” you get the chain of reasons; for “no”, the widget searches a small library of graphs and builds a real counterexample.' },
    { t: 'h', text: 'The arrows, explained' },
    { t: 'list', items: [
      '<b>EC ⇒ NC</b> because EC\'s TR is all paths of length <i>up to</i> 1 — nodes included. NC does not subsume EC (the if-without-else).',
      '<b>EPC ⇒ EC</b> likewise (“up to 2”).',
      '<b>PPC ⇒ EPC, CRTC</b>: every short simple path and every round trip lies inside a prime path.',
      '<b>PPC ⇒ ADUPC</b>: every du-path is simple, hence a subpath of some prime path. Computing prime paths is much easier than data flow analysis.',
      '<b>ADUPC ⇒ AUC ⇒ ADC</b>: “every path” covers “at least one per pair”, which covers “at least one per def” (every def reaches a use).',
      '<b>AUC ⇒ EC</b>: each branch edge carries uses, so reaching every use takes every branch.',
      '<b>CPC ⇒ PPC</b>: all paths include the prime ones.',
    ] },
    { t: 'callout', kind: 'book', title: 'The three data flow assumptions', html: '(1) no use occurs without an earlier def; (2) each def reaches at least one use; (3) every node with more than one outgoing edge has at least one variable used on each of those edges, and the same set of variables is used on all of them. Without (3), AUC need not take every branch.' },
    { t: 'callout', kind: 'aside', title: 'Two fine-print exceptions', html: 'The book itself notes that PPC ⇒ ADUPC is a slight overstatement: if a du-path can only be toured with a sidetrip, a PPC test may pick a sidetrip that is not def-clear. And strictly, a self-loop creates the edge pair [n, n, n], which is not simple, so a PPC test set can miss it (the widget\'s counterexample library leaves self-loops out for this reason). Both are corner cases; in practice treat the diagram as stated.' },
    { t: 'callout', kind: 'aside', title: 'Where the criteria come from', html: 'Covering graphs began with finite state machines for telecom systems in the 1970s: edge coverage (Huang, 1975), edge pairs or “switch cover” (Pimont and Rault, 1976), and McCabe\'s use of control flow graphs (1976). Data flow testing started with Osterweil and Fosdick (1974–76); Rapps and Weyuker named All-Defs and All-Uses in 1985, and Frankl and Weyuker refined them in 1988. Touring with sidetrips and detours is due to Ammann, Offutt and Huang. The book stresses that many of these ideas were discovered more than once.' },
    { t: 'callout', kind: 'pitfall', html: 'Subsumption is about <i>guarantees</i>, not fault detection. A test set for the stronger criterion need not contain the weaker set\'s tests, and need not find a fault that a particular weaker test set happens to find.' },
    { t: 'quiz', q: 'Which pairs are incomparable (neither subsumes the other)?', choices: ['ADUPC and EPC', 'AUC and EC', 'SRTC and NC', 'PPC and ADC'], answer: [0, 2], why: 'AUC ⇒ EC and PPC ⇒ ADUPC ⇒ AUC ⇒ ADC. ADUPC vs EPC and SRTC vs NC are on different branches; use the widget to see counterexamples.', whyNot: ['', 'AUC subsumes EC (assumption 3: every branch carries a use).', '', 'PPC ⇒ ADUPC ⇒ AUC ⇒ ADC, so PPC subsumes ADC.'] },
    { t: 'exercise', prompt: 'A test set T satisfies All-du-Paths on some graph G that meets the three data flow assumptions. Without looking at G, which of NC, EC, EPC, PPC, AUC and ADC must T also satisfy? Check your answer with the widget.', hint: 'Follow the arrows downward from ADUPC.', solution: 'AUC and ADC (down the data flow chain), and EC and NC (because AUC ⇒ EC ⇒ NC under assumption 3). Not EPC and not PPC: ADUPC says nothing about pairs of edges that carry no du-path, and PPC is above ADUPC, not below it.' },
  ],
});

// =====================================================================================================
// MODULE graphs-source-code
// =====================================================================================================
C({
  id: 'cfg-construction', title: 'Control Flow Graphs and Basic Blocks', module: 'graphs-source-code', kind: 'lesson',
  hook: 'Turn code into a graph: each basic block becomes a node, each possible jump an edge. Start with if and if-else.',
  aliases: ['CFG', 'control flow graph', 'basic block', 'decision node', 'junction node'],
  prereqs: ['graph-model', 'java-essentials'],
  related: ['cfg-loops', 'cfg-switch-exceptions', 'node-coverage', 'edge-coverage'],
  bookRef: '§2.3.1, Figs. 2.16–2.17, pp. 52–53',
  takeaways: [
    'A <b>basic block</b> is a maximal sequence of statements with one entry and one exit: if one runs, all run. Blocks are CFG nodes; branches are edges.',
    'A <b>decision node</b> has several out-edges; a <b>junction node</b> has several in-edges.',
    'On a CFG, node coverage = statement (block) coverage and edge coverage = branch coverage.',
  ],
  peek: [
    { t: 'p', html: 'A <b>control flow graph</b> has one node per <b>basic block</b> (a maximal run of statements that always execute together) and one edge per possible transfer of control. Decision nodes branch; junction nodes merge.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Straight-line code is boring for a graph: it always runs the same way. What matters is where execution <i>can go differently</i>. So we glue together statements that always run together (a <b>basic block</b>) and draw an arrow for every possible jump — a <a data-c="directed-graphs">directed graph</a> of the code.' },
    { t: 'widget', type: 'gr-code-to-cfg', config: { templates: ['if-else', 'if'] }, caption: 'Hover lines and nodes to see the mapping. Run both inputs.' },
    { t: 'definition', term: 'Basic block', html: 'A maximal sequence of program statements with the property that whenever one of them executes, all of them execute. A basic block has one entry point and one exit point.' },
    { t: 'definition', term: 'Control flow graph (CFG)', html: 'A graph whose nodes are basic blocks (sequences of statements) and whose edges are the possible branches between them. A node with more than one out-edge is a <b>decision node</b>; a node with more than one in-edge is a <b>junction node</b>.' },
    { t: 'p', html: 'In the if-else, the two statements of the then-part share node n1: a basic block. n0, testing <code>x &lt; y</code>, is a decision node; n3, where both branches meet, is a junction node. The if without else has only three nodes — and the empty “else” is still an edge, (n0, n2).' },
    { t: 'callout', kind: 'aside', title: 'In practice today', html: 'Coverage tools work on graphs like these: JaCoCo places probes on the edges of the bytecode\'s control flow, and gcov counts how often each basic block and branch runs. Safety standards then name the criterion. DO-178C, used for airborne software, asks for statement coverage at level C, decision (branch) coverage at level B, and <a data-c="mcdc">MC/DC</a> at level A, the most critical.' },
    { t: 'callout', kind: 'book', title: 'Names on code', html: 'Applied to a CFG, <a data-c="node-coverage">node coverage</a> is called <b>statement coverage</b> or <b>basic block coverage</b>, and <a data-c="edge-coverage">edge coverage</a> is called <b>branch coverage</b>. The criteria are the same; only the names change.' },
    { t: 'quiz', q: 'A method is 12 statements with no branches at all. How many nodes does its CFG have (using basic blocks)?', choices: ['1', '12', '2', '0'], answer: 0, why: 'All 12 always run together: one basic block, one node.', whyNot: ['', 'Statements that always run together form one basic block: one node, not twelve.', 'Without a branch there is no decision and no junction, so nothing to split.', 'Every CFG has at least one node, where tests start.'] },
    { t: 'exercise', prompt: 'Draw the CFG for: <code>a = 1; if (b) { c = 2; } d = 3; if (e) { f = 4; } else { g = 5; } h = 6;</code> How many test paths does it have?', solution: 'Nodes: [a=1, if b] → {c=2} → [d=3, if e] ← (also directly from the first node); [d=3, if e] → {f=4} or {g=5} → [h=6]. Two independent decisions: 2 × 2 = 4 test paths.' },
  ],
});

C({
  id: 'cfg-loops', title: 'Loops in Control Flow Graphs', module: 'graphs-source-code', kind: 'lesson',
  hook: 'while, for, do-while and break: each loop shape becomes a small, fixed graph template with a back edge to the test.',
  aliases: ['while loop CFG', 'for loop CFG', 'back edge', 'dummy node', 'loop template'],
  prereqs: ['cfg-construction'],
  related: ['prime-path-coverage', 'cfg-switch-exceptions'],
  bookRef: '§2.3.1, Figs. 2.18–2.19, pp. 52–54',
  takeaways: [
    'A while loop needs a separate test node (the book\'s “dummy node”) so the back edge does not re-run the initialisation.',
    'A for loop splits into initialise, test, body and increment nodes even though it is one line of code.',
    'Tools often use such templates and do not follow basic blocks strictly; that changes the counts, not the testing.',
  ],
  peek: [
    { t: 'p', html: 'Loop templates: <b>while</b> = init → test ⇄ body, test → after; the back edge returns to the <i>test</i> node, never to the init. <b>for</b> adds an increment node. <b>do-while</b> runs the body before the test. <b>break</b> is an extra exit edge.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'A loop is a decision that can send control backwards, creating a cycle in the graph (<a data-c="graph-paths-and-cycles">paths and cycles</a>). The trick is to draw the backward arrow to the right place: the condition test, not the code before the loop.' },
    { t: 'widget', type: 'gr-code-to-cfg', config: { templates: ['while', 'for', 'do-while', 'break'], template: 'while' }, caption: 'Run zero, one and two iterations and watch the path grow.' },
    { t: 'callout', kind: 'pitfall', title: 'The classic beginner mistake', html: 'Drawing the while loop\'s back edge from the body to n0 (<code>x = 0</code>) says the initialisation runs on every iteration — a different program. The back edge goes to n1, the test. n1 represents no statement of its own beyond the test; the book calls such helper nodes “dummy nodes”.' },
    { t: 'p', html: 'The for loop packs initialisation, test and increment into one line, but they happen at different times, so they become different nodes. Strictly, body and increment form one basic block; the book keeps them apart because templates are easier to plug together — commercial tools do the same and sometimes add extra nodes. Coverage percentages shift a little between such drawings; the tests needed do not.' },
    { t: 'compare', items: [
      { title: 'while / for', html: 'The test comes first: zero iterations is a real path. Prime paths demand it.' },
      { title: 'do-while', html: 'The body comes first: there is no zero-iteration path at all.' },
      { title: 'break', html: 'A second edge out of the loop, from inside the body to the statement after the loop.' },
    ] },
    { t: 'callout', kind: 'aside', html: 'Method calls such as <code>f(x, y)</code> are not expanded inside the CFG of the caller. Calls between methods are the subject of <a data-c="call-graphs">call graphs</a> and <a data-c="coupling-du-pairs">coupling</a>.' },
    { t: 'quiz', q: 'In the for-loop template (init n0, test n1, body n2, increment n3, after n4), which edge is the back edge?', choices: ['(n3, n1)', '(n3, n0)', '(n2, n1)', '(n1, n4)'], answer: 0, why: 'After the increment, control returns to the test.', whyNot: ['', 'A back edge to n0 would re-run the initialisation on every trip.', 'The body flows into the increment n3 first, not straight back to the test.', '(n1, n4) is the exit edge, taken when the test fails.'] },
    { t: 'exercise', prompt: 'Draw the CFG of <code>i = 0; while (i &lt; n) { if (a[i] == k) break; i++; } return i;</code> using nodes n0 (i = 0), n1 (the test), n2 (the if), n3 (i++) and n4 (return). Which edge is the back edge, which one is the break, and how many tests do you need for edge coverage?', hint: 'The break is a second way out of the loop.', solution: 'Edges: (n0,n1), (n1,n2), (n1,n4) loop exit, (n2,n4) the break, (n2,n3), and (n3,n1) the back edge. No single test takes both (n1,n4) and (n2,n4), since each run leaves the loop once, so EC needs <b>2</b> tests, e.g. an empty array ([n0,n1,n4]) and k found at index 1 ([n0,n1,n2,n3,n1,n2,n4]).' },
  ],
});

C({
  id: 'cfg-switch-exceptions', title: 'switch, break and try/catch in CFGs', module: 'graphs-source-code', kind: 'lesson',
  hook: 'Multi-way branches and exceptions are just more edges — and they are the edges tests forget most often.',
  aliases: ['switch CFG', 'case statement', 'fall through', 'exception edge', 'try catch CFG'],
  prereqs: ['cfg-construction', 'exceptions-and-control-flow'],
  related: ['edge-coverage', 'cfg-loops'],
  bookRef: '§2.3.1, Fig. 2.20, p. 54',
  takeaways: [
    'A switch can be drawn as one decision node with one out-edge per case (the book\'s choice) or as a chain of if-elses.',
    'A missing <code>break</code> is an edge from one case to the next — edge coverage forces a test through it.',
    'Statements that may throw get extra edges to their handlers; covering those edges means provoking the exceptions.',
  ],
  peek: [
    { t: 'p', html: '<b>switch</b>: one decision node, one out-edge per case and default, all joining after the switch. A case without <code>break</code> adds an edge to the next case. <b>try/catch</b>: every statement that may throw gets an edge to its catch block.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'A switch is just a decision with many ways out, and an exception is a jump the code does not show. Both add edges — and untested edges are where surprises live.' },
    { t: 'widget', type: 'gr-code-to-cfg', config: { templates: ['switch', 'switch-fallthrough', 'try'], template: 'switch' }, caption: 'Compare the switch with and without break, then the try/catch template.' },
    { t: 'p', html: 'The book draws the case structure with multi-way branching: node n0 reads c and has one out-edge per case label plus the default. An equivalent drawing is a cascade of if-else decisions; the number of edges (and of tests needed for EC) stays the same.' },
    { t: 'callout', kind: 'pitfall', html: 'Forgetting a <code>break</code> silently adds an edge. With c = \'N\' the program sets y = 25 and then falls into y = 50. Edge coverage on the <i>correct</i> graph cannot see it; edge coverage on the <i>real</i> code\'s graph forces a test that runs the fall-through edge — and a good expected result catches the wrong y.' },
    { t: 'p', html: 'Exceptions work the same way. <code>parseInt</code> may throw, so the node for line 2 has two out-edges; the division may throw <code>ArithmeticException</code>, giving another. A test set that never feeds bad input achieves node coverage of the try block but leaves the handler edges — and handlers — unexecuted.' },
    { t: 'quiz', q: 'A switch has 4 cases and a default, all with break. What is the minimum number of tests for edge coverage?', choices: ['5', '4', '1', '2'], answer: 0, why: 'One out-edge per case and the default: five, and each test takes exactly one of them.', whyNot: ['', '4 forgets the default branch.', 'One test takes exactly one case edge.', 'Two tests take at most two of the five edges.'] },
  ],
});

C({
  id: 'data-flow-source-code', title: 'Defs and Uses in Real Code', module: 'graphs-source-code', kind: 'lesson',
  hook: 'Which statements define a variable and which use it? Assignments, parameters, inputs, conditions, returns — and only global uses count.',
  aliases: ['local use', 'global use', 'def in code', 'use in code'],
  prereqs: ['defs-and-uses', 'cfg-construction'],
  related: ['testpat-dataflow', 'coupling-du-pairs'],
  bookRef: '§2.3.2, pp. 54–56',
  takeaways: [
    '<b>Defs</b>: left side of an assignment; actual parameter changed inside a call; formal parameter (implicit def at method entry); program input.',
    '<b>Uses</b>: right side of an assignment; condition (used on every out-edge); actual parameter; program output; returned value.',
    'Only <b>global</b> uses matter — a use whose value comes from a def in the same basic block is <b>local</b>. Of several defs of a variable in one block, only the last counts.',
  ],
  peek: [
    { t: 'p', html: 'In code, x is <b>defined</b> by assignment to x, input, being a formal parameter, or being changed through a call; x is <b>used</b> on a right-hand side, in a condition, as an argument, as output or return value. Uses fed by an earlier def in the same block are <b>local</b> and ignored.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Data flow analysis (the <a data-c="defs-and-uses">defs and uses</a> of the previous module) only cares about values that <i>travel between blocks</i>. If a block writes y and then reads y two lines later, nothing outside the block can influence that read — there is nothing to test about the flow.' },
    { t: 'table', head: ['x is defined when…', 'x is used when…'], rows: [['x is on the left of an assignment', 'x is on the right of an assignment'], ['x is an actual parameter whose value the call changes', 'x appears in a condition (a use on each out-edge)'], ['x is a formal parameter (defined at method entry)', 'x is an actual parameter of a call'], ['x is read as program input', 'x is program output, or returned / passed back by a method']] },
    { t: 'predict', q: 'In <code>count = count + 1</code>, is count defined, used, or both — and in which order?', reveal: 'Both, and the order matters: the right side is evaluated first, so count is <b>used</b> (its old value is read) and then <b>defined</b> (the new value is stored). That is why a def of count earlier in the program reaches this statement, and why this statement\'s own def reaches the next use.' },
    { t: 'code', lang: 'java', src: 'y = z;        // use of z: GLOBAL (z came from another block)\nx = y + 2;    // use of y: LOCAL (y was just defined in this block)', caption: 'Only the global use of z enters the data flow analysis.' },
    { t: 'definition', term: 'Local and global use', html: 'A use is <b>local</b> if no def from another basic block can reach it — the variable is always defined earlier in the same block. Otherwise it is <b>global</b>. Data flow analysis considers only global uses. If a variable has several defs in one block, only the last is relevant.' },
    { t: 'callout', kind: 'aside', title: 'Hard questions the book sets aside', html: 'Is a def of <code>a[i]</code> a def of the whole array? Of one element? What about one field of an object, or two names aliasing the same memory? What do source-level du-pairs mean after optimisation? Most tools take the simple view — a reference to any element is a reference to the whole array.' },
    { t: 'widget', type: 'gr-dataflow', config: { program: 'avgpos', var: 'sum', criterion: 'AUC', tests: [3] }, caption: 'Hover nodes to see each block\'s defs (d:) and uses (u:). Why is there no use of sum at node 2?' },
    { t: 'p', html: 'Node 1 is the method entry, where the parameter <code>a</code> is defined. Node 5 holds two statements; <code>count = count + 1</code> uses count, defined in an earlier block, so that use is global. Decision edges carry their condition\'s uses: <code>i</code> and <code>a</code> on both edges out of node 3.' },
    { t: 'quiz', q: 'In <code>t = a; a = b; b = t;</code> (one basic block), which uses are global?', choices: ['a and b', 't', 'a, b and t', 'none'], answer: 0, why: 't is used after being defined in the same block: local. a and b are read before any def in this block: global.', whyNot: ['', 't is defined in the block before it is used: a local use.', 't\'s use is local, so not all three.', 'a and b are read before any def in this block, so their values come from elsewhere: global.'] },
    { t: 'exercise', prompt: 'One basic block: <code>t = x + 1; x = t * 2; y = x + z;</code>. Which uses are global and which are local? Which defs leave the block?', hint: 'A use is local if the same block already defined the variable above it.', solution: 'Global uses: x in the first statement and z in the last — their values come from outside the block. Local uses: t in the second statement and x in the third, both defined earlier in the same block. Defs that leave the block: t, x (only its last def, x = t * 2) and y.' },
  ],
});

C({
  id: 'testpat-dataflow', title: 'Worked Example: Data Flow of a Pattern Matcher', module: 'graphs-source-code', kind: 'lesson',
  hook: 'A full data flow analysis of a 20-line string matcher: 50 du-paths, 11 tests, and one du-path no input can ever tour.',
  aliases: ['TestPat', 'pattern matching example', 'prefix optimization'],
  prereqs: ['data-flow-source-code', 'all-du-paths-coverage', 'cfg-loops'],
  related: ['best-effort-touring', 'infeasible-test-requirements'],
  bookRef: '§2.3.2, Fig. 2.21, Tables 2.1–2.5, pp. 56–60 (with Figs. 2.12–2.13, pp. 46–47)',
  takeaways: [
    'Workflow: draw the CFG with statements, redraw it with def/use sets, list du-paths per variable, then pick tests that du-tour them.',
    'A du-path that is a <b>prefix</b> of a longer du-path is toured by any test that tours the longer one — but only if the longer one is feasible.',
    'For this matcher, 11 tests tour every du-path but one; [5,6,10,3,4] for isPat is infeasible.',
  ],
  peek: [
    { t: 'p', html: 'The book\'s TestPat example (a pattern matcher with a while loop containing a for loop) has 50 du-paths over 9 variables. 11 tests tour all but one — [5,6,10,3,4] w.r.t. isPat, which no input can execute.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Doing data flow by hand on real code is tedious and error-prone — which is exactly why it is worth doing once, slowly, with a tool at your side. Here is a version of the book\'s pattern matcher: does <code>pattern</code> occur in <code>subject</code>, and where?' },
    { t: 'widget', type: 'gr-dataflow', config: { program: 'testpat', var: 'iSub', criterion: 'ADUPC', tests: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }, caption: 'All 11 tests (rebuilt from the book\'s Table 2.4) are ticked. Try each variable; type your own subject/pattern and run it.' },
    { t: 'h', text: 'Step 1 — the graph' },
    { t: 'p', html: 'Node 1 is the entry (defines the parameters subject and pattern); node 2 the initialisation block; node 3 the while test; 4 the first-character test; 5 starts a candidate match; 6 the for test; 7 the character comparison; 8 the mismatch block with <code>break</code>; 9 <code>iPat++</code>; 10 <code>iSub++</code>; 11 the return.' },
    { t: 'h', text: 'Step 2 — defs and uses' },
    { t: 'table', head: ['node', 'def', 'use'], rows: [['1', 'subject, pattern', ''], ['2', 'NOTFOUND, iSub, rtnIndex, isPat, subjectLen, patternLen', 'subject, pattern'], ['5', 'rtnIndex, isPat, iPat', 'iSub'], ['8', 'rtnIndex, isPat', 'NOTFOUND'], ['9', 'iPat', 'iPat'], ['10', 'iSub', 'iSub'], ['11', '', 'rtnIndex']], caption: 'Edge uses: (3,4),(3,11): iSub, patternLen, subjectLen, isPat; (4,5),(4,10): subject, iSub, pattern; (6,7),(6,10): iPat, patternLen; (7,8),(7,9): subject, iSub, iPat, pattern. NOTFOUND\'s use in node 2 is local.' },
    { t: 'p', html: 'Nodes 9 and 10 use their variable <i>before</i> defining it (<code>iPat++</code> means <code>iPat = iPat + 1</code>). So the def at 5 reaches the use at 9 along a def-clear path, and the def at 9 reaches the use at 9 again via [9, 6, 7, 9].' },
    { t: 'h', text: 'Step 3 — du-paths' },
    { t: 'p', html: 'Example: iSub defined at node 10. Its def-path set du(10, iSub) has 8 du-paths: [10,3,4], [10,3,4,5], [10,3,4,5,6,7,8], [10,3,4,5,6,7,9], [10,3,4,5,6,10], [10,3,4,5,6,7,8,10], [10,3,4,10], [10,3,11]. The pair (def at 2, use at 10) has three: [2,3,4,10], [2,3,4,5,6,10], [2,3,4,5,6,7,8,10]. Counting all variables gives 50 du-paths: NOTFOUND 1, rtnIndex 3, iSub 16, iPat 8, isPat 6, subject 5, pattern 5, subjectLen 2, patternLen 4.' },
    { t: 'callout', kind: 'key', title: 'The prefix optimisation', html: 'Any test that tours [2,3,4,5,6,7,8] also tours its prefix [2,3,4]. So you only need to pick tests for the longer one — the book marks such prefixes “Yes” in its table. Careful: if the longer du-path is infeasible, the prefix still needs its own test.' },
    { t: 'h', text: 'Step 4 — tests, and the infeasible one' },
    { t: 'p', html: 'With the 11 tests, every du-path is toured except [5,6,10,3,4] for isPat. Why? Node 5 sets isPat = true. Going straight from 6 to 10 means the for loop finished without a mismatch (node 8 never ran), so isPat is still true — and the while test then fails, taking (3, 11), never (3, 4). The du-path exists in the graph but no input can execute it.' },
    { t: 'predict', q: 'Run subject = "brown owl", pattern = "wl" in the widget. Before you do: will the path go through node 8?', reveal: 'Yes. "w" first matches at index 3 ("brown"), then "n" ≠ "l" — mismatch, node 8 runs and breaks out. The real match at index 7 comes later. The method returns 7.' },
    { t: 'exercise', prompt: 'Using the widget, find a minimal subset of the 11 tests that satisfies All-Defs for iSub only.', hint: 'iSub has two defs (nodes 2 and 10). Any test that goes round the while loop once tours a du-path from each.', solution: 'One test suffices, e.g. ("ab", "b"): path [1,2,3,4,10,3,4,5,6,10,3,11] tours [2,3,4] from the def at 2 and [10,3,4] from the def at 10.' },
  ],
});

// =====================================================================================================
// MODULE graphs-design
// =====================================================================================================
// our own small call graph (in the spirit of book Fig. 2.22)
const CALLG = {
  // every node is final: a 'test path' here is one chain of nested calls starting at main
  nodes: ['main', 'parse', 'eval', 'lookup', 'apply', 'report'].map((id) => ({ id, initial: id === 'main', final: true })),
  edges: E([['main', 'parse'], ['main', 'eval'], ['main', 'report'], ['eval', 'lookup'], ['eval', 'apply'], ['apply', 'eval'], ['apply', 'report']]),
};
// coupling between caller and callee (quadratic flavour, but our own numbers)
const COUPLE = {
  nodes: [
    { id: 'c1', label: 'caller: x = 2, y = 5', initial: true, defs: ['x', 'y'] },
    { id: 'c2', label: 'call f(x, y)', uses: ['x', 'y'] },
    { id: 'f1', label: 'entry f(int a, int b)', defs: ['a', 'b'], note: 'formal parameters are defined (implicitly) at method entry; binding x to a is part of the transfer, not a use' },
    { id: 'f2', label: 'if (a > b)', uses: ['a', 'b'] },
    { id: 'f3', label: 'r = a - b', defs: ['r'], uses: ['a', 'b'] },
    { id: 'f4', label: 'r = b - a', defs: ['r'], uses: ['a', 'b'] },
    { id: 'f5', label: 'return r', uses: ['r'] },
    { id: 'c3', label: 'caller: print(result)', uses: ['r'], final: true, note: 'the returned r arrives as result; the assignment is part of the transfer, the print is the first-use' },
  ],
  edges: E([['c1', 'c2'], ['c2', 'f1'], ['f1', 'f2'], ['f2', 'f3'], ['f2', 'f4'], ['f3', 'f5'], ['f4', 'f5'], ['f5', 'c3']]),
};
// the same caller/callee with ONLY the coupling defs and uses marked: x/a = x in the caller, bound to a in the callee
const COUPLE_ONLY = {
  nodes: [
    { id: 'c1', label: 'caller: x = 2, y = 5', initial: true, defs: ['x/a', 'y/b'] },
    { id: 'c2', label: 'call f(x, y)' },
    { id: 'f1', label: 'entry f(int a, int b)' },
    { id: 'f2', label: 'if (a > b)', uses: ['x/a', 'y/b'] },
    { id: 'f3', label: 'r = a - b', defs: ['r/result'] },
    { id: 'f4', label: 'r = b - a', defs: ['r/result'] },
    { id: 'f5', label: 'return r' },
    { id: 'c3', label: 'caller: print(result)', uses: ['r/result'], final: true },
  ],
  edges: COUPLE.edges,
};
// our own rebuild of the idea of the book's Fig. 2.27: last-defs {2, 3}, first-uses {11, 12}
const LASTFIRST = {
  nodes: [
    { id: '1', label: '1: size = 10', initial: true, defs: ['size'] },
    { id: '2', label: '2: size = 100', defs: ['size'] },
    { id: '3', label: '3: size = 50', defs: ['size'] },
    { id: '4', label: '4: grow(size)', uses: ['size'] },
    { id: '10', label: '10: entry grow(int s)', defs: ['s'] },
    { id: '11', label: '11: limit = s * 2', uses: ['s'] },
    { id: '12', label: '12: log(s)', uses: ['s'] },
    { id: '13', label: '13: buf = new int[s]', uses: ['s'], final: true },
  ],
  edges: E([['1', '2'], ['1', '3'], ['2', '4'], ['3', '4'], ['4', '10'], ['10', '11'], ['10', '12'], ['11', '13'], ['12', '13']]),
};

C({
  id: 'call-graphs', title: 'Call Graphs and Integration-Level Coverage', module: 'graphs-design', kind: 'lesson',
  hook: 'Nodes are methods, edges are calls. Node coverage calls every method; edge coverage executes every call site.',
  aliases: ['call graph', 'method coverage', 'call coverage', 'design graph'],
  prereqs: ['graph-model', 'edge-coverage'],
  related: ['coupling-du-pairs', 'inheritance-coverage', 'integration-testing'],
  bookRef: '§2.4.1, Fig. 2.22, p. 65',
  takeaways: [
    'A <b>call graph</b> has one node per unit (method) and one edge per call from one unit to another.',
    'Node coverage = every method is called at least once (<b>method coverage</b>); edge coverage = every call is executed at least once (<b>call coverage</b>).',
    'Structural coverage on design graphs is weak for integration testing — the data passed between units matters more.',
  ],
  peek: [
    { t: 'p', html: 'A <b>call graph</b>: nodes = methods (units), edges = calls. On it, node coverage is <b>method coverage</b> and edge coverage is <b>call coverage</b>. Mostly used in integration testing.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Unit tests check each part works alone. <a data-c="integration-testing">Integration tests</a> check the parts <i>talk to each other</i> properly. The natural map of who-talks-to-whom is the call graph.' },
    { t: 'widget', type: 'gr-graph', config: { ...CALLG, mode: 'coverage', criterion: 'EC', criteria: ['NC', 'EC', 'PPC'], height: 260 }, caption: 'A small interpreter\'s call graph (our own). Every node is final, so a test path is one chain of nested calls from main. How many chains does call coverage (EC) need? A real run of main makes several chains one after another.' },
    { t: 'predict', q: '<code>report</code> is called from two places: by main and by apply. How many times must report run for call coverage?', reveal: 'At least twice: once called from main and once called from apply. Method coverage is happy with one call to report; call coverage wants every <i>edge</i> into it, so each caller must make the call at least once.' },
    { t: 'p', html: 'Here <code>eval</code> and <code>apply</code> call each other (recursion), which shows up as a cycle. A test that evaluates a nested expression goes round that cycle; one that does not never tests the recursive call.' },
    { t: 'callout', kind: 'book', html: 'The book doubts that tests aimed only at these control connections are very effective at finding faults. The interesting faults live in the interfaces: what values cross the edges. That is why the chapter moves on to <a data-c="coupling-du-pairs">coupling data flow</a>.' },
    { t: 'h', text: 'Applying it to modules' },
    { t: 'p', html: 'A module or class is a collection of methods, and its call graph is often disconnected: a simple stack class has push, pop and isEmpty, and none of them calls another. Node and edge coverage then say almost nothing. What matters is the order in which a client calls them, which leads to <a data-c="sequencing-constraints">sequencing constraints</a> and, later, state machines.' },
    { t: 'callout', kind: 'aside', title: 'In practice today', html: 'IDEs compute call graphs on demand (“call hierarchy” views in IntelliJ IDEA and Eclipse), and coverage tools report method or function coverage — JaCoCo has a method counter, llvm-cov a function count. Static call graphs over-approximate polymorphic calls: every override that <i>could</i> receive a call gets an edge, even if no run ever takes it.' },
    { t: 'quiz', q: 'Method A calls B in two different places, and B calls C. How many edges does a typical call graph show, and what does edge coverage then demand?', choices: ['2 edges; A→B executed once and B→C once', '3 edges; each call site once', '1 edge', 'It depends on the inputs'], answer: 0, why: 'A call graph has one edge per (caller, callee) pair. If you want each call <i>site</i> tested, you need a finer graph (or count call sites separately).', whyNot: ['', 'A typical call graph merges call sites: one edge per (caller, callee) pair, not one per site.', 'B also calls C: there are two edges.', 'The call graph is built from the code, not from inputs.'] },
    { t: 'exercise', prompt: 'In the interpreter call graph above (all nodes final, each test path a chain of calls from main), what is the smallest number of chains that achieves call coverage (EC)? Give one such set.', hint: 'Count the edges leaving main first.', solution: '<b>4</b>. Every chain starts at main and leaves it by one edge, so main→parse, main→eval and main→report need three chains; and a chain that ends at lookup (a dead end) cannot also end with apply→report. One set: [main, parse], [main, report], [main, eval, apply, eval, lookup], [main, eval, apply, report].' },
  ],
});

C({
  id: 'inheritance-coverage', title: 'Inheritance, Polymorphism and Object Calls', module: 'graphs-design', kind: 'lesson',
  hook: 'An inheritance hierarchy is a graph too — but covering classes means nothing until objects of each type actually receive calls.',
  aliases: ['inheritance graph', 'OO call coverage', 'all object call', 'class hierarchy coverage'],
  prereqs: ['call-graphs', 'oo-essentials'],
  related: ['oo-testing-issues', 'yo-yo-graph'],
  bookRef: '§2.4.1, Figs. 2.23–2.24, pp. 66–67',
  takeaways: [
    'Inheritance hierarchies are graphs with classes as nodes; but classes are not executed — objects are.',
    'Node coverage of the hierarchy (one object per class) says nothing about execution. The book\'s extension: <b>OO call coverage</b> — call coverage on at least one object of each class (an “aggregation criterion”) — and <b>all object call</b> — call coverage for every object of every class.',
    'The real OO integration problems are dynamic binding and polymorphism; the book treats them in later chapters.',
  ],
  peek: [
    { t: 'p', html: 'For class hierarchies, coverage is defined over <i>objects</i>: <b>OO call coverage</b> = the call graph is call-covered on at least one object of each class; <b>all object call</b> = it is call-covered for every object that is created.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Testing <code>Animal.speak()</code> on a <code>Dog</code> tells you nothing about a <code>Cat</code>\'s <code>speak()</code> (see <a data-c="oo-essentials">overriding and dynamic binding</a>) — even though both are “an Animal”. In a class hierarchy, coverage must count the <i>kinds of objects</i> that actually run the code.' },
    { t: 'widget', type: 'gr-graph', config: { nodes: [{ id: 'Shape', initial: true }, { id: 'Circle', final: true }, { id: 'Polygon' }, { id: 'Square', final: true }, { id: 'Triangle', final: true }], edges: E([['Shape', 'Circle'], ['Shape', 'Polygon'], ['Polygon', 'Square'], ['Polygon', 'Triangle']]), mode: 'view', height: 220, highlight: [{ path: ['Shape', 'Polygon', 'Square'], label: 'objects created so far: Square' }] }, caption: 'An inheritance hierarchy (our own). Edges point from parent to child.' },
    { t: 'p', html: 'The obvious reading of node coverage here — create at least one object of each class — is weak: it says nothing about what runs. The book therefore combines the hierarchy with the call graph: for at least one object of each class, cover every call (<b>OO call coverage</b>); more strictly, do that for every object of each class (<b>all object call</b>).' },
    { t: 'callout', kind: 'pitfall', html: 'Inherited code still needs re-testing in the subclass context: a subclass may override a method the inherited code calls, so the “same” inherited method can behave differently. See <a data-c="oo-testing-issues">OO testing issues</a>.' },
    { t: 'quiz', q: 'A test suite only creates Square objects. Which hierarchy nodes have objects calling their (possibly inherited) methods?', choices: ['Square only — Shape and Polygon code ran, but only for a Square', 'All of Shape, Polygon and Square', 'None', 'All five'], answer: 0, why: 'Inherited methods of Shape and Polygon may have executed, but only on a Square object. OO call coverage needs objects of Circle, Triangle (and of Shape/Polygon if they are concrete).', whyNot: ['', 'Shape and Polygon code may have run, but only for a Square object; OO call coverage counts objects of each class.', 'The Square objects did receive calls.', 'No Circle or Triangle object was ever created.'] },
  ],
});

C({
  id: 'coupling-du-pairs', title: 'Coupling du-Pairs: Last-Defs and First-Uses', module: 'graphs-design', kind: 'lesson',
  hook: 'At a call, values flow out of the caller and into the callee. The coupling pairs connect the last def before the call with the first use after it.',
  aliases: ['coupling variable', 'last-def', 'first-use', 'parameter coupling', 'shared data coupling', 'external device coupling'],
  prereqs: ['call-graphs', 'du-paths'],
  related: ['design-graph-coverage', 'interprocedural-du-pairs', 'oo-coupling-dataflow'],
  bookRef: '§2.4.2, Figs. 2.25–2.27, pp. 67–69',
  takeaways: [
    'The <b>caller</b> calls the <b>callee</b>; the <b>interface</b> maps actual parameters to formal ones. Coupling can go through parameters, shared (global) data, external devices, or messages.',
    '<b>Last-def</b>: a def of v from which some def-clear path reaches a use in the other unit. <b>First-use</b>: a use of v reached by a def-clear and <b>use-clear</b> path from the entry (or from the call return).',
    'A <b>coupling du-path</b> goes from a last-def to a first-use. Only these pairs are tested — not every def-use pair across both units.',
  ],
  peek: [
    { t: 'p', html: 'Coupling data flow tests values crossing a call. <b>last-def</b>: the final def of v before it crosses (no redefinition on the way). <b>first-use</b>: the earliest use(s) in the other unit (path from entry is def-clear and use-clear). A coupling du-path joins a last-def to a first-use.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Inside one method, data flow follows parcels from sender to reader along <a data-c="du-paths">du-paths</a>. Across a call, the parcel has to cross a border. What matters at the border is the <i>last</i> value packed before crossing and the <i>first</i> place it is opened on the other side. Everything after that is the callee\'s own internal business.' },
    { t: 'list', items: [
      '<b>Parameter coupling</b> — values passed as arguments and returned values.',
      '<b>Shared data coupling</b> — two units access the same global or field.',
      '<b>External device coupling</b> — both use the same file, socket or device.',
      '<b>Message-passing interfaces</b> — e.g. distributed components.',
    ] },
    { t: 'widget', type: 'gr-graph', config: { ...COUPLE, mode: 'view', showDefUse: true, height: 330, highlight: [{ path: ['c1', 'c2', 'f1', 'f2'], label: 'x → a, y → b: last-def c1 → first-use f2' }, { path: ['f3', 'f5', 'c3'], label: 'r: last-def f3 → first-use c3' }, { path: ['f4', 'f5', 'c3'], label: 'r: last-def f4 → first-use c3' }] }, caption: 'Caller and callee in one picture. Coupling pairs are (last-def, first-use) only. Why is f1 not a first-use, and why is f3 not one either?' },
    { t: 'definition', term: 'Last-def', html: 'The set of nodes defining v from which there is a def-clear path, through the call site, to a use in the other unit.' },
    { t: 'definition', term: 'First-use', html: 'The set of nodes using v for which there is a path from the entry point (or from the call return point) that is def-clear <i>and use-clear</i> for v — the earliest uses on that side.' },
    { t: 'p', html: 'In the example, x and y are defined once in the caller (c1), so c1 is their last-def. At the call they are bound to the formal parameters a and b. That binding is <b>not</b> a use: it is part of the transfer, and the formal parameters are simply defined at the callee\'s entry f1 (as in <a data-c="data-flow-source-code">defs and uses in real code</a>). The first real reads of a and b are in <code>if (a &gt; b)</code> at f2, so f2 is the first-use. The later reads at f3 and f4 come after a use, so they are not first-uses — they are the callee\'s own business. In the other direction, r has two last-defs (f3 and f4) and one first-use, <code>print(result)</code> at c3. The assignment of the returned value to result is again part of the transfer, not a use.' },
    { t: 'callout', kind: 'pitfall', html: 'Only nodes that read the coupling variable on the other side count. A def in the caller that is overwritten before the call is not a last-def; a use in the callee that comes after another use of the same parameter is not a first-use; and receiving the value (binding a parameter, assigning a return value) is never the use.' },
    { t: 'h', text: 'Several defs, several uses' },
    { t: 'p', html: 'Our own example in the spirit of the book\'s Fig. 2.27. The caller defines size three times; the callee grow(int s) reads s in three places.' },
    { t: 'widget', type: 'gr-graph', config: { ...LASTFIRST, mode: 'view', showDefUse: true, height: 330, highlight: [{ path: ['2', '4', '10', '11'], label: 'last-def 2 → first-use 11' }, { path: ['2', '4', '10', '12'], label: 'last-def 2 → first-use 12' }, { path: ['3', '4', '10', '11'], label: 'last-def 3 → first-use 11' }, { path: ['3', '4', '10', '12'], label: 'last-def 3 → first-use 12' }] }, caption: 'Caller (1–4) and callee (10–13). Hover the nodes, then predict below before clicking the chips.' },
    { t: 'predict', q: 'Which defs of size are last-defs, and which uses of s are first-uses? Why is node 1 not a last-def, and why is node 13 not a first-use?', reveal: 'Last-defs = {2, 3}: the def at 1 is always overwritten by 2 or 3 before the call, so it never reaches the callee. First-uses = {11, 12}: from the entry 10 there is a def-clear and use-clear path to each. Every path to 13 passes 11 or 12, which already used s, so no use-clear path reaches 13. That gives 2 × 2 = 4 coupling du-pairs, shown as the chips.' },
    { t: 'quiz', q: 'A caller sets n = 5, then n = 7, then calls g(n). g\'s first statement is if (n > 0). Which are the last-def and first-use?', choices: ['n = 7 and if (n > 0)', 'n = 5 and if (n > 0)', 'Both defs and every use in g', 'n = 7 and the last use in g'], answer: 0, why: 'n = 5 never reaches g (n = 7 redefines it). The test in g is the first use.', whyNot: ['', 'n = 5 is overwritten by n = 7 before the call, so it never reaches g.', 'Coupling criteria pair only last-defs with first-uses, not every def with every use.', 'Only the first use on the callee side counts; later uses are the callee\'s own business.'] },
    { t: 'exercise', prompt: 'Caller: <code>t = 0;</code> (1) <code>if (c)</code> (2) <code>t = 5;</code> (3) <code>h(t);</code> (4). Callee: <code>void h(int u) {</code> (10) <code>if (u &gt; 3)</code> (11) <code>print(u);</code> (12) <code>else log(u);</code> (13) <code>save(u); }</code> (14). List the last-defs of t, the first-uses of u, and the coupling du-pairs.', hint: 'A first-use needs a path from the entry that is both def-clear and use-clear.', solution: 'Last-defs: {1, 3} — the def at 1 reaches the call when c is false. First-uses: {11} only: every path from the entry passes the decision at 11 before 12, 13 or 14, so those are not use-clear. Coupling du-pairs: (1 → 11) and (3 → 11). One test with c true and one with c false satisfy All-Coupling-Use.' },
  ],
});

C({
  id: 'design-graph-coverage', title: 'Coupling Criteria and a Worked Example', module: 'graphs-design', kind: 'lesson',
  hook: 'All-Coupling-Def, All-Coupling-Use and All-Coupling-du-Paths: the three data flow criteria, restricted to the values that cross unit boundaries.',
  aliases: ['All-Coupling-Def', 'All-Coupling-Use', 'All-Coupling-du-Paths', 'coupling coverage', 'quadratic example'],
  prereqs: ['coupling-du-pairs', 'all-du-paths-coverage'],
  related: ['interprocedural-du-pairs', 'integration-testing'],
  bookRef: '§2.4.2, Fig. 2.28, pp. 70–72',
  takeaways: [
    'Apply ADC, AUC and ADUPC to <b>coupling du-paths</b> only: All-Coupling-Def, All-Coupling-Use, All-Coupling-du-Paths.',
    'There are no transitive pairs: if A calls B and B calls C, values from A to C are only tested via A–B and B–C pairs.',
    'Most tools treat an array reference as a reference to the whole array, as with ordinary data flow.',
  ],
  peek: [
    { t: 'p', html: '<b>All-Coupling-Def</b>: every last-def reaches at least one first-use. <b>All-Coupling-Use</b>: every last-def reaches every first-use. <b>All-Coupling-du-Paths</b>: every simple coupling du-path is toured.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Nothing new to learn here, which is the point: the same three data flow criteria (<a data-c="all-defs-coverage">All-Defs</a>, <a data-c="all-uses-coverage">All-Uses</a>, <a data-c="all-du-paths-coverage">All-du-Paths</a>), applied only at the borders between units. That keeps the number of requirements small while aiming squarely at interface faults.' },
    { t: 'table', head: ['criterion', 'test requirement'], rows: [['All-Coupling-Def', 'for each last-def, at least one coupling du-path to a first-use'], ['All-Coupling-Use', 'for each (last-def, first-use) pair, at least one coupling du-path'], ['All-Coupling-du-Paths', 'every coupling du-path (simple, def-clear) for each pair']] },
    { t: 'h', text: 'The book\'s quadratic-root example (summarised)' },
    { t: 'p', html: 'The book integrates a <code>main</code> that reads three coefficients (or uses defaults), a <code>Root</code> method that computes the discriminant and both roots into shared fields, and output code that prints them. Coefficients cross the call as parameters; the roots cross back through shared variables; a boolean result is returned. Listing last-defs and first-uses on both sides gives 13 coupling du-pairs: 9 for the coefficients (three places in main can give each its last value, all first used in the same statement of the callee), 2 for the two roots and 2 for the returned result (two possible return points). That is far fewer than all def-use pairs of the two methods together.' },
    { t: 'steps', items: [
      { title: '1. Variables', html: 'List each coupling variable (formal/actual parameters, shared fields, return value).' },
      { title: '2. Last-defs', html: 'For each, find the last-defs before the call (or before the return, in the callee).' },
      { title: '3. First-uses', html: 'Find the first-uses on the other side (after entry in the callee, after return in the caller).' },
      { title: '4. Pairs and tests', html: 'Pair them up; for All-Coupling-Use pick one coupling du-path per pair; derive inputs that drive each path.' },
    ] },
    { t: 'widget', type: 'gr-graph', config: { ...COUPLE_ONLY, mode: 'coverage', criterion: 'AUC', criteria: ['ADC', 'AUC', 'ADUPC'], showDefUse: true, height: 330, try: 'build test paths until All-Coupling-Use (AUC here) is satisfied. How many tests does it take, and why?' }, caption: 'Our caller/callee graph with <i>only</i> the coupling defs and uses marked: x/a means “x in the caller, received as a in the callee”. On this graph ADC, AUC and ADUPC are exactly All-Coupling-Def, -Use and -du-Paths.' },
    { t: 'callout', kind: 'aside', title: 'Why no transitive pairs?', html: 'Following A → B → C directly would explode the analysis and A\'s values are tested at the A–B border anyway. The book keeps coupling local to each pair of directly connected units.' },
    { t: 'exercise', prompt: 'Write the coupling du-pairs for: <code>int m(int k) { if (k &gt; 10) k = 10; return k * 2; }</code> called from <code>v = read(); w = m(v); print(w);</code>', solution: 'Two coupling du-pairs. Caller → callee: v (last-def at <code>v = read()</code>) to k\'s first-use at <code>if (k &gt; 10)</code>. Callee → caller: the returned value (last-def: <code>return k * 2</code>) to w\'s first-use at <code>print(w)</code>; assigning the result to w is part of the transfer. Each pair has one last-def and one first-use, so <b>one test</b> (any v) satisfies All-Coupling-Use. The pairs (parameter k → return) and (k = 10 → return) are the callee\'s own internal du-pairs, unit-level data flow, not coupling pairs.' },
  ],
});

C({
  id: 'interprocedural-du-pairs', title: 'Beyond Coupling: Full Inter-procedural, OO and Distributed Flow', module: 'graphs-design', kind: 'lesson',
  hook: 'Coupling pairs are a deliberate compromise. Here is what they trade away, and how objects and distributed systems complicate the picture.',
  aliases: ['inter-procedural data flow', 'full inter-procedural', 'direct coupling', 'indirect coupling'],
  prereqs: ['coupling-du-pairs'],
  related: ['oo-coupling-dataflow', 'design-graph-coverage'],
  bookRef: '§2.4.2 (advanced topic), Figs. 2.29–2.31, pp. 72–73',
  takeaways: [
    '<b>Full inter-procedural</b> analysis pairs every def with every use across units; it is expensive. <b>Coupling</b> analysis takes only last-defs and first-uses.',
    '<b>Direct</b> OO du-pair: a coupling method F() calls A() (which defines a field) and then B() (which uses it) through the <i>same</i> object o. <b>Indirect</b>: F() reaches A() and B() only through intermediate calls (F→M→A, F→N→B) — much harder to analyse.',
    'Separately, dynamic binding means <code>o.m()</code> may run different method bodies depending on o\'s run-time type, so every possible receiver type adds pairs.',
    'In distributed systems units communicate by messages; the same ideas apply with send/receive as defs/uses.',
  ],
  peek: [
    { t: 'p', html: 'Full inter-procedural du-pairs: all defs to all uses across methods (costly). Coupling du-pairs: last-defs to first-uses only (the book\'s choice). In OO code, a coupling method F() calls A() (def of a field) and B() (use) through the same object: <b>direct</b> if F calls them itself, <b>indirect</b> if it reaches them through other methods.' },
  ],
  body: [
    { t: 'predict', q: 'Coupling analysis only tests values from their last def before a call to their first use after it. What kind of interface fault could slip through?', reveal: 'A wrong value that the first reader happens to handle fine, but that a later use in the callee gets wrong. In practice interface faults usually show at the first reader, and that is the bet coupling analysis makes in exchange for far fewer requirements.' },
    { t: 'compare', items: [
      { title: 'Full inter-procedural', html: 'Every def in the caller paired with every use in the callee it reaches (and back). Precise but costly; hard with recursion and aliasing.' },
      { title: 'Coupling (last-def / first-use)', html: 'Only the defs that actually cross the border and only the first readers on the other side. Cheap, focused on the interface.' },
    ] },
    { t: 'h', text: 'Objects: direct and indirect du-pairs' },
    { t: 'p', html: 'In object-oriented code the variables that matter are usually <b>fields</b> (state variables). One method defines a field, another method uses it — and neither calls the other. The method that calls both is the <b>coupling method</b>, here F().' },
    { t: 'html', html: `<svg viewBox="0 0 560 230" role="img" aria-label="Left, direct coupling: F calls o.A, which defines field x, then o.B, which uses x; the def in A and the use in B form a du-pair. Right, indirect coupling: F calls M and N; M calls A, which defines x; N calls B, which uses x." style="max-width:560px;width:100%;color:currentColor;font-family:var(--font-sans)">
  <defs><marker id="gr-cpl-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:currentColor"/></marker></defs>
  <text x="130" y="18" text-anchor="middle" font-size="14" font-weight="bold" style="fill:currentColor">direct</text>
  <text x="420" y="18" text-anchor="middle" font-size="14" font-weight="bold" style="fill:currentColor">indirect</text>
  <line x1="275" y1="10" x2="275" y2="220" style="stroke:var(--border)" stroke-width="1"/>
  <g font-size="13">
    <rect x="95" y="175" width="70" height="30" rx="8" style="fill:var(--surface-2);stroke:currentColor"/><text x="130" y="195" text-anchor="middle" style="fill:currentColor">F()</text>
    <rect x="20" y="50" width="90" height="44" rx="8" style="fill:var(--surface-2);stroke:currentColor"/><text x="65" y="69" text-anchor="middle" style="fill:currentColor">A()</text><text x="65" y="86" text-anchor="middle" font-size="12" style="fill:var(--ok)">def x</text>
    <rect x="150" y="50" width="90" height="44" rx="8" style="fill:var(--surface-2);stroke:currentColor"/><text x="195" y="69" text-anchor="middle" style="fill:currentColor">B()</text><text x="195" y="86" text-anchor="middle" font-size="12" style="fill:var(--bad)">use x</text>
    <line x1="115" y1="175" x2="72" y2="96" style="stroke:currentColor" stroke-width="1.5" marker-end="url(#gr-cpl-arr)"/><text x="58" y="145" font-size="12" style="fill:var(--muted)">1: o.A()</text>
    <line x1="145" y1="175" x2="188" y2="96" style="stroke:currentColor" stroke-width="1.5" marker-end="url(#gr-cpl-arr)"/><text x="172" y="145" font-size="12" style="fill:var(--muted)">2: o.B()</text>
    <path d="M110 62 L148 62" style="stroke:var(--accent);fill:none" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#gr-cpl-arr)"/><text x="130" y="44" text-anchor="middle" font-size="12" style="fill:var(--accent)">du-pair</text>
    <rect x="385" y="175" width="70" height="30" rx="8" style="fill:var(--surface-2);stroke:currentColor"/><text x="420" y="195" text-anchor="middle" style="fill:currentColor">F()</text>
    <rect x="310" y="112" width="60" height="28" rx="8" style="fill:var(--surface-2);stroke:currentColor"/><text x="340" y="131" text-anchor="middle" style="fill:currentColor">M()</text>
    <rect x="470" y="112" width="60" height="28" rx="8" style="fill:var(--surface-2);stroke:currentColor"/><text x="500" y="131" text-anchor="middle" style="fill:currentColor">N()</text>
    <rect x="295" y="40" width="90" height="44" rx="8" style="fill:var(--surface-2);stroke:currentColor"/><text x="340" y="59" text-anchor="middle" style="fill:currentColor">A()</text><text x="340" y="76" text-anchor="middle" font-size="12" style="fill:var(--ok)">def x</text>
    <rect x="455" y="40" width="90" height="44" rx="8" style="fill:var(--surface-2);stroke:currentColor"/><text x="500" y="59" text-anchor="middle" style="fill:currentColor">B()</text><text x="500" y="76" text-anchor="middle" font-size="12" style="fill:var(--bad)">use x</text>
    <line x1="405" y1="175" x2="352" y2="142" style="stroke:currentColor" stroke-width="1.5" marker-end="url(#gr-cpl-arr)"/>
    <line x1="435" y1="175" x2="488" y2="142" style="stroke:currentColor" stroke-width="1.5" marker-end="url(#gr-cpl-arr)"/>
    <line x1="340" y1="112" x2="340" y2="86" style="stroke:currentColor" stroke-width="1.5" marker-end="url(#gr-cpl-arr)"/>
    <line x1="500" y1="112" x2="500" y2="86" style="stroke:currentColor" stroke-width="1.5" marker-end="url(#gr-cpl-arr)"/>
    <path d="M385 52 L453 52" style="stroke:var(--accent);fill:none" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#gr-cpl-arr)"/><text x="420" y="34" text-anchor="middle" font-size="12" style="fill:var(--accent)">du-pair</text>
  </g>
</svg>` },
    { t: 'p', html: '<b>Direct</b> (left, the book\'s Fig. 2.30): F() calls <code>o.A()</code>, which defines field x, and then <code>o.B()</code>, which uses it. The def and use refer to the same memory only because both calls go through the same object o — the same <i>instance context</i>. <code>o1.A(); o2.B();</code> is <b>not</b> a du-pair: A() and B() then touch two different objects\' x. <b>Indirect</b> (right): F() calls M() and N(), which in turn call A() and B(). The pair still exists, but finding it means following F→M→A and F→N→B, possibly through many calls — much harder to analyse.' },
    { t: 'predict', q: 'F() runs <code>Account a = new Account(); Account b = new Account(); a.deposit(50); b.withdraw(20);</code>. deposit() defines the field balance and withdraw() uses it. Is (deposit\'s def, withdraw\'s use) an OO du-pair for this test?', reveal: 'No. The calls go through two different instance contexts, a and b, so withdraw() reads b\'s balance, which deposit() never touched. Change the last call to <code>a.withdraw(20)</code> and it becomes a direct OO du-pair, with F() as the coupling method.' },
    { t: 'p', html: 'A separate complication is <b>dynamic binding</b>: a call <code>o.m()</code> may run <code>A.m()</code> or an overriding <code>B.m()</code>, depending on o\'s actual type at run time, so each possible receiver type can bring its own defs and uses. The book develops these ideas — and how to test them — in its object-oriented chapter; see <a data-c="oo-coupling-dataflow">OO coupling data flow</a>.' },
    { t: 'callout', kind: 'aside', title: 'Web and distributed software', html: 'Components that run in different processes — a browser page and a server, two services — couple through messages. A send is a def of the message content, a receive a use; the same last-def/first-use idea carries over, though tools for it are rare.' },
    { t: 'quiz', q: 'What is the main reason the book prefers coupling du-pairs over full inter-procedural du-pairs?', choices: ['Fewer requirements, focused on interface faults', 'They find strictly more faults', 'They avoid infeasible paths entirely', 'Full analysis is impossible'], answer: 0, why: 'Full analysis is possible but expensive. Coupling analysis targets where integration faults occur with far fewer TRs.', whyNot: ['', 'Coupling pairs are a subset of all pairs; they cannot find strictly more faults in general.', 'Coupling du-paths can be infeasible too.', 'Full inter-procedural analysis is possible, only expensive.'] },
    { t: 'quiz', q: 'F() calls a helper M(), which calls o.A(); A() defines field x. Later F() itself calls o.B(), which uses x. What kind of OO du-pair is (A\'s def, B\'s use)?', choices: ['Indirect: F() reaches A() only through M()', 'Direct', 'Not a du-pair at all', 'A coupling du-pair between F() and M()'], answer: 0, why: 'The def is reached through an intermediate call (F→M→A), so the reference is indirect, and an analysis has to follow M() to find it.', whyNot: ['', 'Direct means F() calls both A() and B() itself.', 'Both calls go through the same object o, so the def can reach the use.', 'The def and the use are in A() and B(); nothing about x crosses the F–M interface as a parameter.'] },
  ],
});

// =====================================================================================================
// MODULE graphs-specs
// =====================================================================================================
const FILESEQ = {
  nodes: [
    { id: 'n1', label: 'n1: if (!isOpen)', initial: true },
    { id: 'n2', label: 'n2: open(f)', ops: ['open'] },
    { id: 'n3', label: 'n3: write(f, line)', ops: ['write'] },
    { id: 'n4', label: 'n4: if (more)' },
    { id: 'n5', label: 'n5: close(f)', ops: ['close'] },
    { id: 'n6', label: 'n6: write(f, total)', ops: ['write'], final: true },
  ],
  edges: E([['n1', 'n2'], ['n1', 'n3'], ['n2', 'n3'], ['n3', 'n4'], ['n4', 'n3'], ['n4', 'n5'], ['n5', 'n6']]),
  constraints: [
    { text: 'every write must be preceded by an open', from: 'START', to: 'write', avoid: 'open', kind: 'must' },
    { text: 'every close must be preceded by an open', from: 'START', to: 'close', avoid: 'open', kind: 'must' },
    { text: 'no open may follow an open without a close in between', from: 'open', to: 'open', avoid: 'close', kind: 'must' },
    { text: 'no write may follow a close without a new open', from: 'close', to: 'write', avoid: 'open', kind: 'must' },
    { text: 'no close may follow a close without a new open', from: 'close', to: 'close', avoid: 'open', kind: 'must' },
    { text: 'a write should come between open and close', from: 'open', to: 'close', avoid: 'write', kind: 'should' },
  ],
};

C({
  id: 'sequencing-constraints', title: 'Sequencing Constraints', module: 'graphs-specs', kind: 'lesson',
  hook: '“open before write, never write after close”: rules about the order of calls become paths to look for — statically on the code, or as tests.',
  aliases: ['sequencing constraint', 'abstract data type constraints', 'File ADT', 'call order rules'],
  prereqs: ['graph-model', 'cfg-construction'],
  related: ['fsm-testing', 'complementary-operations'],
  bookRef: '§2.5.1, Fig. 2.32, pp. 75–77',
  takeaways: [
    'A <b>sequencing constraint</b> is a rule on the order in which methods (or events) may happen, e.g. a queue\'s <code>dequeue</code> needs an earlier <code>enqueue</code>.',
    'They usually come from preconditions and from the ADT\'s contract. Specifications state them explicitly far too rarely.',
    '<b>Statically</b>: search the CFG for paths that break a constraint (they may be infeasible). <b>Dynamically</b>: write test requirements that try to break each constraint.',
  ],
  peek: [
    { t: 'p', html: 'A <b>sequencing constraint</b> restricts the order of calls (open → write → close). Check it by looking for CFG paths that violate it, then write tests that try to execute such a path — a found path may or may not be feasible.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Many classes are only usable in a certain rhythm: open, then read or write any number of times, then close. Code that breaks the rhythm usually does so on some rarely taken path. Constraints tell you which paths to hunt for.' },
    { t: 'p', html: 'Our own file-like ADT has four operations: <code>open(f)</code>, <code>close(f)</code>, <code>write(f, s)</code> and the implicit end of the program. Constraints in the spirit of the book\'s File ADT: an open before every write and before every close; no write after a close without a new open; no second open while the file is open; no double close; and a file that is opened <i>should</i> be written before it is closed (a “should” — not an error, maybe a smell). We add one of our own: every open should eventually be closed.' },
    { t: 'widget', type: 'gr-sequencing', config: { ...FILESEQ, height: 320 }, caption: 'Click each constraint: the widget searches for a path that breaks it.' },
    { t: 'p', html: 'Three violations appear. [n1, n3] writes without opening, and [n1, n3, n4, n5] closes without opening — but it only happens when <code>isOpen</code> was already true, so it may well be fine at run time. [n5, n6] writes after closing on every execution that gets that far: a real fault. Static analysis cannot tell these apart; that is where tests come in.' },
    { t: 'h', text: 'Turning constraints into tests' },
    { t: 'list', items: [
      'Cover every path from the start to every write such that the path does not go through an open.',
      'Cover every path from a close to a write (no open in between).',
      'Cover every path from a close to a close (no open in between).',
      'Cover every path from an open to a close that skips write.',
      'Cover every path from the start to a close that does not go through an open.',
      'Cover every path from an open to another open with no close in between.',
      'Our own extra: cover every path from an open to the end that does not go through a close.',
    ] },
    { t: 'p', html: 'Each requirement is a path the tester <i>tries</i> to execute. If it can be executed, the constraint is broken.' },
    { t: 'callout', kind: 'pitfall', html: 'An infeasible violating path is good news, but you only know it is infeasible after reasoning about the data (here: what does isOpen say?). Do not report every static path as a bug — and do not dismiss them either.' },
    { t: 'callout', kind: 'key', title: 'What sequencing constraints cannot say', html: 'They talk about order, not counts. “Dequeue only after enqueue” is satisfied by enqueue, dequeue, dequeue — yet the second dequeue empties an empty queue. Counting how many items are inside needs <i>state</i>, which is what <a data-c="fsm-testing">finite state machines</a> add.' },
    { t: 'quiz', q: 'A queue class requires “dequeue only after enqueue”. Which path in a client\'s CFG should a tester try to execute?', choices: ['A path from the start to a dequeue with no enqueue on it', 'A path with an enqueue and a dequeue', 'Every path through the client', 'A path with two enqueues'], answer: 0, why: 'The test requirement is the violating path. Executing it shows the constraint can be broken.', whyNot: ['', 'An enqueue followed by a dequeue obeys the constraint, so it cannot show a violation.', 'Every path is complete path coverage; the constraint tells you exactly which paths matter.', 'Two enqueues break no constraint.'] },
    { t: 'exercise', prompt: 'For the file client in the widget, write the dynamic test requirement for each constraint the widget marks as broken, and say for each whether you expect it to be feasible.', hint: 'The first two start with the edge n1 → n3, taken only when isOpen is true.', solution: 'Three test requirements: (1) execute [n1, n3] — write without open; feasible only when isOpen is already true, so probably not a fault. (2) execute [n1, n3, n4, n5] — close without open; the same isOpen question decides it. (3) execute [n5, n6] — write after close; every run that reaches n5 continues to n6, so this is feasible and a real fault.' },
  ],
});

C({
  id: 'fsm-testing', title: 'Testing Finite State Machines', module: 'graphs-specs', kind: 'lesson',
  hook: 'States are nodes, transitions are edges. Node coverage visits every state, edge coverage fires every transition, edge-pair coverage every pair of consecutive transitions.',
  aliases: ['FSM coverage', 'state coverage', 'transition coverage', 'transition-pair coverage', 'pre-state', 'post-state'],
  prereqs: ['finite-state-machines', 'edge-pair-coverage'],
  related: ['deriving-fsms', 'logic-in-fsms', 'regex-and-fsm-grammars'],
  bookRef: '§2.5.2, Fig. 2.33, pp. 77–79',
  takeaways: [
    'A <b>transition</b> goes from a <b>pre-state</b> to a <b>post-state</b>; it fires on a <b>trigger</b> event when its <b>guard</b> (precondition) holds.',
    '<b>State coverage</b> = NC; <b>transition coverage</b> = EC; <b>transition-pair</b> (two-trip) coverage = EPC. Sequences of transitions = SPC / PPC.',
    'Data flow criteria fit FSMs badly: values are often not explicit variables, and defs and uses happen on the same transition.',
  ],
  peek: [
    { t: 'p', html: 'For an FSM: <b>state coverage</b> (every state), <b>transition coverage</b> (every transition), <b>transition-pair coverage</b> (every pair of consecutive transitions). Transitions have a pre-state, a post-state, a trigger and an optional guard.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'An FSM describes <i>what can happen next</i>. Tests are walks through it. The usual faults: a transition that is missing, goes to the wrong state, fires when its guard is false — or a pair of transitions that interact badly (the second goes wrong only after the first).' },
    { t: 'widget', type: 'gr-fsm', config: {
      states: [{ id: 'Closed', initial: true, final: true, label: 'Door closed' }, { id: 'Open', label: 'Door open' }, { id: 'Moving', label: 'Moving' }],
      transitions: [
        { from: 'Closed', to: 'Open', event: 'openButton', guard: 'speed = 0' },
        { from: 'Open', to: 'Closed', event: 'closeButton' },
        { from: 'Open', to: 'Closed', event: 'timeout' },
        { from: 'Closed', to: 'Moving', event: 'call' },
        { from: 'Moving', to: 'Closed', event: 'arrive' },
        { from: 'Moving', to: 'Open', event: 'openButton', guard: 'speed = 0', blocked: 'speed > 0 while moving' },
      ],
    }, caption: 'An elevator door in our own simplified form (the book models the door with a guarded openButton too). While Moving, openButton is drawn but its guard speed = 0 is false, so it cannot fire. How many tests do you need for transition-pair coverage?' },
    { t: 'definition', term: 'Pre-state, post-state, trigger, guard', html: 'A transition goes from its <b>pre-state</b> to its <b>post-state</b>. It is caused by a <b>trigger</b> event and may only be taken when its <b>guard</b> — a precondition — is true. In the door FSM, go to Moving and look at <code>openButton</code>: the transition exists, but its guard <code>speed = 0</code> is false while the lift moves, so the button cannot fire. The values of variables just before and just after a transition are its <b>before-values</b> and <b>after-values</b>; expected results are written in terms of them.' },
    { t: 'table', head: ['FSM name', 'graph criterion', 'test requirements'], rows: [['state coverage', 'NC', 'every state'], ['transition coverage', 'EC', 'every transition'], ['transition-pair / two-trip coverage', 'EPC', 'every pair of adjacent transitions'], ['transition sequence coverage', 'SPC (or PPC)', 'given sequences, e.g. from use cases']] },
    { t: 'callout', kind: 'pitfall', title: 'Why not data flow on FSMs?', html: 'The book lists several reasons. States usually carry no defs or uses; the out-edges of a state need not use the same variables (which breaks the subsumption assumption that every branch uses its decision\'s variables); a triggering event\'s values are used at once, on the same transition; the criteria only make sense for variables in guards; and defs are often not modelled at all. So structural criteria are the usual choice. Our suggestion: test the guards themselves with <a data-c="logic-in-fsms">logic coverage</a>.' },
    { t: 'callout', kind: 'aside', title: 'In practice today', html: 'Model-based testing tools do this walk for you. GraphWalker, for example, takes a state model and generates walks until a chosen coverage goal — every vertex, every edge — is met. Property-based testing libraries such as Hypothesis (Python) and jqwik (Java) have stateful modes that fire random sequences of operations against a model and shrink any failing sequence to a short one.' },
    { t: 'callout', kind: 'aside', title: 'Nondeterminism', html: 'If two transitions leave the same state on the same event with overlapping guards, the FSM is nondeterministic: one input can lead to several states. Testing then needs the observed post-state as part of the expected result.' },
    { t: 'quiz', q: 'In the door FSM above, which test fires the pair (timeout, call)?', choices: ['openButton, timeout, call, arrive', 'call, arrive, openButton, timeout', 'openButton, closeButton, call', 'timeout, call'], answer: 0, why: 'timeout must be directly followed by call. The last option starts with timeout in Closed, where it is not enabled.', whyNot: ['', 'timeout is the last event of this test, so nothing follows it.', 'closeButton, not timeout, comes just before call.', 'timeout is not enabled in the initial state Closed, so the test cannot start with it.'] },
    { t: 'exercise', prompt: 'The door FSM has 5 transitions that can fire (openButton from Moving is blocked). List its transition pairs and give two tests, each starting in Closed, that cover all of them.', hint: 'Count the ways into each state times the ways out of it.', solution: 'Nine pairs: into Closed by closeButton, timeout or arrive (3 ways), then out by openButton or call (2 ways) = 6; openButton·closeButton and openButton·timeout through Open = 2; call·arrive through Moving = 1. Two tests: t1 = openButton, closeButton, openButton, timeout, call, arrive, call, arrive, openButton, closeButton, call, arrive; t2 = openButton, timeout, openButton.' },
  ],
});

C({
  id: 'deriving-fsms', title: 'Where Do FSMs Come From?', module: 'graphs-specs', kind: 'lesson',
  hook: 'Four ways to get an FSM out of software — combining CFGs, following the structure, modelling the state variables, or reading the specification — and why the last two win.',
  aliases: ['deriving FSM', 'state variables', 'Stutter', 'FSM from code'],
  prereqs: ['fsm-testing'],
  related: ['sequencing-constraints', 'program-state'],
  bookRef: '§2.5.2, Figs. 2.34–2.39, pp. 79–85',
  takeaways: [
    '<b>Combining CFGs</b> is not an FSM at all: nodes are code, not states. <b>Software structure</b> depends on the tester\'s insight and gets subjective.',
    '<b>Modelling state variables</b> is mechanical: state = one combination of variable values; most combinations may be impossible (unreachable).',
    '<b>Implicit or explicit specifications</b> (often the best): the states the requirements talk about.',
  ],
  peek: [
    { t: 'p', html: 'FSMs for testing come from: (1) combining CFGs (a poor choice), (2) the software structure, (3) modelling the state variables (mechanical, may give unreachable states), (4) the specification (usually the best).' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'An FSM is only as good as what its states mean. A state should be a <i>situation the user or the object can be in</i> — “file open”, “door moving” — not a line of code. (Refresher: <a data-c="finite-state-machines">finite state machines</a>; the variables that define a situation are the <a data-c="program-state">program state</a>.)' },
    { t: 'steps', items: [
      { title: '1. Combining CFGs', html: '<b>Combining control flow graphs.</b> Glue the CFGs of the methods together. The result has statements, not states; it is large, misses the class\'s state, and needs the code to exist.' },
      { title: '2. Software structure', html: '<b>Using the software structure.</b> A tester who knows the design draws the states by hand. Can be very good — and differs from tester to tester.' },
      { title: '3. State variables', html: '<b>Modelling state variables.</b> Pick the class\'s state variables, give each a few relevant values, and make every combination a state. Mechanical; many combinations turn out unreachable.' },
      { title: '4. Specifications', html: '<b>Using implicit or explicit specifications.</b> Read the states and transitions off the requirements or design. Independent of the code and usually the clearest.' },
    ] },
    { t: 'h', text: 'Example: the book\'s Stutter checker' },
    { t: 'p', html: 'The book uses a small program that finds repeated words (“the the”) across lines. Modelling its state variables — the current word (undefined or a word), the previous word (undefined, the same word, a different word) and whether the last character was a delimiter — gives 2 × 3 × 2 = 12 combinations. But only <b>6</b> of them can ever occur: once the first character is read, the current word is never undefined again, so the only state with an undefined current word is the initial one. The book\'s figure draws just those 6 states. Half of the mechanical states are impossible, and the state variables alone do not tell you which: only reasoning about the code does.' },
    { t: 'predict', q: 'A program creates its glued-together “FSM” by joining the CFGs of its methods: each call edge goes into the callee\'s graph, each return edge comes back out. Method <code>log()</code> is called from two places. From the return node of log(), where does control go next?', reveal: 'It depends on who called log() — and the glued graph cannot tell. Both return edges leave the same node, so the result is <b>nondeterministic</b> at every return site. A real FSM state should determine what can happen next; a CFG node inside a shared method does not. That is one more reason the book rejects combining CFGs.' },
    { t: 'h', text: 'Try it: a specification-based FSM' },
    { t: 'p', html: 'Read the requirement instead of the code: “report a word that repeats the previous word”. The reader is either <i>between words</i> or <i>in a word</i>; a delimiter ends a word, and the guard decides whether it repeats the previous one. Fire events to cover every transition pair.' },
    { t: 'widget', type: 'gr-fsm', config: {
      states: [{ id: 'Between', initial: true, final: true, label: 'between words' }, { id: 'InWord', label: 'in a word' }],
      transitions: [
        { from: 'Between', to: 'InWord', event: 'letter' },
        { from: 'Between', to: 'Between', event: 'delimiter' },
        { from: 'InWord', to: 'InWord', event: 'letter' },
        { from: 'InWord', to: 'Between', event: 'delimiter', guard: 'word = previous: report' },
        { from: 'InWord', to: 'Between', event: 'delimiter', guard: 'word ≠ previous' },
      ],
      height: 240,
    }, caption: 'Our own spec-based word checker: 2 states and 5 transitions, against 6 reachable states for the state-variable model. Which transition pairs need a word followed straight away by a second delimiter?' },
    { t: 'code', lang: 'text', src: 'state variables:  inWord ∈ {T, F},  sawWord ∈ {T, F},  lastWasSame ∈ {T, F}\nstates:           2 × 2 × 2 = 8 combinations\nunreachable:      lastWasSame = T while sawWord = F  (nothing to compare yet)', caption: 'Our own miniature of the state-variable method.' },
    { t: 'callout', kind: 'pitfall', html: 'Mechanically derived FSMs explode: k variables with v values each give v<sup>k</sup> states. Choose only the variables and values that affect behaviour, and expect to prune unreachable combinations.' },
    { t: 'quiz', q: 'Why is “combining CFGs” a poor way to get an FSM?', choices: ['Its nodes are statements, not states', 'It needs a specification', 'It always has too few nodes', 'It cannot have cycles'], answer: 0, why: 'The book points out the result is not an FSM in the usual sense; it also requires the source code.', whyNot: ['', 'Combining CFGs needs the code, not a specification.', 'It usually has far too <i>many</i> nodes: one per basic block of every method.', 'The CFGs of loops have cycles, so their combination can too.'] },
  ],
});

const ATM = {
  nodes: [
    { id: 'insert', label: 'insert card', initial: true },
    { id: 'pin', label: 'enter PIN' },
    { id: 'check', label: 'PIN ok?' },
    { id: 'keep', label: 'keep card (3 tries)', final: true },
    { id: 'amount', label: 'choose amount' },
    { id: 'funds', label: 'enough funds?' },
    { id: 'cash', label: 'dispense cash' },
    { id: 'eject', label: 'eject card', final: true },
  ],
  edges: [
    { from: 'insert', to: 'pin' }, { from: 'pin', to: 'check' }, { from: 'check', to: 'pin', label: 'wrong, retry' },
    { from: 'check', to: 'keep', label: 'wrong, limit reached' }, { from: 'check', to: 'amount', label: 'ok' },
    { from: 'amount', to: 'funds' }, { from: 'funds', to: 'cash', label: 'yes' }, { from: 'funds', to: 'amount', label: 'no, retry' },
    { from: 'funds', to: 'eject', label: 'no, cancel' }, { from: 'cash', to: 'eject' },
  ],
};

C({
  id: 'use-case-graphs', title: 'Use Cases and Activity Graphs', module: 'graphs-specs', kind: 'lesson',
  hook: 'A use case\'s steps and alternatives form a small activity graph. Its paths are scenarios — natural candidates for specified path coverage.',
  aliases: ['use case', 'activity graph', 'ATM example'],
  prereqs: ['specified-path-coverage', 'graph-model'],
  related: ['fsm-testing', 'testing-levels'],
  bookRef: '§2.6–2.6.1, Figs. 2.41–2.42, pp. 87–91',
  takeaways: [
    'A <b>use case</b> describes how an actor uses the system; the main flow and alternatives become an <b>activity graph</b> (action nodes, decision nodes).',
    'Paths through the activity graph are <b>scenarios</b>; testing a chosen set of scenarios is <b>specified path coverage</b>.',
    'Activity graphs are usually small and loop-poor, so node, edge or even complete path coverage is often practical; they suit system and acceptance testing.',
  ],
  peek: [
    { t: 'p', html: 'A use case → an <b>activity graph</b>: action nodes for steps, decision nodes for alternatives. Each path is a <b>scenario</b>; choosing scenarios to test is specified path coverage. Good for system/acceptance tests.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Use cases are written for customers, not testers: “The customer inserts the card, enters the PIN…” But the alternatives (“if the PIN is wrong…”) make them graphs. Draw the graph and the test scenarios fall out.' },
    { t: 'p', html: 'The book\'s example is an ATM withdrawal. Our own version: insert card, enter PIN, up to three tries, choose an amount, check funds, dispense cash or retry or cancel, eject card.' },
    { t: 'widget', type: 'gr-graph', config: { ...ATM, mode: 'coverage', criterion: 'SPC', criteria: ['NC', 'EC', 'SPC', 'PPC'], specified: [
      { label: 'happy path', path: ['insert', 'pin', 'check', 'amount', 'funds', 'cash', 'eject'] },
      { label: 'card kept', path: ['insert', 'pin', 'check', 'pin', 'check', 'pin', 'check', 'keep'] },
      { label: 'poor, cancels', path: ['insert', 'pin', 'check', 'amount', 'funds', 'eject'] },
    ], height: 320 }, caption: 'Three scenarios as specified paths. Do they also give edge coverage? Switch criteria to check.' },
    { t: 'p', html: 'The three scenarios miss the edge <code>no, retry</code> — a customer who tries a smaller amount. Edge coverage would demand it. Scenarios chosen by intuition tend to be the stories people tell; criteria remind us of the stories they forget. Note also that the graph cannot count PIN tries: nothing stops a path from taking “wrong, limit reached” after one try. Bounding that loop to three trips is exactly what <a data-c="path-expressions">path expressions</a> with bounded loops can express.' },
    { t: 'list', items: [
      'The actor/use-case diagram itself (which actor uses which use case) supports little more than “try each use case once”: node coverage.',
      'Activity graphs rarely contain decisions with several clauses, so <a data-c="predicate-coverage">logic coverage</a> seldom adds much.',
      'They have no obvious defs and uses of variables, so data flow criteria do not apply.',
    ] },
    { t: 'callout', kind: 'book', html: 'The book keeps activity graphs simple: just actions and decisions, and recommends node or edge coverage, or SPC with scenarios chosen from the domain. Use cases often produce a single main path with a few branches, so even <a data-c="complete-path-coverage">complete path coverage</a> can be within reach when loops are bounded.' },
        { t: 'quiz', q: 'The three ATM scenarios miss edge coverage. Which one scenario should be added to reach it?', choices: ['Choose an amount, too little money, choose a smaller amount, get cash', 'One wrong PIN, then the right PIN, get cash', 'A second happy path with a different amount', 'Card kept after three wrong PINs'], answer: 0, why: 'The only untaken edge is “no, retry” from the funds check back to choosing an amount; this scenario takes it (and remains a test path ending at eject).', whyNot: ['', 'Its edges (check → pin, check → amount, …) are already taken by the existing scenarios.', 'A different amount takes exactly the same edges as the happy path.', 'That scenario is already in the set.'] },
    { t: 'exercise', prompt: 'Write the added scenario as a node sequence, and check in the widget that the four scenarios now satisfy EC. Do they also satisfy PPC?', hint: 'Retry means going from funds back to amount once.', solution: '[insert, pin, check, amount, funds, amount, funds, cash, eject]. With it, every edge is taken: EC is satisfied. Almost: 6 of the 7 prime paths are toured. The missing one is [insert, pin, check, keep] — keeping the card after a single wrong PIN. The graph allows it, but with a limit of three tries no real run can do it, so under <a data-c="best-effort-touring">best-effort touring</a> the card-kept scenario, which tours it with a sidetrip round the PIN loop, is enough.' },
  ],
});

// =====================================================================================================
// MODULE graphs-algebra
// =====================================================================================================
const PE246 = {
  nodes: ['n0', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6'].map((id, i) => ({ id, initial: i === 0, final: i === 6 })),
  edges: [['n0', 'n1', 'a'], ['n1', 'n2', 'b'], ['n1', 'n2', 'c'], ['n2', 'n3', 'd'], ['n3', 'n3', 'e'], ['n3', 'n4', 'f'], ['n4', 'n2', 'g'], ['n4', 'n5', 'h'], ['n5', 'n6', 'i']].map(([from, to, label]) => ({ from, to, label })),
};
const PE255 = {
  nodes: ['n0', 'n1', 'n2', 'n3'].map((id, i) => ({ id, initial: i === 0, final: i === 3 })),
  edges: [['n0', 'n1', 'a'], ['n1', 'n2', 'b'], ['n1', 'n2', 'c'], ['n2', 'n1', 'd'], ['n2', 'n3', 'e']].map(([from, to, label]) => ({ from, to, label })),
  bounds: { d: [0, 2] },
};
const DD43 = {
  nodes: ['n0', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8'].map((id, i) => ({ id, initial: i === 0, final: i === 8 })),
  edges: [['n0', 'n1', 'a'], ['n1', 'n2', 'b'], ['n1', 'n3', 'c'], ['n2', 'n4', 'd'], ['n3', 'n4', 'e'], ['n4', 'n5', 'f'], ['n4', 'n6', 'g'], ['n5', 'n7', 'h'], ['n6', 'n7', 'i'], ['n7', 'n8', 'j']].map(([from, to, label]) => ({ from, to, label })),
};

C({
  id: 'path-expressions', title: 'Path Products, Sums and Expressions', module: 'graphs-algebra', kind: 'lesson',
  hook: 'Label each edge with a letter and a path becomes a word. Products are sequences, sums are choices, stars are loops: a graph becomes an algebraic expression.',
  aliases: ['path expression', 'path product', 'path sum', 'λ', 'null path', 'graph algebra', 'regular expression of a graph'],
  prereqs: ['graph-model', 'regular-expressions'],
  related: ['path-expression-reduction', 'counting-paths'],
  bookRef: '§2.7, Figs. 2.43–2.45, pp. 91–94',
  takeaways: [
    '<b>Path product</b> = concatenation (follow one edge, then the next); <b>path sum</b> = choice between paths (A + B); <b>loops</b> = A* (zero or more), A<sup>n</sup> (exactly n).',
    '<b>λ</b> is the empty path (multiplicative identity, A·λ = A); <b>∅</b> is the empty set of paths (A + ∅ = A, A·∅ = ∅).',
    'Products are associative but <i>not</i> commutative; sums are associative and commutative; products distribute over sums.',
  ],
  peek: [
    { t: 'p', html: 'A <b>path expression</b> writes all paths of a graph with edge labels: ab = a then b; a + b = a or b; a* = a repeated any number of times. λ = empty path, ∅ = no path. ab ≠ ba, but a + b = b + a and a(b + c) = ab + ac.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'If edges are letters, a path is a word and a set of paths is a language — a <a data-c="regular-expressions">regular expression</a>. That lets us compute with paths: count them, find the longest, or check that operations pair up correctly.' },
    { t: 'widget', type: 'gr-graph', config: { nodes: DD43.nodes, edges: DD43.edges, mode: 'path', height: 240 }, caption: 'The double diamond with labelled edges (book Fig. 2.43a style). Its four paths: abdfhj, abdgij, acefhj, acegij.' },
    { t: 'p', html: 'Written as one expression: <b>a(bd + ce)(fh + gi)j</b>. Multiply out with the distributive law and you get the four words above. Factored, the expression is shorter and shows the structure: two independent choices.' },
    { t: 'table', head: ['law', 'example'], rows: [['product: associative, not commutative', '(ab)c = a(bc), ab ≠ ba'], ['sum: associative, commutative', 'a + b = b + a'], ['distributive', 'a(b + c) = ab + ac, (a + b)c = ac + bc'], ['absorption', 'a + a = a'], ['λ (empty path)', 'aλ = λa = a, λ + λ = λ, λ* = λ'], ['∅ (no path)', 'a + ∅ = a, a∅ = ∅a = ∅'], ['loops', 'a* = λ + a + aa + …, a<sup>3</sup> = aaa, a<sup>0</sup> = λ']] },
    { t: 'h', text: 'Loop notation' },
    { t: 'table', head: ['notation', 'meaning', 'typical code'], rows: [
      ['A*', 'zero or more times: λ + A + AA + …', 'while loop'],
      ['A<sup>+</sup>', 'at least once: A + AA + … (so AA* = A<sup>+</sup>)', 'do-while, repeat-until'],
      ['A<sup>n</sup>', 'exactly n times', 'a loop that always runs n times'],
      ['A<sup>0..n</sup>', 'between 0 and n times: A<sup>0</sup> + A<sup>1</sup> + … + A<sup>n</sup> (the book underlines the n)', 'for loop with an upper bound'],
      ['A<sup>m..n</sup>', 'at least m, at most n times: A<sup>m</sup> + … + A<sup>n</sup> (the book writes A<sup>m–n</sup>)', 'retry 1 to 3 times'],
    ], caption: 'The widgets in this module write bounded loops as ^0..2.' },
    { t: 'table', head: ['exponent law', 'why'], rows: [
      ['A<sup>0..n</sup> + A<sup>0..m</sup> = A<sup>0..max(n, m)</sup>', 'the shorter range is inside the longer one (absorption)'],
      ['A<sup>n</sup>A<sup>m</sup> = A<sup>n+m</sup>', 'n trips followed by m trips'],
      ['A<sup>0..n</sup>A* = A*A<sup>0..n</sup> = A*', 'a bounded number of extra trips is still “any number”'],
      ['A<sup>0..n</sup>A<sup>+</sup> = A<sup>+</sup>A<sup>0..n</sup> = A<sup>+</sup>', 'still at least one trip'],
      ['A*A<sup>+</sup> = A<sup>+</sup>A* = A<sup>+</sup>', 'any number, then at least one: at least one'],
    ], caption: 'From the book\'s §2.7; max(n, m) is the larger of n and m (<a data-c="math-notation">notation</a>).' },
    { t: 'compare', items: [
      { title: '∅ blocks a path', html: 'Edge a leads from n0 to a node n1 with no way on to the end, while b then c reaches it. All paths from n0 to the end: bc + a∅ = bc + ∅ = bc. The dead end contributes nothing.' },
      { title: 'λ is a skip', html: 'Edge A goes from n0 to n1 and so does an empty “skip” edge; then B leads on. The expression is (A + λ)B = AB + B. A + λ means “optionally A” and <i>cannot</i> be simplified further.' },
    ] },
    { t: 'callout', kind: 'pitfall', html: 'Do not confuse λ and ∅. λ is a real path that goes nowhere (a skip, an empty else-branch); ∅ means “there is no path at all”, e.g. after removing an edge that cannot be executed.' },
    { t: 'quiz', q: 'Simplify A<sup>2</sup>A<sup>3</sup> + A*.', choices: ['A*', 'A<sup>5</sup>', 'A<sup>6</sup> + A*', 'A<sup>+</sup>'], answer: 0, why: 'A<sup>2</sup>A<sup>3</sup> = A<sup>5</sup>, and five trips is one of the paths A* already describes, so the sum absorbs it: A<sup>5</sup> + A* = A*.', whyNot: ['', 'That is only the first term. The sum still allows any number of trips, including 0 — the A* term is not lost.', 'Exponents add in a product (2 + 3 = 5); they do not multiply.', 'A<sup>+</sup> excludes zero trips, but A* includes the empty path λ.'] },
    { t: 'quiz', q: 'Which expression equals ab + ac?', choices: ['a(b + c)', '(b + c)a', 'ba + ca', 'abc'], answer: 0, why: 'Distributive law. (b + c)a = ba + ca — different words, since products do not commute.', whyNot: ['', '(b + c)a = ba + ca: products do not commute.', 'ba + ca reverses each word.', 'abc is a single path that takes all three edges in a row.'] },
    { t: 'exercise', prompt: 'Write the path expression for: <code>if (p) { A } else { B }; while (q) { C }</code>, with edges labelled a (to A), b (to B), c (loop body), d (exit).', solution: 'Something like (a + b)(c)*d — one of two branches, then the loop body any number of times, then the exit. With more detailed edge labels the shape is the same: a sum, then a star, then a product.' },
  ],
});

C({
  id: 'path-expression-reduction', title: 'Reducing a Graph to a Path Expression', module: 'graphs-algebra', kind: 'lesson',
  hook: 'Combine sequential edges, merge parallel ones, turn self-loops into stars, remove nodes one by one — until a single edge is left with the whole graph\'s expression on it.',
  aliases: ['graph reduction', 'node elimination', 'reduction algorithm'],
  prereqs: ['path-expressions'],
  related: ['counting-paths', 'path-expression-tests'],
  bookRef: '§2.7.1, Figs. 2.46–2.54, pp. 94–96',
  takeaways: [
    'Step 1: combine sequential edges into one edge with a product label.',
    'Step 2: combine parallel edges (same source and target) with a sum; Step 3: turn a self-loop into a star on the edges leaving the node.',
    'Step 4: remove a node by connecting each in-edge to each out-edge with the product label. Repeat until one edge from the initial to the final node remains.',
  ],
  peek: [
    { t: 'p', html: 'Reduction: (1) merge chains: a then b becomes ab; (2) merge parallel edges: a, b becomes a + b; (3) self-loop e at a node becomes e* on each out-edge; (4) delete a node, connecting in-edges to out-edges with products. Stop when one edge remains.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Shrink the graph without losing a single path. Each rule replaces part of the graph by an edge whose label still says exactly which ways you could go through that part.' },
    { t: 'widget', type: 'gr-path-expression', config: { ...PE246, height: 260 }, caption: 'The book\'s Fig. 2.46. Step through the reduction. Which rule fires first?' },
    { t: 'steps', title: 'What happens in the widget', items: [
      { title: 'Sequential edges', html: 'Node n5 has one way in (h) and one way out (i): remove it, giving one edge <b>hi</b>.' },
      { title: 'Parallel edges', html: 'b and c both go from n1 to n2: one edge <b>b + c</b>.' },
      { title: 'Self-loop', html: 'e loops on n3, so every way out of n3 now starts with e*: the edge f becomes <b>e*f</b>.' },
      { title: 'More chains', html: 'n1 and n3 now each have one way in and one way out: <b>a(b + c)</b> from n0 to n2, and <b>de*f</b> from n2 to n4.' },
      { title: 'Remove a node', html: 'Removing n2 joins each in-edge (g and a(b + c)) with its out-edge de*f: a self-loop <b>gde*f</b> on n4 and an edge <b>a(b + c)de*f</b> from n0.' },
      { title: 'Last loop and chain', html: 'The loop on n4 becomes a star, and the final chain gives <b>a(b + c)de*f(gde*f)*hi</b>.' },
    ] },
    { t: 'callout', kind: 'book', html: 'This is the same expression the book arrives at. Expanding the sum shows the two families of paths: abde*f(gde*f)*hi + acde*f(gde*f)*hi.' },
    { t: 'callout', kind: 'pitfall', html: 'The order in which you remove nodes changes the <i>look</i> of the expression, not the set of paths it describes. Two correct answers may need algebra to see that they are equal.' },
    { t: 'callout', kind: 'aside', title: 'Several start or end nodes', html: 'If a graph has more than one initial or final node, add a virtual start node with λ-edges to each initial node (and a virtual end node). λ disappears in products, so the expression is unaffected.' },
    { t: 'quiz', q: 'A node has in-edges a, b and out-edges c, d (no self-loop). Removing it creates how many new edges?', choices: ['4: ac, ad, bc, bd', '2: ab, cd', '1: (a + b)(c + d)', '0'], answer: 0, why: 'Each in-edge is joined with each out-edge. (If two of them share endpoints, rule 2 can then merge them into a sum.)', whyNot: ['', 'ab would join two in-edges, which never happen one after the other.', 'Equal as a set of paths, but node removal creates one edge per (in, out) combination; rule 2 merges them only if they share both endpoints.', 'Removing a node that has in- and out-edges always creates edges.'] },
  ],
});

C({
  id: 'path-expression-tests', title: 'Deriving Test Inputs from Path Expressions', module: 'graphs-algebra', kind: 'lesson',
  hook: 'Replace each star by a fixed number of loop iterations, expand the sums, and the resulting terms are test paths — specified path coverage done algebraically.',
  aliases: ['path expression tests', 'bounded loops', 'loop count constant'],
  prereqs: ['path-expression-reduction', 'specified-path-coverage'],
  related: ['counting-paths'],
  bookRef: '§2.7.2–2.7.3, p. 96',
  takeaways: [
    'Replace a* by a<sup>n</sup> for chosen loop counts. The book suggests a constant, such as 5; we recommend also trying 0, 1 and a larger n, as with boundary values.',
    'Each term of the expanded sum is a test path; together they meet specified path coverage for the chosen counts and, as the book notes, node and edge coverage of the graph (provided each loop is taken at least once).',
    'The terms are still syntactic: some may be infeasible.',
  ],
  peek: [
    { t: 'p', html: 'From a path expression to tests: fix loop counts (e.g. replace every * by the exponent 5, or test 0, 1, n iterations), expand, and take each term as a test path.' },
  ],
  body: [
    { t: 'p', html: 'For a(b + c)de*f(gde*f)*hi, choose to run the inner loop e exactly once and the outer loop (gde*f) zero or once. With e* → e and (…)* → λ or (…)<sup>1</sup> the expression expands to four paths: abdefhi, acdefhi, abdefgdefhi, acdefgdefhi. These are test requirements; inputs must then be found that drive them.' },
    { t: 'callout', kind: 'key', html: 'This is the algebraic version of <a data-c="specified-path-coverage">specified path coverage</a>: the tester specifies loop counts, the algebra delivers all the paths that fit.' },
    { t: 'widget', type: 'gr-path-expression', config: { ...PE255, height: 220 }, caption: 'Book Fig. 2.55 with loop d bounded to 0..2 iterations: the expression shows the bound explicitly.' },
    { t: 'callout', kind: 'pitfall', html: 'Fixing every loop to the same count (the book\'s simple suggestion is 5) misses the boundary cases. Good choices are 0, 1 and “many” — the same intuition as <a data-c="boundary-values">boundary values</a> in input space partitioning.' },
    { t: 'exercise', prompt: 'Expand a(b + c)(d(b + c))<sup>0..1</sup>e into its paths.', solution: 'With 0 iterations: abe, ace. With 1: abdbe, abdce, acdbe, acdce. Six paths in total.' },
    { t: 'quiz', q: 'Fix the loop in a(b + c)(d(b + c))*e to exactly 5 iterations. How many test paths does the expansion give?', choices: ['64', '12', '2', '32'], answer: 0, why: 'The first (b + c) gives 2 choices and each of the 5 iterations doubles them: 2 · 2<sup>5</sup> = 64.', whyNot: ['', '12 adds the choices instead of multiplying them.', '2 ignores the choice inside each iteration.', '32 forgets the (b + c) before the loop.'] },
  ],
});

C({
  id: 'counting-paths', title: 'Counting Paths, Longest Paths and Minimum Test Sets', module: 'graphs-algebra', kind: 'lesson',
  hook: 'Give every edge a weight and every operator an arithmetic rule, and the path expression computes how many paths exist, how long the longest is, and how few tests can reach every edge.',
  aliases: ['number of paths', 'path counting', 'maximum path length', 'minimum number of paths', 'edge weights'],
  prereqs: ['path-expressions'],
  related: ['complementary-operations', 'complete-path-coverage', 'edge-coverage'],
  bookRef: '§2.7.4–2.7.5, Fig. 2.55, pp. 97–98',
  takeaways: [
    '<b>Counting paths</b>: edge weight 1; + adds, · multiplies; a loop bounded to 0..n contributes Σ<sub>i=0..n</sub> w<sup>i</sup>.',
    '<b>Maximum path length</b>: + takes the max, · adds, a loop bounded by n multiplies by n.',
    '<b>Minimum paths to reach all edges</b>: + adds, · takes the max, and a loop contributes 1 (optimistic: one test can take every way through the loop) or its weight W(A) (conservative).',
  ],
  peek: [
    { t: 'p', html: 'Turn a path expression into arithmetic. Number of paths: + → add, product → multiply. Longest path: + → max, product → add. Fewest paths covering every edge: + → add, product → max. Loops need a bound.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'A sum is a choice, so the number of ways adds up. A product is a sequence of choices, so the numbers multiply — just like counting outfits: 3 shirts × 2 trousers = 6 outfits.' },
    { t: 'widget', type: 'gr-path-expression', config: { ...PE255, height: 220, defaultBound: 2 }, caption: 'Book Fig. 2.55: a(b + c)(d(b + c))^0..2 e. Step to the end, then change the loop bound and toggle “conservative”.' },
    { t: 'p', html: 'Here W(A) is the <i>weight</i> of a piece A of the expression: the number the arithmetic gives for it. Σ<sub>i=0..n</sub> W(A)<sup>i</sup> means W(A)<sup>0</sup> + W(A)<sup>1</sup> + … + W(A)<sup>n</sup> and max picks the larger value (see <a data-c="math-notation">notation refresher</a>). A<sup>0..n</sup> is a loop taken between 0 and n times (<a data-c="path-expressions">path expressions</a>).' },
    { t: 'table', head: ['question', 'λ / edge', 'A + B', 'A · B', 'A<sup>n</sup> or bounded loop A<sup>0..n</sup>'], rows: [['number of paths', '1', 'W(A) + W(B)', 'W(A) · W(B)', 'Σ<sub>i=0..n</sub> W(A)<sup>i</sup>'], ['maximum path length', '0 / 1', 'max(W(A), W(B))', 'W(A) + W(B)', 'n · W(A)'], ['minimum paths to reach all edges', '0 / 1', 'W(A) + W(B)', 'max(W(A), W(B))', '1 (optimistic: one test can take every way through the loop) or W(A) (conservative)']] },
    { t: 'p', html: 'For Fig. 2.55 with d at most twice: (b + c) has 2 paths, d(b + c) has 2, and a loop of 0..2 such iterations gives 1 + 2 + 4 = 7; the whole graph has 1 · 2 · 7 · 1 = <b>14</b> paths. The longest is a, b, then twice d b, then e: <b>7</b> edges.' },
    { t: 'p', html: 'For the minimum number of paths the book adds a modelling assumption: <i>after d, the edge taken just before d must be taken again</i> (b, d forces b; c, d forces c). Under that assumption one test cannot use both b and c inside the loop, so the conservative loop value is the right one, and the answer is max(1, 2, 2, 1) = <b>2</b>: for example abdbe and acdce. Without the assumption, the single path abdce already takes every edge, which is why the book calls these numbers estimates, not exact minimums.' },
    { t: 'callout', kind: 'pitfall', title: 'Optimistic or conservative?', html: '<b>Optimistic</b>: one test can go round the loop and take every branch inside it, so the loop adds 1. <b>Conservative</b>: each way through the loop body needs its own test, so the loop adds its weight W(A) — a higher number. The book uses 1 only when one test really can take all paths through the loop; the widget\'s “conservative” box switches to W(A).' },
    { t: 'h', text: 'Choosing edge weights' },
    { t: 'list', items: [
      'Most edges weigh 1. An edge that is a <b>method call</b> can weigh the number of paths in that method, so the callee\'s paths are counted too.',
      'A cycle carries its <b>cycle weight</b> (the maximum number of iterations) on <i>exactly one</i> of its edges. Two cycles that share edges still need one weight each — label each cycle once, never twice.',
      'A note such as “(0–2)” on a loop says how often the loop may be taken. It is an iteration bound, not an edge weight.',
    ] },
    { t: 'callout', kind: 'aside', html: 'These numbers are upper or lower bounds on <i>syntactic</i> paths. Infeasible paths still count. The count also explodes fast — a useful argument that <a data-c="complete-path-coverage">complete path coverage</a> is impractical.' },
    { t: 'quiz', q: 'For (a + b)(c + d + e)f, how many paths are there, and how many tests reach every edge?', choices: ['6 paths, 3 tests', '6 paths, 2 tests', '5 paths, 3 tests', '3 paths, 6 tests'], answer: 0, why: 'Paths: 2 · 3 · 1 = 6. Minimum: max(2, 3, 1) = 3.', whyNot: ['', 'Two tests can take only two of the three middle edges c, d, e.', 'Paths multiply across a product: 2 · 3 = 6, not 2 + 3.', 'Swapped: 6 paths, 3 tests.'] },
    { t: 'quiz', q: 'In a(b + c)d, edge b is a call to a method that has 3 paths of its own; every other edge weighs 1. How many paths does the graph have?', choices: ['4', '3', '6', '2'], answer: 0, why: 'The call edge weighs 3, so (b + c) gives 3 + 1 = 4, and 1 · 4 · 1 = 4.', whyNot: ['', '3 forgets the path through c.', '6 multiplies the two branches instead of adding them.', '2 ignores the paths of the callee: the call edge weighs 3.'] },
    { t: 'exercise', prompt: 'For the expression a(b + c)(d + e)<sup>0..2</sup>f with all edge weights 1, compute the number of paths, the length of the longest path, and the minimum number of paths to reach every edge (assume one test can take every way through the loop).', hint: 'A loop bounded to 0..2 with body weight 2 gives 2<sup>0</sup> + 2<sup>1</sup> + 2<sup>2</sup>.', solution: 'Paths: 1 · 2 · (1 + 2 + 4) · 1 = 14. Longest: 1 + 1 + 2 · 1 + 1 = 5 edges (a, b or c, two loop trips, f). Minimum: max(1, 2, 1, 1) = 2 with the optimistic loop value 1 — for example abdef and acf. With the conservative value W = 2 for the loop it is still max(1, 2, 2, 1) = 2.' },
  ],
});

C({
  id: 'complementary-operations', title: 'Complementary Operations', module: 'graphs-algebra', kind: 'lesson',
  hook: 'Push and pop, open and close, malloc and free: label edges with creates and destroys, and the algebra finds paths where things go below zero or are left over.',
  aliases: ['creator destructor', 'C and D operations', 'push pop analysis', 'complementary operations analysis'],
  prereqs: ['counting-paths', 'sequencing-constraints'],
  related: ['path-expressions'],
  bookRef: '§2.7.6, Fig. 2.56, pp. 98–100',
  takeaways: [
    'Label edges C (creator: push, open), D (destructor: pop, close) or 1 (neither). Products follow special rules: C·D = 1 (they cancel), but D·C does not cancel.',
    'Expand the path expression and reduce each term. A term with an uncancelled D destroys more than it created (stack underflow); one with leftover C\'s leaks (unclosed files).',
    'The reduced terms point to test paths worth executing.',
  ],
  peek: [
    { t: 'p', html: 'Edges carry C (create), D (destroy) or 1. In a path, C followed later by D cancels; D before any matching C means underflow, unmatched C means a leftover. Expanding the path expression finds both kinds of path.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Think of a counter of “open things”. C adds one, D removes one. A path is suspicious if the counter would go below zero, or if it ends above zero when it should end at zero.' },
    { t: 'widget', type: 'gr-complementary', config: {
      nodes: [{ id: 'n0', initial: true }, { id: 'n1' }, { id: 'n2' }, { id: 'n3' }, { id: 'n4', final: true }, { id: 'n5' }, { id: 'n6' }],
      edges: [{ from: 'n0', to: 'n1', label: 'push', op: 'C' }, { from: 'n1', to: 'n2', label: 'push', op: 'C' }, { from: 'n1', to: 'n3', label: 'skip', op: '1' }, { from: 'n2', to: 'n3', op: '1' }, { from: 'n3', to: 'n4', label: 'pop', op: 'D' }, { from: 'n3', to: 'n5', label: 'peek', op: '1' }, { from: 'n5', to: 'n6', label: 'pop', op: 'D' }, { from: 'n6', to: 'n4', label: 'pop', op: 'D' }],
    }, caption: 'Our own stack client: C(C + 1)(D + DD), roughly. Find a path that pops too often and one that leaves something on the stack.' },
    { t: 'table', head: ['·', 'C', 'D', '1'], rows: [['C', 'C²', '1', 'C'], ['D', 'DC', 'D²', 'D'], ['1', 'C', 'D', '1']], caption: 'Products: C·D cancels, D·C does not. For sums the book uses C + D as an unreduced choice.' },
    { t: 'p', html: 'Our graph expands to four terms: CCD (one push left over), CCDD (balanced), CD (balanced), CDD (one pop too many: underflow).' },
    { t: 'h', text: 'The book\'s example: where underflow comes from' },
    { t: 'p', html: 'The book\'s Fig. 2.56 has the path expression C(C + 1)C(C + D)1(D(C + D)1)<sup>n</sup>1. Its loop-free prefix C(C + 1)C(C + D)1 reduces to four terms — CCCC, CC, CCC and C — so before the loop some items are always still open. Each trip round the loop then adds DC or DD. After the prefix C, a single DD trip already destroys more than was created: C·DD reduces to D. After CC it takes two DD trips: CC·DD·DD reduces to DD. So the book answers <b>yes</b> to both of its questions: some paths destroy too much (underflow), and some leave items behind (e.g. CCCC with no loop at all). Rebuilt below — find both with the meter.' },
    { t: 'widget', type: 'gr-complementary', config: {
      nodes: [{ id: 'n0', initial: true }, { id: 'n1' }, { id: 's1', note: 'helper node: the “1” branch of (C + 1)' }, { id: 'n2' }, { id: 'n3' }, { id: 's2', note: 'helper node: the D branch of (C + D)' }, { id: 'n4' }, { id: 'n5' }, { id: 'n6', final: true }],
      edges: [{ from: 'n0', to: 'n1', op: 'C' }, { from: 'n1', to: 'n2', op: 'C' }, { from: 'n1', to: 's1', label: 'skip', op: '1' }, { from: 's1', to: 'n2', op: '1' }, { from: 'n2', to: 'n3', op: 'C' }, { from: 'n3', to: 'n4', op: 'C' }, { from: 'n3', to: 's2', op: 'D' }, { from: 's2', to: 'n4', op: '1' }, { from: 'n4', to: 'n5', op: '1' }, { from: 'n5', to: 'n3', label: 'loop', op: 'D' }, { from: 'n5', to: 'n6', op: '1' }],
      height: 240, try: 'walk n0, n1, n2, n3 and then go round the loop (n5 → n3) a few times taking D edges. When does the meter drop below zero?',
    }, caption: 'Rebuild of the book\'s Fig. 2.56: C(C + 1)C(C + D)1(D(C + D)1)<sup>n</sup>1. The book draws two parallel edges where we use the helper nodes s1 and s2. Press “Find anomalies”: the loop is where underflow comes from.' },
    { t: 'callout', kind: 'aside', title: 'In practice today', html: 'Leak checkers run this path search for you. SpotBugs warns about a stream that may not be closed on some path, Infer reports resource leaks, and the Clang static analyzer finds memory that is allocated but never freed; at run time, Valgrind and LeakSanitizer do the same for leaks that actually happen. Language features such as Java\'s try-with-resources and Python\'s <code>with</code> make the matching close automatic.' },
    { t: 'callout', kind: 'pitfall', html: 'Like all path analysis this is syntactic. CDD may be infeasible if the peek branch is only taken when the stack has two items — but that is exactly the kind of assumption a test should confirm.' },
    { t: 'quiz', q: 'Reduce the product C C D 1 D D.', choices: ['D (underflow)', '1 (balanced)', 'C (leftover)', 'DC'], answer: 0, why: 'CD cancels → C 1 D D → C D D → D. One destroy too many.', whyNot: ['', 'There are three D\'s and only two C\'s.', 'Each C is cancelled by a later D; one D is left over, not a C.', 'DC would need a D before an uncancelled C; here both C\'s come first.'] },
    { t: 'exercise', prompt: 'Reduce each operation sequence and classify it as balanced, underflow (a destroy with nothing to destroy) or leftover: (a) CCDCDD, (b) DCCD, (c) CDCC.', hint: 'Walk left to right with a counter: C adds one, D removes one.', solution: '(a) CCDCDD: each D cancels the C just before it — C(CD)(CD)D → CD → 1: balanced. (b) DCCD: the first D comes before any C — underflow; it reduces to DC (the later CD cancels, but D·C does not). (c) CDCC: CD cancels, leaving CC — two items left over.' },
  ],
});

export default { modules, concepts };
