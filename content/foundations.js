// Foundations package: the Refresher Toolkit (background the book assumes)
// and The Big Picture (Chapter 1 of Ammann & Offutt). Original writing; see
// docs/coverage/foundations.md for the book-section map.

// inline concept link helper
const L = (id, text) => `<a data-c="${id}">${text}</a>`;

const modules = [
  {
    id: 'toolkit-logic',
    title: 'Toolkit: Logic, Sets & Counting',
    part: 'toolkit',
    order: 0,
    blurb: 'The discrete maths the book uses without explaining it: sets, boolean logic, truth tables, equivalence laws, implication, short-circuit evaluation and counting.',
    concepts: ['sets', 'boolean-logic', 'truth-tables', 'logical-equivalences', 'implication', 'short-circuit-evaluation', 'counting-combinations'],
  },
  {
    id: 'toolkit-graphs',
    title: 'Toolkit: Graphs & Diagrams',
    part: 'toolkit',
    order: 1,
    blurb: 'Directed graphs, paths, cycles and reachability — the raw material of graph coverage — plus the UML diagrams the book turns into graphs.',
    concepts: ['directed-graphs', 'graph-paths-and-cycles', 'reachability', 'uml-basics'],
  },
  {
    id: 'toolkit-languages',
    title: 'Toolkit: Languages, Machines & Limits',
    part: 'toolkit',
    order: 2,
    blurb: 'Regular expressions, BNF grammars, finite state machines and XML — the notations behind syntax-based and state-based testing — and why some testing questions are undecidable.',
    concepts: ['regular-expressions', 'grammars-bnf', 'finite-state-machines', 'xml-basics', 'undecidability'],
  },
  {
    id: 'toolkit-code',
    title: 'Toolkit: Code & Programs',
    part: 'toolkit',
    order: 3,
    blurb: 'Just enough Java, object orientation, program state, exceptions, contracts, JUnit and HTTP to read every example in the book with confidence.',
    concepts: ['java-essentials', 'variables-and-scope', 'call-stack', 'program-state', 'exceptions-and-control-flow', 'oo-essentials', 'preconditions-postconditions', 'junit-basics', 'http-web-basics'],
  },
  {
    id: 'big-picture',
    title: 'The Big Picture',
    part: 'path',
    order: 10,
    blurb: 'Why we test, what can go wrong inside a program (fault → error → failure), what a test really is, and how coverage criteria turn “test everything” into a finite, measurable job built on four structures.',
    concepts: [
      'why-test', 'testing-limits', 'fault-error-failure', 'rip-model', 'testing-vs-debugging',
      'test-case-anatomy', 'observability-controllability', 'test-activities', 'testing-levels',
      'verification-vs-validation', 'beizer-maturity', 'test-requirement', 'coverage-criterion',
      'coverage-level', 'infeasible-test-requirements', 'generator-vs-recognizer', 'subsumption',
      'good-criterion-traits', 'four-structures', 'black-box-white-box', 'top-down-bottom-up',
      'static-vs-dynamic-testing',
    ],
  },
];

const concepts = [];

/* =====================================================================
   TOOLKIT · LOGIC, SETS & COUNTING
   ===================================================================== */

concepts.push({
  id: 'sets',
  title: 'Sets',
  module: 'toolkit-logic',
  kind: 'refresher',
  hook: 'A set is a collection of distinct things where order does not matter. The book builds graphs, test requirements and partitions out of sets.',
  aliases: ['set notation', 'subset', 'set union', 'set intersection', 'set difference', 'cartesian product', 'empty set'],
  prereqs: [],
  related: ['counting-combinations', 'directed-graphs', 'test-requirement'],
  bookRef: 'Background (used in §1.3 for TR sets, §2.1 for graphs, Ch. 4 for partitions)',
  takeaways: [
    'A set has no duplicates and no order: {a, b} = {b, a, a}.',
    '∈ is “is a member of”, ⊆ is “is contained in”; ∪ joins, ∩ keeps the common part, − removes.',
    '<i>A</i> × <i>B</i> is the set of all ordered pairs — so a graph’s edges are a subset of <i>N</i> × <i>N</i>.',
    'A <b>partition</b> splits a set into blocks that do not overlap and together cover everything.',
  ],
  peek: [
    { t: 'table', head: ['Notation', 'Read as', 'Example (A = {1,2,3}, B = {3,4})'], rows: [
      ['x ∈ A', 'x is in A', '2 ∈ A'],
      ['A ⊆ B', 'every member of A is in B', '{3} ⊆ B'],
      ['A ∪ B', 'union: in A or B', '{1,2,3,4}'],
      ['A ∩ B', 'intersection: in both', '{3}'],
      ['A − B', 'difference: in A, not in B', '{1,2}'],
      ['A × B', 'all ordered pairs', '{(1,3),(1,4),(2,3),…} — 6 pairs'],
      ['|A|, ∅', 'size; the empty set', '|A| = 3'],
    ] },
    { t: 'p', html: 'A <b>partition</b> of a set splits it into blocks that are pairwise disjoint (no overlap) and whose union is the whole set — the backbone of ' + L('partitioning', 'input space partitioning') + '.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', title: 'Why a tester cares', html: 'Whenever the book says “the set of test requirements <i>TR</i>”, “the set of initial nodes <i>N</i><sub>0</sub>” or “the blocks of a partition”, it is quietly using set language. Being fluent here makes the formal definitions read like plain sentences.' },
    { t: 'p', html: 'Think of a set as a bag of labelled marbles where you only care <i>which</i> labels are present — not how many times, not in what order. The bag of jelly-bean flavours {Lemon, Pear, Apricot} is the same set as {Pear, Apricot, Lemon, Lemon}.' },
    { t: 'table', head: ['Notation', 'Meaning', 'With A = {1,2,3}, B = {3,4}'], rows: [
      ['x ∈ A, x ∉ A', 'membership', '2 ∈ A, 4 ∉ A'],
      ['A ⊆ B', 'subset: every member of A is in B', 'A ⊆ B is false; {3} ⊆ B is true'],
      ['A ∪ B', 'union', '{1,2,3,4}'],
      ['A ∩ B', 'intersection', '{3}'],
      ['A − B (or A \\ B)', 'difference', '{1,2}'],
      ['A × B', 'Cartesian product: ordered pairs (a, b)', '{(1,3),(1,4),(2,3),(2,4),(3,3),(3,4)}'],
      ['|A|', 'cardinality (size)', '3'],
      ['∅ or {}', 'empty set', '|∅| = 0'],
      ['{x ∈ A | x &gt; 1}', 'set-builder: members of A that satisfy a condition', '{2,3}'],
    ] },
    { t: 'h', text: 'Where the book uses it' },
    { t: 'list', items: [
      'A graph is a set of nodes <i>N</i>, sets of initial and final nodes <i>N</i><sub>0</sub>, <i>N</i><sub>f</sub> ⊆ <i>N</i>, and a set of edges <i>E</i> ⊆ <i>N</i> × <i>N</i> — see ' + L('directed-graphs', 'directed graphs') + '.',
      'A coverage criterion produces a set <i>TR</i> of ' + L('test-requirement', 'test requirements') + '; a test set <i>T</i> is a set of test cases.',
      'Subsumption looks like ⊆ on requirement sets (but is not exactly the same — see ' + L('subsumption', 'subsumption') + ').',
      'Input space partitioning divides an input domain <i>D</i> into blocks <i>b</i><sub>1</sub> … <i>b</i><sub>n</sub> with <i>b</i><sub>i</sub> ∩ <i>b</i><sub>j</sub> = ∅ for i ≠ j and ∪<i>b</i><sub>i</sub> = <i>D</i>.',
    ] },
    { t: 'definition', term: 'Partition', html: 'A partition of a set <i>D</i> is a collection of subsets (blocks) of <i>D</i> such that the blocks are <b>pairwise disjoint</b> (no element is in two blocks) and <b>complete</b> (every element of <i>D</i> is in some block).' },
    { t: 'callout', kind: 'pitfall', html: 'Splitting integers into “negative”, “zero”, “positive” is a partition. Splitting them into “negative”, “small (0–10)”, “even” is not: 4 is in two blocks (overlap) and 13 is in none (gap).' },
    { t: 'quiz', q: 'Let N = {a, b, c}. How many elements does N × N have — i.e. how many different directed edges (including self-loops) could a graph on these three nodes have?', choices: ['3', '6', '9', '8'], answer: 2, why: '|N × N| = |N| · |N| = 3 · 3 = 9: every ordered pair (x, y), including (a, a). A graph picks some subset of these as its edges.' },
    { t: 'exercise', prompt: 'Is {{1,2}, {3}, {2,4}} a partition of {1,2,3,4}? If not, fix it with as few changes as possible.', solution: 'No: 2 appears in two blocks, so the blocks are not disjoint. Remove 2 from one of them, e.g. {{1,2}, {3}, {4}}.' },
  ],
});

concepts.push({
  id: 'boolean-logic',
  title: 'Boolean Logic',
  module: 'toolkit-logic',
  kind: 'refresher',
  hook: 'Every if-statement asks a yes/no question. Boolean logic is the arithmetic of true and false: not, and, or — plus the book’s extras.',
  aliases: ['boolean operators', 'logical and', 'logical or', 'logical negation', 'conjunction', 'disjunction', 'boolean expression'],
  prereqs: [],
  related: ['truth-tables', 'logical-equivalences', 'implication', 'short-circuit-evaluation', 'predicates-and-clauses'],
  bookRef: 'Background (notation from §3.1, p. 104)',
  takeaways: [
    '¬ (not), ∧ (and), ∨ (or) are Java’s <code>!</code>, <code>&amp;&amp;</code>, <code>||</code>.',
    'The book adds → (implies), ⊕ (exclusive or, Java <code>^</code>) and ↔ (equivalence, Java <code>==</code> on booleans).',
    'Book precedence, tightest first: ¬, ∧, ∨, →, ⊕, ↔. When in doubt, add parentheses.',
    'In logic coverage a <b>predicate</b> is a whole boolean expression and a <b>clause</b> is a piece with no logical operators.',
  ],
  peek: [
    { t: 'table', head: ['Book', 'Java', 'True when…'], rows: [
      ['¬a', '!a', 'a is false'],
      ['a ∧ b', 'a &amp;&amp; b', 'both are true'],
      ['a ∨ b', 'a || b', 'at least one is true'],
      ['a → b', '!a || b', 'not (a true and b false)'],
      ['a ⊕ b', 'a ^ b', 'exactly one is true'],
      ['a ↔ b', 'a == b', 'both have the same value'],
    ] },
    { t: 'p', html: 'Precedence (tightest first): ¬, ∧, ∨, →, ⊕, ↔. So <code>a || b &amp;&amp; c</code> means a ∨ (b ∧ c).' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'A boolean expression is a light controlled by switches. <code>&amp;&amp;</code> is two switches in series (both must be on); <code>||</code> is two switches in parallel (either will do); <code>!</code> is a switch wired backwards.' },
    { t: 'p', html: 'Programs are full of decisions: <code>if (age &gt;= 18 &amp;&amp; hasId)</code>, <code>while (i &lt; n || retry)</code>. Each decision is a boolean expression. Logic coverage (Chapter 3) is all about choosing inputs that drive those expressions through interesting combinations of true and false, so you need to read them fluently.' },
    { t: 'widget', type: 'fnd-truth-table', config: { expr: 'hasId && (age18 || withParent)', sub: true, examples: ['a && b', 'a || b', '!a', 'a ^ b', 'a -> b', 'a <-> b'] }, caption: 'Edit the expression or click an example; every row is one combination of switch positions.' },
    { t: 'h', text: 'The six operators in the book' },
    { t: 'table', head: ['Name', 'Book symbol', 'Java', 'Value'], rows: [
      ['negation (not)', '¬a', '<code>!a</code>', 'flips the value'],
      ['conjunction (and)', 'a ∧ b', '<code>a &amp;&amp; b</code>', 'T only if both T'],
      ['disjunction (or)', 'a ∨ b', '<code>a || b</code>', 'F only if both F'],
      ['implication', 'a → b', '(none) <code>!a || b</code>', 'F only if a is T and b is F — see ' + L('implication', 'implication')],
      ['exclusive or', 'a ⊕ b', '<code>a ^ b</code>', 'T if the values differ'],
      ['equivalence', 'a ↔ b', '<code>a == b</code>', 'T if the values are equal'],
    ] },
    { t: 'callout', kind: 'book', title: 'In the book’s notation', html: 'Chapter 3 lists the operators in precedence order ¬, ∧, ∨, →, ⊕, ↔ (highest first) and uses parentheses whenever the order might not be obvious. It also notes that Java’s short-circuit <code>&amp;&amp;</code>/<code>||</code> behave slightly differently — see ' + L('short-circuit-evaluation', 'short-circuit evaluation') + '.' },
    { t: 'p', html: 'Two words you will meet constantly: a <b>predicate</b> is an expression that evaluates to a boolean (the whole condition), and a <b>clause</b> is a predicate with no logical operators inside — a boolean variable, a comparison like <code>x &lt; y</code>, or a boolean method call. In <code>(a &gt; b || C) &amp;&amp; p(x)</code> there are three clauses. See ' + L('predicates-and-clauses', 'predicates and clauses') + '.' },
    { t: 'quiz', q: 'Using the usual precedence, what does <code>!a || b &amp;&amp; c</code> mean?', choices: ['(!a || b) &amp;&amp; c', '!(a || b) &amp;&amp; c', '(!a) || (b &amp;&amp; c)', '!(a || (b &amp;&amp; c))'], answer: 2, why: '¬ binds tightest (it applies only to a), then ∧ groups b and c, and ∨ is applied last: ¬a ∨ (b ∧ c).' },
    { t: 'quiz', q: 'For which values is <code>a ^ b</code> true?', choices: ['a = T, b = T', 'a = T, b = F', 'a = F, b = T', 'a = F, b = F'], answer: [1, 2], why: 'Exclusive or is true exactly when the two values differ. Unlike ∨, it is false when both are true.' },
  ],
});

concepts.push({
  id: 'truth-tables',
  title: 'Truth Tables',
  module: 'toolkit-logic',
  kind: 'refresher',
  hook: 'A truth table lists every combination of inputs and what the expression does with each. n boolean variables give 2ⁿ rows.',
  aliases: ['truth table', 'truth assignment', 'tautology', 'satisfiable expression'],
  prereqs: ['boolean-logic'],
  related: ['logical-equivalences', 'counting-combinations', 'combinatorial-coverage', 'karnaugh-maps'],
  bookRef: 'Background (used throughout Ch. 3)',
  takeaways: [
    'One row per combination of variable values: 2ⁿ rows for n variables.',
    'The book writes rows starting from all-true (T T T …) down to all-false.',
    'Tautology = true in every row; unsatisfiable = true in none; equivalent expressions have identical result columns.',
    'In logic coverage every row is a candidate test; combinatorial coverage asks for all of them.',
  ],
  peek: [
    { t: 'widget', type: 'fnd-truth-table', config: { expr: '(a && b) || c', sub: false } },
    { t: 'p', html: 'n variables → 2ⁿ rows. Rows are listed T…T first, as in the book.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'A truth table is exhaustive testing for a tiny world. With only a few boolean inputs you really <i>can</i> try every case — and that is exactly what makes truth tables the playground of logic coverage.' },
    { t: 'p', html: 'Write the variables as columns, one row for each combination of values, and compute the expression in a final column. For two variables there are 4 rows; for three, 8; each new variable doubles the count (see ' + L('counting-combinations', 'counting') + ').' },
    { t: 'widget', type: 'fnd-truth-table', config: { expr: '(a && b) || c', sub: true, examples: ['(a && b) || c', 'a && (b || c)', 'a || !a', 'a && !a'] }, caption: 'Turn on sub-expressions to see how the final column is built from the inside out.' },
    { t: 'h', text: 'Reading a table' },
    { t: 'list', items: [
      '<b>Satisfiable</b>: at least one row is true. <b>Unsatisfiable</b> (a contradiction): no row is true, e.g. a ∧ ¬a.',
      '<b>Tautology</b>: every row is true, e.g. a ∨ ¬a.',
      '<b>Equivalent</b> expressions produce the same final column in every row — see ' + L('logical-equivalences', 'equivalence laws') + '.',
    ] },
    { t: 'callout', kind: 'book', html: 'The book numbers rows from 1 and starts with all clauses true (row 1 = T T T), ending with all false. When it says “rows 2 and 6” for a predicate, it means that ordering. Our widgets use the same order.' },
    { t: 'p', html: 'Why testers care: in ' + L('combinatorial-coverage', 'combinatorial coverage') + ' each row is a test requirement; smarter criteria such as ' + L('active-clause-coverage', 'active clause coverage') + ' pick just a few rows that matter. You find those rows by reading the table.' },
    { t: 'exercise', prompt: 'Without the widget: in how many of the 8 rows is <code>(a &amp;&amp; b) || c</code> true?', hint: 'Count the rows where c is true, then add rows where c is false but a and b are both true.', solution: '5. c is true in 4 rows; with c false, only a = b = T makes it true (1 more row). 4 + 1 = 5.' },
    { t: 'quiz', q: 'A predicate has 5 clauses. How many rows does its full truth table have?', choices: ['10', '25', '32', '120'], answer: 2, why: '2⁵ = 32. Each clause doubles the number of rows.' },
  ],
});

concepts.push({
  id: 'logical-equivalences',
  title: 'Logical Equivalences (De Morgan & friends)',
  module: 'toolkit-logic',
  kind: 'refresher',
  hook: 'Two expressions are equivalent if they agree on every row. A handful of laws — De Morgan, distribution, absorption, xor — let you rewrite conditions safely.',
  aliases: ["De Morgan's laws", 'De Morgan', 'distributive law', 'absorption law', 'exclusive or', 'xor', 'logically equivalent'],
  prereqs: ['truth-tables'],
  related: ['implication', 'boolean-logic', 'finding-determination', 'dnf-basics'],
  bookRef: 'Background (“the usual rules of boolean algebra”, §3.1; xor used in §3.2.4)',
  takeaways: [
    'De Morgan: ¬(a ∧ b) = ¬a ∨ ¬b and ¬(a ∨ b) = ¬a ∧ ¬b — negate the parts AND flip the operator.',
    'Distribution: a ∧ (b ∨ c) = (a ∧ b) ∨ (a ∧ c); absorption: a ∨ (a ∧ b) = a.',
    'a ⊕ b = (a ∧ ¬b) ∨ (¬a ∧ b) = ¬(a ↔ b); a ⊕ T = ¬a and a ⊕ F = a.',
    'To check any claimed law, compare the truth tables row by row.',
  ],
  peek: [
    { t: 'table', head: ['Law', 'Equivalence'], rows: [
      ['De Morgan', '¬(a ∧ b) = ¬a ∨ ¬b;  ¬(a ∨ b) = ¬a ∧ ¬b'],
      ['Distribution', 'a ∧ (b ∨ c) = (a ∧ b) ∨ (a ∧ c);  a ∨ (b ∧ c) = (a ∨ b) ∧ (a ∨ c)'],
      ['Absorption', 'a ∨ (a ∧ b) = a;  a ∧ (a ∨ b) = a'],
      ['Implication', 'a → b = ¬a ∨ b = ¬b → ¬a'],
      ['Exclusive or', 'a ⊕ b = (a ∧ ¬b) ∨ (¬a ∧ b) = ¬(a ↔ b)'],
      ['Identities', 'a ∧ T = a, a ∨ F = a, a ∨ T = T, a ∧ F = F, a ⊕ F = a, a ⊕ T = ¬a'],
    ] },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Programmers rewrite conditions all the time — to remove a negation, to split an <code>if</code>, to simplify. Each rewrite is safe only if the new condition is <b>logically equivalent</b> to the old one: same result for every possible input. A wrong rewrite is a classic fault.' },
    { t: 'predict', q: 'A colleague changes <code>if (!(isAdmin &amp;&amp; isActive))</code> to <code>if (!isAdmin &amp;&amp; !isActive)</code>. Same behaviour?', reveal: 'No. By De Morgan, ¬(a ∧ b) = ¬a <b>∨</b> ¬b. The new code is false for an inactive admin (a = T, b = F), while the old code was true. Check it in the widget below.' },
    { t: 'widget', type: 'fnd-truth-table', config: { expr: '!(a && b)', compare: '!a && !b', examples: [['!(a && b)', '!a || !b'], ['!(a || b)', '!a && !b'], ['a && (b || c)', 'a && b || a && c'], ['a || a && b', 'a'], ['a ^ b', 'a && !b || !a && b'], ['a -> b', 'b -> a']] }, caption: 'Compare mode: red rows are counterexamples. Click the examples to test each law.' },
    { t: 'h', text: 'The laws worth knowing by heart' },
    { t: 'table', head: ['Law', 'Statement', 'Everyday reading'], rows: [
      ['Double negation', '¬¬a = a', '“not not open” is “open”'],
      ['Commutative', 'a ∧ b = b ∧ a; a ∨ b = b ∨ a', 'order does not matter (logically — see short-circuit!)'],
      ['Associative', '(a ∧ b) ∧ c = a ∧ (b ∧ c)', 'grouping of the same operator does not matter'],
      ['De Morgan', '¬(a ∧ b) = ¬a ∨ ¬b; ¬(a ∨ b) = ¬a ∧ ¬b', '“not (both)” = “at least one is not”'],
      ['Distributive', 'a ∧ (b ∨ c) = (a ∧ b) ∨ (a ∧ c); a ∨ (b ∧ c) = (a ∨ b) ∧ (a ∨ c)', 'like multiplying out brackets'],
      ['Absorption', 'a ∨ (a ∧ b) = a; a ∧ (a ∨ b) = a', 'the extra condition changes nothing'],
      ['Complement', 'a ∨ ¬a = T; a ∧ ¬a = F', 'always / never'],
      ['Identity &amp; domination', 'a ∧ T = a; a ∨ F = a; a ∨ T = T; a ∧ F = F', 'T is the “1” of ∧, F is the “0” of ∨'],
    ] },
    { t: 'h', text: 'Exclusive or (xor)' },
    { t: 'p', html: 'a ⊕ b is true when a and b <i>differ</i>. Useful facts: a ⊕ b = (a ∧ ¬b) ∨ (¬a ∧ b) = ¬(a ↔ b); a ⊕ F = a; a ⊕ T = ¬a; a ⊕ a = F. Xor is a “difference detector”, which is why Chapter 3 uses it to find when a clause <b>determines</b> a predicate: compute <i>p</i><sub>c=true</sub> ⊕ <i>p</i><sub>c=false</sub> — see ' + L('finding-determination', 'finding determination') + '.' },
    { t: 'callout', kind: 'pitfall', html: 'The most common slip: negating each part but forgetting to flip ∧ ↔ ∨. ¬(x &gt; 0 ∧ y &gt; 0) is (x ≤ 0) ∨ (y ≤ 0), not (x ≤ 0) ∧ (y ≤ 0). Also remember that the negation of <code>&gt;</code> is <code>&lt;=</code>, not <code>&lt;</code>.' },
    { t: 'quiz', q: 'Which is equivalent to <code>!(x &gt; 0 || y == 5)</code>?', choices: ['x &lt;= 0 || y != 5', 'x &lt;= 0 &amp;&amp; y != 5', 'x &lt; 0 &amp;&amp; y != 5', '!(x &gt; 0) || !(y == 5)'], answer: 1, why: 'De Morgan turns ¬(a ∨ b) into ¬a ∧ ¬b, and ¬(x &gt; 0) is x ≤ 0 (zero included).' },
    { t: 'exercise', prompt: 'Simplify <code>(a &amp;&amp; b) || (a &amp;&amp; !b)</code>.', hint: 'Factor out a (distribution in reverse).', solution: 'a ∧ (b ∨ ¬b) = a ∧ T = a. The value of b is irrelevant.' },
  ],
});

concepts.push({
  id: 'implication',
  title: 'Implication (if … then)',
  module: 'toolkit-logic',
  kind: 'refresher',
  hook: '“If it rains, the street is wet” only lies when it rains and the street is dry. Implication is false in exactly one row.',
  aliases: ['implies', 'logical implication', 'if-then', 'contrapositive', 'vacuous truth', 'biconditional', 'if and only if'],
  prereqs: ['boolean-logic'],
  related: ['logical-equivalences', 'preconditions-postconditions', 'subsumption'],
  bookRef: 'Background (→ and ↔ in §3.1; “if and only if” in the definitions of Ch. 1)',
  takeaways: [
    'a → b is false only when a is true and b is false; it equals ¬a ∨ b.',
    'If a is false, a → b is (vacuously) true.',
    'Contrapositive ¬b → ¬a is equivalent; the converse b → a is NOT.',
    'a ↔ b (“if and only if”) means a → b and b → a: the values are equal.',
  ],
  peek: [
    { t: 'table', head: ['a', 'b', 'a → b'], rows: [['T', 'T', 'T'], ['T', 'F', '<b>F</b>'], ['F', 'T', 'T'], ['F', 'F', 'T']] },
    { t: 'p', html: 'a → b = ¬a ∨ b = ¬b → ¬a (contrapositive). The converse b → a is a different statement. “a if and only if b” (a ↔ b) means both directions hold.' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'A promise: “If you score over 90, you get an A.” When is the promise broken? Only if someone scores over 90 and does <i>not</i> get an A. Someone scoring 70 and getting an A (for other reasons) does not break this promise — the promise says nothing about low scorers.' },
    { t: 'widget', type: 'fnd-truth-table', config: { expr: 'over90 -> gotA', examples: ['a -> b', '!a || b', '!b -> !a', 'b -> a', 'a <-> b'] } },
    { t: 'definition', term: 'Implication and equivalence', html: 'a → b (“a implies b”, “if a then b”) is false exactly when a is true and b is false. a ↔ b (“a if and only if b”) is true exactly when a and b have the same value; it equals (a → b) ∧ (b → a).' },
    { t: 'compare', items: [
      { title: 'Contrapositive (same meaning)', html: '¬b → ¬a. “If you did not get an A, you did not score over 90.” Always equivalent to a → b.' },
      { title: 'Converse (different!)', html: 'b → a. “If you got an A, you scored over 90.” Not implied by the original promise.' },
    ] },
    { t: 'h', text: 'Where you will meet it' },
    { t: 'list', items: [
      '<b>Specifications</b>: “pre → post” — if the precondition holds, the postcondition must hold after the call (' + L('preconditions-postconditions', 'contracts') + ').',
      '<b>Definitions in the book</b> use “if and only if”: a test set satisfies a criterion iff every requirement is met.',
      '<b>Subsumption</b> is an implication between criteria: “T satisfies C1” → “T satisfies C2”, for every T (' + L('subsumption', 'subsumption') + ').',
    ] },
    { t: 'predict', q: 'Spec rule: “member → freeShipping”. A non-member got free shipping in a promotion. Was the rule violated?', reveal: 'No. With member = F the implication is true whatever freeShipping is. The rule only constrains members. A test for this rule must use a member, or it can never fail.' },
    { t: 'quiz', q: 'Which statement is logically equivalent to “if the stack is full, push throws an exception”?', choices: ['If push throws an exception, the stack is full.', 'If push does not throw, the stack is not full.', 'If the stack is not full, push does not throw.', 'The stack is full and push throws.'], answer: 1, why: 'That is the contrapositive (¬b → ¬a). Options 1 and 3 are the converse and the inverse, which say something different.' },
  ],
});

concepts.push({
  id: 'short-circuit-evaluation',
  title: 'Short-Circuit Evaluation',
  module: 'toolkit-logic',
  kind: 'refresher',
  hook: 'In Java, && and || stop as soon as the answer is known — so the right-hand clause may never run. That changes what tests can reach.',
  aliases: ['short-circuit', 'short circuit evaluation', 'short-circuit operators', 'conditional and'],
  prereqs: ['boolean-logic'],
  related: ['infeasible-test-requirements', 'logic-in-programs', 'rip-model'],
  bookRef: 'Background (mentioned in §3.1; relied on in §3.2.3 and §3.3)',
  takeaways: [
    '<code>a &amp;&amp; b</code> skips b when a is false; <code>a || b</code> skips b when a is true.',
    'Programmers rely on this to guard dangerous checks: <code>x != null &amp;&amp; x.length &gt; 0</code>.',
    'Consequence for testing: some clause combinations are infeasible, and a fault in the right clause is only reached when the left one lets evaluation continue.',
    '<code>&amp;</code> and <code>|</code> on booleans evaluate both sides.',
  ],
  peek: [
    { t: 'table', head: ['Expression', 'Right side evaluated only if…'], rows: [['a &amp;&amp; b', 'a is true'], ['a || b', 'a is false'], ['a &amp; b, a | b', 'always (no short circuit)']] },
    { t: 'p', html: 'Guard idiom: <code>while (i &lt; n &amp;&amp; a[i] != 0)</code> never reads <code>a[i]</code> out of bounds — but it also makes “i &lt; n false while a[i] != 0 true” an infeasible test requirement.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'If someone asks “are you over 18 <i>and</i> do you have a ticket?” and you are 12, nobody checks your ticket. Java does the same: it evaluates left to right and stops once the answer is settled.' },
    { t: 'code', lang: 'java', src: 'if (name != null && name.length() > 3) { ... }   // safe: length() only called on non-null\nif (name.length() > 3 && name != null) { ... }   // fault: NullPointerException when name is null\nif (cache.has(k) || expensiveLookup(k)) { ... }   // expensiveLookup only runs on a cache miss', caption: 'The order of clauses matters once evaluation can stop early.' },
    { t: 'table', head: ['a', 'b', 'a &amp;&amp; b', 'Is b evaluated?'], rows: [['T', 'T', 'T', 'yes'], ['T', 'F', 'F', 'yes'], ['F', '—', 'F', '<b>no</b>'], ['F', '—', 'F', '<b>no</b>']] },
    { t: 'h', text: 'Why a tester cares' },
    { t: 'list', items: [
      '<b>Infeasibility.</b> In <code>while (i &lt; n &amp;&amp; a[i] != 0)</code> you cannot have <code>i &lt; n</code> false and <code>a[i] != 0</code> evaluated as true. Such requirements are ' + L('infeasible-test-requirements', 'infeasible') + '.',
      '<b>Reachability inside an expression.</b> A fault in the right-hand clause is only <i>reached</i> on inputs where the left clause lets evaluation continue — the R of the ' + L('rip-model', 'RIP model') + ', at the level of a single condition.',
      '<b>Side effects.</b> If the right clause calls a method that changes state (<code>it.hasNext() &amp;&amp; it.next() != null</code>), whether that change happens depends on the left clause.',
      '<b>Graphs.</b> When code is turned into a control-flow graph, a short-circuit condition is often drawn as several decision nodes, one per clause — see ' + L('cfg-construction', 'CFG construction') + '.',
    ] },
    { t: 'callout', kind: 'pitfall', html: 'Logic says a ∧ b = b ∧ a. Java with short-circuit operators does not always agree: swapping the clauses of a guard can introduce a crash. Logical equivalence ignores evaluation order; programs do not.' },
    { t: 'quiz', q: 'In <code>if (x &gt; 0 || check(x))</code>, which inputs execute <code>check(x)</code>?', choices: ['All inputs', 'Only x &gt; 0', 'Only x &lt;= 0', 'None'], answer: 2, why: 'With ||, the right side is evaluated only when the left side is false, i.e. when x ≤ 0.' },
  ],
});

concepts.push({
  id: 'counting-combinations',
  title: 'Counting & Combinations',
  module: 'toolkit-logic',
  kind: 'refresher',
  hook: 'Testing maths is mostly counting: how many rows, paths, combinations? Multiply for “and then”, add for “or”, choose for subsets.',
  aliases: ['combinatorics', 'product rule', 'n choose k', 'binomial coefficient', 'combinatorial explosion'],
  prereqs: ['sets'],
  related: ['truth-tables', 'all-combinations-coverage', 'pair-wise-coverage', 'counting-paths'],
  bookRef: 'Background (used in §2.7.4, Ch. 3 and §4.2)',
  takeaways: [
    'Product rule: independent choices of sizes n₁, n₂, … give n₁ · n₂ · … combinations.',
    'n booleans give 2ⁿ combinations; C(n, k) = n! / (k!(n−k)!) counts k-element subsets.',
    'Products explode: 10 parameters with 4 values each is over a million combinations.',
    'Cheaper criteria (each choice, pair-wise) grow roughly with the largest block count or with pairs, not with the product.',
  ],
  peek: [
    { t: 'table', head: ['Situation', 'Count'], rows: [
      ['choose one value for each of k parameters with n₁ … n<sub>k</sub> values', 'n₁ · n₂ · … · n<sub>k</sub>'],
      ['n boolean clauses (truth table rows)', '2ⁿ'],
      ['subsets of size k from n things', 'C(n,k) = n! / (k!(n−k)!)'],
      ['ordered selections of k from n', 'n! / (n−k)!'],
    ] },
    { t: 'widget', type: 'fnd-counting', config: { sizes: [3, 2, 4] } },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Every criterion in this course is, among other things, a way of <i>not</i> testing every combination. To appreciate why, you have to feel how fast combinations grow.' },
    { t: 'p', html: '<b>Product rule.</b> A test needs a browser (3 options), an OS (2) and a language (4). Choosing one of each gives 3 × 2 × 4 = 24 possible configurations. <b>Sum rule.</b> If you instead test only one dimension at a time, you have 3 + 2 + 4 = 9 options to try.' },
    { t: 'widget', type: 'fnd-counting', config: { sizes: [3, 2, 4] }, caption: 'Add more parameters and watch the first row explode while the others stay small.' },
    { t: 'h', text: 'Subsets and orderings' },
    { t: 'p', html: 'C(n, k), read “n choose k”, counts ways to pick k items from n when order does not matter: C(5,2) = 10. If order matters (first, second, …) the count is P(n,k) = n!/(n−k)!, e.g. P(5,2) = 20. The number of all subsets of n items is 2ⁿ — the same as the number of rows of an n-variable ' + L('truth-tables', 'truth table') + '.' },
    { t: 'widget', type: 'fnd-counting', config: { mode: 'choose', n: 5, k: 2 } },
    { t: 'h', text: 'Where the counts show up' },
    { t: 'list', items: [
      L('all-combinations-coverage', 'All-combinations coverage') + ' needs the full product of block counts.',
      L('pair-wise-coverage', 'Pair-wise coverage') + ' only needs every <i>pair</i> of values to appear together somewhere; the number of value pairs is the sum of n<sub>i</sub>·n<sub>j</sub> over parameter pairs, and many pairs fit in one test.',
      'Combinatorial coverage of a predicate with n clauses needs 2ⁿ tests.',
      'Loops make the number of paths in a graph unbounded — see ' + L('counting-paths', 'counting paths') + '.',
    ] },
    { t: 'callout', kind: 'key', html: '“Combinatorial explosion”: 20 parameters with 5 values each give 5²⁰ ≈ 9.5 × 10¹³ combinations. At a million tests per second that is about three years. Exhaustive testing is not a plan.' },
    { t: 'quiz', q: 'A form has 4 independent yes/no checkboxes and one drop-down with 5 options. How many distinct form states are there?', choices: ['9', '20', '80', '625'], answer: 2, why: 'Product rule: 2 · 2 · 2 · 2 · 5 = 16 · 5 = 80.' },
  ],
});

/* =====================================================================
   TOOLKIT · GRAPHS & DIAGRAMS
   ===================================================================== */

const DEMO_G = {
  nodes: [{ id: '1', x: 0.05, y: 0.5, initial: true }, { id: '2', x: 0.35, y: 0.12 }, { id: '3', x: 0.35, y: 0.88 }, { id: '4', x: 0.65, y: 0.5 }, { id: '5', x: 0.95, y: 0.5, final: true }, { id: '6', x: 0.65, y: 0.02 }],
  edges: [['1', '2'], ['1', '3'], ['2', '4'], ['3', '4'], ['4', '1'], ['4', '5'], ['6', '2']],
};

concepts.push({
  id: 'directed-graphs',
  title: 'Directed Graphs',
  module: 'toolkit-graphs',
  kind: 'refresher',
  hook: 'Bubbles and arrows: nodes for things, directed edges for “can go to”. Almost every testing model in this course is one.',
  aliases: ['directed graph', 'digraph', 'initial node', 'final node', 'predecessor node', 'successor node', 'vertex'],
  prereqs: ['sets'],
  related: ['graph-paths-and-cycles', 'reachability', 'graph-model', 'finite-state-machines'],
  bookRef: 'Background for §2.1 (pp. 27–29)',
  takeaways: [
    'A graph is a set of nodes N, initial nodes N₀ ⊆ N, final nodes N<sub>f</sub> ⊆ N and edges E ⊆ N × N.',
    'An edge (n<sub>i</sub>, n<sub>j</sub>) goes from its predecessor n<sub>i</sub> to its successor n<sub>j</sub>; direction matters.',
    'The same idea models code (control flow), designs (calls), specs (state machines) and requirements (use cases).',
    'Graphs for testing need at least one initial and one final node: tests start at one and end at the other.',
  ],
  peek: [
    { t: 'p', html: 'G = (N, N₀, N<sub>f</sub>, E): nodes, initial nodes, final nodes, and edges E ⊆ N × N. Edge (a, b) means “from a you can go directly to b” — not necessarily back.' },
    { t: 'widget', type: 'fnd-graph-play', config: { ...DEMO_G, mode: 'reach', height: 180 } },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'A city map where every street is one-way. Intersections are <b>nodes</b>, streets are <b>edges</b>, the motorway on-ramps are <b>initial nodes</b> and the car parks are <b>final nodes</b>. A trip is a path.' },
    { t: 'widget', type: 'fnd-graph-play', config: { ...DEMO_G, mode: 'reach' }, caption: 'Node 1 (arrow in) is initial; node 5 (double ring) is final. Click nodes to explore.' },
    { t: 'definition', term: 'Graph (as used in the book)', html: 'A graph G consists of a set N of nodes, a set N₀ ⊆ N of initial nodes, a set N<sub>f</sub> ⊆ N of final nodes, and a set of edges E ⊆ N × N. Edge (n<sub>i</sub>, n<sub>j</sub>) has predecessor n<sub>i</sub> and successor n<sub>j</sub>. A subgraph keeps a subset of the nodes together with the edges and initial/final nodes among them.' },
    { t: 'table', head: ['Artifact', 'Nodes are…', 'Edges are…'], rows: [
      ['Source code', 'statements or basic blocks', 'possible flow of control (branches)'],
      ['Design', 'methods / units', 'calls'],
      ['State machine', 'states', 'transitions triggered by events'],
      ['Use case', 'activities / steps', '“happens next”'],
    ] },
    { t: 'callout', kind: 'book', html: 'Synonyms you will see: node = vertex, edge = arc; testing texts often name a node by what it stands for (“statement”, “basic block”) and an edge by “branch”. Graph (c) in the book’s first figure has no initial node and is rejected: with nowhere to start, no test can be built from it.' },
    { t: 'p', html: 'Two handy counts: the <b>out-degree</b> of a node is how many edges leave it (a decision has out-degree ≥ 2) and the <b>in-degree</b> is how many arrive (a join point after an if/else has in-degree 2). Continue with ' + L('graph-paths-and-cycles', 'paths and cycles') + ' and ' + L('reachability', 'reachability') + '; the course proper starts at ' + L('graph-model', 'graph coverage') + '.' },
    { t: 'quiz', q: 'In the graph above, which nodes are successors of node 4?', choices: ['2 and 3', '1 and 5', '5 only', '1, 2, 3 and 5'], answer: 1, why: 'Successors are the targets of edges leaving the node: (4,1) and (4,5). Nodes 2 and 3 are predecessors of 4.' },
  ],
});

concepts.push({
  id: 'graph-paths-and-cycles',
  title: 'Paths and Cycles',
  module: 'toolkit-graphs',
  kind: 'refresher',
  hook: 'A path is a walk along the arrows; a cycle comes back to where it started; a simple path never repeats a node (except to close a loop).',
  aliases: ['graph path', 'graph cycle', 'path length', 'subpath', 'acyclic graph', 'DAG'],
  prereqs: ['directed-graphs'],
  related: ['reachability', 'test-path', 'simple-paths', 'prime-paths', 'counting-paths'],
  bookRef: 'Background for §2.1 (pp. 28–30)',
  takeaways: [
    'A path is a node sequence [n₁, …, n<sub>M</sub>] where every adjacent pair is an edge.',
    'Path length = number of edges (so a single node is a path of length 0).',
    'A cycle starts and ends at the same node; with cycles, the number of paths is infinite.',
    'A test path starts at an initial node and ends at a final node.',
  ],
  peek: [
    { t: 'p', html: 'Path: [n₁, n₂, …, n<sub>M</sub>] with every (n<sub>i</sub>, n<sub>i+1</sub>) ∈ E. Length = number of edges. Subpath = a contiguous piece. Cycle = path whose first and last nodes are equal. Simple path = no repeated node, except first = last.' },
    { t: 'widget', type: 'fnd-graph-play', config: { ...DEMO_G, mode: 'path', height: 180 } },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'When a test runs, the program walks through its control-flow graph — the test <i>is</i> a path. Graph coverage criteria are rules about which paths your tests must walk.' },
    { t: 'widget', type: 'fnd-graph-play', config: { ...DEMO_G, mode: 'path' }, caption: 'Path mode: click 1, 2, 4, 5 — then try 1, 2, 4, 1, 3, 4, 5, and an illegal jump like 1, 4.' },
    { t: 'definition', term: 'Path, length, subpath, cycle', html: 'A <b>path</b> is a sequence of nodes [n₁, …, n<sub>M</sub>] such that each pair (n<sub>i</sub>, n<sub>i+1</sub>) is an edge. Its <b>length</b> is the number of edges, M − 1. A <b>subpath</b> is a contiguous subsequence of a path. A <b>cycle</b> is a path that starts and ends at the same node; a self-loop (n, n) is a cycle of length 1.' },
    { t: 'list', items: [
      '<b>Simple path</b>: no node appears twice, except that the first and last may be the same (a simple cycle). Simple paths are the building blocks of ' + L('prime-paths', 'prime paths') + '.',
      '<b>Acyclic graph / DAG</b>: no cycles at all, so the number of paths is finite.',
      '<b>Test path</b>: a path from an initial node to a final node — the shape of an actual execution (' + L('test-path', 'test paths') + ').',
    ] },
    { t: 'callout', kind: 'key', html: 'One loop is enough to make the number of paths infinite: go round once, twice, three times… That is why “cover every path” (complete path coverage) is usually impossible and the book invents cleverer path criteria.' },
    { t: 'quiz', q: 'In the demo graph, is [1, 2, 4, 1] a cycle? Is it simple?', choices: ['Cycle, simple', 'Cycle, not simple', 'Not a cycle', 'Not a path at all'], answer: 0, why: 'All three edges exist, it returns to node 1, and the only repeat is first = last — so it is a simple cycle of length 3.' },
    { t: 'exercise', prompt: 'List every test path in the demo graph that visits node 4 exactly once.', solution: '[1, 2, 4, 5] and [1, 3, 4, 5]. Any path through the edge (4, 1) visits 4 again before it can reach node 5, the only final node.' },
  ],
});

concepts.push({
  id: 'reachability',
  title: 'Reachability',
  module: 'toolkit-graphs',
  kind: 'refresher',
  hook: 'Node m is reachable from n if some path leads there. Anything unreachable — dead code, a lost state — can never be tested.',
  aliases: ['reachable node', 'reach(n)', 'unreachable code', 'dead code', 'breadth-first search'],
  prereqs: ['graph-paths-and-cycles'],
  related: ['syntactic-semantic-reach', 'infeasible-test-requirements', 'rip-model'],
  bookRef: 'Background for §2.1 (reach(n), p. 29)',
  takeaways: [
    'reach(n) is the set of nodes reachable from n by a path of length ≥ 0 — n itself included.',
    'Compute it with a breadth-first (or depth-first) search from n.',
    'Syntactic reach (a path exists in the graph) can be larger than semantic reach (some input actually drives execution there).',
    'Unreachable code makes test requirements infeasible.',
  ],
  peek: [
    { t: 'p', html: 'reach(n) = every node at the end of some path starting at n (n included). For a set or a path, take the union. Algorithm: start a to-do list with n; repeatedly take a node off the list and add its successors you have not seen yet.' },
    { t: 'widget', type: 'fnd-graph-play', config: { ...DEMO_G, mode: 'reach', height: 180 } },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'Spill ink on a node and let it flow along the arrows. Every node the ink eventually stains is reachable from where you spilled it.' },
    { t: 'widget', type: 'fnd-graph-play', config: { ...DEMO_G, mode: 'reach' }, caption: 'Click node 6, then node 1. Why is 6 unreachable from 1 even though 6 has an edge into the graph?' },
    { t: 'steps', title: 'Breadth-first search for reach(1)', items: [
      { title: 'Start', html: 'seen = {1}, to-do = [1].' },
      { title: 'Visit 1', html: 'Successors 2, 3 are new: seen = {1,2,3}, to-do = [2,3].' },
      { title: 'Visit 2', html: 'Successor 4 is new: seen = {1,2,3,4}, to-do = [3,4].' },
      { title: 'Visit 3', html: 'Successor 4 already seen. to-do = [4].' },
      { title: 'Visit 4', html: 'Successors 1 (seen) and 5 (new): seen = {1,2,3,4,5}, to-do = [5].' },
      { title: 'Visit 5', html: 'No successors. To-do empty: reach(1) = {1,2,3,4,5}. Node 6 is not reachable.' },
    ] },
    { t: 'h', text: 'Two kinds of reach' },
    { t: 'compare', items: [
      { title: 'Syntactic reach', html: 'A path exists in the graph. Easy to compute by search.' },
      { title: 'Semantic reach', html: 'Some actual input makes execution follow such a path. Undecidable in general (' + L('undecidability', 'why') + '). Code guarded by <code>if (x &gt; 0 &amp;&amp; x &lt; 0)</code> is syntactically reachable but semantically dead.' },
    ] },
    { t: 'p', html: 'The graphs package develops this as ' + L('syntactic-semantic-reach', 'syntactic vs. semantic reach') + '. In the ' + L('rip-model', 'RIP model') + ', “reachability” is the same idea applied to a fault: some test must actually execute the faulty location. Requirements on unreachable parts are ' + L('infeasible-test-requirements', 'infeasible') + '.' },
    { t: 'quiz', q: 'In the demo graph, what is reach(4)?', choices: ['{4, 5}', '{1, 4, 5}', '{1, 2, 3, 4, 5}', '{1, 2, 3, 4, 5, 6}'], answer: 2, why: 'From 4 you can go to 5, and back to 1, from which 2 and 3 are reachable. Node 6 has no incoming edges, so it is reachable only from itself.' },
  ],
});

concepts.push({
  id: 'uml-basics',
  title: 'UML Diagrams in a Nutshell',
  module: 'toolkit-graphs',
  kind: 'refresher',
  hook: 'UML is a family of standard design diagrams. The book turns several of them — use cases, activity diagrams, statecharts, class diagrams — into graphs to test.',
  aliases: ['UML', 'use case diagram', 'activity diagram', 'statechart', 'UML class diagram', 'sequence diagram'],
  prereqs: ['directed-graphs'],
  related: ['finite-state-machines', 'use-case-graphs', 'fsm-testing', 'oo-essentials'],
  bookRef: 'Background (used in §2.4–2.6 and Ch. 7)',
  takeaways: [
    'Use case diagrams: actors and the goals they pursue; each use case is a story you can turn into an activity graph.',
    'Activity diagrams: steps and decisions — essentially flowcharts.',
    'Statecharts: states and transitions — finite state machines.',
    'Class diagrams: classes, inheritance and associations — the map for integration order and OO testing.',
  ],
  peek: [
    { t: 'table', head: ['Diagram', 'Shows', 'Becomes in testing'], rows: [
      ['Use case', 'actors and their goals', 'scenarios / activity graphs'],
      ['Activity', 'steps, decisions, merges', 'a control-flow-like graph'],
      ['Statechart', 'states and transitions', 'a finite state machine'],
      ['Class', 'classes, inheritance, associations', 'integration order, OO coupling'],
      ['Sequence', 'messages between objects over time', 'integration test scenarios'],
    ] },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'You do not need to be a UML expert for this course. You only need to recognise that each diagram is a <b>graph</b> (or close to one) — and therefore can be covered with the criteria of Chapter 2.' },
    { t: 'table', head: ['Diagram', 'What it shows', 'How the book uses it'], rows: [
      ['<b>Use case diagram</b>', 'Stick-figure actors (users or other systems) linked to ovals naming goals, e.g. “Withdraw cash”.', 'Each use case’s steps and alternatives are drawn as an activity graph and covered — ' + L('use-case-graphs', 'use-case graphs') + '.'],
      ['<b>Activity diagram</b>', 'Rounded boxes (actions), diamonds (decisions), arrows (sequence) — a flowchart.', 'Treated like a control-flow graph; scenarios are paths.'],
      ['<b>Statechart</b> (state diagram)', 'States, transitions labelled <i>event [guard] / action</i>.', 'A ' + L('finite-state-machines', 'finite state machine') + ' to cover with graph and logic criteria — ' + L('fsm-testing', 'FSM testing') + ', ' + L('logic-in-fsms', 'logic in FSMs') + '.'],
      ['<b>Class diagram</b>', 'Boxes for classes (fields, methods); arrows for inheritance, association, aggregation.', 'Guides ' + L('class-integration-test-order', 'integration order') + ' and reasoning about ' + L('oo-essentials', 'inheritance and polymorphism') + '.'],
      ['<b>Sequence diagram</b>', 'Objects as columns; messages as arrows down the page in time order.', 'A source of integration scenarios between objects.'],
    ] },
    { t: 'callout', kind: 'pitfall', html: 'A diagram is a model, not the software. The book stresses that one artifact can have several different graph abstractions, and tests derived from a model are only as good as the model’s faithfulness to the code.' },
    { t: 'h', text: 'Activity diagram → graph, in one line' },
    { t: 'p', html: 'Actions become nodes, arrows become edges, the start dot is the initial node and the end bullseye the final node; a decision diamond is just a node with two out-edges labelled by guards. Every test scenario is then a ' + L('graph-paths-and-cycles', 'path') + ' from start to end.' },
    { t: 'quiz', q: 'Which UML diagram maps most directly onto a finite state machine?', choices: ['Class diagram', 'Statechart', 'Use case diagram', 'Sequence diagram'], answer: 1, why: 'A statechart is literally states plus event-triggered transitions — an (extended) FSM.' },
  ],
});

/* =====================================================================
   TOOLKIT · LANGUAGES, MACHINES & LIMITS
   ===================================================================== */

concepts.push({
  id: 'regular-expressions',
  title: 'Regular Expressions',
  module: 'toolkit-languages',
  kind: 'refresher',
  hook: 'A regex is a tiny pattern language — sequence, choice (|), repetition (*) — that describes a set of strings. The book also uses it to describe sets of paths.',
  aliases: ['regex', 'regular expression', 'Kleene star', 'closure operator'],
  prereqs: ['sets'],
  related: ['grammars-bnf', 'finite-state-machines', 'path-expressions', 'regex-and-fsm-grammars'],
  bookRef: 'Background (used in §2.7 path expressions and §5.1.1, §5.5)',
  takeaways: [
    'Three core operations: concatenation (ab), choice (a|b) and repetition (a*, zero or more).',
    'Extras are shorthand: a+ (one or more), a? (optional), [0-9] (one of a range), a{3} (exactly three).',
    'A regex denotes a set (language) of strings; a string either matches or not — the regex acts as a recognizer.',
    'Regexes cannot count nesting (balanced brackets); for that you need a grammar.',
  ],
  peek: [
    { t: 'table', head: ['Pattern', 'Matches'], rows: [
      ['ab', 'a then b'], ['a|b', 'a or b'], ['a*', 'zero or more a'], ['a+', 'one or more a'],
      ['a?', 'zero or one a'], ['(ab)*', '“”, ab, abab, …'], ['[0-9]{3}', 'exactly three digits'],
    ] },
    { t: 'widget', type: 'fnd-regex-lab', config: { pattern: '(ab)*c', strings: ['c', 'abc', 'ababc', 'abac'] } },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'A regular expression is a compact description of <i>which strings are legal</i>. Testers use that two ways: as a checklist of shapes to generate (each part of the pattern suggests a test) and as a judge that accepts or rejects an input.' },
    { t: 'p', html: 'Everything is built from three operations. <b>Concatenation</b>: <code>ab</code> means a followed by b. <b>Choice</b>: <code>a|b</code> means a or b. <b>Repetition</b> (the “Kleene star” or closure): <code>a*</code> means zero or more copies of a. Parentheses group. Everything else is shorthand.' },
    { t: 'widget', type: 'fnd-regex-lab', config: { pattern: '[0-9]{5}', strings: ['12345', '1234', '12345-6789', '1234a', '22030-1234'], expect: { '12345': true, '1234': false, '12345-6789': true, '1234a': false, '22030-1234': true } }, caption: 'Goal: accept 5-digit codes optionally followed by a dash and 4 digits. Fix the pattern until every goal is met.' },
    { t: 'callout', kind: 'book', html: 'The book writes commands like <code>(G s n | B t n)*</code>: any sequence of “G” commands and “B” commands with their arguments. In §2.7 it writes <b>path expressions</b> over edge names with the same ideas, using + for choice and a superscript * for repetition — see ' + L('path-expressions', 'path expressions') + '.' },
    { t: 'compare', items: [
      { title: 'Regex is enough for…', html: 'flat formats: dates, identifiers, phone numbers, command sequences, the set of paths of a graph.' },
      { title: 'You need a grammar for…', html: 'nesting: balanced parentheses, arithmetic expressions, programming languages, XML. See ' + L('grammars-bnf', 'BNF grammars') + '.' },
    ] },
    { t: 'p', html: 'Regular expressions and ' + L('finite-state-machines', 'finite state machines') + ' describe exactly the same family of languages: for every regex there is an FSM that recognises it, and vice versa. The syntax package uses this in ' + L('regex-and-fsm-grammars', 'regex and FSM grammars') + '.' },
    { t: 'exercise', prompt: 'Write a regex for the target in the lab above (five digits, optionally a dash and four more digits).', hint: 'Make the dash-and-four-digits part a group, then make the group optional.', solution: '<code>[0-9]{5}(-[0-9]{4})?</code>' },
    { t: 'quiz', q: 'Which strings does <code>a(b|c)*d</code> match?', choices: ['ad', 'abcbd', 'abd', 'abdd'], answer: [0, 1, 2], why: 'An a, then any number (including zero) of b’s and c’s in any order, then exactly one d. “abdd” has an extra d.' },
  ],
});

concepts.push({
  id: 'grammars-bnf',
  title: 'Grammars and BNF',
  module: 'toolkit-languages',
  kind: 'refresher',
  hook: 'A grammar is a recipe for building every valid string of a language by repeatedly replacing names with their definitions.',
  aliases: ['BNF', 'Backus-Naur form', 'context-free grammar', 'nonterminal', 'start symbol', 'grammar derivation'],
  prereqs: ['regular-expressions'],
  related: ['bnf-coverage', 'syntax-based-testing', 'generator-vs-recognizer', 'input-grammars'],
  bookRef: 'Background (notation from §5.1.1, pp. 170–172)',
  takeaways: [
    'Rules have the form <code>name ::= alternative | alternative</code>; quoted symbols are terminals, bare names are nonterminals.',
    'A derivation starts at the start symbol and rewrites one nonterminal at a time until only terminals remain.',
    'Used forwards, a grammar is a generator of test inputs; used backwards (parsing), it is a recognizer.',
    'The book’s superscripts: * zero or more, + one or more, n exactly n, a–b between a and b repetitions.',
  ],
  peek: [
    { t: 'code', lang: 'bnf', src: 'time   ::= hour ":" minute\nhour   ::= digit | "1" digit | "2" low\nminute ::= high digit' },
    { t: 'p', html: '<b>Terminals</b> (quoted) appear in the final string; <b>nonterminals</b> (names) must be rewritten; each alternative is a <b>production</b>. A <b>derivation</b> rewrites from the <b>start symbol</b> (the first rule) down to terminals only.' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'A grammar is like a family of fill-in-the-blank templates. “A time is an <i>hour</i>, a colon and a <i>minute</i>.” Then each blank has its own templates, until every blank is filled with actual characters.' },
    { t: 'widget', type: 'fnd-bnf-derive', config: {}, caption: 'Click alternatives to derive a 24-hour time, step by step. Then press “Generate” to watch the grammar act as a generator.' },
    { t: 'definition', term: 'Grammar vocabulary', html: 'A grammar has a <b>start symbol</b>; a set of <b>nonterminals</b> (symbols that must be rewritten, written on the left of ::=) and <b>terminals</b> (literal symbols, in quotes); and <b>productions</b> (rules) saying what each nonterminal may be rewritten to. A <b>derivation</b> is a sequence of rewrites from the start symbol to a string of terminals.' },
    { t: 'callout', kind: 'book', html: 'BNF stands for Backus–Naur Form. The book adds repetition superscripts: <code>digit*</code> (zero or more), <code>digit+</code> (one or more), <code>digit<sup>3</sup></code> (exactly three), <code>digit<sup>1–3</sup></code> (one to three). Our widget writes these out as explicit rules instead.' },
    { t: 'compare', items: [
      { title: 'Generator', html: 'Derive strings from the grammar → valid test inputs. Coverage criteria say which rules your derivations must use (' + L('bnf-coverage', 'BNF coverage') + ').' },
      { title: 'Recognizer', html: 'Given a string, decide whether the grammar can derive it (parsing). Lets you check whether an input is valid. See ' + L('generator-vs-recognizer', 'generators vs. recognizers') + '.' },
    ] },
    { t: 'p', html: 'Grammars are the heart of ' + L('syntax-based-testing', 'syntax-based testing') + ': programming languages, input formats (' + L('input-grammars', 'input grammars') + ', XML schemas) and even mutation operators are all defined over a grammar.' },
    { t: 'quiz', q: 'Using the time grammar, which of these can be derived?', choices: ['7:05', '19:59', '24:00', '09:30'], answer: [0, 1], why: 'hour is a single digit, “1” digit, or “2” followed by 0–3, so 7 and 19 work but 24 does not; minute needs a first digit 0–5 then any digit. “09” is not an hour here: a leading zero is only allowed via a single digit.' },
  ],
});

const DEMO_FSM = {
  states: [{ id: 'Off', x: 0.06, y: 0.5, initial: true, final: true }, { id: 'Idle', x: 0.4, y: 0.5 }, { id: 'Playing', x: 0.86, y: 0.12 }, { id: 'Paused', x: 0.86, y: 0.88 }],
  transitions: [
    { from: 'Off', to: 'Idle', event: 'power' }, { from: 'Idle', to: 'Off', event: 'power' },
    { from: 'Idle', to: 'Playing', event: 'play' }, { from: 'Playing', to: 'Paused', event: 'pause' },
    { from: 'Paused', to: 'Playing', event: 'play' }, { from: 'Playing', to: 'Idle', event: 'stop' }, { from: 'Paused', to: 'Idle', event: 'stop' },
  ],
};

concepts.push({
  id: 'finite-state-machines',
  title: 'Finite State Machines',
  module: 'toolkit-languages',
  kind: 'refresher',
  hook: 'An FSM is a machine with a handful of modes (states) and rules for which event moves it from one mode to another.',
  aliases: ['FSM', 'finite state machine', 'state machine', 'state transition', 'guard condition', 'finite automaton'],
  prereqs: ['directed-graphs'],
  related: ['fsm-testing', 'logic-in-fsms', 'regular-expressions', 'uml-basics'],
  bookRef: 'Background for §2.5.2 and §3.5',
  takeaways: [
    'States are nodes; transitions are edges labelled by the event that triggers them.',
    'A transition may have a guard (a condition that must be true) and an action (what happens).',
    'There is one initial state; some notations mark final (accepting) states.',
    'Because an FSM is a graph, graph criteria apply (cover every state, every transition); its guards are predicates, so logic criteria apply too.',
  ],
  peek: [
    { t: 'p', html: 'States + transitions <i>event [guard] / action</i>. The machine is always in exactly one state; an event either fires a matching transition or is ignored.' },
    { t: 'widget', type: 'fnd-fsm-sim', config: { ...DEMO_FSM, height: 190 } },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'A media player, a traffic light, a login screen, a TCP connection: each is “in” one mode at a time and reacts to events differently depending on the mode. Pressing <i>play</i> means something different when the player is off. That mode-dependence is exactly where bugs hide.' },
    { t: 'widget', type: 'fnd-fsm-sim', config: DEMO_FSM, caption: 'Drive the player. Which event sequence uses every transition at least once?' },
    { t: 'definition', term: 'Finite state machine', html: 'A finite set of <b>states</b>, one <b>initial state</b>, and <b>transitions</b> between states. A transition is triggered by an <b>event</b>; it may carry a <b>guard</b> (a precondition that must hold for the transition to fire) and an <b>action</b>. Some uses also mark <b>final</b> (accepting) states.' },
    { t: 'p', html: 'Notation varies (UML statecharts, automata, state tables), but every version is a ' + L('directed-graphs', 'directed graph') + ' with labelled edges. So the book covers FSMs twice: with graph criteria in ' + L('fsm-testing', 'FSM testing') + ', and by treating guards as predicates in ' + L('logic-in-fsms', 'logic in FSMs') + '.' },
    { t: 'callout', kind: 'aside', html: 'An FSM used as a <i>recognizer</i> reads a string of events and accepts it if it ends in a final state. The languages FSMs recognise are exactly those described by ' + L('regular-expressions', 'regular expressions') + '.' },
    { t: 'exercise', prompt: 'Find an event sequence that, starting from Off, uses all 7 transitions of the player.', hint: 'You must leave Playing twice (pause, stop) and leave Paused twice (play, stop).', solution: 'power, play, pause, play, stop, play, pause, stop, power — 9 events, ending back in Off.' },
    { t: 'quiz', q: 'The player is Paused. You press <i>power</i>. What happens in this model?', choices: ['It turns Off', 'It goes Idle', 'Nothing: there is no power transition from Paused', 'It crashes'], answer: 2, why: 'Only Off and Idle have power transitions. Whether ignoring it is correct is a question for the specification — a classic thing to test.' },
  ],
});

concepts.push({
  id: 'xml-basics',
  title: 'XML and Schemas',
  module: 'toolkit-languages',
  kind: 'refresher',
  hook: 'XML is text with nested, named tags. A schema is a grammar for XML — which is why the book tests XML inputs with grammar-based techniques.',
  aliases: ['XML', 'XML schema', 'XSD', 'well-formed XML', 'valid XML document'],
  prereqs: ['grammars-bnf'],
  related: ['input-grammars', 'invalid-input-generation', 'web-services-testing'],
  bookRef: 'Background for §5.5 and §7.2.3',
  takeaways: [
    'Well-formed: tags nest and close properly. Valid: also obeys a schema.',
    'A schema says which elements may appear, in what order, how often (minOccurs/maxOccurs) and with what data types.',
    'A schema is a grammar, so you can derive valid documents from it and mutate it to get invalid ones.',
  ],
  peek: [
    { t: 'code', lang: 'text', src: '<playlist owner="ana">\n  <song><title>Blue</title><seconds>215</seconds></song>\n  <song><title>Rain</title><seconds>187</seconds></song>\n</playlist>' },
    { t: 'p', html: '<b>Well-formed</b> = properly nested and closed. <b>Valid</b> = also matches the schema (e.g. “a playlist has 1 or more songs; seconds is a positive integer”).' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Many programs talk to each other by exchanging XML documents. Each document is an input — and its schema tells you, like a grammar, what all the valid inputs look like.' },
    { t: 'code', lang: 'text', src: '<?xml version="1.0"?>\n<playlist owner="ana">\n  <song>\n    <title>Blue</title>\n    <seconds>215</seconds>\n  </song>\n</playlist>', caption: 'Elements (<song>…</song>), attributes (owner="ana") and text content, nested like a tree.' },
    { t: 'compare', items: [
      { title: 'Well-formed', html: 'Every start tag has a matching end tag, elements nest without overlapping, one root element. <code>&lt;a&gt;&lt;b&gt;&lt;/a&gt;&lt;/b&gt;</code> is not well-formed.' },
      { title: 'Valid', html: 'Well-formed <i>and</i> conforms to a schema (XSD or DTD): right elements, right order, right counts, right types.' },
    ] },
    { t: 'p', html: 'A schema fragment such as “<code>song</code> appears with <code>minOccurs=1 maxOccurs=unbounded</code>; <code>seconds</code> is a positive integer” is really a grammar rule: <code>playlist ::= song+</code>. The syntax package uses this to generate valid inputs and, by breaking rules on purpose, invalid ones — see ' + L('input-grammars', 'input grammars') + ' and ' + L('invalid-input-generation', 'invalid inputs') + '.' },
    { t: 'quiz', q: 'A document has a <code>&lt;seconds&gt;</code> value of “-3” but the schema requires a positive integer. The document is…', choices: ['neither well-formed nor valid', 'well-formed but not valid', 'valid but not well-formed', 'both'], answer: 1, why: 'The tags are fine (well-formed); the content breaks a schema type constraint (not valid). Such deliberately invalid inputs are great tests of error handling.' },
  ],
});

concepts.push({
  id: 'undecidability',
  title: 'Undecidability (why some questions have no algorithm)',
  module: 'toolkit-languages',
  kind: 'refresher',
  hook: 'Some questions no program can answer for every input — like “will this program ever reach line 42?”. That is a hard ceiling on what testing tools can promise.',
  aliases: ['undecidable', 'halting problem', 'decidable problem'],
  prereqs: [],
  related: ['testing-limits', 'infeasible-test-requirements', 'generator-vs-recognizer', 'equivalent-mutants'],
  bookRef: 'Background (used in §1.2, §1.3, Ch. 5)',
  takeaways: [
    'A problem is undecidable if no algorithm answers it correctly for every input.',
    'The halting problem (“does program P stop on input x?”) is the classic example.',
    'In testing: finding all failures, detecting infeasible requirements, and generating/recognising adequate tests are undecidable in general.',
    '“Undecidable in general” does not mean “hopeless in practice”: tools solve many common cases, and humans decide the rest.',
  ],
  peek: [
    { t: 'p', html: '<b>Undecidable</b> = no algorithm can give the right yes/no answer for <i>every</i> input. Consequences for testing (all “in general”): you cannot automatically find all failures, decide whether a test requirement is feasible, or decide whether two programs (e.g. a mutant and the original) always behave the same.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'If a perfect “will this line ever run?” checker existed, you could feed it a program that runs line 42 only after finding a counterexample to some unsolved maths conjecture — and the checker would solve the conjecture. Questions about what programs <i>will do</i> are, in general, at least that hard.' },
    { t: 'steps', title: 'Why the halting problem is undecidable (sketch)', items: [
      { title: 'Suppose', html: 'someone gives you <code>halts(P, x)</code> that always correctly answers whether program P stops on input x.' },
      { title: 'Build a troublemaker', html: '<code>trouble(P)</code>: if <code>halts(P, P)</code> then loop forever, else stop.' },
      { title: 'Ask about itself', html: 'Does <code>trouble(trouble)</code> stop? If halts says “yes”, it loops; if “no”, it stops. Either way halts was wrong.' },
      { title: 'Conclude', html: 'No such <code>halts</code> can exist. Many other questions reduce to this one.' },
    ] },
    { t: 'table', head: ['Testing question', 'Where in the course'], rows: [
      ['Does this program have any failure?', L('testing-limits', 'limits of testing') + ' (§1.2)'],
      ['Is this test requirement satisfiable (feasible)?', L('infeasible-test-requirements', 'infeasible TRs') + ' (§1.3)'],
      ['Does this test set satisfy the criterion? / Generate one that does', L('generator-vs-recognizer', 'generators vs. recognizers') + ' (§1.3)'],
      ['Is this mutant equivalent to the original?', L('equivalent-mutants', 'equivalent mutants') + ' (Ch. 5)'],
      ['Is this node semantically reachable?', L('reachability', 'reachability') + ' (Ch. 2)'],
    ] },
    { t: 'callout', kind: 'pitfall', html: 'Undecidable does not mean “never answerable”. For a specific program, a human or a tool can often decide. It means no single algorithm works for <i>all</i> programs — so tools must sometimes say “don’t know”.' },
    { t: 'quiz', q: 'A vendor claims their tool “proves your program has no failures, for any Java program, fully automatically”. What is the right reaction?', choices: ['Plausible with enough computing power', 'Impossible in general: deciding absence of failures is undecidable', 'Plausible if the program is object-oriented', 'Plausible if the tests reach 100% coverage'], answer: 1, why: 'Finding all failures is undecidable in general. Real tools restrict the programs, the properties, or answer “unknown” sometimes.' },
  ],
});

/* =====================================================================
   TOOLKIT · CODE & PROGRAMS
   ===================================================================== */

concepts.push({
  id: 'java-essentials',
  title: 'Java Essentials for Reading the Book',
  module: 'toolkit-code',
  kind: 'refresher',
  hook: 'Enough Java to read every example in the book: types, arrays, loops, methods, static — and the traps that make classic faults.',
  aliases: ['Java syntax', 'Java arrays', 'zero-based indexing', 'static method', 'integer division'],
  prereqs: [],
  related: ['variables-and-scope', 'oo-essentials', 'exceptions-and-control-flow', 'junit-basics'],
  bookRef: 'Background (all code examples are in Java)',
  takeaways: [
    'Arrays are indexed from 0 to <code>length − 1</code>; starting a loop at 1 or running to <code>&lt;= length</code> are classic faults.',
    '<code>int / int</code> truncates; <code>%</code> keeps the sign of the left operand (−3 % 2 is −1).',
    'Compare strings and objects with <code>equals</code>, not <code>==</code>.',
    'A <code>static</code> method belongs to the class and is called without an object.',
  ],
  peek: [
    { t: 'code', lang: 'java', src: 'public static int sum(int[] a) {     // static: no object needed\n  int total = 0;\n  for (int i = 0; i < a.length; i++)  // indexes 0 .. a.length-1\n    total += a[i];\n  return total;\n}' },
    { t: 'p', html: 'Traps: 0-based arrays; <code>7 / 2 == 3</code>; <code>-3 % 2 == -1</code>; <code>s1 == s2</code> compares references, use <code>s1.equals(s2)</code>; <code>i++</code> vs <code>++i</code>.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'You do not need to write production Java for this course, but you must read small methods precisely, because the faults are often one character wide: <code>&lt;</code> vs <code>&lt;=</code>, <code>0</code> vs <code>1</code>, <code>&amp;&amp;</code> vs <code>||</code>.' },
    { t: 'code', lang: 'java', src: 'public class Stats {\n  // Effects: return the average of the values in a (a is non-null and non-empty)\n  public static double average(int[] a) {\n    int total = 0;                          // local variable, type int\n    for (int i = 0; i < a.length; i++) {    // classic counting loop\n      total += a[i];\n    }\n    return (double) total / a.length;       // cast first, or the division truncates\n  }\n}', numbers: true, caption: 'Types, a static method, an array, a for loop and a cast.' },
    { t: 'table', head: ['Construct', 'Meaning', 'Typical fault'], rows: [
      ['<code>int[] a; a.length; a[i]</code>', 'array of ints, its size, element i (0-based)', 'off-by-one bounds → missed element or <code>ArrayIndexOutOfBoundsException</code>'],
      ['<code>for (init; test; update)</code>', 'loop: init once, test before each pass, update after', 'wrong start, wrong comparison'],
      ['<code>a / b</code>, <code>a % b</code> on ints', 'integer quotient / remainder', 'lost fraction; negative remainders'],
      ['<code>x == y</code> on objects', 'same object (reference)?', 'use <code>equals</code> for content'],
      ['<code>i++</code>, <code>++i</code>', 'use-then-increment, increment-then-use', 'wrong value in an expression'],
      ['<code>static</code>', 'belongs to the class, not to an object', 'shared state between tests'],
      ['<code>null</code>', 'a reference to no object', '<code>NullPointerException</code>'],
    ] },
    { t: 'callout', kind: 'book', html: 'The book’s methods carry comments like <code>// Effects: if x == null throw NullPointerException else return …</code>. Those are informal specifications — see ' + L('preconditions-postconditions', 'preconditions and postconditions') + '. Its first fault example (numZero) is exactly the 0-based-array trap: see ' + L('fault-error-failure', 'fault, error, failure') + '.' },
    { t: 'quiz', q: 'What does <code>for (int i = 1; i &lt; a.length; i++)</code> fail to look at?', choices: ['the last element', 'the first element a[0]', 'nothing', 'every other element'], answer: 1, why: 'It starts at index 1, so a[0] is never examined.' },
    { t: 'quiz', q: 'In Java, what is <code>-7 % 2</code>?', choices: ['1', '-1', '0', '3'], answer: 1, why: 'The remainder takes the sign of the dividend: −7 = 2 · (−3) + (−1). So a test like <code>x % 2 == 1</code> is false for negative odd numbers — a common fault.' },
  ],
});

concepts.push({
  id: 'variables-and-scope',
  title: 'Variables, Scope and Parameter Passing',
  module: 'toolkit-code',
  kind: 'refresher',
  hook: 'A variable is a named box; its scope is where the name is visible. Data-flow testing tracks where boxes are written (defs) and read (uses).',
  aliases: ['variable scope', 'local variable', 'instance variable', 'pass by value', 'aliasing'],
  prereqs: ['java-essentials'],
  related: ['program-state', 'defs-and-uses', 'call-stack'],
  bookRef: 'Background for §2.2.2 and §2.3.2 (data flow)',
  takeaways: [
    'Local variables live inside a method call; fields (instance variables) live as long as the object; static fields live with the class.',
    'Java passes arguments by value — but for objects the value is a reference, so the callee can modify the caller’s object (aliasing).',
    'Writing a variable is a <b>def</b>, reading it is a <b>use</b>; data-flow criteria connect defs to uses.',
  ],
  peek: [
    { t: 'code', lang: 'java', src: 'int x = 5;        // def of x\nint y = x + 1;    // use of x, def of y\nif (y > 3) ...    // use of y' },
    { t: 'p', html: 'Scope: locals (one call), fields (one object), statics (the class). Java passes by value; object arguments are references, so two names can point at one object (aliasing).' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'A variable is a labelled box. Assignment puts a new value in the box (a <b>def</b>); reading the box is a <b>use</b>. Bugs happen when a box is read before the right value was put in, or overwritten too early. Data-flow testing follows values from the box where they were put to where they are read.' },
    { t: 'code', lang: 'java', src: 'class Counter {\n  private int count;             // field: lives as long as the object\n  static int created;            // static field: one per class\n\n  void addAll(int[] xs) {        // xs: parameter (a copy of the reference)\n    for (int i = 0; i < xs.length; i++) {  // i: local to the loop\n      count = count + xs[i];     // use of count, xs, i; def of count\n    }\n    xs[0] = 0;                   // modifies the caller\'s array! (aliasing)\n  }\n}', numbers: true },
    { t: 'table', head: ['Kind', 'Visible in', 'Lives for'], rows: [
      ['local variable / parameter', 'its block or method', 'one call'],
      ['field (instance variable)', 'all methods of the object', 'the object’s lifetime'],
      ['static field', 'the whole class', 'the program run'],
    ] },
    { t: 'p', html: 'Parameters are passed by value: the callee gets a copy. For a primitive that is a copy of the number; for an array or object it is a copy of the <i>reference</i>, so both caller and callee see the same object. Hidden sharing (aliasing) and fields that many methods def and use make faults that cross method boundaries — the subject of ' + L('coupling-du-pairs', 'coupling') + ' and ' + L('oo-coupling-dataflow', 'OO data flow') + '.' },
    { t: 'callout', kind: 'book', html: 'Chapter 2 formalises this: def(n) is the set of variables defined at node n, use(n) those used there, and a du-path goes from a def to a use without an intervening redefinition. See ' + L('defs-and-uses', 'defs and uses') + '.' },
    { t: 'quiz', q: 'In line 7 of the Counter example (<code>count = count + xs[i];</code>), which variables are used?', choices: ['count only', 'count, xs and i', 'xs and i only', 'none — it is a def'], answer: 1, why: 'The right-hand side reads count, xs and i (uses); the assignment then defines count. One statement can both use and define the same variable.' },
  ],
});

concepts.push({
  id: 'call-stack',
  title: 'Method Calls and the Call Stack',
  module: 'toolkit-code',
  kind: 'refresher',
  hook: 'When A calls B, A pauses, B gets a fresh frame of local variables, and B’s return resumes A. Call graphs and integration testing live here.',
  aliases: ['call stack', 'stack frame', 'caller and callee', 'actual parameter', 'formal parameter', 'recursion'],
  prereqs: ['variables-and-scope'],
  related: ['call-graphs', 'coupling-du-pairs', 'stubs-and-drivers', 'exceptions-and-control-flow'],
  bookRef: 'Background for §2.4 (call graphs, caller/callee, actual/formal parameters)',
  takeaways: [
    'Each call pushes a frame holding the callee’s parameters and locals; return pops it.',
    'The caller passes <b>actual</b> parameters; the callee receives them as <b>formal</b> parameters.',
    'A call graph records which methods can call which; integration testing checks these caller–callee interfaces.',
    'An exception pops frames until a matching catch is found.',
  ],
  peek: [
    { t: 'p', html: '<code>a()</code> calls <code>b(5)</code>: a’s frame stays on the stack, b gets a new frame with its formal parameter bound to the actual value 5; when b returns, its frame disappears and a continues after the call.' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'A stack of sticky notes. Calling a method puts a new note on top with that method’s own variables; you can only work on the top note. Returning throws the top note away and you resume the one below, exactly where you left off.' },
    { t: 'code', lang: 'java', src: 'static int area(int w, int h) { return w * h; }        // w, h: formal parameters\nstatic int total(int[] ws, int h) {\n  int sum = 0;\n  for (int w : ws) sum += area(w, h);                   // w, h: actual parameters\n  return sum;\n}\n// main calls total(new int[]{2, 3}, 4)', numbers: true },
    { t: 'steps', title: 'The stack during total({2,3}, 4)', items: [
      { title: 'Call total', html: 'Stack: [main, total(ws={2,3}, h=4, sum=0)].' },
      { title: 'First call to area', html: 'Stack: [main, total(sum=0, w=2), area(w=2, h=4)]. area returns 8 and its frame is popped.' },
      { title: 'Second call', html: 'Stack: [main, total(sum=8, w=3), area(w=3, h=4)] → returns 12.' },
      { title: 'Return', html: 'total returns 20 to main; its frame is popped.' },
    ] },
    { t: 'p', html: 'A <b>call graph</b> has methods as nodes and “may call” as edges (' + L('call-graphs', 'call graphs') + '). Faults at the boundary — wrong parameter order, wrong units, a caller ignoring a special return value — are integration faults (' + L('coupling-du-pairs', 'coupling') + '). When the callee is not ready, testers replace it with a stub; when the caller is missing, they write a driver (' + L('stubs-and-drivers', 'stubs and drivers') + ').' },
    { t: 'callout', kind: 'aside', html: '<b>Recursion</b> is a method calling itself; each level gets its own frame. Missing or wrong base cases produce a <code>StackOverflowError</code> — the stack runs out of notes.' },
    { t: 'quiz', q: 'In <code>area(w, h)</code> called from line 4, which are the formal parameters?', choices: ['the w and h declared in area’s signature', 'the w and h written in the call on line 4', 'ws and h', 'sum'], answer: 0, why: 'Formal parameters are the names in the callee’s declaration; actual parameters are the values/expressions supplied at the call site.' },
  ],
});

concepts.push({
  id: 'program-state',
  title: 'Program State',
  module: 'toolkit-code',
  kind: 'refresher',
  hook: 'A program’s state is a snapshot: the values of all live variables plus where execution is (the program counter). An error is simply a wrong state.',
  aliases: ['program state', 'program counter', 'execution trace', 'state of a program'],
  prereqs: ['variables-and-scope'],
  related: ['fault-error-failure', 'rip-model', 'observability-controllability'],
  bookRef: '§1.2, pp. 12–13 (state of numZero)',
  takeaways: [
    'State = values of all variables in scope + the program counter (PC: the statement about to execute).',
    'An execution is a sequence of states s₀, s₁, s₂, …',
    'A state is in error if it differs from the state the correct program would be in at that point — even if every value looks “reasonable”.',
    'The PC is part of the state, so skipping or taking a wrong statement is already an error.',
  ],
  peek: [
    { t: 'p', html: 'State = (variables in scope, PC). For a version of the book’s numZero at the loop test on the first pass: (x = [2,7,0], count = 0, i = 1, PC = loop test). The correct program would have i = 0 there, so this state is <b>in error</b>.' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'Pause a film: the frozen frame is the state — where every character is and which scene you are in. Pause a program: the values of all its variables and the line it is on.' },
    { t: 'definition', term: 'Program state', html: 'The values of all variables that are in scope, together with the <b>program counter</b> (PC), the location of the next statement to execute. A run of the program is a sequence of states.' },
    { t: 'widget', type: 'fnd-fault-stepper', config: { program: 'countZeros', input: { x: [2, 7, 0] }, challenges: false }, caption: 'Step through and watch the state. The right column shows the state the correct program would be in.' },
    { t: 'p', html: 'With the expected sequence of states in mind, an <b>error</b> is easy to define: the actual state differs from the expected one at the same point. If the correct run is s₀, s₁, s₂, … and the faulty run is s₀, s₂, s₃, …, then the second state of the faulty run is already in error (it skipped s₁). This is the heart of ' + L('fault-error-failure', 'fault, error, failure') + ' and the ' + L('rip-model', 'RIP model') + '.' },
    { t: 'callout', kind: 'pitfall', html: 'A state can be erroneous even if all its values are individually plausible: i = 1 is a perfectly fine integer; it is wrong only because the correct program would have i = 0 at that moment.' },
    { t: 'p', html: 'For objects, the fields are part of the state, which is why tests often need <b>prefix values</b> to put an object into the right state first (' + L('test-case-anatomy', 'test case anatomy') + '), and why hidden state lowers ' + L('observability-controllability', 'observability') + '.' },
    { t: 'quiz', q: 'Which of these belongs to the program state at a given moment?', choices: ['The values of the local variables in scope', 'The program counter', 'The source code comments', 'The values of fields of live objects'], answer: [0, 1, 3], why: 'Variables (locals and fields) plus the PC. Comments are part of the program text, not of its run-time state.' },
  ],
});

concepts.push({
  id: 'exceptions-and-control-flow',
  title: 'Exceptions and Control Flow',
  module: 'toolkit-code',
  kind: 'refresher',
  hook: 'An exception is a second exit door from a method. Control jumps from the throw to the nearest matching catch — skipping everything in between.',
  aliases: ['exception handling', 'try catch', 'throw statement', 'finally block', 'checked exception', 'NullPointerException'],
  prereqs: ['call-stack'],
  related: ['cfg-construction', 'preconditions-postconditions', 'junit-basics'],
  bookRef: 'Background (exceptions appear in §1.2, §2.3, §3.3)',
  takeaways: [
    '<code>throw</code> abandons the current statement; control goes to the nearest enclosing matching <code>catch</code>, popping frames on the way.',
    '<code>finally</code> runs whether or not an exception occurred.',
    'Checked exceptions must be declared or caught; unchecked ones (NullPointerException, ArrayIndexOutOfBoundsException) need not be.',
    'Exceptions add edges to control-flow graphs and are a legitimate expected result of a test.',
  ],
  peek: [
    { t: 'code', lang: 'java', src: 'try {\n  int v = Integer.parseInt(s);   // may throw NumberFormatException\n  use(v);                        // skipped if parseInt throws\n} catch (NumberFormatException e) {\n  report(s);\n} finally {\n  close();                       // always runs\n}' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Normal control flow goes statement to statement. An exception is an emergency exit: execution leaves immediately and resurfaces at the nearest handler — possibly several method calls up the ' + L('call-stack', 'call stack') + '.' },
    { t: 'code', lang: 'java', src: 'static int safeDiv(int a, int b) {\n  try {\n    return a / b;                 // ArithmeticException when b == 0\n  } catch (ArithmeticException e) {\n    return 0;\n  } finally {\n    log("done");                  // runs in both cases\n  }\n}', numbers: true },
    { t: 'list', items: [
      '<b>Unchecked</b> exceptions (subclasses of <code>RuntimeException</code>, e.g. <code>NullPointerException</code>, <code>ArrayIndexOutOfBoundsException</code>, <code>IllegalStateException</code>) may be thrown anywhere without declaration.',
      '<b>Checked</b> exceptions (e.g. <code>IOException</code>) must be caught or declared with <code>throws</code>.',
      'Specifications often promise exceptions: “if x == null throw NullPointerException”. Then the exception <i>is</i> the expected result — and a test should check that it happens.',
    ] },
    { t: 'h', text: 'Why testers care' },
    { t: 'list', items: [
      '<b>Graphs:</b> each statement that can throw adds an edge to the handler, so a ' + L('cfg-construction', 'control-flow graph') + ' with exceptions has more paths than it first appears.',
      '<b>Real disasters:</b> the Ariane 5 rocket was lost to an unhandled conversion exception in reused code (' + L('testing-levels', 'testing levels') + ').',
      '<b>Tests:</b> JUnit can assert that a call throws (' + L('junit-basics', 'JUnit') + ').',
    ] },
    { t: 'quiz', q: 'What does <code>safeDiv(7, 0)</code> return, and is “done” logged?', choices: ['Throws; nothing logged', 'Returns 0; “done” logged', 'Returns 0; nothing logged', 'Returns 7; “done” logged'], answer: 1, why: 'The division throws ArithmeticException, the catch returns 0, and finally runs before the method actually returns.' },
  ],
});

concepts.push({
  id: 'oo-essentials',
  title: 'Object-Oriented Essentials',
  module: 'toolkit-code',
  kind: 'refresher',
  hook: 'Objects bundle data with methods; classes inherit and override; one call can run different code depending on the object’s actual type.',
  aliases: ['inheritance', 'method overriding', 'method overloading', 'polymorphism', 'dynamic binding', 'subclass', 'encapsulation'],
  prereqs: ['java-essentials'],
  related: ['oo-testing-issues', 'oo-fault-types', 'yo-yo-graph', 'java-mutation-operators'],
  bookRef: 'Background for §2.4.2, §5.2.2 (OO mutation) and §7.1',
  takeaways: [
    '<b>Overriding</b>: a subclass redefines a method with the same signature. <b>Overloading</b>: same name, different parameter lists in one class.',
    'The <b>declared</b> (static) type decides what you may call; the <b>actual</b> (dynamic) type decides which overriding version runs — dynamic binding.',
    'Polymorphism: one variable can refer to objects of many subclasses.',
    'This flexibility is why OO code is harder to test: which code runs depends on objects created far away.',
  ],
  peek: [
    { t: 'code', lang: 'java', src: 'class Account { double fee() { return 2.0; } }\nclass Student extends Account { @Override double fee() { return 0.0; } }\nAccount a = new Student();   // declared type Account, actual type Student\na.fee();                      // 0.0 — dynamic binding picks Student.fee()' },
    { t: 'p', html: 'Overriding = same signature in a subclass (chosen at run time). Overloading = same name, different parameters (chosen at compile time).' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'A job title vs. a person. “Call the manager” (declared type) tells you what you can ask for; <i>which</i> manager answers (actual type) decides how it is handled. Swap in a different manager and the same request behaves differently.' },
    { t: 'code', lang: 'java', src: 'class Shape {\n  protected String name = "shape";\n  double area() { return 0; }\n  String describe() { return name + " with area " + area(); }\n}\nclass Square extends Shape {\n  private double side;\n  Square(double s) { side = s; name = "square"; }\n  @Override double area() { return side * side; }       // overriding\n  void scale(double k) { side *= k; }                    // overloading:\n  void scale(int k) { side *= k; }                       //   same name, other parameter type\n}\nShape s = new Square(3);\ns.describe();   // "square with area 9.0": describe() (inherited) calls the overriding area()', numbers: true },
    { t: 'table', head: ['Term', 'Meaning'], rows: [
      ['class / object', 'blueprint / an instance with its own field values'],
      ['encapsulation', 'fields hidden behind methods (<code>private</code>), so state changes only through the interface'],
      ['inheritance', '<code>Square extends Shape</code>: Square gets Shape’s fields and methods'],
      ['overriding', 'subclass redefines an inherited method with the same signature'],
      ['overloading', 'several methods with the same name but different parameter lists'],
      ['polymorphism', 'a variable of type Shape may hold any subclass object'],
      ['dynamic binding', 'the overriding version is chosen at run time from the actual type'],
      ['abstract class / interface', 'types that declare methods without (fully) implementing them'],
    ] },
    { t: 'callout', kind: 'pitfall', html: 'Line 13 is the subtle part: <code>describe()</code> is defined in Shape but calls <code>area()</code>, which runs Square’s version. Reading Shape alone, you would mispredict the behaviour. Following such calls up and down the hierarchy is the “yo-yo” problem — see ' + L('yo-yo-graph', 'the yo-yo graph') + ' and ' + L('oo-fault-types', 'OO fault types') + '.' },
    { t: 'quiz', q: '<code>Shape s = new Square(2); s.area();</code> — which <code>area()</code> runs?', choices: ['Shape.area(), because s is declared as Shape', 'Square.area(), because the object is a Square', 'Neither: compile error', 'Both'], answer: 1, why: 'Dynamic binding uses the actual type of the object. The declared type only decides that calling area() is allowed.' },
  ],
});

concepts.push({
  id: 'preconditions-postconditions',
  title: 'Preconditions, Postconditions and Contracts',
  module: 'toolkit-code',
  kind: 'refresher',
  hook: 'A contract: the caller promises the precondition, the method promises the postcondition. The book’s “// Effects:” comments are such contracts.',
  aliases: ['precondition', 'postcondition', 'class invariant', 'design by contract', 'effects clause'],
  prereqs: ['implication'],
  related: ['test-oracles', 'functionality-based-idm', 'logic-from-specifications', 'test-case-anatomy'],
  bookRef: 'Background (Effects comments throughout; §3.4, §4.1.2)',
  takeaways: [
    'Precondition: what must be true when the method is called. Postcondition: what the method guarantees afterwards.',
    'Contract = pre → post: if the caller keeps its promise, the method must keep its own.',
    'Expected results of tests come from postconditions; good input blocks come from preconditions.',
    'A total specification says what happens for every input (often by promising an exception); a partial one leaves some inputs undefined.',
  ],
  peek: [
    { t: 'code', lang: 'java', src: '// Requires: none\n// Effects:  if x == null throw NullPointerException\n//           else return the number of 0s in x\npublic static int numZeros(int[] x)' },
    { t: 'p', html: 'Precondition = caller’s obligation; postcondition = method’s promise. pre → post. Tests take their expected results from the postcondition.' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'A vending machine contract: <i>if</i> you insert enough money and pick an available item (precondition), <i>then</i> you get that item and correct change (postcondition). If you insert a button instead of a coin, the machine owes you nothing.' },
    { t: 'code', lang: 'java', src: '// Requires: amount > 0\n// Modifies: this.balance\n// Effects:  if amount > balance throw InsufficientFundsException\n//           else balance = old balance - amount, returns new balance\npublic int withdraw(int amount)', caption: 'A Liskov-style specification (requires / modifies / effects), the style the book’s comments follow.' },
    { t: 'list', items: [
      '<b>Precondition</b> (requires): constraints on inputs and object state that the caller must establish.',
      '<b>Postcondition</b> (effects): the outputs, state changes and exceptions the method guarantees.',
      '<b>Class invariant</b>: a property every public method preserves (e.g. 0 ≤ size ≤ capacity).',
    ] },
    { t: 'h', text: 'Why testers care' },
    { t: 'list', items: [
      '<b>Expected results</b> come from the postcondition — without a spec, you cannot say whether an output is a failure (' + L('test-oracles', 'test oracles') + ').',
      '<b>Input blocks</b>: preconditions and postconditions suggest how to partition inputs (' + L('functionality-based-idm', 'functionality-based IDM') + ').',
      '<b>Predicates</b>: preconditions are boolean expressions to cover with logic criteria (' + L('logic-from-specifications', 'logic from specifications') + ').',
      '<b>Ambiguity is a fault source</b>: “return the elements in either list” — duplicates? order? null lists? Writing tests exposes such gaps early.',
    ] },
    { t: 'callout', kind: 'pitfall', html: 'Testing a method with inputs that violate its precondition is not wrong, but the “expected result” is then whatever the spec says for that case — and if the spec says nothing, the test has no oracle. Turning preconditions into explicit exceptions (a total spec) makes such tests meaningful.' },
    { t: 'quiz', q: 'For <code>withdraw</code> above, which is a sensible expected result for balance = 50, amount = 80?', choices: ['returns -30', 'throws InsufficientFundsException, balance stays 50', 'returns 50', 'undefined — any behaviour is fine'], answer: 1, why: 'The effects clause promises the exception when amount &gt; balance; nothing says the balance changes in that case.' },
  ],
});

concepts.push({
  id: 'junit-basics',
  title: 'JUnit Basics',
  module: 'toolkit-code',
  kind: 'refresher',
  hook: 'JUnit turns a test case into a method the computer can run and judge: set up, act, assert. A red result means a failure was observed.',
  aliases: ['JUnit', 'unit testing framework', 'assertEquals', 'test fixture', 'xUnit'],
  prereqs: ['java-essentials'],
  related: ['test-case-anatomy', 'test-activities', 'regression-testing'],
  bookRef: 'Background (JUnit mentioned in §1.1.1; executable test scripts, §1.2)',
  takeaways: [
    'A test is a method marked <code>@Test</code>; assertions compare actual with expected results.',
    'Set-up (<code>@BeforeEach</code>/<code>@Before</code>) and tear-down (<code>@AfterEach</code>/<code>@After</code>) hold shared prefix and exit steps.',
    'A test class or suite is a test set; the runner executes it and reports passes and failures automatically.',
    'Automated tests make regression testing cheap: rerun everything after every change.',
  ],
  peek: [
    { t: 'code', lang: 'java', src: '@Test\npublic void countsLeadingZero() {\n  assertEquals(1, Counter.numZeros(new int[]{0, 7, 2}));  // expected, actual\n}' },
    { t: 'p', html: 'Arrange (prefix) → Act (test case values) → Assert (expected result). The runner reports green (pass) or red (failure).' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Running tests by hand and eyeballing output is slow and error-prone. JUnit lets you write each test as code, so a computer can run hundreds of them in seconds and tell you exactly which ones failed — the book’s <b>executable test script</b>.' },
    { t: 'code', lang: 'java', src: 'import static org.junit.jupiter.api.Assertions.*;\nimport org.junit.jupiter.api.*;\n\nclass BoundedStackTest {\n  private BoundedStack s;\n\n  @BeforeEach void setUp() { s = new BoundedStack(2); }   // shared prefix\n\n  @Test void popReturnsLastPushed() {\n    s.push("a"); s.push("b");                             // test case values\n    assertEquals("b", s.pop());                           // expected result\n  }\n\n  @Test void pushOnFullStackThrows() {\n    s.push("a"); s.push("b");\n    assertThrows(IllegalStateException.class, () -> s.push("c"));\n  }\n\n  @AfterEach void tearDown() { s = null; }                // exit step\n}', numbers: true, caption: 'JUnit 5 style. JUnit 4 uses @Before / @After and @Test(expected = …) for exceptions.' },
    { t: 'table', head: ['JUnit piece', 'Part of a test case (book §1.2)'], rows: [
      ['<code>@BeforeEach</code> code, earlier calls', 'prefix values'],
      ['the call under test and its arguments', 'test case values'],
      ['first argument of <code>assertEquals</code>', 'expected result'],
      ['calls that fetch the result (<code>pop()</code>, getters)', 'verification values'],
      ['<code>@AfterEach</code> code', 'exit commands'],
      ['the test class / suite', 'test set'],
    ] },
    { t: 'p', html: 'See ' + L('test-case-anatomy', 'test case anatomy') + ' for these parts. Because the tests are code, they can be rerun after every change at almost no cost — the basis of ' + L('regression-testing', 'regression testing') + '.' },
    { t: 'callout', kind: 'pitfall', html: 'A test with no assertion “passes” whenever the code does not crash — it checks almost nothing. And an assertion that compares the wrong thing gives false confidence. The expected result must come from the specification, not from running the code and copying its output.' },
    { t: 'quiz', q: '<code>assertEquals(3, list.size())</code> fails with “expected 3 but was 2”. What does that tell you?', choices: ['There is a fault in assertEquals', 'A failure was observed; the fault may be in the code or in the test’s expectation', 'The test passed', 'The list has 3 elements'], answer: 1, why: 'The test observed behaviour different from the expected result: a failure. Debugging must now locate the fault — sometimes the expectation itself is wrong.' },
  ],
});

concepts.push({
  id: 'http-web-basics',
  title: 'HTTP and Web Basics',
  module: 'toolkit-code',
  kind: 'refresher',
  hook: 'The web is request → response over HTTP. Each request is mostly stateless, so apps fake memory with sessions and cookies — a rich source of faults.',
  aliases: ['HTTP', 'HTTP request', 'web session', 'cookie', 'URL query string', 'GET and POST'],
  prereqs: [],
  related: ['web-testing', 'web-services-testing', 'observability-controllability'],
  bookRef: 'Background for §7.2',
  takeaways: [
    'A browser sends a request (method, URL, headers, maybe a body); the server answers with a status code and content.',
    'GET asks for something (parameters in the URL); POST sends data in the body.',
    'HTTP itself is stateless; sessions and cookies carry state between requests.',
    'Users can jump anywhere (back button, typed URLs, edited parameters), so web apps face inputs and orders nobody designed for.',
  ],
  peek: [
    { t: 'code', lang: 'text', src: 'GET /cart?item=42&qty=2 HTTP/1.1      → 200 OK  (HTML page)\nPOST /checkout   body: card=…          → 302 Found → /thanks\nCookie: session=ab12…                  (how the server remembers you)' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'HTTP is like ordering at a counter where the clerk forgets you after each order. To remember your basket, the shop hands you a numbered ticket (a cookie with a session id) and you show it every time.' },
    { t: 'table', head: ['Piece', 'Example', 'Testing angle'], rows: [
      ['Request method', 'GET, POST', 'GET parameters are visible and editable in the URL'],
      ['URL + query string', '<code>/cart?item=42&amp;qty=2</code>', 'users can type any value — even ones the form never offers'],
      ['Status code', '200 OK, 302 redirect, 404 not found, 500 server error', 'a 500 is an easily observed failure'],
      ['Cookie / session', '<code>session=ab12…</code>', 'expired, missing or shared sessions'],
      ['Body / content', 'HTML, JSON or XML', 'web services exchange XML/JSON messages'],
    ] },
    { t: 'p', html: 'Because each request is a separate input, a web app can receive them in any order: pressing Back, reopening an old tab, or typing a URL that skips a step (going straight to <code>/checkout</code>). The book’s ' + L('web-testing', 'web testing') + ' chapter builds tests around these “operational transitions”. Machine-to-machine ' + L('web-services-testing', 'web services') + ' exchange XML messages (' + L('xml-basics', 'XML') + ').' },
    { t: 'callout', kind: 'key', html: 'Web apps typically have low ' + L('observability-controllability', 'observability and controllability') + ': much of the state lives on the server, in sessions and databases, out of the tester’s direct view and reach.' },
    { t: 'quiz', q: 'A shop’s form only offers quantities 1–5 in a drop-down, and the request is <code>GET /add?qty=3</code>. Should you test <code>qty=-1</code>?', choices: ['No, the drop-down prevents it', 'Yes — anyone can edit the URL and send it', 'Only in system testing', 'Only with a browser'], answer: 1, why: 'The request is just text; a user (or attacker) can bypass the form and send any value. The server must validate it.' },
  ],
});

/* =====================================================================
   THE BIG PICTURE · Chapter 1
   ===================================================================== */

concepts.push({
  id: 'why-test',
  title: 'Why Test? (and why this course is organised the way it is)',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Software runs your car, bank and phone, and testing is the industry’s main way to judge it. A few ideas let you design good tests for almost anything.',
  aliases: ['why test', 'purpose of testing', 'software testing'],
  prereqs: [],
  related: ['testing-limits', 'four-structures', 'beizer-maturity', 'test-activities'],
  bookRef: 'Ch. 1 intro, pp. 3–4',
  takeaways: [
    'Testing is the primary way the industry evaluates software under development — and it takes a large share of the effort.',
    'Every developer wears the tester’s hat: whoever designs an artifact is often best placed to test it.',
    'The book’s big claim: a handful of coverage criteria over four structures (input space, graphs, logic, syntax) cover almost all testing techniques.',
    'Testing is measurable and repeatable when you use criteria — not a matter of luck or talent.',
  ],
  peek: [
    { t: 'p', html: 'Testing evaluates software by running it. It is expensive (up to half of development cost) and can never be complete, so the course teaches <b>coverage criteria</b>: rules that pick a small, meaningful set of tests and tell you when to stop. All criteria are applied to just ' + L('four-structures', 'four structures') + ': input spaces, graphs, logic expressions and syntax.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', title: 'A working engineer’s view', html: 'Your manager asks, “Is it ready to ship?” Without a testing method you can only say “I tried some things and it seemed fine.” With one you can say “Every branch and every boundary of the input domain is exercised; three requirements are untestable and here is why.” That difference — between a feeling and an argument — is what this course gives you.' },
    { t: 'p', html: 'A modern car contains dozens of processors, a household many more, and all of them run software that users simply assume will never fail. Careful design and good process help, but the main way organisations actually <i>evaluate</i> software before release is testing: running it and checking what it does.' },
    { t: 'predict', q: 'You are asked to test a method that takes two <code>int</code> arguments. Roughly how many different input pairs exist?', reveal: 'About 2³² × 2³² ≈ 1.8 × 10¹⁹. Even at a billion tests per second you would need over 500 years. So the real question of testing is never “how do I try everything?” but “<b>which few inputs</b> should I try, and how do I know I have tried enough?” See ' + L('testing-limits', 'the limits of testing') + '.' },
    { t: 'h', text: 'The book’s central idea' },
    { t: 'p', html: 'Textbooks used to present dozens of unrelated techniques: one for requirements, another for code, another for designs. Ammann and Offutt noticed they share a few skeletons. Model the artifact as one of ' + L('four-structures', 'four structures') + ' — an <b>input space</b>, a <b>graph</b>, a <b>logical expression</b> or a <b>syntactic description</b> — then apply that structure’s coverage criteria. Learn the four, and you can test code, designs, specifications, web apps or embedded systems with the same toolbox.' },
    { t: 'widget', type: 'fnd-course-map', config: {}, caption: 'The whole course on one table. Click around; you will come back to this map at the end of the module.' },
    { t: 'callout', kind: 'book', html: 'The book defines a <b>test engineer</b> as an IT professional in charge of technical test activities — designing inputs, producing values, running scripts, analysing and reporting results — and a <b>test manager</b> as the person who sets test policy and process. It stresses that every engineer sometimes plays the test engineer role.' },
    { t: 'h', text: 'Roadmap of this module' },
    { t: 'list', ordered: true, items: [
      'What can go wrong inside a program: ' + L('fault-error-failure', 'fault, error, failure') + ' and the ' + L('rip-model', 'RIP model') + '.',
      'What a test really is: ' + L('test-case-anatomy', 'its parts') + ', and how ' + L('observability-controllability', 'observability and controllability') + ' affect it.',
      'How testing fits into development: ' + L('test-activities', 'activities') + ', ' + L('testing-levels', 'levels') + ', ' + L('beizer-maturity', 'mindsets') + '.',
      'The core machinery: ' + L('test-requirement', 'test requirements') + ', ' + L('coverage-criterion', 'criteria') + ', ' + L('coverage-level', 'coverage level') + ', ' + L('infeasible-test-requirements', 'infeasibility') + ', ' + L('subsumption', 'subsumption') + '.',
      'The map of the course and some older vocabulary you will still hear at work.',
    ] },
    { t: 'quiz', q: 'Which statement best captures the book’s organising idea?', choices: ['Every artifact needs its own special testing technique', 'Testing is mostly about tools and automation', 'A few criteria over four abstract structures cover most techniques', 'Testing should start only after the code is finished'], answer: 2, why: 'Part II of the book has exactly four chapters — one per structure — because the authors found those four models suffice to describe nearly all coverage criteria.' },
  ],
});

concepts.push({
  id: 'testing-limits',
  title: 'What Testing Can and Cannot Do',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Testing can show that failures exist, never that they don’t. Inputs are effectively infinite and finding all failures is undecidable — so we need criteria.',
  aliases: ['limits of testing', 'exhaustive testing', 'complete testing', 'presence not absence of bugs'],
  prereqs: ['why-test'],
  related: ['undecidability', 'coverage-criterion', 'beizer-maturity', 'infeasible-test-requirements'],
  bookRef: '§1.2 (p. 11) and §1.3 (p. 16)',
  takeaways: [
    'Testing shows the presence of failures, not their absence.',
    'Finding all failures in a program is undecidable in general.',
    '“Complete testing”, “exhaustive testing” and “full coverage” are ill-defined: the input space is effectively infinite.',
    'A test that finds a failure is often called “successful” or “effective” — a level-2 phrasing the book still uses.',
  ],
  peek: [
    { t: 'p', html: 'Passing tests never prove correctness: as Dijkstra put it, testing can “show the presence of bugs, but never to show their absence.” Inputs are effectively infinite (a compiler accepts any string!), and finding all failures is ' + L('undecidability', 'undecidable') + '. Criteria give a principled, finite selection and a stopping rule.' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'Searching a forest for a lost hiker: if you find them, you know they were there. If you search all day and find nobody, you only know they were not where you looked. Tests are the places you looked.' },
    { t: 'p', html: 'Edsger Dijkstra famously observed that program testing can “show the presence of bugs, but never to show their absence.” A passing test suite tells you that the inputs you tried behaved; it says nothing directly about the inputs you did not try.' },
    { t: 'predict', q: 'How many possible inputs does a Java compiler have?', reveal: 'Not “all Java programs” — <i>all strings</i>, since the compiler must also reject garbage sensibly. That set is limited only by the maximum file size: effectively infinite and impossible to enumerate.' },
    { t: 'h', text: 'Two fundamental limits' },
    { t: 'compare', items: [
      { title: 'Too many inputs', html: 'For most programs the input space is astronomically large or infinite, so “test every input” (exhaustive testing) is impossible. Terms like “complete testing” and “full coverage” are therefore ill-defined unless you say <i>complete with respect to what</i>.' },
      { title: 'No perfect algorithm', html: 'Deciding whether a program has any failure is ' + L('undecidability', 'undecidable') + ' in general (a result due to Howden). No tool can find all failures in all programs.' },
    ] },
    { t: 'callout', kind: 'key', html: 'This is why ' + L('coverage-criterion', 'coverage criteria') + ' exist: since we cannot test everything, we need a principled way to choose a finite set of tests, and an objective rule for when to stop.' },
    { t: 'callout', kind: 'book', html: 'Testers often call a test that finds a failure a “successful” or “effective” test. The book notes this is level-2 thinking (see ' + L('beizer-maturity', 'Beizer’s levels') + ') but still a useful way to talk.' },
    { t: 'quiz', q: 'A team’s 2,000 tests all pass. What can they correctly conclude?', choices: ['The software is correct', 'The software has no faults on any input', 'The software behaved as expected on those 2,000 tests', 'Further testing is pointless'], answer: 2, why: 'Passing tests only show correct behaviour on the inputs tried. How much confidence that gives depends on how well the tests were chosen — which is what criteria are for.' },
  ],
});

concepts.push({
  id: 'fault-error-failure',
  title: 'Fault, Error, Failure',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'A fault is the mistake sitting in the code; an error is a wrong internal state it causes; a failure is wrong behaviour you can see from outside.',
  aliases: ['software fault', 'software error', 'software failure', 'error state', 'bug (fault)', 'defect'],
  prereqs: ['program-state'],
  related: ['rip-model', 'testing-vs-debugging', 'program-state'],
  bookRef: '§1.2, pp. 12–13 (Defs 1.3–1.5)',
  takeaways: [
    '<b>Fault</b>: a static defect in the software (it is in the text of the program).',
    '<b>Error</b>: an incorrect internal state that manifests a fault.',
    '<b>Failure</b>: external, incorrect behaviour with respect to the requirements or expected behaviour.',
    'A fault can execute without causing an error, and an error can occur without causing a failure.',
    'Software faults are human design mistakes — they don’t wear out or appear spontaneously like hardware faults.',
  ],
  peek: [
    { t: 'table', head: ['Term', 'Where it lives', 'Example (countZeros starting at i = 1)'], rows: [
      ['Fault', 'in the code (static)', '<code>for (int i = 1; …)</code> should start at 0'],
      ['Error', 'in the running state', 'i = 1 on the first iteration where i should be 0'],
      ['Failure', 'in the observable output', 'countZeros([0, 7, 2]) returns 0 instead of 1'],
    ] },
  ],
  body: [
    { t: 'callout', kind: 'analogy', title: 'The doctor analogy', html: 'A patient arrives with symptoms — those are <b>failures</b>, what the outside world sees. The doctor orders tests for anomalous internal conditions — high blood pressure, irregular heartbeat — those are <b>errors</b>. The root cause the doctor is hunting for is the <b>fault</b>. One difference: software faults are design mistakes made by people; they don’t develop through wear and tear.' },
    { t: 'p', html: 'Here is a version of the book’s classic numZero example. The comment states what the method should do; the code has a one-character mistake.' },
    { t: 'code', lang: 'java', src: 'public static int countZeros(int[] x) {\n  // Effects: if x == null throw NullPointerException\n  //          else return the number of occurrences of 0 in x\n  int count = 0;\n  for (int i = 1; i < x.length; i++) {\n    if (x[i] == 0) {\n      count++;\n    }\n  }\n  return count;\n}', numbers: true, highlight: [5] },
    { t: 'predict', q: 'Predict the output of countZeros([2, 7, 0]) and countZeros([0, 7, 2]). Is either a failure? Is the fault executed in both?', reveal: '[2, 7, 0] returns 1 — correct! [0, 7, 2] returns 0 — wrong, a <b>failure</b>. The fault (starting at i = 1) executes in <i>both</i> runs, and both runs pass through an <b>error state</b> (i = 1 where it should be 0). Only in the second does the error reach the output.' },
    { t: 'widget', type: 'fnd-fault-stepper', config: { program: 'countZeros', input: { x: [2, 7, 0] } }, caption: 'Step through both inputs. The state table compares the faulty run with the correct run, side by side.' },
    { t: 'definition', term: 'Fault, error, failure (Defs. 1.3–1.5)', html: 'A <b>software fault</b> is a static defect in the software. A <b>software error</b> is an incorrect internal state that is the manifestation of some fault. A <b>software failure</b> is external, incorrect behaviour with respect to the requirements or other description of the expected behaviour.' },
    { t: 'p', html: 'To see the error you need the program’s ' + L('program-state', 'state') + ': the values of x, count, i and the program counter. At the loop test of the first iteration with x = [2, 7, 0], the state is (x = [2,7,0], count = 0, i = 1, PC = loop test). The correct program would have i = 0 there, so this state is in error — even though count is still (coincidentally) right. In general, if the required state sequence is s₀, s₁, s₂, … and the actual one is s₀, s₂, s₃, …, the actual second state is in error.' },
    { t: 'callout', kind: 'pitfall', html: 'Everyday speech says “bug” or “error” for all three. Keep them apart: you <i>observe</i> failures, you <i>infer</i> errors, and you <i>fix</i> faults. A test can only ever detect a failure directly.' },
    { t: 'callout', kind: 'book', html: 'The book takes these terms from the dependability community. Separating fault from failure is, in its words, the first step from level-0 to level-1 thinking (' + L('beizer-maturity', 'Beizer’s levels') + ').' },
    { t: 'quiz', q: 'In <code>maxOf</code>, <code>int max = 0;</code> should be <code>int max = a[0];</code>. For input [3, 5] the method returns 5 (correct). Which happened?', choices: ['Fault only — no error, no failure', 'Fault and error, but no failure', 'Fault, error and failure', 'Nothing: the code is correct for this input'], answer: 1, why: 'Right after line 4 the state has max = 0 where the correct program has max = 3: an error. On the first loop pass max becomes 3 in both programs, so the error is masked and the output is right: no failure.' },
    { t: 'exercise', prompt: 'For countZeros, can you find an input where the fault is executed but the state is never in error?', hint: 'Which statement contains the fault, and does every run execute it?', solution: 'No. The faulty initialiser <code>i = 1</code> runs on every call (even for an empty or null array), and the correct program would always have i = 0 at that point, so every run reaches an error state immediately. Errors without failure are common, however: any array whose first element is not 0.' },
  ],
});

concepts.push({
  id: 'rip-model',
  title: 'The RIP Model: Reachability, Infection, Propagation',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'For a test to reveal a fault, three things must happen: the fault must be Reached, the state must be Infected, and the infection must Propagate to the output.',
  aliases: ['RIP model', 'fault/failure model', 'reachability infection propagation', 'error masking'],
  prereqs: ['fault-error-failure'],
  related: ['killing-mutants', 'observability-controllability', 'short-circuit-evaluation', 'mutation-intuition'],
  bookRef: '§1.2, p. 13',
  takeaways: [
    '<b>Reachability</b>: the test executes the location of the fault.',
    '<b>Infection</b>: after that, the program state is incorrect (an error).',
    '<b>Propagation</b>: the infected state leads to incorrect output (a failure).',
    'Many inputs reach a fault but don’t infect; many infections are masked before the output. Good tests are designed to force all three.',
    'RIP also applies to faults of omission: skipping missing code leaves the program counter wrong.',
  ],
  peek: [
    { t: 'list', ordered: true, items: [
      '<b>R</b>each the faulty location.',
      '<b>I</b>nfect the state (it differs from the correct program’s state).',
      '<b>P</b>ropagate the bad state to an observable output.',
    ] },
    { t: 'p', html: 'Miss any one and the test passes despite the fault. Example: ticketPrice uses <code>age &lt; 12</code> instead of <code>&lt;=</code>: age 30 reaches but doesn’t infect; age 12 as a student infects but the price is 6 anyway (no propagation); age 12, not a student, fails.' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'A smoke detector in a closed room. The fire must start in that room (<b>reach</b>), actually produce smoke (<b>infect</b>), and the smoke must get to the detector before someone opens a window (<b>propagate</b>). Miss any step and the alarm stays silent.' },
    { t: 'p', html: 'The ' + L('fault-error-failure', 'fault/error/failure') + ' vocabulary explains <i>what</i> goes wrong. RIP explains <i>when a test will notice</i>. Here is a small method with an off-by-one comparison:' },
    { t: 'code', lang: 'java', src: 'public static int ticketPrice(int age, boolean student) {\n  // Effects: if age < 0 return -1 (invalid input)\n  //          else children (12 and under) and students pay 6; others pay 12\n  if (age < 0) {\n    return -1;\n  }\n  boolean child = age < 12;          // FAULT: should be age <= 12\n  int price = 12;\n  if (child || student) {\n    price = 6;\n  }\n  return price;\n}', numbers: true, highlight: [7] },
    { t: 'predict', q: 'Before using the widget: which inputs (age, student) would you choose so that (1) the fault is not reached, (2) it is reached but nothing goes wrong, (3) the state goes wrong but the output is right, (4) the output is wrong?', reveal: '(1) age = −3: returns at line 5. (2) age = 30 (or 5): <code>age &lt; 12</code> and <code>age &lt;= 12</code> agree. (3) age = 12, student = true: child is false instead of true, but <code>child || student</code> is true either way. (4) age = 12, student = false: price 12 instead of 6.' },
    { t: 'widget', type: 'fnd-fault-stepper', config: { programs: ['ticketPrice', 'maxOf', 'countZeros', 'absDiff'] }, caption: 'Try to tick all four outcomes for each program. Some are impossible for some programs — open “why?” to see the reason.' },
    { t: 'definition', term: 'The fault/failure (RIP) model', html: 'Three conditions must hold for a failure to be observed: (1) <b>Reachability</b> — the location(s) in the program containing the fault must be reached; (2) <b>Infection</b> — after executing that location, the program state must be incorrect; (3) <b>Propagation</b> — the infected state has to spread onward until at least one output of the program is wrong.' },
    { t: 'h', text: 'Faults of omission' },
    { t: 'p', html: 'What if the fault is code that is <i>missing</i>? In absDiff, the line <code>if (d &lt; 0) d = -d;</code> was forgotten. There is no faulty statement to execute — but when execution passes the spot, the program counter goes straight to <code>return</code> while the correct program would be at the missing <code>if</code>. Since the PC is part of the ' + L('program-state', 'state') + ', the state is infected. Try it in the widget: absDiff(7, 2) is infected but correct; absDiff(2, 7) fails.' },
    { t: 'callout', kind: 'key', title: 'Why RIP matters later', html: 'RIP is the theory behind ' + L('mutation-intuition', 'mutation testing') + ': a test “strongly kills” a mutant only with R, I and P; “weakly kills” it with R and I alone (' + L('killing-mutants', 'killing mutants') + '). It also guides automatic test-data generation and explains why ' + L('observability-controllability', 'observability') + ' matters: low observability blocks propagation.' },
    { t: 'callout', kind: 'book', html: 'The model was developed independently by Offutt (reachability, sufficiency, necessity) and Morell (execution, infection, propagation); the book merges the most descriptive names into R–I–P.' },
    { t: 'quiz', q: 'A test executes the faulty line, the state differs from the correct program’s state, but the test passes. Which RIP condition failed?', choices: ['Reachability', 'Infection', 'Propagation', 'None — this cannot happen'], answer: 2, why: 'Reached and infected, but the error was masked or overwritten before reaching any output, so it did not propagate.' },
    { t: 'exercise', prompt: 'For maxOf (<code>int max = 0;</code> instead of <code>int max = a[0];</code>), describe in RIP terms exactly which non-empty arrays reveal the fault.', hint: 'When does max = 0 differ from max = a[0]? When does that difference survive the loop?', solution: 'Reach: every call. Infect: a[0] ≠ 0. Propagate: the faulty max stays 0 only if no element exceeds 0, i.e. every element is negative (then the correct answer is negative but the faulty one returns 0). So exactly the non-empty arrays with all elements &lt; 0 fail. (The empty array also fails: the spec demands an exception, the faulty code returns 0.)' },
  ],
});

concepts.push({
  id: 'testing-vs-debugging',
  title: 'Testing vs. Debugging',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Testing runs the software to find failures; debugging starts from a failure and hunts for the fault. Different activities, different skills.',
  aliases: ['debugging', 'test failure'],
  prereqs: ['fault-error-failure'],
  related: ['beizer-maturity', 'rip-model'],
  bookRef: '§1.2, p. 13 (Defs 1.6–1.8)',
  takeaways: [
    '<b>Testing</b>: evaluating software by observing its execution.',
    '<b>Test failure</b>: an execution that results in a failure.',
    '<b>Debugging</b>: the process of finding a fault, given a failure.',
    'Relating a failure back to its fault is often hard — RIP explains why: many inputs touch a fault without exposing it.',
  ],
  peek: [
    { t: 'compare', items: [
      { title: 'Testing', html: 'Run the software and observe. Goal: provoke failures (or gain confidence). Output: failing tests.' },
      { title: 'Debugging', html: 'Start from a failure, reason backwards through errors to the fault. Output: a located (and fixed) fault.' },
    ] },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'A smoke alarm (testing) tells you there is a fire somewhere. Firefighters searching room by room for its source (debugging) are doing a different job — one that is much easier when the alarm was placed well.' },
    { t: 'definition', term: 'Testing, test failure, debugging (Defs. 1.6–1.8)', html: '<b>Testing</b>: evaluating software by observing its execution. <b>Test failure</b>: execution that results in a failure. <b>Debugging</b>: the process of finding a fault given a failure.' },
    { t: 'p', html: 'Testing produces failures; debugging consumes them. Their difficulty is linked: for a given fault, only some inputs trigger a failure (the ' + L('rip-model', 'RIP conditions') + '), and the failure may surface far from the fault — in another method, or many steps later. A well-designed test that fails close to the fault, with a clear expected result, makes debugging cheap.' },
    { t: 'callout', kind: 'pitfall', title: 'Level-0 thinking', html: 'Treating testing and debugging as the same thing — “I ran it, it crashed, I poked at it until it didn’t” — is exactly Beizer’s level 0 (' + L('beizer-maturity', 'maturity levels') + '). It leaves no record of what was tested and no idea of what remains untested.' },
    { t: 'quiz', q: 'A developer adds print statements to find out why the invoice total is wrong. What activity is this?', choices: ['Testing', 'Debugging', 'Validation', 'Static testing'], answer: 1, why: 'The failure (wrong total) is already known; they are locating the fault. That is debugging.' },
  ],
});

concepts.push({
  id: 'test-case-anatomy',
  title: 'Anatomy of a Test Case',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'A test is more than an input: prefix values to set up, test case values, an expected result, and postfix values to see the result and clean up.',
  aliases: ['test case', 'test case values', 'expected results', 'prefix values', 'postfix values', 'verification values', 'exit commands', 'test set', 'executable test script'],
  prereqs: ['program-state'],
  related: ['observability-controllability', 'junit-basics', 'test-oracles', 'coverage-criterion'],
  bookRef: '§1.2, pp. 13–15 (Defs 1.9–1.19)',
  takeaways: [
    '<b>Test case values</b>: the inputs needed to complete some execution of the software under test.',
    '<b>Expected results</b>: what the program produces if and only if it behaves as intended.',
    '<b>Prefix values</b> put the software in the right state; <b>postfix values</b> come after: <b>verification values</b> (to see the result) and <b>exit commands</b> (to end or stabilise).',
    'A <b>test case</b> is all of these together; a <b>test set</b> is a set of test cases — and coverage is a property of test sets.',
    'An <b>executable test script</b> is a test case prepared to run automatically and produce a report.',
  ],
  peek: [
    { t: 'table', head: ['Part', 'Purpose', 'Phone example'], rows: [
      ['Prefix values', 'reach the needed state', 'switch the phone on'],
      ['Test case values', 'the inputs under test', 'dial a long-distance number'],
      ['Expected results', 'what correct software produces', 'the call connects'],
      ['Verification values', 'make the result visible', 'press “talk” to see the outcome'],
      ['Exit commands', 'end / restore stable state', 'press “end”'],
    ] },
    { t: 'p', html: 'Test case = all of the above. Test set = a set of test cases. Executable test script = a test case that runs automatically and reports.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'To test whether a car’s cruise control holds 100 km/h, “100” is the interesting input — but first you must start the car and drive at speed (prefix), then watch the speedometer (verification), then switch it off and stop (exit). Real tests are little scripts, not single values.' },
    { t: 'widget', type: 'fnd-test-anatomy', config: { scenario: 'lock' }, caption: 'Label each line of a test for a smart lock. When all are right you will see it assembled as a JUnit test.' },
    { t: 'definition', term: 'Parts of a test (Defs. 1.9–1.18)', html: '<b>Test case values</b>: the input values necessary to complete some execution of the software under test. <b>Expected results</b>: the result that will be produced when executing the test if and only if the program satisfies its intended behaviour. <b>Prefix values</b>: inputs required to drive the software into the right state for accepting the test case values. <b>Postfix values</b>: inputs sent after the test case values, split into <b>verification values</b> (needed to see the results) and <b>exit commands</b> (needed to terminate the program or return it to a stable state). A <b>test case</b> is composed of test case values, expected results, prefix values and postfix values. A <b>test set</b> is simply a set of test cases.' },
    { t: 'callout', kind: 'book', html: 'When it is clear from context, the book (like most people) says “test case” when it means just the test case values. Watch for that shortcut in later chapters.' },
    { t: 'p', html: 'What counts as “one execution” varies: for a batch program it is one run; for a web app it might be generating part of a page or a whole purchase; for avionics a single frame or a whole flight. The prefix and postfix parts exist precisely because of ' + L('observability-controllability', 'controllability and observability') + ': prefixes give control over the state, verification values give observation of the result.' },
    { t: 'widget', type: 'fnd-test-anatomy', config: { scenario: 'stack' }, caption: 'A second scenario, this time a unit test of a bounded stack.' },
    { t: 'h', text: 'Automate it' },
    { t: 'p', html: 'An <b>executable test script</b> (Def. 1.19) is a test case prepared so it runs automatically and produces a report: run with the values, collect results, compare with the expected results, report. Shell scripts, input files or frameworks such as ' + L('junit-basics', 'JUnit') + ' do this. The book’s advice: automate unless the cost outweighs the benefit — e.g. a test that will run only once, or automation that needs skills the team lacks.' },
    { t: 'callout', kind: 'key', html: 'Coverage is a property of a <b>test set</b>, not of a single test. One test rarely satisfies a criterion; the set does. Keep that in mind when you meet ' + L('coverage-criterion', 'coverage criteria') + '.' },
    { t: 'quiz', q: 'To test a thermostat’s “eco mode”, you power it on and set the time (1), press ECO (2), read the target temperature from its display menu (3), expect 18 °C (4), and power it off (5). Which numbers are postfix values?', choices: ['1 and 2', '3 and 5', '2 and 4', 'only 5'], answer: 1, why: 'Postfix values come after the test case values: reading the display is a verification value (3) and powering off is an exit command (5). (1) is the prefix, (2) the test case value, (4) the expected result.' },
  ],
});

concepts.push({
  id: 'observability-controllability',
  title: 'Observability and Controllability',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Can you feed the software the inputs you need (controllability)? Can you see what it did (observability)? Low either way makes testing hard.',
  aliases: ['observability', 'controllability', 'software observability', 'software controllability'],
  prereqs: ['test-case-anatomy'],
  related: ['rip-model', 'testability', 'real-time-testing', 'web-testing'],
  bookRef: '§1.2, p. 14 (Defs 1.11–1.12)',
  takeaways: [
    '<b>Observability</b>: how easy it is to observe the program’s behaviour — outputs, effects on the environment, other components.',
    '<b>Controllability</b>: how easy it is to provide the program with the needed inputs — values, operations, behaviours.',
    'Embedded, distributed, component-based and web software often score low on both.',
    'Fixes include simulation, test harnesses, stubs and extra observation points; prefix and postfix values in tests exist for the same reason.',
  ],
  peek: [
    { t: 'compare', items: [
      { title: 'Controllability (getting inputs in)', html: 'Keyboard input: easy. A sensor reading during a train derailment: hard or impossible — simulate it.' },
      { title: 'Observability (getting results out)', html: 'A printed number: easy. A changed motor voltage or a hidden database row: hard — add probes or queries.' },
    ] },
  ],
  body: [
    { t: 'callout', kind: 'analogy', title: 'The jelly-bean dilemma', html: 'Your job is to taste one Lemon bean. Lemon and Apricot beans are both yellow. Before tasting, how do you pick a Lemon one? You can’t fully <i>control</i> which flavour you get. That is a controllability problem — and it appears in software whenever you cannot directly set the conditions you want to test.' },
    { t: 'definition', term: 'Observability and controllability (Defs. 1.11–1.12)', html: '<b>Software observability</b>: the ease with which the behaviour of a program can be seen, through its outputs, its side effects on the environment, and its interaction with other hardware and software. <b>Software controllability</b>: the ease with which a program can be given the inputs it needs, whether those are values, operations or behaviours.' },
    { t: 'table', head: ['Kind of software', 'Controllability', 'Observability'], rows: [
      ['Pure function, keyboard input', 'high', 'high (a return value)'],
      ['Embedded controller (sensors → actuators)', 'low: inputs come from hardware, some are dangerous to create', 'low: output is a physical effect'],
      ['Web application', 'medium: users can send anything, but server state is hidden', 'low: state in sessions and databases'],
      ['Distributed / component-based system', 'low: timing and other components', 'low: behaviour spread over machines'],
    ] },
    { t: 'p', html: 'Remember the ' + L('rip-model', 'RIP model') + ': low controllability makes it hard to <b>reach</b> and <b>infect</b>; low observability makes it hard to see <b>propagation</b>. An error that propagates to a log file nobody checks is, for the test, as good as masked.' },
    { t: 'h', text: 'What engineers do about it' },
    { t: 'list', items: [
      '<b>Simulation and harnesses</b>: extra software that bypasses hardware or components that get in the way (simulated sensors, fake clocks).',
      '<b>Prefix and postfix values</b>: inputs that drive the system into the needed state and make its results visible (' + L('test-case-anatomy', 'test case anatomy') + ').',
      '<b>Stubs and drivers</b>: stand-ins for missing callers and callees (' + L('stubs-and-drivers', 'stubs and drivers') + ').',
      '<b>Design for testability</b>: expose state through getters, inject dependencies, log meaningfully (' + L('testability', 'testability') + ').',
    ] },
    { t: 'quiz', q: 'A method updates a private field and returns void. A fault corrupts the field only in rare cases. What mainly makes this hard to test?', choices: ['Low controllability', 'Low observability', 'Infeasible test requirements', 'Subsumption'], answer: 1, why: 'The effect is hidden inside the object; without a way to read the field (directly or through later behaviour), the test cannot see the error propagate.' },
  ],
});

concepts.push({
  id: 'test-activities',
  title: 'What Test Engineers Actually Do',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Design tests (from criteria or human insight), turn them into executable scripts, run them, evaluate the results — and automate the drudgery.',
  aliases: ['test engineer', 'test manager', 'test design', 'test automation', 'revenue task', 'excise task'],
  prereqs: ['test-case-anatomy'],
  related: ['coverage-criterion', 'junit-basics', 'test-process-lifecycle', 'regression-testing'],
  bookRef: '§1.1 (Fig. 1.1, pp. 4–5) and §1.1.3 (p. 10)',
  takeaways: [
    'Core activities: design test requirements → instantiate them as executable tests → execute against the software → evaluate the output.',
    'Test design can be criteria-based (systematic, needs technical skill) or human-based (domain knowledge, intuition).',
    'Excise tasks (rerunning, comparing outputs, maintaining scripts) should be automated; revenue tasks (designing good tests) need people.',
    'Test design is the most time-consuming part — and it can and should start early, alongside development.',
  ],
  peek: [
    { t: 'p', html: 'Design → instantiate → execute → evaluate, overseen by a test manager. <b>Revenue tasks</b> contribute directly to the solution (choosing what to test); <b>excise tasks</b> are necessary chores (rerunning, comparing, updating expected results) and are the ones to automate.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Think of a restaurant: deciding the menu (design), prepping ingredients into dishes (instantiation), serving (execution) and checking the plates that come back (evaluation). Washing dishes is essential but adds no flavour — that is an excise task, and you buy a dishwasher for it.' },
    { t: 'steps', title: 'The test engineer’s pipeline (book Fig. 1.1)', items: [
      { title: '1 · Design', html: 'Analyse the artifact and create <b>test requirements</b>, usually from a ' + L('coverage-criterion', 'coverage criterion') + '; human-based design adds domain knowledge and hunches about likely problems.' },
      { title: '2 · Instantiate', html: 'Turn requirements into concrete <b>test case values</b>, expected results, prefix and postfix values, and package them as <b>executable tests</b>.' },
      { title: '3 · Execute', html: 'Run the executable tests against the software <i>P</i> — ideally automatically.' },
      { title: '4 · Evaluate', html: 'Compare outputs with expected results, decide whether failures reveal faults, and report to developers and managers.' },
      { title: 'Manager', html: 'A test manager sets policy and process, talks to other managers and supports the engineers. One person may do all of these steps, or several people may share them.' },
    ] },
    { t: 'compare', items: [
      { title: 'Revenue tasks (people)', html: 'Contribute directly to the solution: choosing what to test, designing inputs that reveal faults, judging subtle results.' },
      { title: 'Excise tasks (automate!)', html: 'Necessary but add no value in themselves: compiling, rerunning tests, comparing actual vs expected outputs, updating scripts and expected-result files.' },
    ] },
    { t: 'p', html: 'Testing can consume up to half of development cost, more for safety-critical systems. Automating the excise tasks pays off four ways: less drudgery, more time for the interesting revenue work, fewer errors of omission (like forgetting to update an expected-results file), and less dependence on individual skill. Automation also makes ' + L('regression-testing', 'regression testing') + ' cheap. Even test <i>generation</i>, once purely manual, is increasingly supported by tools.' },
    { t: 'callout', kind: 'key', html: 'Most test effort goes into design and construction, not execution. Since tests can be designed as soon as a requirement or design exists, testing activities belong throughout development — not just at the end (' + L('testing-levels', 'testing levels') + ').' },
    { t: 'quiz', q: 'Which of these is an excise task?', choices: ['Deciding which boundary values to test', 'Rerunning 500 tests after a refactoring and comparing outputs', 'Identifying an ambiguity in the specification', 'Choosing a coverage criterion for a safety-critical module'], answer: 1, why: 'Rerunning and comparing is necessary but adds no insight; it is exactly what automation (e.g. JUnit) is for.' },
  ],
});

concepts.push({
  id: 'testing-levels',
  title: 'Testing Levels and the V-Model',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Each development step has a matching test level: requirements ↔ acceptance, architecture ↔ system, subsystems ↔ integration, modules ↔ module, code ↔ unit.',
  aliases: ['V-model', 'V model', 'acceptance testing', 'system testing', 'module testing', 'unit testing', 'intra-method testing', 'inter-class testing'],
  prereqs: ['test-activities'],
  related: ['integration-testing', 'regression-testing', 'verification-vs-validation', 'oo-testing-issues'],
  bookRef: '§1.1.1, pp. 5–8 (Fig. 1.2)',
  takeaways: [
    'Acceptance ↔ requirements; system ↔ architectural design; integration ↔ subsystem design (interfaces); module ↔ detailed design; unit ↔ implementation.',
    'Each level looks for different faults; some faults are cheap to find at one level and nearly impossible at another (Pentium: unit; Ariane 5: system; Mars mission: integration).',
    'Design tests alongside each development step — just writing them exposes requirement and design mistakes early.',
    'Regression testing re-tests after changes; OO adds intra-method, inter-method, intra-class and inter-class levels.',
  ],
  peek: [
    { t: 'table', head: ['Development step', 'Test level', 'Assesses software w.r.t.'], rows: [
      ['Requirements analysis', 'Acceptance', 'requirements (users’ needs)'],
      ['Architectural design', 'System', 'architectural design'],
      ['Subsystem design', 'Integration', 'subsystem design (interfaces)'],
      ['Detailed design', 'Module', 'detailed design'],
      ['Implementation', 'Unit', 'implementation'],
    ] },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'You test a bridge’s bolts in a lab, its girders on a rig, the joints as they are assembled, and finally drive trucks over the finished bridge. Each test level answers a different question, and a cracked bolt is far cheaper to find in the lab than by watching trucks.' },
    { t: 'widget', type: 'fnd-v-model', config: {}, caption: 'Click each level to see what it checks, who usually does it, and a real fault it would (or should) have caught.' },
    { t: 'definition', term: 'Test levels (book §1.1.1)', html: '<b>Acceptance testing</b>: assess software with respect to requirements. <b>System testing</b>: with respect to architectural design. <b>Integration testing</b>: with respect to subsystem design. <b>Module testing</b>: with respect to detailed design. <b>Unit testing</b>: with respect to implementation.' },
    { t: 'callout', kind: 'book', title: 'Units and modules', html: 'A <b>unit</b> (procedure) is one or more contiguous statements with a name others call: a method in Java, a function in C. A <b>module</b> is a collection of related units in a file, package or class. In this book <i>integration</i> testing means checking that module interfaces have consistent assumptions — not testing the whole integrated system, which is <i>system</i> testing.' },
    { t: 'h', text: 'Three expensive lessons' },
    { t: 'compare', items: [
      { title: 'Pentium, 1994 — a unit fault', html: 'A loop that filled a lookup table stopped too early, leaving 5 of 1,066 entries zero. Millions of system-level tests missed it; almost any unit-level coverage criterion would have caught it.' },
      { title: 'Mars mission, 1999 — an integration fault', html: 'One module produced thruster data in English units; the module receiving it expected metric. Each module was “right” on its own.' },
      { title: 'Ariane 5, 1996 — a system fault', html: 'A guidance function reused from Ariane 4 was correct for that rocket’s trajectory but hit an unhandled exception on Ariane 5’s. The system tests that would have exposed it were hard to run and were skipped.' },
    ] },
    { t: 'callout', kind: 'key', html: 'The levels differ less in <i>when</i> they happen than in <i>what kind of fault</i> they target, which depends on which artifact the tests are derived from. There are no shortcuts: every level matters.' },
    { t: 'p', html: 'Design tests concurrently with each development step, even though nothing runs yet: merely writing precise tests exposes requirement and design mistakes that otherwise look reasonable, and such mistakes become very expensive once they are spread through the code. Use-case analysis is one way requirements work and test planning come together.' },
    { t: 'h', text: 'Two more levels you will hear about' },
    { t: 'list', items: [
      '<b>Regression testing</b> (maintenance): after a change, re-test to make sure what worked still works — see ' + L('regression-testing', 'regression testing') + '.',
      '<b>Object-oriented levels</b>: <i>intra-method</i> (one method), <i>inter-method</i> (pairs of methods in one class), <i>intra-class</i> (a whole class, usually as call sequences), <i>inter-class</i> (several classes together). The first three refine unit/module testing; inter-class testing is integration testing.',
    ] },
    { t: 'callout', kind: 'pitfall', html: 'The V is not a call for a waterfall process. It just pairs each <i>kind</i> of development activity with the test level that checks it; iterative and agile processes have the same pairs, just in short cycles.' },
    { t: 'quiz', q: 'A payment module sends amounts in cents; the ledger module reads them as euros. Each module passes all its own tests. Which level should catch this?', choices: ['Unit', 'Module', 'Integration', 'Acceptance'], answer: 2, why: 'It is an inconsistent assumption at an interface between modules — the textbook integration fault (just like the Mars mission).' },
  ],
});

concepts.push({
  id: 'verification-vs-validation',
  title: 'Verification vs. Validation',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Verification: did we build it right (each phase meets the previous phase’s requirements)? Validation: did we build the right thing for its intended use?',
  aliases: ['verification', 'validation', 'IV&V', 'independent verification and validation'],
  prereqs: ['testing-levels'],
  related: ['static-vs-dynamic-testing', 'testing-levels'],
  bookRef: '§1.2, pp. 11–12 (Defs 1.1–1.2)',
  takeaways: [
    '<b>Validation</b>: evaluating software at the end of development to ensure compliance with intended usage.',
    '<b>Verification</b>: determining whether the products of a phase fulfil the requirements established in the previous phase.',
    'Verification is technical (needs knowledge of the artifacts); validation needs domain knowledge.',
    'IV&V = independent verification and validation, done by non-developers.',
  ],
  peek: [
    { t: 'compare', items: [
      { title: 'Verification', html: '“Built right?” Each phase’s product vs the previous phase’s requirements. Technical; artifact knowledge.' },
      { title: 'Validation', html: '“Right thing?” Finished software vs intended use. Needs domain experts (e.g. pilots for avionics).' },
    ] },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'A tailor <b>verifies</b> that the suit matches the measurements on the order form. The customer <b>validates</b> it by wearing it to the wedding. A suit can match every measurement and still be the wrong suit for a wedding.' },
    { t: 'definition', term: 'Validation and verification (Defs. 1.1–1.2)', html: '<b>Validation</b>: checking, once development is finished, that the software complies with its intended use. <b>Verification</b>: checking, for a given phase of the development process, that what the phase produced satisfies the requirements laid down in the phase before it.' },
    { t: 'p', html: 'On the ' + L('testing-levels', 'V-model') + ', verification is the horizontal check at each step (does this design meet those requirements? does this code meet that design?), while validation is acceptance at the top: does the finished system serve its users? Verification relies on technical knowledge of the artifacts; validation relies on knowledge of the application domain — validating flight software needs aerospace engineers and pilots.' },
    { t: 'callout', kind: 'book', title: 'IV&V', html: '“Independent verification and validation” is done by people who did not develop the software — a separate team in the project, another part of the company, or an outside organisation. Because it often starts only when the software is complete and is staffed by domain experts, IV&V tends to weigh validation more heavily than verification.' },
    { t: 'quiz', q: 'Checking that the class diagram implements every component named in the architecture document is…', choices: ['validation', 'verification', 'acceptance testing', 'debugging'], answer: 1, why: 'It compares one phase’s product (detailed design) with the previous phase’s requirements (architecture): verification.' },
  ],
});

concepts.push({
  id: 'beizer-maturity',
  title: 'Beizer’s Maturity Levels: Why Do We Test?',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Level 0: testing = debugging. 1: show it works. 2: show it fails. 3: reduce risk. 4: a mental discipline for quality. Your goal shapes your tests.',
  aliases: ['Beizer levels', 'testing maturity levels', 'test process maturity', 'level 4 thinking'],
  prereqs: ['testing-vs-debugging', 'testing-limits'],
  related: ['why-test', 'test-activities'],
  bookRef: '§1.1.2, pp. 8–10',
  takeaways: [
    'Level 0 — no difference between testing and debugging.',
    'Level 1 — show the software works: impossible to achieve, gives no stopping rule.',
    'Level 2 — show it doesn’t work: a valid but negative, adversarial goal.',
    'Level 3 — reduce the risk of using the software: testers and developers share one goal.',
    'Level 4 — testing is a mental discipline that helps everyone build higher-quality software.',
  ],
  peek: [
    { t: 'list', items: [
      '<b>0</b>: testing = debugging.',
      '<b>1</b>: purpose is to show the software works.',
      '<b>2</b>: purpose is to show it doesn’t work.',
      '<b>3</b>: purpose is to reduce the risk of using it.',
      '<b>4</b>: testing is a mental discipline that raises quality for all IT professionals.',
    ] },
  ],
  body: [
    { t: 'callout', kind: 'analogy', title: 'The spell-checker', html: 'You could think a spell-checker exists to find misspelled words. Its best purpose is to make you a better speller: every flagged word is a chance to learn. Level-4 testing is the same — testers help developers learn to produce better software.' },
    { t: 'widget', type: 'fnd-maturity-ladder', config: {}, caption: 'Read each rung, then classify the statements. Which rung describes your team?' },
    { t: 'h', text: 'Why each level gives way to the next' },
    { t: 'list', items: [
      '<b>Level 0</b> is the student habit: compile, try a few inputs, fix what breaks. It doesn’t separate a program’s wrong behaviour from the mistake inside it, and does little for reliability or safety.',
      '<b>Level 1</b> aims at correctness — but correctness is practically impossible to achieve or demonstrate. If no test fails, is the software good or are the tests bad? There is no stopping rule, so a test manager cannot say how much testing is left.',
      '<b>Level 2</b> aims at failures. A valid goal, but negative: it pits testers against developers (who naturally think at level 1), and still doesn’t say when to stop.',
      '<b>Level 3</b> starts from the realisation that ' + L('testing-limits', 'testing shows presence, not absence') + ' of failures, so using software always carries risk. Everyone now wants the same thing: lower risk — big for critical software, small for trivial software.',
      '<b>Level 4</b> treats testing as a discipline that raises quality; testers become technical leaders who measure and improve quality and train developers.',
    ] },
    { t: 'callout', kind: 'key', html: 'Coverage criteria are a level-3 tool: they give an objective, measurable stopping rule and let you trade testing cost against risk. The book’s ambition is to move you from level 0–2 to working at level 3 and thinking at level 4.' },
    { t: 'exercise', prompt: 'Your team is at level 2: testers are proud of bug counts, developers resent them. Name three concrete changes that would move it toward levels 3–4.', solution: 'Examples: (1) report risk and coverage (what is tested, what isn’t, how critical it is) instead of raw bug counts; (2) involve testers from requirements onward so test design exposes ambiguities early; (3) pair testers and developers on writing unit tests; (4) run root-cause reviews of failures to prevent classes of faults; (5) set shared quality goals and stopping rules based on coverage criteria.' },
    { t: 'quiz', q: '“We ran all our tests and nothing failed, so the product is correct.” Which level?', choices: ['0', '1', '2', '3'], answer: 1, why: 'The goal is to show the software works — level 1 — and it falls into exactly that level’s trap: no failures might mean weak tests.' },
  ],
});

const FLAVORS = 'Lemon (yellow), Pistachio (green), Cantaloupe (orange), Pear (white), Tangerine (orange), Apricot (yellow)';

concepts.push({
  id: 'test-requirement',
  title: 'Test Requirements',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'A test requirement is one specific thing your tests must hit — this branch true, this flavor tasted, this input block used. Criteria produce sets of them (TR).',
  aliases: ['test requirement', 'TR', 'test requirements set'],
  prereqs: ['test-case-anatomy'],
  related: ['coverage-criterion', 'coverage-level', 'infeasible-test-requirements'],
  bookRef: '§1.3, pp. 16–17 (Def 1.20)',
  takeaways: [
    'A test requirement is a concrete element of some software artifact that a test case is expected to satisfy or cover.',
    'They come in sets, written TR; a single test may satisfy several, and one requirement may be satisfied by several tests.',
    'TRs can come from code, designs, specification models or descriptions of the input space.',
    'The set TR depends on both the criterion and the specific artifact: “execute statement 42” only exists if there is a statement 42.',
  ],
  peek: [
    { t: 'p', html: 'A <b>test requirement</b> is a specific element of an artifact that a test must satisfy or cover. Examples: “decision d evaluates to true”, “method m is called”, “a Lemon bean is tasted”. A criterion applied to an artifact yields a set <i>TR</i>.' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', title: 'Testing jelly beans', html: 'You must quality-check bags of jelly beans in six flavours: ' + FLAVORS + '. A simple plan: taste one bean of each flavour. That plan creates six <b>test requirements</b> — “taste a Lemon”, “taste a Pistachio”, and so on. A test (tasting one bean) satisfies a requirement if it is the right flavour.' },
    { t: 'definition', term: 'Test requirement (Def. 1.20)', html: 'A test requirement is a concrete element of some software artifact that a test case is expected to satisfy or cover. A set of test requirements is written <i>TR</i>.' },
    { t: 'table', head: ['Criterion idea', 'Test requirements it produces'], rows: [
      ['Taste every flavour', 'one TR per flavour: 6 TRs'],
      ['Branch coverage', 'two TRs per decision: “evaluates to true” and “evaluates to false”'],
      ['Call coverage', 'one TR per method: “the method is called at least once”'],
      ['Input space partitioning', 'one TR per block (or per combination of blocks)'],
    ] },
    { t: 'p', html: 'TRs exist at every level of abstraction: statements and branches in code, calls in a design, transitions in a state machine, blocks of an ' + L('input-domain', 'input domain') + '. Later chapters generate TRs from all of these.' },
    { t: 'callout', kind: 'key', html: 'The artifact and the criterion together determine TR. “Taste a Purple bean” is not a requirement if the factory makes no purple beans; “execute statement 42” is meaningless for a 30-line program. Start with an artifact, choose a criterion, and the TR set follows.' },
    { t: 'callout', kind: 'aside', html: 'Usually each TR is satisfied by a single test. A few logic criteria are exceptions: their requirements ask for <i>pairs</i> of related tests (e.g. one where a clause is true and one where it is false, with everything else arranged just so).' },
    { t: 'quiz', q: 'Branch coverage on a method containing three if-statements (no loops, no other decisions) produces how many test requirements?', choices: ['3', '4', '6', '8'], answer: 2, why: 'Each decision yields two TRs (true and false): 3 × 2 = 6. (8 would be all combinations of outcomes — a much stronger requirement.)' },
  ],
});

concepts.push({
  id: 'coverage-criterion',
  title: 'Coverage Criteria',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'A coverage criterion is a recipe that generates test requirements systematically. It tells you which tests to write — and when you are done.',
  aliases: ['coverage criterion', 'coverage criteria', 'test criterion', 'adequacy criterion', 'satisfies a criterion'],
  prereqs: ['test-requirement'],
  related: ['coverage-level', 'subsumption', 'good-criterion-traits', 'four-structures'],
  bookRef: '§1.3, pp. 16–18 (Defs 1.21–1.22)',
  takeaways: [
    'A coverage criterion is a rule or collection of rules that impose test requirements on a test set.',
    'Test set T satisfies criterion C iff every tr in TR is satisfied by at least one test in T.',
    'Criteria give two things: a principled way to choose finitely many tests, and a stopping rule.',
    'Using criteria is “the best option available” rather than a proven guarantee of finding faults.',
  ],
  peek: [
    { t: 'p', html: '<b>Coverage criterion</b>: a rule (or rules) imposing test requirements on a test set. <b>Coverage</b>: T satisfies C iff for every tr ∈ TR some t ∈ T satisfies tr. Several tests may satisfy the same tr; that’s fine.' },
    { t: 'widget', type: 'fnd-coverage-meter', config: { preset: 'jellybeans', selected: ['b1', 'b2', 'b4'] } },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Without a criterion, “Have we tested enough?” has no answer — you stop when time runs out. A criterion turns that into a checklist you can measure: here are the requirements, here is which ones our tests meet. It is also a powerful thinking tool: each requirement points you at a place where faults may hide.' },
    { t: 'definition', term: 'Coverage criterion and coverage (Defs. 1.21–1.22)', html: 'A <b>coverage criterion</b> is a rule or collection of rules that impose test requirements on a test set. Given a set of test requirements <i>TR</i> for a coverage criterion <i>C</i>, a test set <i>T</i> <b>satisfies</b> <i>C</i> if and only if for every test requirement <i>tr</i> in <i>TR</i>, at least one test <i>t</i> in <i>T</i> exists such that <i>t</i> satisfies <i>tr</i>.' },
    { t: 'p', html: 'For the jelly beans, the “flavour criterion” yields TR = {flavour = Lemon, flavour = Pistachio, flavour = Cantaloupe, flavour = Pear, flavour = Tangerine, flavour = Apricot}. A test set of 12 beans — three Lemon, one Pistachio, two Cantaloupe, one Pear, one Tangerine, four Apricot — satisfies it: duplicates do no harm.' },
    { t: 'widget', type: 'fnd-coverage-meter', config: { preset: 'jellybeans' }, caption: 'Pick beans until every requirement is met… if you can. (Hint: look in the bag carefully.)' },
    { t: 'h', text: 'What criteria buy you' },
    { t: 'list', items: [
      '<b>Selection</b>: since ' + L('testing-limits', 'we cannot test every input') + ', the criterion decides which inputs are worth using.',
      '<b>A stopping rule</b>: when all requirements are met (or a target ' + L('coverage-level', 'coverage level') + ' is reached), testing by this criterion is done.',
      '<b>Assurance</b>: the testing community believes, with good experience behind it, that criteria make finding faults more likely and give informal assurance of quality. The book is honest that this is partly an article of faith — but the best option available.',
    ] },
    { t: 'callout', kind: 'book', html: 'The book defines every criterion in this same shape: a name, an acronym and a rule of the form “TR contains each …”. You will meet Node Coverage (NC), Edge Coverage (EC), Prime Path Coverage (PPC), Correlated Active Clause Coverage (CACC), Each Choice Coverage (ECC), Mutation Coverage and dozens more — all instances of this definition, organised by ' + L('four-structures', 'four structures') + '.' },
    { t: 'quiz', q: 'TR = {r1, r2, r3}. Test t1 satisfies r1 and r2; t2 satisfies r2; t3 satisfies r3. Which test sets satisfy the criterion?', choices: ['{t1}', '{t1, t3}', '{t2, t3}', '{t1, t2, t3}'], answer: [1, 3], why: 'A set satisfies C if every requirement is met by some member. {t1, t3} covers r1, r2, r3; adding t2 changes nothing. {t2, t3} misses r1.' },
  ],
});

concepts.push({
  id: 'coverage-level',
  title: 'Coverage Level',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Coverage level = requirements satisfied ÷ total requirements. A useful progress meter — but nobody knows how much worse 90% is than 100%.',
  aliases: ['coverage level', 'coverage percentage', 'coverage metric', 'test coverage'],
  prereqs: ['coverage-criterion'],
  related: ['infeasible-test-requirements', 'generator-vs-recognizer'],
  bookRef: '§1.3, p. 18 (Def 1.23)',
  takeaways: [
    'Coverage level = |TRs satisfied by T| / |TR|.',
    'Used as a compromise when full satisfaction is too expensive, and as a measurement of existing tests.',
    'With infeasible TRs, 100% is impossible; the honest maximum is |feasible TR| / |TR|.',
    'There is little data on how much weaker 90% or 75% coverage is than 100% — treat percentages with care.',
  ],
  peek: [
    { t: 'p', html: 'Coverage level = (number of TRs satisfied by T) / |TR|. Jelly beans with no Tangerine in the bag: at most 5/6 ≈ 83%.' },
    { t: 'widget', type: 'fnd-coverage-meter', config: { preset: 'branches', selected: ['t2'] } },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'A progress bar. Coverage tools report “branch coverage: 87%” and teams set targets like “80% before merge”. The number is useful — as long as you remember what it does and does not mean.' },
    { t: 'definition', term: 'Coverage level (Def. 1.23)', html: 'Given a set of test requirements <i>TR</i> and a test set <i>T</i>, the coverage level is the ratio of the number of test requirements satisfied by <i>T</i> to the size of <i>TR</i>.' },
    { t: 'widget', type: 'fnd-coverage-meter', config: { preset: 'branches' }, caption: 'Branch coverage of a small method. Try for 100%, then reveal the infeasible requirement.' },
    { t: 'p', html: 'Coverage level matters for two reasons. First, satisfying a criterion completely can be expensive, so teams settle for a target level. Second — and more important — some requirements <i>cannot</i> be satisfied at all (' + L('infeasible-test-requirements', 'infeasible TRs') + '), so 100% may be impossible. If the bag has no Tangerine beans, the flavour criterion tops out at 5/6 ≈ 83%.' },
    { t: 'callout', kind: 'pitfall', title: 'What a percentage hides', html: 'If your tests reach 85% branch coverage, what does that mean for quality? Nobody really knows how much worse 99% is than 100%, or 75% than 90%. And coverage says the code was <i>executed</i>, not that a wrong result would have been <i>noticed</i> (the P in ' + L('rip-model', 'RIP') + ' needs good expected results).' },
    { t: 'quiz', q: 'TR has 40 requirements, 4 of them infeasible. Your tests satisfy 30. What is the coverage level, and what is the best level achievable?', choices: ['75%; 90%', '83%; 100%', '75%; 100%', '83%; 90%'], answer: 0, why: '30/40 = 75%. At most the 36 feasible TRs can be satisfied: 36/40 = 90%. Relative to the feasible ones you are at 30/36 ≈ 83%.' },
  ],
});

concepts.push({
  id: 'infeasible-test-requirements',
  title: 'Infeasible Test Requirements',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Some test requirements can never be met — no input exists. Dead code is the classic case, and detecting infeasibility is undecidable in general.',
  aliases: ['infeasible test requirement', 'infeasible TR', 'infeasibility', 'unsatisfiable test requirement'],
  prereqs: ['coverage-level'],
  related: ['reachability', 'undecidability', 'subsumption', 'best-effort-touring', 'short-circuit-evaluation'],
  bookRef: '§1.3, p. 18',
  takeaways: [
    'A TR is infeasible if no test case values exist that satisfy it.',
    'Dead (unreachable) code makes TRs infeasible; so do contradictory or correlated conditions.',
    'Detecting infeasible TRs is formally undecidable for most criteria; in practice, people judge them case by case.',
    'Usual practice: drop infeasible TRs or replace them with weaker, feasible ones — and document why.',
  ],
  peek: [
    { t: 'p', html: '<b>Infeasible</b> TR: no input can satisfy it. Example: <code>if (n &lt; 0) return; … if (n &lt; 0) x();</code> — the second decision can never be true. Deciding infeasibility automatically is ' + L('undecidability', 'undecidable') + ' in general, so 100% coverage is often impossible in practice.' },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'Tangerine beans are rare; some bags have none. In such a bag, “taste a Tangerine” is a requirement no amount of effort can satisfy.' },
    { t: 'definition', term: 'Infeasible test requirement', html: 'A test requirement is infeasible if no test case values exist that meet it. A TR that can be met is feasible.' },
    { t: 'code', lang: 'java', src: 'static String classify(int n) {\n  if (n < 0)  return "negative";\n  if (n % 2 == 0) return "even";\n  if (n < 0)  return "impossible";   // reached only when n >= 0, so never true\n  return "odd";\n}', numbers: true, highlight: [4] },
    { t: 'p', html: 'Line 4 is dead code: execution reaches the decision only if n ≥ 0, so “line 4’s decision is true” is infeasible, and so is “execute <code>return \"impossible\"</code>”. Other common sources: conditions that are correlated (<code>x &gt; 10 &amp;&amp; x &lt; 5</code>), guards that rely on ' + L('short-circuit-evaluation', 'short-circuit evaluation') + ', and paths through loops that the logic forbids.' },
    { t: 'callout', kind: 'key', html: 'Detecting infeasible TRs is formally ' + L('undecidability', 'undecidable') + ' for most criteria; partial automated solutions have had only limited success. So in practice 100% coverage is often impossible, and humans must argue case by case why a requirement cannot be met.' },
    { t: 'p', html: 'What to do: satisfy the feasible requirements, then either drop the infeasible ones (reporting them) or replace each with a less stringent, feasible counterpart. Later chapters formalise the replacement idea — e.g. ' + L('best-effort-touring', 'best-effort touring') + ' for graphs. Infeasibility also interacts with ' + L('subsumption', 'subsumption') + ', as we will see.' },
    { t: 'callout', kind: 'pitfall', html: 'An infeasible requirement is sometimes a <i>clue</i>: dead code may mean the programmer intended something else (here, perhaps the third test should have been <code>n % 3 == 0</code>). Don’t just delete it from the report — ask why it exists.' },
    { t: 'quiz', q: 'Which requirement is infeasible for <code>if (x &gt; 5) { if (x &lt; 3) a(); else b(); }</code>?', choices: ['call b()', 'outer decision false', 'call a()', 'outer decision true'], answer: 2, why: 'a() requires x &gt; 5 and x &lt; 3 at the same time — impossible.' },
  ],
});

concepts.push({
  id: 'generator-vs-recognizer',
  title: 'Generators vs. Recognizers (using criteria two ways)',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Use a criterion to generate tests that satisfy it, or to measure tests you already have. Measuring is far easier — which is why coverage is often called a metric.',
  aliases: ['generator', 'recognizer', 'test data generator', 'coverage analysis tool', 'coverage metric tool'],
  prereqs: ['coverage-level', 'infeasible-test-requirements'],
  related: ['undecidability', 'grammars-bnf', 'test-activities'],
  bookRef: '§1.3, pp. 18–19',
  takeaways: [
    'Two uses of criteria: generate test values to satisfy the criterion, or generate tests some other way and measure their coverage.',
    'A <b>generator</b> automatically produces values that satisfy a criterion; a <b>recognizer</b> decides whether a given test set satisfies it.',
    'Both are undecidable in general, but recognition is possible far more often; its main obstacle is infeasible TRs.',
    'In tools: generator = test data generation tool; recognizer = coverage analysis tool (plentiful).',
  ],
  peek: [
    { t: 'compare', items: [
      { title: 'Generator', html: 'Criterion → test values. Ideal but hard; few tools do it well.' },
      { title: 'Recognizer', html: 'Test values + criterion → “satisfied? which TRs are missing?” Coverage analysis tools; widespread.' },
    ] },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'Writing a sudoku with exactly one solution is hard (generation). Checking whether a filled-in grid is valid is easy (recognition). Testing criteria are similar: building tests that hit every requirement is much harder than checking which requirements given tests hit.' },
    { t: 'compare', items: [
      { title: 'Use 1: generate directly', html: 'Design test values specifically to satisfy each TR. Most obvious, assumed in much research — but hard without tool support.' },
      { title: 'Use 2: measure', html: 'Create tests by other means (by hand, randomly), then measure their coverage. Favoured in industry; that is why criteria are often called <b>metrics</b>. Risky: what does 80% mean? (' + L('coverage-level', 'coverage level') + ')' },
    ] },
    { t: 'definition', term: 'Generator and recognizer', html: 'A <b>generator</b> is a procedure that automatically generates values to satisfy a criterion. A <b>recognizer</b> is a procedure that decides whether a given set of test case values satisfies a criterion.' },
    { t: 'p', html: 'Theory says both problems are ' + L('undecidability', 'undecidable') + ' in general for most criteria. In practice, recognising is possible much more often than generating. The main obstacle to recognition is ' + L('infeasible-test-requirements', 'infeasible TRs') + ': a recognizer cannot tell “not yet covered” from “can never be covered”. If no TR is infeasible, recognition becomes decidable.' },
    { t: 'widget', type: 'fnd-bnf-derive', config: {}, caption: 'The same split appears with grammars: deriving strings is generation; parsing a string to check it is recognition.' },
    { t: 'callout', kind: 'book', html: 'In tool terms, a generator is a tool that automatically creates test case values; a recognizer is a coverage analysis tool. Coverage analysers (commercial and free) are plentiful; good generators are rarer and usually partial.' },
    { t: 'quiz', q: 'A tool instruments your code, runs your JUnit suite and reports “branch coverage 78%, missing: line 40 true, line 52 false”. What is it?', choices: ['A generator', 'A recognizer', 'A debugger', 'A test oracle'], answer: 1, why: 'It decides which requirements a given test set satisfies — a recognizer (coverage analysis tool). It cannot tell you whether the missing ones are feasible.' },
  ],
});

concepts.push({
  id: 'subsumption',
  title: 'Subsumption: Comparing Criteria',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'C1 subsumes C2 if every test set satisfying C1 must satisfy C2 too. Branch subsumes statement coverage — but infeasible requirements can break the guarantee.',
  aliases: ['subsumes', 'criteria subsumption', 'subsumption hierarchy', 'subsumption relation'],
  prereqs: ['coverage-criterion', 'implication'],
  related: ['graph-subsumption', 'logic-subsumption', 'isp-subsumption', 'mutation-subsumes-others', 'good-criterion-traits'],
  bookRef: '§1.3, pp. 19–20 (Def 1.24) and §1.3.1, p. 20',
  takeaways: [
    'C1 subsumes C2 iff every test set that satisfies C1 also satisfies C2 — for every test set, not just some.',
    'Two ways to show it: C1’s requirements are a superset of C2’s, or there is a many-to-one mapping from C1’s requirements onto C2’s.',
    'Branch (edge) coverage subsumes statement (node) coverage; the converse is false.',
    'If C1 has infeasible TRs, a test set that skips them may also skip satisfiable C2 requirements; robust criteria replace infeasible TRs with feasible counterparts.',
    'Subsumption does not guarantee that the stronger criterion’s tests find more faults.',
  ],
  peek: [
    { t: 'p', html: '<b>C1 subsumes C2</b> iff every test set satisfying C1 also satisfies C2. Examples: flavour ⇒ colour for jelly beans; branch ⇒ statement for code. Caveat: infeasible TRs in C1 can break it, and subsumption says nothing direct about fault detection.' },
    { t: 'widget', type: 'fnd-subsumption', config: { preset: 'jellybeans' } },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'If you have tasted one bean of every <i>flavour</i>, you have automatically tasted one of every <i>colour</i> — every colour belongs to some flavour. Satisfying the flavour criterion guarantees the colour criterion. That guarantee is subsumption.' },
    { t: 'widget', type: 'fnd-subsumption', config: { preset: 'jellybeans' }, caption: 'Click each criterion, then toggle infeasibility to see the Interaction → Flavor guarantee break.' },
    { t: 'definition', term: 'Criteria subsumption (Def. 1.24)', html: 'A coverage criterion C1 <b>subsumes</b> C2 exactly when every test set meeting C1 also meets C2.' },
    { t: 'h', text: 'Two ways to prove it' },
    { t: 'compare', items: [
      { title: 'Superset of requirements', html: '“Taste every flavour starting with C” gives TR = {Cantaloupe}, a subset of the flavour TRs. So flavour subsumes starts-with-C.' },
      { title: 'Many-to-one mapping', html: 'Each flavour has exactly one colour, and every colour has some flavour. Satisfying the flavour TRs therefore hits every colour TR. (A one-to-one mapping would make the criteria subsume each other.)' },
    ] },
    { t: 'p', html: 'The software example you will meet again in Chapter 2: if a test set takes every branch of a program, it has necessarily executed every statement. So <b>branch coverage subsumes statement coverage</b>. The reverse fails: <code>if (x &gt; 0) y = 1;</code> is fully statement-covered by x = 5 alone, but the false branch is never taken.' },
    { t: 'widget', type: 'fnd-subsumption', config: { preset: 'branchStatement', height: 150 } },
    { t: 'callout', kind: 'pitfall', title: 'Subsumption is about every test set', html: 'It is not enough that <i>some</i> C1-adequate test set happens to satisfy C2. It must hold for <i>every</i> one. And it is similar to, but not the same as, set inclusion of requirements: the mapping argument above is not inclusion.' },
    { t: 'h', text: 'Infeasibility can break subsumption (§1.3.1)' },
    { t: 'p', html: 'Split the beans into blocks: Fruits (Lemon, Cantaloupe, Pear, Tangerine, Apricot) and Nuts (Pistachio). The <b>Interaction criterion</b> asks to taste each flavour together with some <i>other</i> flavour from the same block. It looks like it subsumes the flavour criterion — every flavour gets tasted. But Pistachio is alone in its block, so “Pistachio with another nut” is ' + L('infeasible-test-requirements', 'infeasible') + '. A test set that satisfies all feasible Interaction TRs may never taste Pistachio, so it does <i>not</i> satisfy the flavour criterion.' },
    { t: 'callout', kind: 'book', html: 'The book’s remedy: replace each infeasible requirement with its counterpart from the subsumed criterion (here: just taste Pistachio alone). Criteria designed this way stay subsumption-robust in the face of infeasibility; later chapters do this systematically (e.g. ' + L('best-effort-touring', 'best-effort touring') + '). In practice, the book notes, the effect is small: few TRs are infeasible, and the “skipped” C2 requirements are often infeasible too.' },
    { t: 'p', html: 'Each part of the course has its own hierarchy: ' + L('graph-subsumption', 'graph criteria') + ', ' + L('logic-subsumption', 'logic criteria') + ', ' + L('isp-subsumption', 'input space criteria') + ', and ' + L('mutation-subsumes-others', 'mutation') + ', which subsumes many others. A preview of the graph hierarchy:' },
    { t: 'widget', type: 'fnd-subsumption', config: { preset: 'graphs' }, caption: 'Book Fig. 2.15 as a lattice. You do not need these names yet — just notice that subsumption forms a hierarchy.' },
    { t: 'exercise', prompt: 'Branch coverage subsumes statement coverage. Can a statement-adequate test set find a fault that a particular branch-adequate test set misses? Construct an example.', hint: 'Subsumption constrains which requirements are met, not which input values are chosen to meet them.', solution: 'Yes. Spec: return 100/(d − 1) when d &gt; 1, otherwise 0. Faulty code: <code>int r = 0; if (d != 1) r = 100 / (d - 1); return r;</code> (the condition should be <code>d &gt; 1</code>). The statement-adequate set {d = −3} executes every statement and fails (returns −25 instead of 0). The branch-adequate set {d = 5, d = 1} takes both branches and passes (25 and 0 are both correct). Subsumption is a guarantee about requirements, not about faults.' },
    { t: 'quiz', q: 'C1 subsumes C2. T1 satisfies C1 and T2 satisfies C2 on the same program. Which must be true?', choices: ['T1 satisfies C2', 'T2 satisfies C1', 'T1 finds every fault T2 finds', 'T1 is larger than T2'], answer: 0, why: 'That is exactly the definition (assuming C1’s requirements are feasible or handled robustly). Nothing forces T2 to satisfy C1, and nothing guarantees T1 finds the same faults.' },
  ],
});

concepts.push({
  id: 'good-criterion-traits',
  title: 'What Makes a Coverage Criterion Good?',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Three forces pull against each other: how hard it is to compute the test requirements, how hard it is to generate tests, and how well those tests reveal faults.',
  aliases: ['good coverage criterion', 'criterion cost benefit', 'comparing criteria'],
  prereqs: ['subsumption', 'generator-vs-recognizer'],
  related: ['coverage-criterion', 'four-structures'],
  bookRef: '§1.3.2, pp. 20–21',
  takeaways: [
    'Three issues: (1) difficulty of computing test requirements, (2) difficulty of generating tests, (3) how well the tests reveal faults.',
    'Subsumption is only a rough way to compare criteria: no theory guarantees a subsuming criterion finds more faults.',
    'Harder-to-satisfy criteria often reveal more faults — cost and benefit are linked.',
    'Choose criteria with the right cost/benefit trade-off for the software at hand.',
  ],
  peek: [
    { t: 'list', ordered: true, items: ['How hard is it to compute the TRs?', 'How hard is it to generate tests that satisfy them?', 'How well do those tests reveal faults?'] },
    { t: 'p', html: 'Balance these for your software: a pacemaker deserves stronger (costlier) criteria than a hobby web page.' },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'There is no single “best” criterion — the many criteria in this book exist partly because nobody has a definitive answer. A working engineer chooses, like choosing insurance: more coverage costs more; how much you buy depends on what you stand to lose.' },
    { t: 'table', head: ['Issue', 'Question', 'Example'], rows: [
      ['1 · Computing TRs', 'Can we even list the requirements, cheaply?', 'Statements: trivial. Data-flow du-paths: needs analysis. Prime paths: an algorithm. Mutants: generated by tools.'],
      ['2 · Generating tests', 'How hard is it to find inputs that satisfy each TR?', 'Reaching one deep branch may need a long prefix and carefully chosen values.'],
      ['3 · Revealing faults', 'Do the resulting tests actually find faults?', 'Edge coverage misses faults that only appear on specific combinations of branches.'],
    ] },
    { t: 'p', html: 'Intuition says that if C1 ' + L('subsumption', 'subsumes') + ' C2, C1 should reveal more faults. There is no theoretical guarantee, and experiments have not settled it, so subsumption is at best a rough comparison. Still, researchers broadly agree on the relationships among many criteria. And it should not surprise you that issue 2 and issue 3 are linked: requirements that are hard to satisfy tend to push tests into the unusual corners where faults live.' },
    { t: 'callout', kind: 'key', html: 'The professional skill is balance: pick criteria whose cost is justified by the risk of the software under test (level-3 thinking — ' + L('beizer-maturity', 'Beizer') + '). The same team may use edge coverage for a reporting module and mutation testing for the billing engine.' },
    { t: 'exercise', prompt: 'Besides subsumption, suggest two other ways to compare two coverage criteria.', solution: 'Examples: (1) empirically — seed or collect real faults and compare how many each criterion’s test sets detect (fault-detection effectiveness); (2) by cost — number of TRs or tests needed, time to compute TRs and to generate tests; (3) by mutation score achieved by their test sets; (4) by how often their TRs are infeasible; (5) by tool support available.' },
    { t: 'quiz', q: 'Which is NOT one of the book’s three issues for judging a criterion?', choices: ['Difficulty of computing test requirements', 'Difficulty of generating tests', 'How well the tests reveal faults', 'How many developers already use it'], answer: 3, why: 'Popularity is not one of the three. The three are computing TRs, generating tests, and fault-revealing power.' },
  ],
});

concepts.push({
  id: 'four-structures',
  title: 'The Map: Four Structures for Testing',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Every criterion in the course applies to one of four structures: input spaces, graphs, logic expressions, syntax. Learn the four and you can test any artifact.',
  aliases: ['four structures', 'four abstract models', 'find a graph and cover it', 'structures for coverage'],
  prereqs: ['coverage-criterion', 'test-requirement'],
  related: ['input-domain', 'graph-model', 'predicates-and-clauses', 'syntax-based-testing', 'why-test'],
  bookRef: 'Ch. 1 intro, pp. 3–4; organisation of Part II (Chs. 2–5)',
  takeaways: [
    'Four abstract models suffice: input domain characterisations, graphs, logical expressions, syntactic descriptions.',
    'Each structure has its own family of criteria, defined once and reused for code, designs, specifications and inputs.',
    'Testing an artifact = choose a structure that models it, choose a criterion, derive TRs, then find tests.',
    'This course goes input space → graphs → logic → syntax: from the most intuitive to the most powerful.',
  ],
  peek: [
    { t: 'table', head: ['Structure', 'Tests must…', 'Start here'], rows: [
      ['Input space (Ch. 4)', 'use chosen blocks of input values', L('input-domain', 'input domain')],
      ['Graphs (Ch. 2)', 'tour nodes, edges, paths', L('graph-model', 'graph model')],
      ['Logic (Ch. 3)', 'make predicates and clauses true/false in specific ways', L('predicates-and-clauses', 'predicates & clauses')],
      ['Syntax (Ch. 5)', 'derive from grammars, kill mutants', L('syntax-based-testing', 'syntax-based testing')],
    ] },
  ],
  body: [
    { t: 'callout', kind: 'intuition', html: 'Imagine a mechanic who knows four tools — a wrench, a meter, a pressure gauge, a scope — and can diagnose any car with them, whatever the brand. The four structures are those tools. The artifacts (code, designs, specs, inputs) are the cars.' },
    { t: 'p', html: 'Boris Beizer once summed testing up as “find a graph and cover it.” Ammann and Offutt took that seriously and found that graphs alone do not describe every technique — but only three more models are needed. Their surprise is the backbone of the book: <b>input domain characterisations, graphs, logical expressions and syntactic descriptions</b> are enough to express nearly every coverage criterion in the literature.' },
    { t: 'widget', type: 'fnd-course-map', config: {}, caption: 'Columns are structures, rows are artifacts. Click any cell, then “Peek” to refresh a concept or “Go” to jump to that part of the course.' },
    { t: 'table', head: ['Structure', 'Model of the artifact', 'Typical criteria', 'Course part'], rows: [
      ['<b>Input space</b>', 'parameters split into blocks of “equally good” values', 'Each Choice, Pair-Wise, Base Choice, All Combinations', L('input-domain', 'Input Space Partitioning')],
      ['<b>Graphs</b>', 'nodes and edges (control flow, calls, states, use cases)', 'Node, Edge, Prime Path, All-Defs, All-Uses, All-du-Paths', L('graph-model', 'Graph Coverage')],
      ['<b>Logic</b>', 'predicates made of clauses', 'Predicate, Clause, Active/Inactive Clause, Implicant', L('predicates-and-clauses', 'Logic Coverage')],
      ['<b>Syntax</b>', 'grammars; mutants (small syntactic changes)', 'Terminal Symbol, Production, Mutation', L('syntax-based-testing', 'Syntax-Based Testing')],
    ] },
    { t: 'steps', title: 'The universal recipe', items: [
      { title: '1 · Pick an artifact', html: 'A method, a class diagram, a state machine, a requirements document, an input format.' },
      { title: '2 · Model it', html: 'As an input space, a graph, a set of predicates, or a grammar (or several of these).' },
      { title: '3 · Pick a criterion', html: 'From that structure’s family, according to cost and risk (' + L('good-criterion-traits', 'what makes a criterion good') + ').' },
      { title: '4 · Derive TRs', html: 'Apply the criterion to the model: the set ' + L('test-requirement', 'TR') + '.' },
      { title: '5 · Build tests', html: 'Find test case values (plus prefix, postfix and expected results) that satisfy the TRs; deal with infeasible ones; measure coverage.' },
    ] },
    { t: 'callout', kind: 'aside', title: 'Why the course order differs from the book', html: 'The book covers graphs first (Ch. 2), then logic, input space and syntax. This course starts with ' + L('input-domain', 'input space partitioning') + ' because it is the most intuitive (you only need to understand the inputs), then graphs, logic and finally syntax and mutation, which build on all the others.' },
    { t: 'callout', kind: 'key', html: 'Black-box vs. white-box matters less in this view: a graph can come from source code or from a specification, and the same criteria apply. See ' + L('black-box-white-box', 'black-box and white-box testing') + '.' },
    { t: 'quiz', q: 'A requirement says “a discount applies if the customer is a member and (the cart is over €50 or a coupon is used)”. Which structure models this most directly?', choices: ['Graphs', 'Logic expressions', 'Syntax', 'None of them'], answer: 1, why: 'It is a predicate with three clauses: member ∧ (over50 ∨ coupon). Logic coverage criteria apply directly (input space partitioning would also work, at a different granularity).' },
  ],
});

concepts.push({
  id: 'black-box-white-box',
  title: 'Black-Box and White-Box Testing (older terminology)',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Black-box tests come from external descriptions (specs, requirements); white-box tests from the source code. The book’s model-based view makes the split matter less.',
  aliases: ['black-box testing', 'white-box testing', 'glass-box testing', 'specification-based testing', 'structural testing'],
  prereqs: ['four-structures'],
  related: ['static-vs-dynamic-testing', 'top-down-bottom-up'],
  bookRef: '§1.4, p. 21 (Defs 1.25–1.26)',
  takeaways: [
    'Black-box testing: deriving tests from external descriptions — specifications, requirements, design.',
    'White-box testing: deriving tests from the source code internals — branches, conditions, statements.',
    'In the book’s view tests come from abstract models (graphs, logic, …) that can be built from either source, so the distinction largely disappears.',
    'You will still hear the terms daily; know them.',
  ],
  peek: [
    { t: 'compare', items: [
      { title: 'Black-box', html: 'Tests from external descriptions: specs, requirements, design. No look inside.' },
      { title: 'White-box', html: 'Tests from source code internals: statements, branches, conditions.' },
    ] },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'Testing a vending machine black-box: you read the label and push buttons. White-box: you open the panel and trace the wiring. Both are valuable — and both can be described as covering a model of the machine.' },
    { t: 'definition', term: 'Black-box and white-box testing (Defs. 1.25–1.26)', html: '<b>Black-box testing</b>: deriving tests from external descriptions of the software, including specifications, requirements and design. <b>White-box testing</b>: deriving tests from the source code internals of the software, specifically including branches, individual conditions and statements.' },
    { t: 'p', html: 'Under the ' + L('four-structures', 'four-structures') + ' view, the question is not “black or white?” but “which model, built from which artifact?” A graph from the code (white) and a graph from a state-machine spec (black) are covered with the same criteria. The book therefore treats these terms as largely obsolete, while noting they remain in common use.' },
    { t: 'compare', items: [
      { title: 'Strength of black-box', html: 'Tests can be written before the code exists, straight from requirements, and they check what users care about. Blind to code paths the spec never mentions.' },
      { title: 'Strength of white-box', html: 'Reveals untested code and odd paths. Blind to missing functionality: you cannot cover code that was never written.' },
    ] },
    { t: 'quiz', q: 'You derive a control-flow graph from a method’s source code and design tests for edge coverage. In older terms, this is…', choices: ['black-box testing', 'white-box testing', 'static testing', 'acceptance testing'], answer: 1, why: 'The tests come from the source code internals (branches), so it is white-box — even though the criterion (edge coverage) is the same one you would apply to a spec-derived graph.' },
  ],
});

concepts.push({
  id: 'top-down-bottom-up',
  title: 'Top-Down and Bottom-Up Testing (older terminology)',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Test main first and work down the call tree (top-down), or test the leaves first and work up (bottom-up). OO designs with cyclic dependencies made the debate obsolete.',
  aliases: ['top-down testing', 'bottom-up testing', 'incremental integration'],
  prereqs: ['call-stack', 'testing-levels'],
  related: ['class-integration-test-order', 'stubs-and-drivers', 'integration-testing'],
  bookRef: '§1.4, pp. 21–22 (Defs 1.27–1.28)',
  takeaways: [
    'Both assume the software is a tree of procedures: edges are calls, the root is main.',
    'Top-down: test main, then the procedures it calls, and so on (needs stubs for unfinished callees).',
    'Bottom-up: test leaves (procedures that make no calls) first; test a procedure only after all its children (needs drivers).',
    'Top-down proved impractical and OO class relationships form general graphs with cycles, so the modern question is “in what order do we integrate classes?”',
  ],
  peek: [
    { t: 'compare', items: [
      { title: 'Top-down', html: 'Root (main) first, then callees; stubs stand in for untested lower procedures.' },
      { title: 'Bottom-up', html: 'Leaves first; a procedure is tested only after all its children; drivers call the units under test.' },
    ] },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'Building and checking a company org chart: interview the CEO first and work down (top-down), or start with the people who manage nobody and work up (bottom-up).' },
    { t: 'definition', term: 'Top-down and bottom-up testing (Defs. 1.27–1.28)', html: 'Assume the software is a tree of procedures, edges are calls, and the root is the main procedure. <b>Top-down testing</b>: test the main procedure, then go down through the procedures it calls, and so on. <b>Bottom-up testing</b>: begin with the leaves of the tree (procedures that call nothing) and work upward to the root; a procedure is tested only once all of its children have been tested.' },
    { t: 'p', html: 'Each order needs scaffolding: top-down needs <b>stubs</b> to stand in for callees that are not yet tested; bottom-up needs <b>drivers</b> to call the units under test (' + L('stubs-and-drivers', 'stubs and drivers') + '). Top-down testing proved impractical, and object-oriented design dissolved the tree assumption: classes use and inherit from each other in general graphs with cycles. The surviving question — which order to integrate and test classes in — is ' + L('class-integration-test-order', 'class integration test order') + ' (book Ch. 6).' },
    { t: 'callout', kind: 'pitfall', html: 'The tree assumption is the weak spot: in OO code, class A may use B while B inherits from C which calls back into A. A cycle has no “top” or “bottom”, so neither order is defined — some stub or driver is always needed.' },
    { t: 'quiz', q: 'In bottom-up testing, when may a procedure be tested?', choices: ['First, if it is main', 'Only after all procedures it calls have been tested', 'Only after its caller has been tested', 'At any time'], answer: 1, why: 'Bottom-up starts at the leaves and tests a procedure only once all of its children have been tested.' },
  ],
});

concepts.push({
  id: 'static-vs-dynamic-testing',
  title: 'Static vs. Dynamic Testing (older terminology)',
  module: 'big-picture',
  kind: 'lesson',
  hook: 'Static testing examines software without running it (inspections, analysis); dynamic testing runs it with real inputs. In this book, “testing” means dynamic.',
  aliases: ['static testing', 'dynamic testing', 'software inspection', 'test strategy'],
  prereqs: ['verification-vs-validation'],
  related: ['black-box-white-box', 'testing-vs-debugging'],
  bookRef: '§1.4, p. 22 (Defs 1.29–1.30)',
  takeaways: [
    'Static testing: without executing the program — inspections, reviews and some analyses.',
    'Dynamic testing: executing the program with real inputs.',
    'Current usage (and this book) reserves “testing” for dynamic testing and calls static techniques “verification activities”.',
    'The book avoids the vague term “test strategy”, which has meant criteria, processes and technologies.',
  ],
  peek: [
    { t: 'compare', items: [
      { title: 'Static', html: 'No execution: code reviews, inspections, static analysis. Usually called verification activities.' },
      { title: 'Dynamic', html: 'Execute with real inputs and observe. What this course means by “testing”.' },
    ] },
  ],
  body: [
    { t: 'callout', kind: 'analogy', html: 'Proofreading a recipe (static) vs. cooking it and tasting the result (dynamic). Proofreading can catch “1 kg of salt”; only cooking reveals that the oven timing is wrong for your oven.' },
    { t: 'definition', term: 'Static and dynamic testing (Defs. 1.29–1.30)', html: '<b>Static testing</b>: testing without executing the program, including software inspections and some forms of analysis. <b>Dynamic testing</b>: testing by executing the program with real inputs.' },
    { t: 'p', html: 'Most literature today uses “testing” to mean dynamic testing and files static techniques under verification activities (' + L('verification-vs-validation', 'verification') + '). The book follows that convention and is only concerned with execution-based testing — consistent with its definition of ' + L('testing-vs-debugging', 'testing') + ' as “evaluating software by observing its execution.”' },
    { t: 'callout', kind: 'aside', title: 'A term the book avoids', html: '“Test strategy” has been used to mean a coverage criterion, a test process, and the technologies used. Because it means too many things, the book does not use it — and when you hear it at work, ask which meaning is intended.' },
    { t: 'quiz', q: 'A tool scans source code and warns that a variable may be used before it is assigned. Is this static or dynamic?', choices: ['Static', 'Dynamic', 'Both', 'Neither'], answer: 0, why: 'The program is not executed; the tool analyses the text. (Data-flow analysis like this underlies the def-use criteria of Chapter 2, which are then used for dynamic testing.)' },
  ],
});


export default { modules, concepts };
