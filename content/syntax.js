// Syntax package — Chapter 5 (Syntax-Based Testing) of Ammann & Offutt, plus a link to the
// mutation-tool material of §8.2 (owned by the practice package). Module orders 50–54.

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const c = (s) => `<code>${esc(s)}</code>`;
const L = (id, t) => `<a data-c="${id}">${t}</a>`;

// The six mutants of the book's Figure 5.1, applied to our version of Min
export const FIG51 = [
  { find: 'minVal = a;', replace: 'minVal = b;', line: 3, label: 'Mutant 1', op: 'SVR' },
  { find: 'b < a', replace: 'b > a', line: 4, label: 'Mutant 2', op: 'ROR' },
  { find: 'b < a', replace: 'b < minVal', line: 4, label: 'Mutant 3', op: 'SVR' },
  { find: 'minVal = b;', replace: 'Bomb();', line: 5, label: 'Mutant 4', op: 'BSR' },
  { find: 'minVal = b;', replace: 'minVal = a;', line: 5, label: 'Mutant 5', op: 'SVR' },
  { find: 'minVal = b;', replace: 'minVal = failOnZero(b);', line: 5, label: 'Mutant 6', op: 'ABS' },
];
const MIN_SRC = `int min(int a, int b) {
  int minVal;
  minVal = a;
  if (b < a) {
    minVal = b;
  }
  return minVal;
}`;

// Our detailed bank FSM (in the spirit of the book's Figure 5.7), drawn with the graphs package's gr-graph
const BANK_FSM = {
  nodes: ['Ready', 'Dep', 'Deb', 'A1', 'A2', 'A3', 'S', 'D', 'P', 'C1'].map((id) => ({ id, initial: id === 'Ready', final: id === 'Ready' })),
  edges: [['Ready', 'Dep', 'deposit'], ['Ready', 'Deb', 'debit'], ['Dep', 'A1', 'digit'], ['Deb', 'A1', 'digit'], ['A1', 'A2', 'digit'], ['A2', 'A3', 'digit'], ['A3', 'S', '$'], ['S', 'D', 'digit'], ['D', 'D', 'digit'], ['D', 'P', '.'], ['P', 'C1', 'digit'], ['C1', 'Ready', 'digit']].map(([from, to, label]) => ({ from, to, label })),
};
// A faulty helper for the weak-vs-strong masking example: the spec says 0 must become 1
const ZEROFIX_SRC = `int zeroFix(int x) {
  int r = x;
  if (x == 0) {
    r = 0;
  }
  return r;
}`;

const part2 = part2Data(); // modules 52–54 (defined at the end of this file)

const modules = [
  {
    id: 'syntax-grammars', title: 'Grammars as Test Generators', part: 'path', order: 50,
    blurb: 'Use a grammar as the model of a test artifact: derive test inputs from it, and measure them with terminal symbol, production and derivation coverage.',
    concepts: ['syntax-based-testing', 'grammar-derivations', 'bnf-coverage', 'regex-and-fsm-grammars'],
  },
  {
    id: 'syntax-mutation-core', title: 'Mutation: Testing the Tests', part: 'path', order: 51,
    blurb: 'Plant small, deliberate faults (mutants) and judge a test set by how many it catches — the vocabulary of ground strings, operators, killing, equivalence and mutation score.',
    concepts: ['mutation-intuition', 'ground-string', 'mutant', 'mutation-operator', 'killing-mutants', 'weak-mutation', 'equivalent-mutants', 'mutation-score', 'mutation-coverage-criteria'],
  },
  ...part2.modules,
];

const concepts = [
  // ======================================================================= module 50
  {
    id: 'syntax-based-testing', title: 'Syntax-Based Testing: the Fourth Structure', module: 'syntax-grammars', kind: 'lesson',
    hook: 'When an artifact has a written-down syntax — a grammar — the grammar itself is the model: tests are strings it generates, or deliberately breaks.',
    aliases: ['syntax-based testing', 'syntax testing', 'grammar-based testing'],
    prereqs: ['four-structures', 'grammars-bnf'],
    related: ['bnf-coverage', 'mutation-intuition', 'syntax-flavours-compared'],
    bookRef: 'Ch. 5 intro, §5.1, pp. 170–171',
    takeaways: [
      'In syntax-based testing the <b>syntax description is the model</b>: no graph or partition has to be built first.',
      'Grammars can produce <b>valid</b> strings (in the language) or, via mutation, <b>invalid</b> or slightly different ones.',
      'Sometimes the generated strings <i>are</i> the tests (inputs); sometimes they only help you find tests (mutant programs).',
      'Two families of criteria: <b>BNF coverage</b> (TSC, PDC, DC) and <b>mutation</b> (MC, MOC, MPC, strong/weak).',
    ],
    peek: [
      { t: 'p', html: `The fourth of the book's ${L('four-structures', 'four structures')}. Graphs, logic and input partitions are models <i>we build</i>; with syntax-based testing the artifact already comes with a ${L('grammars-bnf', 'grammar')} (a programming language, an input format, a state-machine language), and the grammar is used directly to create tests.` },
      { t: 'list', items: ['Generate <b>valid</b> strings → BNF coverage (TSC, PDC).', 'Generate <b>variations / invalid</b> strings → mutation testing.'] },
    ],
    body: [
      { t: 'callout', kind: 'intuition', title: 'A spell-checker for test ideas', html: 'Every program reads something that has a shape: a command line, a file format, a network message, or — for the compiler — another program. Write the shape down as a grammar and you can do two mechanical things with it: <b>spell words correctly</b> in every way the grammar allows (valid tests), and <b>misspell them on purpose</b> (invalid or mutated tests). Syntax-based testing is exactly those two moves.' },
      { t: 'p', html: `In the earlier parts you first <i>built</i> a model — a ${L('graph-model', 'graph')}, a ${L('predicates-and-clauses', 'predicate')}, an ${L('input-domain', 'input domain model')} — and then applied criteria to it. Here no modelling step is needed: the syntax of the artifact <i>is</i> the model.` },
      { t: 'predict', q: 'A program reads bank transactions such as <code>deposit 739 $12.35</code>. Name one test a grammar of that format would help you generate, and one it would help you invent by <i>breaking</i> the grammar.', reveal: 'Valid: any string the grammar derives, e.g. <code>debit 001 $0.99</code> — chosen so every rule of the grammar gets used. Invalid: a string derived after one deliberate change to a rule, e.g. the amount without its <code>$</code> (<code>deposit 739 12.35</code>) or with a duplicated field (<code>deposit 739 739 $12.35</code>). Does the program reject it politely?' },
      { t: 'h', text: 'Two ways to use a grammar' },
      { t: 'compare', items: [
        { title: 'Generate valid strings', html: `Derive strings that <i>are</i> in the language and measure how much of the grammar they exercise: ${L('bnf-coverage', 'terminal symbol, production and derivation coverage')}.` },
        { title: 'Generate mutated strings', html: `Apply ${L('mutation-operator', 'mutation operators')} to a string or to the grammar. The results may be invalid (good for robustness and security tests) or valid-but-different (good for checking that tests notice a change).` },
      ] },
      { t: 'p', html: 'A second distinction cuts across the first: are the generated strings the <b>tests themselves</b>, or are they <b>helpers</b>? Input strings derived from an input grammar are tests you feed to the program. Mutated <i>programs</i> are not tests at all: they are yardsticks that tell you whether your tests are sharp enough.' },
      { t: 'h', text: 'Where the chapter goes' },
      { t: 'table', head: ['Artifact', 'Grammar describes…', 'BNF coverage used for', 'Mutation used for'], rows: [
        ['Programs (§5.2)', 'a programming language', 'generating programs to test compilers', 'unit-level program mutation — the most developed form'],
        ['Integration / OO (§5.3)', 'calls between units, class features', '(no known use)', 'interface mutation, OO operators'],
        ['Specifications (§5.4)', 'state machines (SMV), algebraic specs', 'algebraic specifications (rare)', 'FSM mutation + model checking'],
        ['Input space (§5.5)', 'input languages, XML', 'generating valid inputs', 'generating invalid inputs'],
      ], caption: `A preview of the book's summary table — revisited in ${L('syntax-flavours-compared', 'the wrap-up')}.` },
      { t: 'callout', kind: 'book', title: 'In the book', html: 'Chapter 5 opens §5.1 with generic criteria on grammars (§5.1.1 BNF coverage, §5.1.2 mutation) and then specialises them to programs, integration, specifications and input spaces (§§5.2–5.5). The phrase "syntax-based testing" covers both BNF testing and mutation testing.' },
      { t: 'quiz', q: 'What plays the role of the <i>model</i> in syntax-based testing?', choices: ['A control flow graph extracted from the code', 'A partition of each input parameter into blocks', 'The list of predicates and clauses in the program', 'The grammar (syntax description) of the artifact itself'], answer: 3, whyNot: ['A control flow graph is the model of <i>graph</i> coverage — a model you build from the code. Syntax-based testing needs no built model.', 'Partitions are the model of input space partitioning, again built by the tester.', 'Predicates are the model of logic coverage. Here the syntax description is used directly.', ''], why: 'Unlike the other three structures, no separate model needs to be abstracted: the BNF, regular expression, XML schema or language grammar is used directly to derive tests.' },
    ],
  },
  {
    id: 'grammar-derivations', title: 'Derivations: How a Grammar Writes Tests', module: 'syntax-grammars', kind: 'lesson',
    hook: 'A derivation rewrites the start symbol, one nonterminal at a time, until only terminals remain — and that final string is a test input.',
    aliases: ['derivation', 'leftmost derivation', 'terminal symbol', 'production rule'],
    prereqs: ['grammars-bnf', 'generator-vs-recognizer', 'syntax-based-testing'],
    related: ['bnf-coverage', 'input-grammars'],
    bookRef: '§5.1.1, pp. 170–172',
    takeaways: [
      'A grammar has a <b>start symbol</b>, <b>nonterminals</b> (to be rewritten) and <b>terminals</b> (final characters); each alternative of a rule is one <b>production</b>.',
      'A <b>derivation</b> repeatedly replaces the next nonterminal by one of its productions; a finished derivation yields a test string.',
      'Used as a <b>generator</b>, a grammar produces tests; used as a <b>recognizer</b> (parser), it decides whether a given string is valid.',
      'Choosing <i>which</i> derivations to make is exactly what the coverage criteria decide.',
    ],
    peek: [
      { t: 'p', html: 'Start from the start symbol and keep rewriting the leftmost nonterminal with one of its productions until only terminals are left. The result is a string of the language — a test input.' },
      { t: 'code', lang: 'bnf', src: 'stream ⇒ action* ⇒ action action* ⇒ actG action* ⇒ "G" s n action* ⇒ … ⇒ G 17 08.01.90' },
    ],
    body: [
      { t: 'callout', kind: 'analogy', title: 'A recipe that keeps asking “which one?”', html: 'Think of a menu that says “a meal is a starter, a main and a dessert; a main is pasta <i>or</i> fish…”. Ordering a meal means answering every “which one?” until only actual dishes remain. A grammar is that menu; a derivation is one complete order; the plate in front of you is the test string.' },
      { t: 'p', html: 'Here is our rebuild of the book\'s small "stream" grammar. Each line is a rule; a vertical bar separates alternative productions; quoted symbols are terminals; <code>*</code> means zero or more, <code>{1,3}</code> one to three repetitions, <code>{2}</code> exactly two.' },
      { t: 'code', lang: 'bnf', src: `stream ::= action*
action ::= actG | actB
actG   ::= "G" s n
actB   ::= "B" t n
s      ::= digit{1,3}
t      ::= digit{1,3}
n      ::= digit{2} "." digit{2} "." digit{2}
digit  ::= "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"`, caption: 'Read G and B as two commands, s and t as small numbers, n as a date-like value.' },
      { t: 'widget', type: 'syn-bnf-deriver', config: { grammar: 'stream', coverage: false, mutation: false, auto: false, recognizer: true, editable: false }, caption: 'Click a production to rewrite the highlighted (leftmost) nonterminal. Repetitions ask how many copies you want.' },
      { t: 'definition', term: 'Grammar vocabulary', html: `The <b>start symbol</b> is where every derivation begins (here <code>stream</code>). <b>Nonterminals</b> are symbols that must be rewritten (the names on the left of <code>::=</code>); <b>terminals</b> cannot be rewritten (the quoted symbols). Each way of rewriting a nonterminal is a <b>production</b> (or rule). A <b>derivation</b> applies productions, one nonterminal at a time, until only terminals remain.` },
      { t: 'p', html: `A grammar can be used in two directions — the ${L('generator-vs-recognizer', 'generator / recognizer')} distinction from Chapter 1. As a <b>recognizer</b> it answers “is this string in the language?” — classical parsing, which tools like lex and yacc automate. As a <b>generator</b> it produces strings. Testing needs both: generators to create tests, recognizers to check whether a created (or mutated) string is valid.` },
      { t: 'steps', title: 'A leftmost derivation of G 17 08.01.90', items: [
        { title: 'Start', html: '<code>stream</code>' },
        { title: 'Repeat once', html: '<code>stream ⇒ action*</code>, then <code>⇒ action action*</code> — one action, maybe more later.' },
        { title: 'Choose the G command', html: '<code>⇒ actG action* ⇒ "G" s n action*</code>' },
        { title: 'Expand s', html: '<code>s ⇒ digit digit</code> (we chose two digits) and each digit ⇒ <code>1</code>, <code>7</code>.' },
        { title: 'Expand n', html: 'Six digits and two dots: <code>08.01.90</code>.' },
        { title: 'Stop repeating', html: '<code>action* ⇒ ε</code>. Only terminals remain: <code>G 17 08.01.90</code>.' },
      ] },
      { t: 'callout', kind: 'pitfall', title: 'The key decision is not “how”, but “which”', html: 'Deriving one string is mechanical. The testing question is <i>which</i> derivations to make — there are usually infinitely many. That is what the criteria in the next lesson (TSC, PDC, DC) decide.' },
      { t: 'exercise', prompt: 'Using the stream grammar, write the leftmost derivation (you may merge the digit steps) of a single-action string that uses the <code>actB</code> production and a one-digit <code>t</code>.', hint: 'Pick <code>action ⇒ actB</code>, then <code>t ⇒ digit{1}</code>.', solution: '<code>stream ⇒ action* ⇒ action action* ⇒ actB action* ⇒ "B" t n action* ⇒ B digit n action* ⇒ B 5 n action* ⇒ B 5 digit digit "." digit digit "." digit digit action* ⇒ … ⇒ B 5 12.34.56 action* ⇒ B 5 12.34.56</code>. Any digits work; the shape B·one digit·dd.dd.dd is what matters.' },
      { t: 'callout', kind: 'aside', title: 'In practice today', html: 'Grammar-based fuzzers use a grammar exactly as a generator: they derive thousands of strings (often with random choices and depth limits) and feed them to parsers, compilers and protocol handlers. Property-based testing libraries such as QuickCheck, Hypothesis and fast-check build their input generators by combining smaller generators with choice and repetition — a grammar written in code, and each generated value is one derivation.' },
      { t: 'quiz', q: 'You have a string and want to know whether a program should accept it. Which use of the grammar do you need?', choices: ['Recognizer', 'Generator', 'Derivation coverage', 'Mutation operator'], answer: 0, whyNot: ['', 'A generator goes from grammar to strings; you already have the string and need a yes/no membership answer.', 'Derivation coverage is a criterion that asks for every derivable string — it does not judge one given string.', 'A mutation operator changes strings or rules; it does not decide whether a string is in the language.'], why: 'Deciding membership is the recognizer\'s job (parsing). Generators go the other way, from grammar to strings.' },
    ],
  },
  {
    id: 'bnf-coverage', title: 'BNF Coverage: TSC, PDC and DC', module: 'syntax-grammars', kind: 'lesson',
    hook: 'Cover every terminal (TSC), every production (PDC), or every derivable string (DC — usually infinite). PDC is the practical workhorse.',
    aliases: ['TSC', 'PDC', 'terminal symbol coverage', 'production coverage', 'derivation coverage', 'BNF coverage'],
    prereqs: ['grammar-derivations', 'coverage-criterion', 'subsumption'],
    related: ['node-coverage', 'edge-coverage', 'regex-and-fsm-grammars', 'complete-path-coverage'],
    bookRef: '§5.1.1, Criteria 5.29–5.31, pp. 172–173',
    takeaways: [
      '<b>TSC</b>: TR = every terminal symbol. <b>PDC</b>: TR = every production. <b>DC</b>: TR = every derivable string.',
      '<b>PDC subsumes TSC</b> — using every production uses every terminal.',
      'On the grammar\'s graph, TSC and PDC play the roles of node and edge coverage.',
      'DC is usually infinite (repetition, recursion) and astronomically large even when finite — a warning about “full coverage” claims.',
    ],
    peek: [
      { t: 'list', items: ['<b>TSC</b> — each terminal symbol appears in some test.', '<b>PDC</b> — each production (each alternative of each rule) is used in some derivation.', '<b>DC</b> — every string the grammar can derive (impractical).'] },
      { t: 'p', html: 'PDC subsumes TSC. The book\'s stream grammar has 13 terminals and 18 productions.' },
    ],
    body: [
      { t: 'callout', kind: 'intuition', title: 'Visiting every dish vs. every menu line', html: 'TSC is “every ingredient has been eaten at least once”. PDC is stronger: “every line of the menu has been ordered at least once” — ordering every line necessarily uses every ingredient. DC would be “every possible meal” — and with refills allowed, there is no end.' },
      { t: 'definition', term: 'Terminal Symbol Coverage (TSC)', html: 'TR contains each terminal symbol <i>t</i> in the grammar <i>G</i>.' },
      { t: 'definition', term: 'Production Coverage (PDC)', html: 'TR contains each production <i>p</i> in the grammar <i>G</i>.' },
      { t: 'definition', term: 'Derivation Coverage (DC)', html: 'TR contains every possible string that can be derived from the grammar <i>G</i>.' },
      { t: 'p', html: 'Counting matters. In the stream grammar, the terminals are <code>G</code>, <code>B</code>, <code>.</code> and the ten digits: <b>13</b>. Productions: one each for stream, actG, actB, s, t, n, two for action and ten for digit: <b>18</b> (every <code>|</code> adds a production).' },
      { t: 'widget', type: 'syn-bnf-deriver', config: { grammar: 'stream', presets: ['stream', 'bank', 'clock', 'nested'], mutation: false }, caption: 'Build strings by hand, or let “Auto-generate a PDC set” pick derivations that use every uncovered production. Watch TSC and PDC; read the DC count.' },
      { t: 'h', text: 'Why PDC subsumes TSC' },
      { t: 'p', html: `Every terminal occurs in at least one production. A test set that uses every production therefore emits every terminal, so PDC ${L('subsumption', 'subsumes')} TSC. The converse can fail: if every terminal of some production can also be produced elsewhere, a TSC set can skip that production. For example, in <code>hour ::= "0" digit | "1" digit | "2" low</code> the terminal <code>0</code> can be produced by <code>digit ::= "0"</code> alone, so TSC can be met while the production <code>hour ::= "0" digit</code> is never used.` },
      { t: 'predict', q: '<b>Catch it.</b> A clock app converts times like <code>17:45</code> to minutes since midnight. For hours starting with 2 it uses a <code>switch</code> on the second digit with cases 1, 2 and 3 — the programmer forgot case 0, so <code>20:xx</code> is rejected. Set A = {<code>06:07</code>, <code>18:29</code>, <code>23:45</code>} satisfies TSC on the clock grammar; set B = {<code>20:00</code>, <code>21:11</code>, <code>22:22</code>, <code>23:33</code>, <code>04:47</code>, <code>15:56</code>, <code>09:58</code>} satisfies PDC. Which set finds the fault?', reveal: 'Only B: its test <code>20:00</code> fails. A emits every terminal (all digits and the colon), but it uses only one of the four <code>low</code> productions (“3”), so it never derives an hour 20. PDC forces <code>hour ::= "2" low</code> with <code>low ::= "0"</code> — exactly the derivation the faulty code mishandles. (All 60 times 20:00–20:59 fail; A passes completely.)' },
      { t: 'callout', kind: 'key', title: 'Grammars are graphs in disguise', html: `Draw each grammar symbol as a node and each production step as edges, and TSC/PDC turn into ${L('node-coverage', 'node')} and ${L('edge-coverage', 'edge coverage')}. In principle every graph criterion (edge-pair, prime path…) could be lifted to grammars; the book notes nobody has really done so.` },
      { t: 'h', text: 'Derivation Coverage explodes' },
      { t: 'p', html: 'With <code>action*</code> the stream grammar derives infinitely many strings. Even a single action is enormous: <code>s</code> has 10 + 100 + 1000 = 1,110 choices (one to three digits), <code>n</code> has 10<sup>6</sup>, so one G-action has 1.11 × 10<sup>9</sup> strings and one action of either kind 2.22 × 10<sup>9</sup>. (The book rounds <code>s</code> to 1000 three-digit values and quotes 2 × 10<sup>9</sup> — same lesson.) The finite “clock” grammar in the widget still has 1,440 strings.' },
      { t: 'callout', kind: 'pitfall', title: '“We achieved full string coverage”', html: `DC is the grammar analogue of ${L('complete-path-coverage', 'complete path coverage')}: of theoretical interest, impossible in practice. Treat claims of “all inputs” or “all paths” with suspicion.` },
      { t: 'p', html: 'All three criteria produce strings <i>inside</i> the language. Testing that bad inputs are rejected needs strings <i>outside</i> it — see ' + L('invalid-input-generation', 'invalid input generation') + '.' },
      { t: 'quiz', q: 'The book\'s bank grammar (<code>bank ::= action*</code>, <code>action ::= dep | deb</code>, <code>dep ::= "deposit" account amount</code>, <code>deb ::= "debit" account amount</code>, <code>account ::= digit{3}</code>, <code>amount ::= "$" digit+ "." digit{2}</code>, ten digit productions) has how many terminals and productions?', choices: ['13 terminals, 18 productions', '14 terminals, 17 productions', '12 terminals, 17 productions', '14 terminals, 7 productions'], answer: 1, whyNot: ['Those are the counts of the <i>stream</i> grammar (G, B, dot, ten digits). Bank has the words deposit and debit and the $ sign.', '', 'You probably missed the dollar sign or the dot: both are terminals, alongside deposit, debit and ten digits.', 'Each alternative of digit is its own production: the ten digit choices alone give 10. Counting a rule once per line undercounts.'], why: 'Terminals: deposit, debit, $, . and ten digits = 14. Productions: bank 1, action 2, dep 1, deb 1, account 1, amount 1, digit 10 = 17.' },
      { t: 'exercise', prompt: 'The clock grammar is <code>time ::= hour ":" minute</code>, <code>hour ::= "0" digit | "1" digit | "2" low</code>, <code>low ::= "0"|"1"|"2"|"3"</code>, <code>minute ::= sixty digit</code>, <code>sixty ::= "0"…"5"</code>, <code>digit ::= "0"…"9"</code>. Each test is one time like <code>17:45</code>. What is the smallest number of tests that satisfies PDC?', hint: 'Count how many <code>low</code> and <code>digit</code> productions a single test can use.', solution: '<b>7.</b> Each test uses exactly one <code>low</code> production, and only when the hour starts with 2, so at least 4 tests start with 2; the other two hour productions (0·digit and 1·digit) need at least 2 more tests. That makes 6, but count digit uses: a 2-hour test uses one <code>digit</code> production (the minute\'s last digit), a 0x/1x test uses two. Six tests give at most 4·1 + 2·2 = 8 digit uses — fewer than the 10 digit productions. With 7 tests (4 starting with 2, three with 0 or 1) you get 4 + 3·2 = 10, for example 20:00, 21:11, 22:22, 23:33, 04:47, 15:56, 09:58 — together these use all 4 <code>low</code>, all 6 <code>sixty</code> and all 10 <code>digit</code> productions. (The widget\'s “Auto-generate a PDC set” is greedy and makes 8 strings for clock. Can you beat it with 7 by hand in the widget?)' },
    ],
  },
  {
    id: 'regex-and-fsm-grammars', title: 'Regular Expressions, FSMs and Grammars', module: 'syntax-grammars', kind: 'lesson',
    hook: 'A regular expression is a tiny grammar, and it can be drawn as a finite state machine — so graph coverage applies to it directly.',
    aliases: ['regular expression testing', 'grammar graph', 'finite automaton for inputs'],
    prereqs: ['regular-expressions', 'finite-state-machines', 'bnf-coverage'],
    related: ['fsm-testing', 'node-coverage', 'edge-coverage', 'input-grammars'],
    bookRef: '§5.1.1 p. 170–171; §5.5.1 pp. 201–202',
    takeaways: [
      'Regular expressions use closure (<code>*</code>) and choice (<code>|</code>) to describe sequences — e.g. <code>(G s n | B t n)*</code>.',
      'A regular expression is equivalent to a finite automaton, so node/edge coverage on that graph = TSC/PDC-style coverage of the expression.',
      'Grammars (BNF) are more expressive than regular expressions; once you have a grammar you do not need the regex too.',
      'Adding detail (what an account or amount looks like) makes the graph much larger.',
    ],
    peek: [
      { t: 'p', html: 'A regular expression like <code>(deposit account amount | debit account amount)*</code> describes input sequences. Drawn as a finite automaton it is a graph, and the coverage criteria of Chapter 2 apply directly. Grammars say the same and more (e.g. nesting).' },
    ],
    body: [
      { t: 'callout', kind: 'intuition', title: 'A loop with two doors', html: 'The regular expression <code>(deposit … | debit …)*</code> says: stand in one room (“Ready”), and as often as you like, leave through the deposit door or the debit door and come right back. That picture <i>is</i> a finite state machine — one node, two looping edges.' },
      { t: 'p', html: `A ${L('regular-expressions', 'regular expression')} uses two key operators: <code>*</code> (closure: zero or more repetitions) and <code>|</code> (choice). The book's first example is <code>(G s n | B t n)*</code>: any sequence of G-commands and B-commands, each with arguments.` },
      { t: 'html', html: `<svg viewBox="0 0 320 150" role="img" aria-label="One state Ready with two self-loops labelled deposit and debit" style="max-width:340px;width:100%;color:currentColor"><defs><marker id="synRxA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs><circle cx="160" cy="75" r="30" fill="none" stroke="currentColor" stroke-width="2"/><text x="160" y="80" text-anchor="middle" font-size="14" fill="currentColor">Ready</text><path d="M135,58 C90,10 60,60 131,80" fill="none" stroke="currentColor" stroke-width="1.6" marker-end="url(#synRxA)"/><text x="40" y="40" font-size="13" fill="currentColor">deposit</text><path d="M185,58 C230,10 260,60 189,80" fill="none" stroke="currentColor" stroke-width="1.6" marker-end="url(#synRxA)"/><text x="232" y="40" font-size="13" fill="currentColor">debit</text></svg>` },
      { t: 'p', html: `This is the book's bank example at its most abstract (Figure 5.6). One test such as “deposit, deposit, debit” visits the only node and both edges: it satisfies ${L('node-coverage', 'node')} and ${L('edge-coverage', 'edge coverage')} on this automaton.` },
      { t: 'predict', q: 'Now spell out what an account (three digits) and an amount (<code>$</code>, digits, a dot, two digits) look like. What happens to the graph?', reveal: 'It grows a lot: every digit position, the <code>$</code>, the dot and the repetition of the amount\'s integer part become states and transitions (the book\'s Figure 5.7). Covering its edges now forces things like “an amount with more than one integer digit” — the detailed grammar makes more test requirements visible.' },
      { t: 'widget', type: 'gr-graph', config: { nodes: BANK_FSM.nodes, edges: BANK_FSM.edges, mode: 'coverage', criterion: 'EC', criteria: ['NC', 'EC'], height: 300, try: 'find <b>one</b> input stream (one test path from Ready back to Ready) that covers every edge. Which transactions and amounts does it force?' }, caption: 'Our detailed bank FSM: Dep/Deb = command read, A1–A3 = account digits, S = <code>$</code> read, D = integer digits (the self-loop repeats them), P = dot read, C1 = first cent digit. One stream such as <code>deposit 123 $45.67</code> then <code>debit 890 $1.23</code> covers all 12 edges; drop the two-digit amount and the D self-loop stays uncovered.' },
      { t: 'callout', kind: 'key', title: 'Regex vs grammar', html: `Regular expressions ↔ finite automata (${L('finite-state-machines', 'FSMs')}): they cannot describe arbitrary nesting (balanced brackets). Context-free grammars can. Since grammars can express everything regular expressions can, the book suggests just using the grammar once you need one. FSM coverage itself is treated in ${L('fsm-testing', 'graph coverage for FSMs')}.` },
      { t: 'widget', type: 'syn-bnf-deriver', config: { grammar: 'nested', presets: ['nested', 'clock'], mutation: false, recognizer: true }, caption: 'The “nested lists” grammar needs recursion (lists inside lists) — no finite automaton can check bracket balancing, but a grammar can.' },
      { t: 'callout', kind: 'book', title: 'In the book', html: 'The regex <code>(G s n | B t n)*</code> opens §5.1.1; §5.5.1 revisits it as <code>(deposit account amount | debit account amount)*</code>, draws the one-state FSM (Fig. 5.6) and the much larger detailed FSM (Fig. 5.7), and notes the coverage criteria of Chapter 2 apply directly. (An exercise there asks you to validate URLs with <code>java.util.regex</code> — automation is a must for input-structure testing.)' },
      { t: 'quiz', q: 'Why can a single test satisfy edge coverage on the abstract bank FSM?', choices: ['Because self-loops do not count as edges for edge coverage', 'It cannot: deposit and debit need two separate tests', 'Both edges are self-loops on one state, and one test sequence can hold a deposit and a debit', 'Because edge coverage only asks to visit the initial state'], answer: 2, whyNot: ['Self-loops are ordinary edges; edge coverage must traverse them too.', 'A test here is a whole <i>sequence</i> of transactions, so one test can take both loops.', '', 'That would be (part of) node coverage. Edge coverage needs every transition, here both loops.'], why: 'A test is a whole sequence of transactions. Containing at least one deposit and one debit traverses both loops.' },
    ],
  },

  // ======================================================================= module 51
  {
    id: 'mutation-intuition', title: 'Mutation Testing: Who Tests the Tests?', module: 'syntax-mutation-core', kind: 'lesson',
    hook: 'Plant small, realistic bugs in a copy of the program. If your tests do not notice, your tests are weak — that is mutation testing in one sentence.',
    aliases: ['mutation testing', 'mutation analysis', 'fault seeding with mutants'],
    prereqs: ['syntax-based-testing', 'fault-error-failure', 'test-requirement'],
    related: ['ground-string', 'mutant', 'killing-mutants', 'mutation-score', 'program-mutation'],
    bookRef: '§5.1.2 pp. 173–175; §5.2.2 pp. 176–178; §5.6',
    takeaways: [
      'Mutation makes many slightly different versions (<b>mutants</b>) of an artifact; each mutant becomes one test requirement.',
      'A test <b>kills</b> a mutant when it makes the mutant behave differently from the original.',
      'The direct goal is killing mutants; the indirect goals are good tests and, ultimately, finding real faults.',
      'Mutation is a “high-end” criterion: very effective, expensive, and the gold standard in experiments comparing other criteria.',
    ],
    peek: [
      { t: 'p', html: 'Make small syntactic changes to a program (mutants), run your tests on each, and count how many mutants the tests detect (“kill”). Surviving mutants point to missing tests. Mutation is strong and expensive, and is often used as the yardstick for other criteria.' },
    ],
    body: [
      { t: 'callout', kind: 'analogy', title: 'A fire drill for your test suite', html: 'You do not learn whether a smoke detector works by waiting for a real fire. You hold a match under it. Mutation testing holds thousands of tiny matches — one bug at a time — under your test suite and records which ones set off an alarm.' },
      { t: 'p', html: `All tests passing tells you surprisingly little: maybe the program is right, or maybe the tests are too weak to notice anything. Mutation testing turns that doubt into numbers. Take the program, make one small change — swap <code>&lt;</code> for <code>&gt;</code>, use the wrong variable — and run your tests. A good test set should ${L('fault-error-failure', 'fail')} on the changed version.` },
      { t: 'widget', type: 'syn-mutation-lab', config: { src: MIN_SRC, custom: FIG51, tests: [{ args: '5, 7', expect: '5' }], showWeak: false }, caption: 'Our version of the book\'s Min method with the six mutants of its Figure 5.1. One test kills only some of them — add tests until every killable mutant dies.' },
      { t: 'predict', q: 'Before experimenting: one of the six mutants cannot be killed by <i>any</i> test. Which one, and why?', reveal: 'Mutant 3 (<code>b &lt; minVal</code>). At that point <code>minVal</code> has just been set to <code>a</code>, so <code>b &lt; minVal</code> and <code>b &lt; a</code> always agree. It is an <a data-c="equivalent-mutants">equivalent mutant</a> — a test requirement that cannot be satisfied.' },
      { t: 'h', text: 'Mutants are test requirements' },
      { t: 'p', html: `In the language of ${L('test-requirement', 'test requirements')}: each mutant is one requirement — “find a test that tells this mutant apart from the original”. A good set of mutation operators produces requirements that force tests experienced testers would want anyway: boundaries, zero values, both branches, every statement.` },
      { t: 'callout', kind: 'key', title: 'Direct goal vs real goal', html: 'The tester\'s <b>direct</b> goal is to kill mutants. The <b>indirect</b> goal is a strong test set. The <b>ultimate</b> goal is finding faults in the real program. Killing a mutant does not fix anything — it produces a test that would have caught that kind of bug.' },
      { t: 'callout', kind: 'aside', title: 'A little history', html: 'Mutation goes back to a 1971 student paper by Richard Lipton; the classic early publications are by DeMillo, Lipton and Sayward, by Budd and Sayward, and by Hamlet (late 1970s). The most widely used research system, Mothra (Fortran 77), was built in the mid-1980s at Georgia Tech. The name has nothing to do with genetic algorithms — both just borrow the biological metaphor, and mutation testing came first.' },
      { t: 'p', html: `Mutation is widely considered a <b>high-end</b> criterion: it usually yields more test requirements than any other criterion, is hard to apply by hand, and needs serious tool support (see ${L('mutation-tool-building', 'building mutation tools')}). Because it is so strong, researchers often use it as the “gold standard” when comparing other criteria.` },
      { t: 'quiz', q: 'Your tests pass on the original program. Run against 40 mutants, they produce a different output on 37 of them and the same output on 3. What does that mean?', choices: ['The program has 37 bugs that the tests revealed', 'The tests are wrong on 37 inputs and right on 3', 'The 3 surviving mutants are certainly equivalent', '37 mutants are killed; 3 live on — the tests miss those changes, or they are equivalent'], answer: 3, whyNot: ['Mutants are deliberate changes to copies of the program, not bugs in it. A different output on a mutant is a success for the test.', 'The tests passed on the original, so they are not “wrong”; differing on a mutant means the test noticed the planted change.', 'Surviving is evidence, not proof. A survivor may just need a sharper test; only analysis shows it is equivalent.', ''], why: 'Different output = killed. Mutants are deliberate changes, not bugs in the program. A live mutant either needs a sharper test or cannot be killed at all (equivalent) — you must analyse it to know which.' },
    ],
  },
  {
    id: 'ground-string', title: 'Ground Strings', module: 'syntax-mutation-core', kind: 'lesson',
    hook: 'The ground string is the unmutated original — the program under test, or a valid input — from which mutants are made.',
    aliases: ['ground string', 'original program', 'ground program'],
    prereqs: ['mutation-intuition', 'grammar-derivations'],
    related: ['mutant', 'mutation-operator', 'invalid-input-generation'],
    bookRef: '§5.1.2, Definition 5.45, pp. 173–174',
    takeaways: [
      'A <b>ground string</b> is a string in the grammar — the starting point that mutation operators change.',
      'In program mutation the ground string <b>matters</b>: it is the program under test, and mutants are compared against it.',
      'In invalid-input testing the ground string often does <b>not</b> matter: mutants can be generated straight from the grammar during derivation.',
    ],
    peek: [
      { t: 'definition', term: 'Ground string', html: 'A string that is in the grammar. Mutation operators are applied to it to produce mutants.' },
      { t: 'p', html: 'For program mutation the ground string is the program under test; for input mutation it may be a valid input — or never written out at all.' },
    ],
    body: [
      { t: 'callout', kind: 'intuition', title: 'The reference copy', html: 'Before you can talk about a <i>change</i>, you need the thing being changed. The ground string is that reference copy: the photo before the edit.' },
      { t: 'definition', term: 'Ground string (Definition 5.45)', html: 'A string that is in the grammar.' },
      { t: 'p', html: 'Take the stream string <code>G 17 08.01.90</code> as a ground string. Small changes give <b>valid</b> mutants such as <code>B 17 08.01.90</code> or <code>G 43 08.01.90</code> (still in the grammar, but derived differently) and <b>invalid</b> mutants such as <code>12 17 08.01.90</code> or <code>G 23 08.01</code>.' },
      { t: 'compare', items: [
        { title: 'Ground string matters', html: 'Program mutation: the ground string is the program under test (the sequence of its statements). Every mutant is judged against it: does a test make the mutant\'s output differ from the ground program\'s?' },
        { title: 'Ground string does not matter', html: 'Invalid-input testing: the aim is to see how the program handles bad inputs. The valid inputs are just raw material; mutants can be produced directly while deriving from the grammar, so valid ground strings never need to be written down.' },
      ] },
      { t: 'p', html: 'An everyday example of the second kind: the ground string is a valid transaction from a logged-in user; the mutant is the same transaction from a user who is <i>not</i> logged in. Nobody cares about the valid request itself — only about whether the invalid variant is rejected.' },
      { t: 'widget', type: 'syn-bnf-deriver', config: { grammar: 'stream', presets: ['stream', 'bank'], mutation: true, coverage: false, recognizer: true }, caption: 'Finish a derivation (a ground string), then click “Show all one-step mutants of this string”: each mutation of one production yields a mutant, and the recognizer marks which are still valid.' },
      { t: 'exercise', prompt: 'Take the ground string <code>G 7 31.12.99</code> from the stream grammar. Write two mutants that are still valid and two that are invalid, each made by one small change. Check them with the recognizer in the widget above.', solution: 'Valid (different derivation, still in the language): <code>B 7 31.12.99</code> (G → B), <code>G 75 31.12.99</code> (one more digit for s), <code>G 7 31.12.98</code> (one digit changed). Invalid: <code>G 7000 31.12.99</code> (s has at most three digits), <code>G 7 31.12</code> (a part of n deleted), <code>G 7 31/12/99</code> (wrong separator), <code>X 7 31.12.99</code> (unknown command). Note the grammar does not know calendars: 31.12.99 and 99.99.99 are equally valid.' },
      { t: 'quiz', q: 'In which situation is the ground string essential?', choices: ['Program-based mutation, where each mutant is compared with the program under test', 'Generating malformed inputs to test error handling', 'Measuring production coverage of a grammar', 'Never — it is only a naming convention'], answer: 0, whyNot: ['', 'For malformed inputs the variants themselves are the tests; they can be made during derivation without ever writing a valid ground string.', 'Production coverage derives valid strings from scratch; nothing is mutated, so there is no ground string.', 'In program mutation “killing” is defined against the ground program, so it is far more than a convention.'], why: 'Killing a program mutant means behaving differently from the ground program, so the ground string is the reference. For invalid inputs the variants themselves are the tests.' },
    ],
  },
  {
    id: 'mutant', title: 'Mutants (and Stillborn, Trivial, Equivalent Ones)', module: 'syntax-mutation-core', kind: 'lesson',
    hook: 'A mutant is the result of applying one mutation operator once. Some never compile (stillborn), some die to any test (trivial), some can never die (equivalent).',
    aliases: ['mutant', 'stillborn mutant', 'trivial mutant', 'first-order mutant', 'one change at a time'],
    prereqs: ['ground-string', 'mutation-intuition'],
    related: ['mutation-operator', 'equivalent-mutants', 'killing-mutants'],
    bookRef: '§5.1.2 Definition 5.47 pp. 173–174; §5.2.2 p. 177',
    takeaways: [
      'A <b>mutant</b> is the result of <b>one</b> application of a mutation operator to the ground string.',
      'Mutate <b>one element at a time</b>: experiments and theory (the coupling effect) support it.',
      'Apply every operator at <b>every</b> possible place in program mutation — otherwise its subsumption of other criteria is lost.',
      '<b>Stillborn</b> mutants do not compile and are not generated; <b>trivial</b> mutants die to almost any test; <b>equivalent</b> mutants can never be killed.',
    ],
    peek: [
      { t: 'definition', term: 'Mutant', html: 'The result of one application of a mutation operator.' },
      { t: 'list', items: ['<b>Stillborn</b>: syntactically illegal — the compiler rejects it; do not generate.', '<b>Trivial</b>: killed by almost any test.', '<b>Equivalent</b>: same behaviour as the original on every input; cannot be killed.'] },
    ],
    body: [
      { t: 'callout', kind: 'intuition', title: 'One typo per copy', html: 'Imagine photocopying the program a hundred times and introducing exactly one typo in each copy. Each copy is a mutant. Two typos per copy would make it hard to tell which one a test caught — and, it turns out, it is not necessary.' },
      { t: 'definition', term: 'Mutant (Definition 5.47)', html: 'The result of one application of a mutation operator.' },
      { t: 'p', html: 'Two design questions come up immediately:' },
      { t: 'list', items: [
        '<b>One change or several per mutant?</b> One. Strong experimental and theoretical evidence supports mutating a single element at a time. The theory is the <i>coupling effect</i>: tests that detect all simple faults also detect most complex faults, because complex faults are coupled to simple ones.',
        '<b>Every place, or a sample?</b> In program mutation, every possible application of each operator is usually generated. If you skip some, you lose the guarantee that mutation subsumes criteria like edge coverage (see ' + L('mutation-subsumes-others', 'subsumption') + '). For invalid inputs a sample is often fine.',
      ] },
      { t: 'widget', type: 'syn-mutation-lab', config: { src: MIN_SRC, tests: [{ args: '5, 7', expect: '5' }, { args: '7, 5', expect: '5' }], showWeak: false }, caption: 'All mutants our 11 operators make for Min: 46 compilable ones. Open the “stillborn” note next to the operator chips: 3 candidates were rejected by the compiler (each leaves minVal unassigned before it is returned). Hover an operator name for its meaning — they are taught in the next lessons.' },
      { t: 'h', text: 'Three kinds of useless or troublesome mutants' },
      { t: 'table', head: ['Kind', 'What it is', 'What to do'], rows: [
        ['Stillborn', 'A syntactically (or type-) illegal program: the compiler would reject it.', 'Do not generate it. Operators are designed to produce only compilable mutants; tools filter the rest.'],
        ['Trivial', 'Killed by almost any test (e.g. a bomb in the first statement). In the <code>sum</code> preset of a later lab, <code>Bomb(); int s = 0;</code> dies to every test.', 'Harmless but uninformative; it does not push you towards better tests.'],
        ['Equivalent', 'Functionally identical to the original: same output for every input.', `Cannot be killed — an ${L('infeasible-test-requirements', 'infeasible test requirement')}. Must be recognised and excluded from the score (see ${L('equivalent-mutants', 'equivalent mutants')}).`],
      ] },
      { t: 'callout', kind: 'pitfall', title: 'Valid vs invalid mutants depend on the use', html: 'Program mutants must be valid (they must compile) — an invalid program is stillborn. Input mutants are often <i>meant</i> to be invalid. Same word, opposite wish.' },
      { t: 'quiz', q: 'Which of these program mutants is stillborn?', choices: ['<code>if (b &gt; a)</code> instead of <code>if (b &lt; a)</code>', '<code>minVal = b;</code> instead of <code>minVal = a;</code>', '<code>if (b &lt;)</code> instead of <code>if (b &lt; a)</code>', '<code>return -minVal;</code> instead of <code>return minVal;</code>'], answer: 2, whyNot: ['A legal ROR mutant: it compiles and behaves differently (it is Mutant 2 of the figure).', 'A legal SVR mutant (Mutant 1) — it compiles, and <code>a = 5, b = 7</code> kills it.', '', 'A legal UOI mutant: unary minus on an int compiles fine, and any non-zero minimum kills it.'], why: '<code>if (b &lt;)</code> is not a legal expression — the compiler rejects it. The others compile and differ in behaviour.' },
    ],
  },
  {
    id: 'mutation-operator', title: 'Mutation Operators', module: 'syntax-mutation-core', kind: 'lesson',
    hook: 'A mutation operator is a rule for making syntactic variations — and the quality of the operators decides whether mutation is powerful or just expensive.',
    aliases: ['mutation operator', 'mutant operator', 'mutagenic operator'],
    prereqs: ['mutant', 'grammars-bnf'],
    related: ['java-mutation-operators', 'selective-mutation', 'oo-mutation-operators', 'invalid-input-generation'],
    bookRef: '§5.1.2 Definition 5.46 pp. 173–174; §5.2.2 “Designing Mutation Operators” pp. 181–182',
    takeaways: [
      'A <b>mutation operator</b> is a rule that specifies syntactic variations of strings generated from a grammar.',
      'Operators are applied to ground strings, to the grammar itself, or on the fly during a derivation.',
      'Good operators either <b>mimic typical programmer mistakes</b> or <b>force tests that follow good testing heuristics</b>.',
      'A poor set is costly and weak — e.g. only turning predicates into true/false is just an expensive branch coverage.',
    ],
    peek: [
      { t: 'definition', term: 'Mutation operator', html: 'A rule that specifies syntactic variations of strings generated from a grammar.' },
      { t: 'p', html: 'Example: Relational Operator Replacement turns <code>m &gt; n</code> into <code>m &gt;= n</code>, <code>m &lt; n</code>, …, <code>true</code>, <code>false</code>.' },
    ],
    body: [
      { t: 'callout', kind: 'analogy', title: 'Typo generators with a theory behind them', html: 'An operator is like a rule for a “realistic typo” — “replace one comparison by another”, “use a neighbouring variable”. A random typo generator would mostly produce garbage; a good operator produces exactly the slips programmers make, or variations that only a well-designed test can expose.' },
      { t: 'definition', term: 'Mutation operator (Definition 5.46)', html: 'A rule that specifies syntactic variations of strings generated from a grammar.' },
      { t: 'p', html: 'Operators can be applied in three places: to a <b>ground string</b> (the usual case for programs), to the <b>grammar</b> itself (then derive strings from the mutated grammar), or <b>during a derivation</b> (use a mutated production once while generating).' },
      { t: 'widget', type: 'syn-operator-gallery', config: { family: 'program' }, caption: 'The program-level operators of the book, applied live by the same engine as the mutation lab. Try your own statement.' },
      { t: 'h', text: 'Two design goals' },
      { t: 'compare', items: [
        { title: 'Mimic mistakes', html: 'Operators that swap relational operators (ROR) or variable references (SVR) reproduce faults programmers really make. Killing them guarantees your tests would notice those slips.' },
        { title: 'Force good tests', html: 'Some operators exist only to push the tester toward a proven heuristic. <code>failOnZero(e)</code> dies only if <code>e</code> is 0, so it forces “make every expression zero at least once”; <code>Bomb()</code> dies when reached, forcing statement coverage.' },
      ] },
      { t: 'callout', kind: 'pitfall', title: 'A weak operator set is an expensive disguise', html: 'The book warns about a commercial tool that “implemented mutation” by only replacing predicates with true and false. Killing those mutants is exactly branch (edge) coverage — at the cost of running every mutant. Operator design is the heart of mutation.' },
      { t: 'p', html: `When designing operators for a new language it is reasonable to start inclusive and then prune: many operators mean very many mutants, so research has looked for a small set that is just as effective (${L('selective-mutation', 'selective mutation')}). Operators exist for Fortran, COBOL, C, Lisp, Ada, Java and Java class relationships, for the specification language SMV, and for XML.` },
      { t: 'quiz', q: 'Which operator is designed mainly to enforce a testing heuristic rather than to mimic a programmer mistake?', choices: ['ROR — replace <code>&lt;</code> by <code>&lt;=</code>', 'ABS with <code>failOnZero()</code>', 'SVR — use another variable', 'AOR — replace <code>+</code> by <code>-</code>'], answer: 1, whyNot: ['Off-by-one comparisons are among the most common real slips; ROR mimics them.', '', 'Using the wrong (neighbouring) variable is a classic programmer mistake; SVR mimics it.', 'Typing the wrong arithmetic operator is a real slip; AOR mimics it.'], why: 'Nobody writes <code>failOnZero()</code> by mistake; the operator is there to force a test where the expression is zero.' },
    ],
  },
  {
    id: 'killing-mutants', title: 'Killing Mutants: Reach, Infect, Propagate', module: 'syntax-mutation-core', kind: 'lesson',
    hook: 'A test kills a mutant when the mutant\'s output differs from the original\'s. To get there the test must reach the change, infect the state, and propagate it to the output.',
    aliases: ['kill a mutant', 'killing mutants', 'strongly kill', 'dead mutant', 'live mutant', 'RIP conditions for mutants'],
    prereqs: ['mutant', 'rip-model', 'program-state'],
    related: ['weak-mutation', 'equivalent-mutants', 'mutation-score'],
    bookRef: '§5.1.2 p. 175; §5.2.2 Definitions 5.48–5.49, pp. 177–179',
    takeaways: [
      'Test <i>t</i> <b>kills</b> mutant <i>m</i> iff the output of <i>t</i> on the original differs from the output of <i>t</i> on <i>m</i>.',
      'Killing needs <b>Reachability</b> (execute the mutated location), <b>Infection</b> (state differs right after it) and <b>Propagation</b> (output differs).',
      'Write each as a condition on the inputs; their conjunction is the full test specification.',
      'A killed mutant is “dead” and need not be run again; its test is now known to be useful.',
    ],
    peek: [
      { t: 'definition', term: 'Killing (strongly killing) a mutant', html: 'Test <i>t</i> kills mutant <i>m</i> of program <i>P</i> iff the output of <i>t</i> on <i>P</i> differs from the output of <i>t</i> on <i>m</i>.' },
      { t: 'p', html: 'Needs reachability ∧ infection ∧ propagation — the RIP model applied to the mutated location.' },
    ],
    body: [
      { t: 'callout', kind: 'intuition', title: 'Three doors in a row', html: `A planted bug can only be noticed if the test (1) walks into the room where it is, (2) the bug actually changes something there, and (3) the change survives all the way to what the test checks. This is the ${L('rip-model', 'RIP model')} from Chapter 1 — with the mutant playing the fault.` },
      { t: 'definition', term: 'Killing mutants (Definitions 5.48, 5.49)', html: 'Given a mutant <i>m</i> ∈ M of a ground program <i>P</i> and a test <i>t</i>, <i>t</i> <b>kills</b> <i>m</i> (strongly kills it) if and only if the output of <i>t</i> on <i>P</i> is different from the output of <i>t</i> on <i>m</i>.' },
      { t: 'h', text: 'Worked example: Mutant 1 of Min' },
      { t: 'code', lang: 'java', src: MIN_SRC.replace('  minVal = a;', '  minVal = a;    // Mutant 1:  minVal = b;'), numbers: true, highlight: [3] },
      { t: 'list', items: [
        '<b>Reachability</b>: the mutated statement is the first assignment — always executed: <code>true</code>.',
        '<b>Infection</b>: the mutant assigns <code>b</code> instead of <code>a</code>; the state differs iff <code>a ≠ b</code>.',
        '<b>Propagation</b>: the wrong <code>minVal</code> survives to the return only if the if-body does not overwrite it: <code>(b &lt; a) = false</code>.',
        '<b>Full test specification</b>: <code>true ∧ (a ≠ b) ∧ ¬(b &lt; a)</code> (∧ = and, ¬ = not — see ' + L('math-notation', 'notation') + '), which simplifies to <code>b &gt; a</code>. E.g. <code>a = 5, b = 7</code>: the original returns 5, the mutant 7.',
      ], ordered: false },
      { t: 'widget', type: 'syn-mutation-lab', config: { src: MIN_SRC, custom: FIG51, tests: [{ args: '5, 7', expect: '5' }, { args: '7, 5', expect: '5' }], select: 1, mode: 'strong', challenge: ['Mutant 1 is selected: in its R/I/P table, find the test that infects but does not propagate.', 'Click Mutant 6 and write down when it is reached and when it is infected.', 'Add a test (e.g. <code>3, 0</code>) that kills Mutant 6, then kill every other mutant you can. Which one never dies?'] }, caption: 'Select a mutant and a test row: the Reach / Infect / Propagate columns and the state snapshots show exactly where each test succeeds or fails.' },
      { t: 'predict', q: 'Mutant 6 replaces <code>minVal = b;</code> (inside the if) with <code>minVal = failOnZero(b);</code>. Write its RIP conditions and one killing test.', reveal: 'Reach: <code>b &lt; a</code>. Infect: <code>failOnZero</code> fails exactly when <code>b = 0</code>. Propagate: a failure is immediately visible. Together: <code>b = 0 ∧ a &gt; 0</code>, e.g. <code>a = 3, b = 0</code>. The lab confirms that only such inputs kill it.' },
      { t: 'callout', kind: 'key', title: 'Analysis beats guessing', html: 'Tests that kill mutants can be found by intuition — but when a mutant refuses to die, writing its reachability, infection and propagation conditions as predicates on the inputs (and solving them) either produces a test or shows there is none.' },
      { t: 'code', lang: 'java', src: `int clamp(int x, int lo, int hi) {
  int r = x;
  if (x < lo) {
    r = lo;
  } else if (x > hi) {
    r = hi;
  }
  return r;
}`, numbers: true },
      { t: 'exercise', prompt: 'In the <code>clamp</code> method above, consider the mutant that changes line 4 to <code>r = hi;</code>. Give its RIP conditions and a killing test.', hint: 'Line 4 is inside <code>if (x &lt; lo)</code>.', solution: 'Reach: <code>x &lt; lo</code>. Infect: the assigned value differs: <code>lo ≠ hi</code>. Propagate: nothing later overwrites <code>r</code> on this path, and <code>r</code> is returned: <code>true</code>. Full specification: <code>x &lt; lo ∧ lo ≠ hi</code>, e.g. <code>clamp(-3, 0, 10)</code> → original 0, mutant 10.' },
      { t: 'quiz', q: 'The test <code>a = 7, b = 5</code> does not kill Mutant 1 of Min (<code>minVal = b;</code> on line 3). Which RIP condition fails?', choices: ['Reachability: line 3 is not executed for these inputs', 'Infection: the mutated line computes the same value', 'None — this test does kill Mutant 1', 'Propagation: the if-body overwrites minVal with b in both versions'], answer: 3, whyNot: ['Line 3 is the first assignment and runs on every input.', 'It does infect: the mutant stores 5 where the original stores 7, because a ≠ b.', 'Both versions return 5, so the outputs agree and the mutant survives.', ''], why: 'Since <code>b &lt; a</code>, the if-body runs <code>minVal = b</code> in both programs and erases the difference. Killing Mutant 1 needs <code>b &gt; a</code>, so that nothing overwrites the wrong value.' },
    ],
  },
  {
    id: 'weak-mutation', title: 'Weak vs Strong Mutation', module: 'syntax-mutation-core', kind: 'lesson',
    hook: 'Strong mutation needs a different output; weak mutation is satisfied once the state differs right after the mutated code — reach and infect, but not propagate.',
    aliases: ['weak mutation', 'strong mutation', 'weakly kill', 'WMC', 'SMC', 'weak mutation coverage', 'strong mutation coverage'],
    prereqs: ['killing-mutants', 'rip-model'],
    related: ['mutation-subsumes-others', 'mutation-coverage-criteria', 'equivalent-mutants'],
    bookRef: '§5.2.2 Definitions 5.49–5.50, Criteria 5.35–5.36, pp. 178–180',
    takeaways: [
      '<b>Strong</b> kill: outputs differ (R + I + P). <b>Weak</b> kill: the state differs immediately after the mutated location (R + I).',
      '<b>SMC</b>: kill every mutant strongly. <b>WMC</b>: kill every mutant weakly.',
      'Weak is easier (no propagation); experiments show the difference is usually very small.',
      'A mutant can be weakly killable yet strongly equivalent — the incorrect state is always masked later.',
    ],
    peek: [
      { t: 'compare', items: [{ title: 'Strong', html: 'Output of <i>t</i> on P ≠ output on m.' }, { title: 'Weak', html: 'State of P ≠ state of m immediately after the mutated location l.' }] },
      { t: 'p', html: 'Weak mutation drops the propagation requirement.' },
    ],
    body: [
      { t: 'callout', kind: 'analogy', title: 'Catching the leak vs. finding the puddle', html: 'Strong mutation waits for water on the floor downstairs (a wrong output). Weak mutation puts a sensor right at the pipe joint: as soon as the water flow there differs, the leak counts as found — even if the water would have drained away before reaching the floor.' },
      { t: 'definition', term: 'Weakly killing a mutant (Definition 5.50)', html: 'Given a mutant <i>m</i> that modifies a location <i>l</i> in program <i>P</i>, and a test <i>t</i>: <i>t</i> <b>weakly kills</b> <i>m</i> iff the state of the execution of <i>P</i> on <i>t</i> differs from the state of the execution of <i>m</i> on <i>t</i> immediately after <i>l</i>.' },
      { t: 'definition', term: 'Strong / Weak Mutation Coverage (SMC, WMC)', html: '<b>SMC</b>: for each <i>m</i> ∈ M, TR contains exactly one requirement, to strongly kill <i>m</i>. <b>WMC</b>: for each <i>m</i> ∈ M, TR contains exactly one requirement, to weakly kill <i>m</i>.' },
      { t: 'h', text: 'The book\'s isEven example, rebuilt' },
      { t: 'code', lang: 'java', src: `boolean isEven(int x) {
  if (x < 0) {
    x = 0 - x;      // mutant:  x = 0;
  }
  return x % 2 == 0;
}`, numbers: true, highlight: [3] },
      { t: 'p', html: 'Reach: <code>x &lt; 0</code>. Infect: <code>0 - x ≠ 0</code>, i.e. <code>x ≠ 0</code> — automatically true when reached. With <code>x = -6</code> the state after line 3 is <code>x = 6</code> versus <code>x = 0</code>: <b>weakly killed</b>. But 6 and 0 are both even, so both return <code>true</code>: <b>not strongly killed</b>. Propagation needs an odd number: an odd negative input such as <code>x = -3</code> kills it strongly.' },
      { t: 'widget', type: 'syn-mutation-lab', config: { program: 'isEven', custom: [{ find: '0 - x', replace: '0', line: 3, label: 'x = 0 mutant', op: 'AOR' }], tests: [{ args: '-6', expect: 'true' }], select: 1 }, caption: 'Switch between “Strong kill” and “Weak kill”. Then add the test that kills the mutant strongly.' },
      { t: 'predict', q: 'In Min, the ROR mutant <code>if (b &lt;= a)</code> replaces <code>if (b &lt; a)</code>. Can it be weakly killed? Strongly?', reveal: 'Weakly: yes — with <code>a = b</code> the condition is true in the mutant and false in the original, so the state right after the decision differs. Strongly: no — the mutant then assigns <code>minVal = b</code>, which equals <code>a</code>. The output is always the same, so the mutant is (strongly) equivalent.' },
      { t: 'callout', kind: 'key', title: 'Why have both?', html: `Weak mutation is cheaper to check and needs fewer tests; strong mutation is closer to what matters (failures). Experiments found the gap small in most cases. Weak mutation is also what makes the clean ${L('mutation-subsumes-others', 'subsumption proofs')} work: graph and logic criteria impose local requirements, just as weak mutation does.` },
      { t: 'exercise', prompt: 'In <code>product(int[] x)</code> (start with <code>p = 1</code>, then <code>p = p * x[i];</code> in a loop, return <code>p</code>) consider the AOR mutant <code>p = p / x[i];</code>. For each of the tests <code>[1, 1]</code>, <code>[2, 2]</code> and <code>[3, 0]</code>, say whether it reaches, weakly kills and strongly kills the mutant.', hint: 'Java\'s <code>/</code> on ints truncates, and dividing by zero throws.', solution: '<code>[1, 1]</code>: reaches, but 1·1 = 1/1 — no infection, so not even weakly killed. <code>[2, 2]</code>: after the first iteration p is 2 vs 0 (1/2 truncates): weakly killed; it returns 4 vs 0: strongly killed. <code>[3, 0]</code>: infected at once (3 vs 0); in the second iteration the mutant computes 0/0 and throws <code>ArithmeticException</code> while the original returns 0 — a crash is a different outcome, so it is strongly killed. Twist: no small array weakly-but-not-strongly kills this mutant, but int overflow can: <code>[65536, 65536]</code> gives 2<sup>32</sup>, which wraps to 0 — the same 0 the mutant returns.' },
      { t: 'quiz', q: 'Which statement is true?', choices: ['Every strongly killed mutant is also weakly killed by the same test', 'Every weakly killed mutant is also strongly killed by the same test', 'Weak mutation requires propagation', 'Strong mutation does not require reachability'], answer: 0, whyNot: ['', 'Backwards: isEven with x = −6 is weakly killed but both versions return true. Infection can be masked later.', 'Weak mutation is exactly “reach + infect” — it drops propagation.', 'A test that never runs the mutated code makes the two programs behave identically, so reaching it is necessary for any kill.'], why: 'A different output can only arise if the state was infected after the mutated location (in a deterministic program), so strong ⇒ weak for the same test. The converse fails, as isEven shows.' },
    ],
  },
  {
    id: 'equivalent-mutants', title: 'Equivalent Mutants', module: 'syntax-mutation-core', kind: 'lesson',
    hook: 'Some mutants behave exactly like the original on every input. No test can kill them; deciding which ones they are is undecidable in general.',
    aliases: ['equivalent mutant', 'equivalent mutant problem', 'functionally equivalent mutant'],
    prereqs: ['killing-mutants', 'infeasible-test-requirements'],
    related: ['mutation-score', 'weak-mutation', 'specification-mutation', 'invalid-input-generation'],
    bookRef: '§5.2.2 pp. 177, 179–180; §5.4.2 p. 201; §5.5.2 p. 207',
    takeaways: [
      'An <b>equivalent mutant</b> always produces the same output as the original — an infeasible test requirement.',
      'Show equivalence by proving the infection (or propagation) condition is unsatisfiable, as for Min\'s Mutant 3.',
      'For programs, detecting equivalence is <b>undecidable</b>; heuristics (algebra, slicing) catch some cases.',
      'It <b>is</b> decidable for finite-state specifications (a model checker searches every state) and for “is this mutated input still valid?” (a recognizer). Whether two context-free <i>grammars</i> define the same language is not.',
    ],
    peek: [
      { t: 'p', html: 'An equivalent mutant is functionally identical to the original, so no test can kill it. It is an infeasible requirement and is excluded from the mutation score. Program equivalence is undecidable; equivalence of finite-state models, and membership of a string in a grammar\'s language, are decidable.' },
    ],
    body: [
      { t: 'callout', kind: 'intuition', title: 'A different sentence with the same meaning', html: '“The glass is half full” and “the glass is half empty” are different strings with the same meaning. Some mutants are like that: the code changed, the behaviour did not. Hunting for a test to kill them is hunting for something that does not exist.' },
      { t: 'p', html: `An equivalent mutant always produces the same output as the original program, so it represents an ${L('infeasible-test-requirements', 'infeasible test requirement')} — the mutation analogue of an infeasible path.` },
      { t: 'h', text: 'Proving Min\'s Mutant 3 equivalent' },
      { t: 'p', html: 'Mutant 3 changes <code>if (b &lt; a)</code> to <code>if (b &lt; minVal)</code>. Reachability is <code>true</code>. Infection needs the two conditions to disagree: <code>(b &lt; a) ≠ (b &lt; minVal)</code>. But the preceding statement guarantees <code>minVal = a</code> at that point. Substituting, the infection condition becomes <code>(b &lt; a) ≠ (b &lt; a)</code> — a contradiction. No input satisfies it, so the mutant is provably equivalent. (The book reaches the same contradiction by expanding the inequality and applying transitivity.)' },
      { t: 'widget', type: 'syn-mutation-lab', config: { src: MIN_SRC, custom: [FIG51[2], { find: 'b < a', replace: 'b <= a', line: 4, label: 'ROR b <= a', op: 'ROR' }, { find: 'return minVal;', replace: 'return +minVal;', line: 7, label: 'UOI +minVal', op: 'UOI' }, FIG51[1]], tests: [{ args: '5, 7', expect: '5' }, { args: '7, 5', expect: '5' }, { args: '3, 3', expect: '3' }] }, caption: 'Three of these mutants are equivalent (switch to weak killing: one of them is only strongly equivalent). Tick “equivalent” and watch the score\'s denominator shrink. Try marking the killable one too.' },
      { t: 'callout', kind: 'key', title: 'Undecidable in general', html: 'Deciding whether two programs compute the same function is undecidable, so no tool can find all equivalent mutants. Practical heuristics — algebraic simplification, constraint solving, program slicing, compiler-style optimisation analyses — catch many. The rest need human judgement, which is a real cost of mutation testing.' },
      { t: 'compare', items: [
        { title: 'Programs', html: 'Infinite (or huge) state spaces: equivalence is undecidable; mutants are suspected equivalent when they survive long and analysis supports it.' },
        { title: 'Finite-state specifications', html: `A ${L('specification-mutation', 'model checker')} explores the whole finite state space. If it finds no distinguishing sequence, the mutant <i>is</i> equivalent — decidable.` },
        { title: 'Input grammars', html: `Is a mutated input still in the language? Just run the ${L('generator-vs-recognizer', 'recognizer')}. The “equivalent” (still valid) inputs can be screened out automatically.` },
      ] },
      { t: 'exercise', prompt: 'In <code>max(int[] a)</code> (start with <code>int m = a[0];</code>, loop from <code>i = 1</code>, and <code>if (a[i] &gt; m) { m = a[i]; }</code>), is the ROR mutant <code>a[i] &gt;= m</code> equivalent? Argue with infection and propagation.', hint: 'When do the two conditions disagree, and what does the mutant then do?', solution: 'Strongly equivalent, though weakly killable. The conditions disagree exactly when <code>a[i] == m</code> (e.g. <code>[3, 3]</code>): the mutant takes the branch, the original does not — the state right after the decision differs, a weak kill. But the branch only executes <code>m = a[i]</code>, which stores the value <code>m</code> already has, so by the end of the if-statement the states agree again and nothing can propagate. No test strongly kills it. (An empty array throws in both versions.)' },
      { t: 'quiz', q: 'A mutant has survived 500 random tests. What can you conclude?', choices: ['It is equivalent', 'The program is correct', 'The test oracle is wrong', 'It is hard to kill or equivalent — analyse its RIP conditions to decide'], answer: 3, whyNot: ['500 survivals are evidence, not proof: random tests rarely hit narrow conditions such as <code>b = 0 ∧ a &gt; b</code>.', 'Mutants measure the tests, not the program; a survivor says nothing about the original being right.', 'The oracle compares the outputs of original and mutant; if they agree, there is nothing for it to get wrong.', ''], why: 'Surviving tests is evidence, not proof. Equivalence must be argued (e.g. an unsatisfiable infection condition); many “stubborn” mutants are killable by a targeted test.' },
    ],
  },
  {
    id: 'mutation-score', title: 'Mutation Score and Adequacy', module: 'syntax-mutation-core', kind: 'lesson',
    hook: 'Mutation score = killed mutants ÷ non-equivalent mutants. A score of 1.00 means the tests are mutation-adequate.',
    aliases: ['mutation score', 'mutation adequacy', 'mutation-adequate test set', 'dead mutants'],
    prereqs: ['killing-mutants', 'equivalent-mutants', 'coverage-level'],
    related: ['mutation-testing-process', 'mutation-coverage-criteria'],
    bookRef: '§5.1.2 p. 175; §5.2.2 pp. 180–181',
    takeaways: [
      '<b>Mutation score</b> = dead mutants / (all mutants − equivalent mutants).',
      'It is the <b>coverage level</b> of the mutation criterion.',
      'Score 1.00 = the test set is <b>adequate relative to the mutants</b>.',
      '1.00 is usually impractical, so a <b>threshold</b> (e.g. 0.95) is set.',
    ],
    peek: [
      { t: 'p', html: '<b>Mutation score</b> = killed / (total − equivalent). It is mutation\'s coverage level; 1.00 = mutation-adequate. In practice a threshold below 1.00 is chosen.' },
    ],
    body: [
      { t: 'callout', kind: 'intuition', title: 'A grade with a fair denominator', html: 'If a teacher gives you 50 questions and 6 of them are unanswerable, a fair grade is correct answers out of 44, not 50. The mutation score does exactly that: equivalent mutants are removed from the denominator.' },
      { t: 'definition', term: 'Mutation score', html: `The ratio of dead (killed) mutants to the total number of <b>non-equivalent</b> mutants. It is the ${L('coverage-level', 'coverage level')} for mutation. A test set that kills all non-equivalent mutants (score 1.00) is <b>adequate relative to the mutants</b>.` },
      { t: 'widget', type: 'syn-mutation-lab', config: { program: 'sum', presets: ['sum', 'lastIndexOf', 'clamp', 'inRange'], tests: [{ args: '[1, 2, 3]', expect: '6' }], challenge: ['Add tests (an empty array, a one-element array, negatives…) until only equivalent mutants are alive. Four tests are enough for sum.', 'Press “Auto-mark obvious equivalents” and watch the denominator shrink.', 'For each remaining survivor, select it, press “Search small inputs”, and argue why it can never die before ticking it. Goal: 100%.'] }, caption: 'Push the score to 100%: add tests for live mutants and mark the genuinely equivalent ones — 14 of sum\'s 57: every <code>+x</code>, <code>+0</code> and <code>-0</code> insertion, <code>abs(i)</code> and <code>abs(x.length)</code> (never negative), and <code>i != x.length</code>. “Auto-mark obvious equivalents” handles the +e/−0 ones; for the rest, select a mutant and use “Search small inputs” — then argue.' },
      { t: 'p', html: 'Two practical consequences. First, the score is only meaningful after equivalent mutants are identified — an unmarked equivalent mutant keeps the score below 1.00 forever. Second, reaching exactly 1.00 is usually impractical, so testers define a <b>threshold</b>: the minimum acceptable score, after which they stop generating tests.' },
      { t: 'callout', kind: 'aside', title: 'In practice today', html: 'Mutation tools such as PIT (Java) and Stryker (JavaScript/TypeScript and C#) report every mutant as killed, survived, or not covered by any test, plus a mutation score — the columns of this lab. They use a curated operator set and avoid many obviously equivalent mutants, but they cannot decide equivalence in general: a survivor still needs a human look before it counts against the tests.' },
      { t: 'callout', kind: 'pitfall', title: 'Do not compare scores across operator sets', html: 'A score of 0.9 with a small, selective operator set and 0.9 with a huge set are different achievements. Scores are relative to the set of mutants M.' },
      { t: 'exercise', prompt: 'A tool generates 260 mutants. Your tests kill 221. You examine the 39 survivors and find 13 are equivalent. What is the mutation score? How many more mutants must die to reach a threshold of 0.95?', solution: 'Non-equivalent mutants: 260 − 13 = 247. Score = 221 / 247 ≈ 0.895. For 0.95 you need ⌈0.95 × 247⌉ = 235 kills, i.e. 14 more of the 26 remaining live mutants.' },
      { t: 'quiz', q: 'You forget to exclude 10 equivalent mutants from 100 mutants, of which your tests kill all 90 killable ones. What score do you report, and what is the true score?', choices: ['0.90 reported, 1.00 true', '1.00 reported, 0.90 true', '0.90 both', '1.00 both'], answer: 0, whyNot: ['', 'Reversed: leaving equivalents in the denominator makes the reported score <i>lower</i>, not higher.', 'Once the 10 equivalents are excluded the denominator is 90 and all 90 are dead: 1.00.', 'With the equivalents left in, the denominator is 100, so the reported score is 90/100.'], why: '90/100 = 0.90 if equivalents stay in the denominator; 90/90 = 1.00 once they are excluded.' },
    ],
  },
  {
    id: 'mutation-coverage-criteria', title: 'Mutation Coverage Criteria: MC, MOC, MPC', module: 'syntax-mutation-core', kind: 'lesson',
    hook: 'When mutants are compared to a ground string, kill each one (MC). When mutants are the tests themselves, cover each operator (MOC) or each operator × production (MPC).',
    aliases: ['MOC', 'MPC', 'mutation coverage', 'mutation operator coverage', 'mutation production coverage'],
    prereqs: ['mutation-score', 'mutation-operator', 'bnf-coverage'],
    related: ['weak-mutation', 'invalid-input-generation', 'mutation-subsumes-others'],
    bookRef: '§5.1.2 Criteria 5.32–5.34, p. 175; §5.2.2 Criteria 5.35–5.36',
    takeaways: [
      '<b>MC</b>: for each mutant, one requirement — kill it. (Refined into SMC and WMC for programs.)',
      '<b>MOC</b>: for each operator, create one mutated string with it. <b>MPC</b>: for each operator and each production it applies to, create a mutated string from that production.',
      'MC applies when there is a ground string and a notion of killing; MOC/MPC apply when the mutants are the tests (invalid inputs).',
      'Mutation typically yields more test requirements than any other criterion.',
    ],
    peek: [
      { t: 'table', head: ['Criterion', 'TR'], rows: [['MC', 'kill each mutant'], ['SMC / WMC', 'strongly / weakly kill each mutant'], ['MOC', 'one mutated string per operator'], ['MPC', 'one mutated string per (operator, applicable production)']] },
    ],
    body: [
      { t: 'callout', kind: 'intuition', title: 'Judge vs. generator', html: 'Sometimes mutants are <b>judges</b> of your tests: you must convince each one (kill it). Sometimes mutants <b>are</b> the tests: there is nothing to kill, you just need enough variety — at least every kind of mutation (MOC), or every kind at every place it fits (MPC).' },
      { t: 'definition', term: 'Mutation Coverage (MC, Criterion 5.32)', html: 'For each mutant <i>m</i> ∈ M, TR contains exactly one requirement, to kill <i>m</i>.' },
      { t: 'definition', term: 'Mutation Operator Coverage (MOC, Criterion 5.33)', html: 'For each mutation operator, TR contains exactly one requirement, to create a mutated string <i>m</i> that is derived using the mutation operator.' },
      { t: 'definition', term: 'Mutation Production Coverage (MPC, Criterion 5.34)', html: 'For each mutation operator, and each production that the operator can be applied to, TR contains the requirement to create a mutated string from that production.' },
      { t: 'p', html: `For programs, MC is refined by the kind of killing: ${L('weak-mutation', 'Strong Mutation Coverage (SMC) and Weak Mutation Coverage (WMC)')}. The coverage level of MC is the ${L('mutation-score', 'mutation score')}.` },
      { t: 'widget', type: 'syn-bnf-deriver', config: { grammar: 'bank', presets: ['bank', 'stream'], mutate: true, auto: false }, caption: 'Mutation mode: each derivation may use one ✱ mutated production. The coverage panel counts MOC (operators used) and MPC ((operator, production) pairs used) for your mutant tests. The four grammar operators — NTR nonterminal replacement, TR terminal replacement, DEL deletion, DUP duplication — are explained in ' + L('invalid-input-generation', 'Invalid Inputs') + '.' },
      { t: 'compare', items: [
        { title: 'MC (with killing)', html: 'Program, integration and specification mutation: a ground string exists, mutants are valid, and tests are judged by whether they distinguish mutants from it.' },
        { title: 'MOC / MPC (no killing)', html: 'Input-grammar mutation: no ground string is needed, the mutated strings are the test inputs themselves, and the question is only whether the program handles them correctly.' },
      ] },
      { t: 'callout', kind: 'pitfall', title: 'Counting requirements', html: 'How many requirements mutation creates depends on both the artifact and the operator set, so it is hard to quantify — but in most situations it is more than any other criterion. For programs, the number of mutants grows roughly with (variable references) × (variables in scope).' },
      { t: 'quiz', q: 'You are generating malformed XML messages to test a web service\'s error handling. Which criterion fits?', choices: ['MC — kill each mutant', 'SMC — strongly kill each mutant', 'MPC — mutate every production with every applicable operator', 'WMC — weakly kill each mutant'], answer: 2, whyNot: ['Killing needs a ground string to compare against; malformed messages are the tests themselves, with nothing to kill.', 'SMC is the program-mutation refinement of MC — again about killing, which does not apply to input mutants.', '', 'WMC compares internal states of an original and a mutant program — there is no mutant program here.'], why: 'Malformed messages are themselves the tests; there is no ground string and no killing. MOC/MPC measure how thoroughly the grammar was mutated.' },
    ],
  },
  ...part2.concepts,
];

export default { modules, concepts };

// ========================================================================= modules 52–54
function part2Data() {
  const modules = [
    {
      id: 'syntax-program-mutation', title: 'Mutating Programs', part: 'path', order: 52,
      blurb: 'Apply the book\'s effective Java mutation operators, run the mutation testing process, and see why mutation subsumes node, edge, clause and GACC coverage.',
      concepts: ['program-mutation', 'java-mutation-operators', 'selective-mutation', 'mutation-testing-process', 'mutation-subsumes-others'],
    },
    {
      id: 'syntax-integration-oo', title: 'Integration and Object-Oriented Mutation', part: 'path', order: 53,
      blurb: 'Mutate the connections between units (calls, parameters, returns) and the OO features — access, inheritance, polymorphism, overloading — where integration faults hide.',
      concepts: ['integration-mutation', 'oo-features-for-mutation', 'oo-mutation-operators'],
    },
    {
      id: 'syntax-spec-input', title: 'Specifications and Input Languages', part: 'path', order: 54,
      blurb: 'Mutate state-machine specifications and let a model checker produce tests; derive valid inputs from input grammars and XML schemas, and mutate them into invalid inputs.',
      concepts: ['specification-mutation', 'input-grammars', 'invalid-input-generation', 'xml-schema-mutation', 'syntax-flavours-compared'],
    },
  ];

  const concepts = [
    // --------------------------------------------------------------------- module 52
    {
      id: 'program-mutation', title: 'Program-Based Mutation', module: 'syntax-program-mutation', kind: 'lesson',
      hook: 'The ground string is the program; mutants are compilable variations of it. They are not tests — they are targets that tell you which tests to write.',
      aliases: ['program mutation', 'program-based mutation', 'source code mutation', 'Bomb()', 'failOnZero'],
      prereqs: ['killing-mutants', 'mutation-operator', 'java-essentials'],
      related: ['java-mutation-operators', 'mutation-testing-process', 'mutation-tool-building'],
      bookRef: '§5.2 (5.2.1, 5.2.2), pp. 176–180',
      takeaways: [
        'Program mutation uses operators defined on the programming language\'s grammar; mutants must <b>compile</b> (valid strings).',
        'Each mutated statement is a <b>separate program</b>; mutants are not tests but help you find tests.',
        'Special operators like <code>Bomb()</code> and <code>failOnZero()</code> force statement coverage and zero values.',
        'The number of mutants grows roughly as (variable references) × (variables in scope): O(Refs·Vars).',
        'BNF coverage of programming-language grammars is used mostly for <b>compiler testing</b> (§5.2.1).',
      ],
      peek: [
        { t: 'p', html: 'Ground string = the program under test. Operators make small compilable changes (mutants); a test set is mutation-adequate when it distinguishes the program from every non-equivalent mutant. Mutants are separate programs and are not tests themselves.' },
      ],
      body: [
        { t: 'callout', kind: 'intuition', title: 'A hall of distorting mirrors', html: 'Picture your method surrounded by dozens of near-identical copies, each wrong in one tiny way. Your test set has to tell the real one apart from every copy. If two copies look identical under all your tests, you are missing a test — or the copies are truly the same.' },
        { t: 'p', html: 'Program-based mutation is where mutation was born and where its theory is deepest. The operators are defined on the grammar of a programming language (Java here). Because mutants are programs that must compile, program mutation generates <b>valid</b> strings. And unlike input mutation, the mutants are <b>not tests</b>: they are used to find tests.' },
        { t: 'widget', type: 'syn-mutation-lab', config: { program: 'min', presets: true, editable: true }, caption: 'The full lab: pick a method (or write your own), switch operators on and off, add tests, mark equivalent mutants.' },
        { t: 'h', text: 'Reading the book\'s Figure 5.1' },
        { t: 'p', html: 'The figure shows Min with six mutated lines; each line is a separate mutant program. Mutants 1, 3 and 5 replace one variable reference by another (SVR), mutant 2 changes a relational operator (ROR), mutant 4 is a <code>Bomb()</code> that fails as soon as it is reached (forcing statement coverage), and mutant 6 wraps <code>b</code> in <code>failOnZero()</code>, which dies only when <code>b</code> is zero — forcing the time-tested heuristic “make every variable and expression zero at least once”.' },
        { t: 'callout', kind: 'key', title: 'How many mutants?', html: 'For most operator sets the number of mutants is roughly proportional to (number of variable references) × (number of declared variables): O(Refs·Vars). The Mothra system produced 44 mutants for a Fortran version of Min; our 11 Java operators produce 46 compilable ones (plus 3 stillborn). Selective operator sets bring this down to O(Refs).' },
        { t: 'callout', kind: 'aside', title: '§5.2.1 BNF grammars for languages', html: 'Production coverage of a programming-language grammar generates programs — test inputs for <b>compilers</b>. It is a specialised use (old literature by Hanford and others, and Maurer\'s DGL generator), so the book does not dwell on it, and neither do we.' },
        { t: 'callout', kind: 'pitfall', title: 'Mutants are not tests', html: 'A common confusion: the mutated programs are never shipped or run as “test cases”. The tests are ordinary inputs plus expected outputs; mutants only grade them. When a test kills a mutant, it is the <i>test</i> you keep.' },
        { t: 'exercise', prompt: 'Without running the lab, how many SVR mutants would you expect for the statement <code>minVal = a;</code> in Min, where <code>a</code>, <code>b</code> and <code>minVal</code> are the int variables in scope?', hint: 'Both the target and the right-hand side are variable references. Watch out for stillborn mutants.', solution: 'Each reference can be replaced by the 2 other int variables: 2 for the target, 2 for <code>a</code> → 4 candidates. But replacing the target (<code>a = a;</code>, <code>b = a;</code>) leaves <code>minVal</code> unassigned when <code>b &lt; a</code> is false and it is returned, and <code>minVal = minVal;</code> reads it uninitialised: Java rejects all three, so they are stillborn. Only <code>minVal = b;</code> (Mutant 1) survives. In the lab: the stillborn note lists the two target replacements on line 3; it does not even propose <code>minVal = minVal;</code> (its SVR only substitutes variables already assigned at that point). The note\'s third stillborn entry comes from a different operator: the BSR bomb on line 3, which also leaves <code>minVal</code> unassigned.' },
        { t: 'quiz', q: 'Why must program mutants compile?', choices: ['Because the compiler “kills” them, which would inflate the mutation score', 'Because a mutant that almost every test kills tells you nothing — that is what stillborn means', 'Because mutation tools can only handle interpreted languages', 'Because a mutant that does not compile cannot run, so it models no fault a test could detect — it is stillborn'], answer: 3, why: 'Killing is about the <i>outputs</i> of test runs, and a non-compiling mutant never runs. Such <b>stillborn</b> mutants are filtered out, not counted. Do not confuse them with <b>trivial</b> mutants: those compile and run, but die to almost any test (like a <code>Bomb()</code> in the first statement).', whyNot: ['“Kill” means a test run produced a different output. A compiler runs no test, so rejecting a program is not a kill — and stillborn mutants are left out of the score, not added to it.', 'That describes a <b>trivial</b> mutant: it compiles and runs, and almost any test kills it. A stillborn mutant never runs at all.', 'Program mutation grew up on compiled languages (Mothra for Fortran, later Java tools). The requirement is that each mutant is a legal program, whatever runs it.', ''] },
      ],
    },
    {
      id: 'java-mutation-operators', title: 'The Effective Java Mutation Operators', module: 'syntax-program-mutation', kind: 'lesson',
      hook: 'ABS, AOR, ROR, COR, SOR, LOR, ASR, UOI, UOD — plus SVR and BSR for examples: the book\'s operator set for Java methods.',
      aliases: ['ABS', 'AOR', 'ROR', 'COR', 'SOR', 'LOR', 'ASR', 'UOI', 'UOD', 'SVR', 'BSR', 'arithmetic operator replacement', 'relational operator replacement', 'leftOp', 'rightOp', 'trueOp', 'falseOp', 'negAbs'],
      prereqs: ['program-mutation', 'mutation-operator'],
      related: ['selective-mutation', 'mutation-subsumes-others', 'oo-mutation-operators'],
      bookRef: '§5.2.2 “Designing Mutation Operators”, pp. 182–185',
      takeaways: [
        'Nine “effective” operators: ABS, AOR, ROR, COR, SOR, LOR, ASR, UOI, UOD — insert unary operators and modify unary and binary operators.',
        'Special replacements: leftOp/rightOp (keep one operand), trueOp/falseOp (constant predicates), abs/negAbs/failOnZero.',
        'SVR (scalar variable replacement, ~V² mutants) and BSR (Bomb) are convenient for examples but not needed given the nine.',
        'Each operator either models a typical slip or forces a heuristic (zero/negative values, both branches, boundaries).',
      ],
      peek: [
        { t: 'table', head: ['Op', 'Change'], rows: [['ABS', 'e → abs(e), −abs(e), failOnZero(e)'], ['AOR', '+ − * / % ** swapped; leftOp, rightOp'], ['ROR', '< <= > >= == != swapped; true, false'], ['COR', '&& || & | ^ swapped; true, false, leftOp, rightOp'], ['SOR', '<< >> >>> swapped; leftOp'], ['LOR', 'bitwise & | ^ swapped; leftOp, rightOp'], ['ASR', '+= −= … >>>= swapped'], ['UOI / UOD', 'insert / delete unary + − ! ~'], ['SVR / BSR', 'other variable / Bomb()']] },
      ],
      body: [
        { t: 'callout', kind: 'intuition', title: 'Nine kinds of slip', html: 'Look at any bug fix in a code review: a <code>&lt;</code> that should have been <code>&lt;=</code>, an <code>&amp;&amp;</code> that should have been <code>||</code>, a missing minus sign, a value that is never zero in the tests. The effective operators are a catalogue of exactly those slips, plus a few “stress” variations.' },
        { t: 'p', html: 'Research with Mothra (Fortran 77) found that operators which <b>insert unary operators</b> and <b>modify unary and binary operators</b> form an effective set; the book adapts them to Java. Here they are, each with the book\'s example statement — the gallery generates the mutants live with our engine, and the counts match the book.' },
        { t: 'widget', type: 'syn-operator-gallery', config: { family: 'program', families: ['program'] }, caption: 'Click through all eleven operators (and Mothra\'s statement deletion). Type your own statement to see the rules applied.' },
        { t: 'table', head: ['Operator', 'Rule', 'Book example → # mutants'], rows: [
          ['ABS — Absolute Value Insertion', 'each arithmetic (sub)expression → <code>abs()</code>, <code>negAbs()</code>, <code>failOnZero()</code>', `${c('x = 3 * a;')} → 3`],
          ['AOR — Arithmetic Operator Replacement', 'each of + − * / ** % → every other, plus leftOp, rightOp', `${c('x = a + b;')} → 7`],
          ['ROR — Relational Operator Replacement', 'each of &lt; ≤ &gt; ≥ = ≠ → every other, plus falseOp, trueOp', `${c('if (m > n)')} → 7`],
          ['COR — Conditional Operator Replacement', 'each of &amp;&amp; || &amp; | ^ → every other, plus falseOp, trueOp, leftOp, rightOp', `${c('if (a && b)')} → 8`],
          ['SOR — Shift Operator Replacement', 'each of &lt;&lt; &gt;&gt; &gt;&gt;&gt; → every other, plus leftOp', `${c('x = m << a;')} → 3`],
          ['LOR — Logical Operator Replacement', 'bitwise &amp; | ^ → every other, plus leftOp, rightOp', `${c('x = m & n;')} → 4`],
          ['ASR — Assignment Operator Replacement', 'each of += −= *= /= %= &amp;= |= ^= &lt;&lt;= &gt;&gt;= &gt;&gt;&gt;= → every other', `${c('x += 3;')} → 10`],
          ['UOI — Unary Operator Insertion', 'insert + − (numbers), ! (conditions), ~ before expressions of the right type', `${c('x = 3 * a;')} → 4`],
          ['UOD — Unary Operator Deletion', 'delete each unary + − ! ~', `${c('if (!(a > -b))')} → 2`],
          ['SVR — Scalar Variable Replacement', 'each variable reference → every other variable of the same type in scope', `${c('x = a * b;')} → 6`],
          ['BSR — Bomb Statement Replacement', 'each statement → <code>Bomb()</code>', `${c('x = a * b;')} → 1`],
        ], caption: 'Our engine reproduces each count. (Java has no ** operator; the book keeps it from Fortran/Mothra, and so do we.) Like the book\'s example, our ABS and UOI wrap <i>operands</i> (variables, <code>a[i]</code>, <code>a.length</code>), not whole compound expressions such as <code>3 * a</code>.' },
        { t: 'callout', kind: 'book', title: 'Special mutation functions', html: '<b>leftOp / rightOp</b> return one operand and ignore the other (“does the other operand matter?”). <b>trueOp / falseOp</b> replace a whole predicate by a constant (forcing both branches). <b>abs()</b> / <b>negAbs()</b> force a negative and a positive value; <b>failOnZero()</b> kills the mutant if its argument is 0. <b>Bomb()</b> signals failure as soon as it runs. The book writes ROR\'s ≠ and = for Java\'s != and ==.' },
        { t: 'callout', kind: 'pitfall', title: 'Not every mutant is useful', html: 'UOI\'s unary <code>+</code> never changes an int, so those mutants are always equivalent. Our ABS (like the book\'s example) skips literals: <code>abs(3)</code> could never be killed. Tools commonly avoid generating such obviously equivalent mutants.' },
        { t: 'exercise', prompt: 'For the statement <code>if (x &lt;= hi)</code> with int variables <code>x</code>, <code>lo</code>, <code>hi</code> in scope, list the ROR mutants and say which test-value relation kills each (ignoring propagation).', solution: 'Seven mutants. <code>x &lt; hi</code> is killed by x = hi; <code>x &gt; hi</code> by any test (it is the complement); <code>x &gt;= hi</code> by any x ≠ hi; <code>x == hi</code> by x &lt; hi; <code>x != hi</code> by x ≥ hi; <code>false</code> by x ≤ hi; <code>true</code> by x &gt; hi. Killing them all forces x &lt; hi, x = hi and x &gt; hi — the boundary-value heuristic.' },
        { t: 'quiz', q: 'Which operator\'s mutants are killed exactly by tests that make an expression evaluate to zero?', choices: ['ABS (failOnZero)', 'AOR', 'UOD', 'SOR'], answer: 0, whyNot: ['', 'AOR mutants are killed whenever the replaced operator changes the value, e.g. a + b vs a − b with b ≠ 0 — not specifically by zero.', 'UOD mutants die when removing the unary operator changes the value (e.g. −x vs x needs x ≠ 0) — the opposite of a zero requirement.', 'SOR mutants die when the shift direction or kind matters, e.g. a negative value or a non-zero shift distance.'], why: 'failOnZero(e) behaves like e except that it fails when e is 0, so only a test that makes e zero (at a point where it is evaluated) kills it.' },
      ],
    },
    {
      id: 'selective-mutation', title: 'Selective Mutation and Effective Operators', module: 'syntax-program-mutation', kind: 'lesson',
      hook: 'Fewer mutants, nearly the same power: sample the mutants, or keep only the operators whose killing tests also kill everyone else\'s mutants.',
      aliases: ['selective mutation', 'effective mutation operators', 'mutant sampling', 'O(Refs*Vars)'],
      prereqs: ['java-mutation-operators', 'subsumption'],
      related: ['mutation-testing-process', 'mutation-score'],
      bookRef: '§5.2.2 “Designing Mutation Operators”, Definition 5.51, pp. 181–182; §5.6',
      takeaways: [
        'Two ways to cut cost: <b>randomly sample</b> mutants, or use only <b>particularly effective operators</b> (selective mutation).',
        'Operator <i>o<sub>i</sub></i> is more effective than <i>o<sub>j</sub></i> if tests built to kill <i>o<sub>i</sub></i>\'s mutants also kill <i>o<sub>j</sub></i>\'s with very high probability.',
        'A set O is <b>effective</b> if tests killing its mutants kill all remaining operators\' mutants with very high probability.',
        'Selective mutation drops the data-object factor: mutants grow with O(Refs) instead of O(Refs·Vars).',
      ],
      peek: [
        { t: 'definition', term: 'Effective mutation operators', html: 'A collection O is effective if tests created specifically to kill the mutants of O also kill the mutants of all remaining operators with very high probability.' },
      ],
      body: [
        { t: 'callout', kind: 'analogy', title: 'A few hard exam questions are enough', html: 'If every student who answers the five hardest questions also answers the other forty, you can grade with just those five. Selective mutation looks for the operators whose mutants are the “hard questions”.' },
        { t: 'p', html: 'Being inclusive when designing operators for a new language is sensible, but it produces very many mutants — and every mutant must be run against tests and possibly analysed for equivalence. Two remedies dominate: <b>random sampling</b> of the mutants, and <b>selective mutation</b>, which keeps only particularly effective operators.' },
        { t: 'definition', term: 'Effective Mutation Operators (Definition 5.51)', html: 'Take a collection of mutation operators O = {o<sub>1</sub>, o<sub>2</sub>, …}. Suppose tests designed solely to kill the mutants that O produces will, with very high probability, also kill the mutants from every other mutation operator. Then O is an effective set of mutation operators.' },
        { t: 'p', html: `Notice the resemblance to ${L('subsumption', 'subsumption')}, but probabilistic and empirical rather than proved. The research result: operators that insert unary operators and modify unary and binary operators are effective — the nine operators of the ${L('java-mutation-operators', 'Java set')}. SVR, which accounts for a large share of all mutants, is not among them.` },
        { t: 'widget', type: 'syn-mutation-lab', config: { program: 'clamp', presets: ['clamp', 'lastIndexOf'], operators: ['ROR', 'UOI', 'ABS'], tests: [{ args: '5, 0, 10', expect: '5' }] }, caption: 'Experiment: kill all ROR, UOI and ABS mutants of clamp, then switch on SVR and BSR. How many of the new mutants are already dead?' },
        { t: 'predict', q: 'Before you switch SVR and BSR on: of the 33 new mutants (2 of them equivalent), how many do you expect your ROR/UOI/ABS-adequate tests to kill already?', reveal: 'Typically all of the 31 killable ones, or all but a few. In our experiments with 200 random ROR/UOI/ABS-adequate six-test sets, roughly 85% killed all 31 and the rest missed one to three. Tests built for the unary and binary operators almost always kill the variable-replacement and bomb mutants too — Definition 5.51 in action, and why SVR can be dropped with little loss.' },
        { t: 'callout', kind: 'key', title: 'Counting mutants', html: 'Budd\'s analysis: the number of mutants is roughly proportional to (variable references) × (data objects), O(Refs·Vars). Later claims of O(Lines·Lines) were not supported by a regression study, which found Budd\'s figure accurate. Selective mutation removes the Vars factor: O(Refs).' },
        { t: 'quiz', q: 'Tests written to kill all ROR mutants of a program also kill 99% of its SVR mutants, across many programs. What does this suggest?', choices: ['SVR is more effective than ROR', 'Both operators should be dropped', 'ROR is more effective than SVR; SVR could be dropped with little loss', 'Nothing — effectiveness is defined by mutant counts'], answer: 2, whyNot: ['Reversed: the operator whose <i>tests</i> kill the other\'s mutants is the more effective one — here ROR.', 'ROR\'s tests are the valuable ones; dropping ROR would lose them.', '', 'Effectiveness is about what tests for one operator kill, not about how many mutants it makes.'], why: 'By the book\'s definition, o<sub>i</sub> is more effective than o<sub>j</sub> when tests for o<sub>i</sub> kill o<sub>j</sub>\'s mutants with very high probability.' },
      ],
    },
    {
      id: 'mutation-testing-process', title: 'The Mutation Testing Process', module: 'syntax-program-mutation', kind: 'lesson',
      hook: 'Create mutants, weed out equivalents, run tests on the original then on live mutants, drop ineffective tests, repeat until a threshold score — then check outputs and fix the program.',
      aliases: ['mutation analysis process', 'ineffective test', 'fundamental premise of mutation testing', 'coupling effect', 'competent programmer hypothesis', 'mutation threshold'],
      prereqs: ['mutation-score', 'equivalent-mutants', 'program-mutation'],
      related: ['mutation-tool-building', 'test-oracles', 'selective-mutation'],
      bookRef: '§5.2.2 “Testing Programs with Mutation”, Figure 5.2, pp. 180–181; §5.6; §8.2',
      takeaways: [
        'Mutation analysis <b>measures test quality</b>; testing the software well is a side effect — but it happens.',
        'Dead mutants are not run again; a test that strongly kills no mutant <b>still alive at its turn</b> is <b>ineffective</b> and is discarded — so test order matters.',
        'Iterate until a <b>threshold</b> mutation score; then the tester checks expected outputs and fixes faults.',
        '<b>Fundamental premise</b>: if the software has a fault, there is usually a set of mutants killable only by tests that also detect that fault.',
      ],
      peek: [
        { t: 'steps', items: [{ html: 'Create mutants (optionally remove detectable equivalents).' }, { html: 'Generate tests; run on P, then on live mutants.' }, { html: 'Mark killed mutants dead; drop ineffective tests.' }, { html: 'Repeat until the threshold score; check P\'s outputs; fix P.' }] },
      ],
      body: [
        { t: 'callout', kind: 'intuition', title: 'A sieve, run again and again', html: 'Pour tests through the mutants like water through a sieve. Each pass washes away some mutants (they die) and some tests turn out to wash away nothing (ineffective — throw them out). Keep pouring until only a few mutants remain, then look hard at what is left.' },
        { t: 'steps', title: 'The process of the book\'s Figure 5.2', items: [
          { title: '1. Input the program P', html: 'The tester submits the program under test to the mutation system.' },
          { title: '2. Create mutants', html: 'The system applies the operators everywhere they fit (automatic).' },
          { title: '3. Equivalence heuristic (optional)', html: 'Analyses detect and remove as many equivalent mutants as possible. Since equivalence is undecidable, a heuristic is the best available.' },
          { title: '4. Generate test cases', html: 'Tests are generated (automatically, or by the tester) and run on <b>P</b> first.' },
          { title: '5. Run tests on the mutants', html: 'A mutant whose output differs is marked <b>dead</b> (strongly killed) and is not executed again. Implementations: interpretation, separate compilation, schema-based or weak mutation, selective operators.' },
          { title: '6. Eliminate ineffective tests', html: 'A test that strongly kills no mutant that was still alive when it ran is discarded — even if it weakly kills some — because the requirement is a different <i>output</i>.' },
          { title: '7. Threshold reached?', html: 'If the mutation score is below the chosen threshold, go back and generate tests aimed at live mutants.' },
          { title: '8. Is P(T) correct?', html: 'Up to here everything could be automatic. Now the tester examines the outputs of P on the effective tests (the oracle step). If an output is wrong, <b>fix P</b> and repeat.' },
        ] },
        { t: 'widget', type: 'syn-mutation-lab', config: { program: 'lastIndexOf', presets: ['lastIndexOf', 'sum', 'clamp', 'inRange'], tests: [{ args: '[4, 7, 4], 4', expect: '2' }, { args: '[1, 2], 9', expect: '-1' }, { args: '[5], 5', expect: '0' }], challenge: ['Read the “new kills” column (45, 5, 1): tests run in order, and dead mutants are not run again.', 'Add <code>[4, 7, 4], 4</code> again as t4. Why is the copy marked ineffective although “kills (all)” says 45?', 'Delete the copy, then add tests aimed at live mutants until the score passes 95% (mark the equivalent ones).'] }, caption: 'Walk the process: “new kills” follows the book\'s Figure 5.2 (a test with 0 new kills is ineffective); “kills (all)” is what the test would kill on its own.' },
        { t: 'callout', kind: 'key', title: 'The fundamental premise', html: 'Why should killing artificial mutants help with real faults? Because, in practice, if the software contains a fault, there will usually be some mutants that can only be killed by a test that also detects that fault. Two older hypotheses support it: the <b>competent programmer hypothesis</b> (programs are close to correct — in the “neighbourhood” of the right program) and the <b>coupling effect</b> (tests that find all simple faults find most complex ones).' },
        { t: 'callout', kind: 'aside', title: 'In practice today', html: 'Modern tools avoid compiling each mutant separately: they build mutant schemata (“mutant switching”), one program containing all mutants, with a switch that selects which one is active at run time. They also run only the tests that cover a mutant, stop at the first kill (exactly Fig. 5.2\'s “dead mutants are not run again”), and are often run in continuous integration on changed code only.' },
      { t: 'callout', kind: 'aside', title: 'Building the tool', html: `A mutation system is largely a language system: it must parse, modify and run programs, and treat crashes and infinite loops of mutants as <i>kills</i>. The book\'s §8.2 compares interpretation, separate compilation, mutant schemata (MSG, one “metamutant” compiled once) and reflection — see ${L('mutation-tool-building', 'building mutation testing tools')}. Our lab is a small separate-compilation system: each mutant becomes a JavaScript function, and a mutant running more than 10× the original\'s steps counts as an infinite loop, as in the interpretive systems.` },
        { t: 'exercise', prompt: 'In the lab, the order t1 = <code>[4, 7, 4], 4</code>, t2 = <code>[1, 2], 9</code>, t3 = <code>[5], 5</code> gives new kills 45, 5, 1. (a) Run the same three tests in the order t3, t2, t1: predict the new kills — is any test ineffective? (b) Does the set of dead mutants change? (c) Why throw ineffective tests away at all?', hint: 'Use the lab: delete and re-add tests to change their order.', solution: '(a) 40, 8, 3: now no test is ineffective — t3 alone kills 40, t2 adds 8, t1 adds the last 3. (b) No: 51 of 72 mutants die in either order; order only decides which test gets the credit. (c) An ineffective test satisfies no requirement that another test has not already satisfied. Dropping it keeps the suite small — cheaper to run and, above all, cheaper for the human who must check every expected output in step 8.' },
        { t: 'quiz', q: 'In the process, when does a human necessarily get involved?', choices: ['Creating mutants', 'Running the mutants', 'Deciding whether P\'s outputs on the tests are correct, and judging the remaining live mutants', 'Computing the mutation score'], answer: 2, whyNot: ['Operators are applied mechanically everywhere they fit — fully automatic.', 'Running tests on original and mutants and comparing outputs is automatic.', '', 'Once equivalents are marked, the score is plain arithmetic.'], why: 'The oracle problem — is P\'s output right? — and the residual equivalent-mutant decisions need people; the rest can be automated.' },
      ],
    },
    {
      id: 'mutation-subsumes-others', title: 'Mutation Subsumes Other Criteria', module: 'syntax-program-mutation', kind: 'lesson',
      hook: 'Choose the right mutants and killing them forces node, edge, clause and GACC coverage — and with strong mutation and statement deletion, all-defs.',
      aliases: ['mutation subsumption', 'mutation yields a criterion', 'mutation subsumes edge coverage'],
      prereqs: ['weak-mutation', 'java-mutation-operators', 'subsumption', 'clause-coverage', 'edge-coverage', 'determination'],
      related: ['node-coverage', 'gacc', 'cacc', 'racc', 'combinatorial-coverage', 'all-defs-coverage', 'all-uses-coverage', 'inactive-clause-coverage', 'graph-subsumption', 'logic-subsumption'],
      bookRef: '§5.2.2 “Subsumption of Other Test Criteria (Advanced Topic)”, Figure 5.3, pp. 186–189',
      takeaways: [
        'An operator <b>yields</b> a criterion if its mutants can be killed iff that criterion\'s requirements are met.',
        'Weak mutation subsumes <b>node</b> (BSR), <b>edge</b> (predicates → true/false), <b>clause</b> and <b>GACC</b> coverage (clauses → true/false).',
        'It does <b>not</b> subsume combinatorial coverage (2<sup>N</sup> requirements), CACC or RACC (they constrain <i>pairs</i> of tests); ICC is unknown.',
        '<b>Strong</b> mutation with statement deletion yields <b>all-defs</b>; an operator for all-uses is possible but never used.',
        'The proofs use weak mutation, because strong mutation\'s propagation can mask a local requirement.',
      ],
      peek: [
        { t: 'table', head: ['Criterion', 'Subsumed?', 'By'], rows: [['Node (statement)', 'yes (weak)', 'BSR'], ['Edge (branch)', 'yes (weak)', 'predicate → true / false'], ['Clause, GACC', 'yes (weak)', 'clause → true / false'], ['COC, CACC, RACC', 'no', '—'], ['All-defs', 'yes (strong)', 'statement deletion']] },
      ],
      body: [
        { t: 'callout', kind: 'intuition', title: 'Mutants as hidden checklists', html: 'A bomb in a statement is a mutant that only dies if you visit that statement — so “kill all bombs” is a disguised “cover all statements”. Many classic criteria can be smuggled into mutation this way, one cleverly chosen mutant per test requirement.' },
        { t: 'p', html: 'The proof pattern: for each test requirement of criterion C, exhibit a mutant that can be killed <b>only</b> by tests satisfying that requirement. Then killing all those mutants satisfies C, the operator <b>yields</b> C, and mutation subsumes C.' },
        { t: 'callout', kind: 'pitfall', title: 'Why weak mutation is used', html: 'Graph and logic criteria impose <i>local</i> requirements (take this branch). Strong mutation adds a <i>global</i> one (and make the output wrong). Sometimes a test takes the branch but the wrong state is masked later, so the branch-mutant is not strongly killed — strong mutation, strictly speaking, does not subsume edge coverage. Weak mutation keeps only the local part, and the subsumptions hold.' },
        { t: 'predict', q: `<b>Catch it.</b> The spec of <code>zeroFix(x)</code>: return x, except that 0 becomes 1. The code below wrongly writes <code>r = 0</code>. Mutate the predicate to <code>true</code> and to <code>false</code>. Set A = {x = 1} kills every mutant that can be <i>strongly</i> killed; set B = {x = 1, x = 0} also <i>weakly</i> kills the rest. Which set finds the fault?<pre><code>${esc(ZEROFIX_SRC)}</code></pre>`, reveal: 'Only B. Its test x = 0 expects 1 and gets 0 — a failure. The <code>if (false)</code> mutant is weakly killed by x = 0 (the condition differs), but never strongly: r ends up 0 either way, so strong mutation calls it equivalent and drops it. Then nothing forces the true branch, and A (x = 1 kills <code>if (true)</code>: 0 vs 1) never runs the faulty line. Weak mutation keeps the mutant, so killing it forces the true edge — that is why the edge-coverage proof uses weak mutation.' },
        { t: 'widget', type: 'syn-mutation-lab', config: { src: ZEROFIX_SRC, custom: [{ find: 'x == 0', replace: 'false', label: 'if (false)', op: 'ROR' }, { find: 'x == 0', replace: 'true', label: 'if (true)', op: 'ROR' }], tests: [{ args: '1', expect: '1' }], select: 1, challenge: ['With strong killing, select <code>if (false)</code> and press “Search small inputs”: no input kills it strongly.', 'Switch to “Weak kill” and search again: x = 0 is found. Add it as a test.', 'Type the spec\'s expected output 1 for the new test: the original fails it — the fault is caught.'] }, caption: 'The masking example live: strong mutation drops <code>if (false)</code> as equivalent; weak mutation keeps it and forces the test that exposes the fault.' },
        { t: 'h', text: 'Graph criteria' },
        { t: 'list', items: [
          `<b>${L('node-coverage', 'Node coverage')}</b>: BSR replaces each statement with <code>Bomb()</code>; a bomb dies exactly when its statement is reached. BSR yields node coverage.`,
          `<b>${L('edge-coverage', 'Edge coverage')}</b>: replacing each predicate by <code>true</code> (killed only by a test taking the false branch) and by <code>false</code> (needs the true branch) yields edge coverage.`,
        ] },
        { t: 'h', text: 'Logic criteria' },
        { t: 'p', html: `Replace one clause <i>a</i> of predicate <i>p</i> by <code>true</code>: to infect, <i>p</i> must change value, which requires <i>a</i> = false <b>and</b> <i>a</i> ${L('determination', 'determining')} <i>p</i>. Replacing <i>a</i> by <code>false</code> requires <i>a</i> = true and determining <i>p</i>. That is precisely ${L('clause-coverage', 'clause coverage')} — indeed ${L('gacc', 'GACC')} (if the wrong value propagates to the end of the predicate, one reading of weak mutation). ROR, COR and LOR together produce these clause mutants.` },
        { t: 'widget', type: 'syn-clause-mutants', config: { predicate: 'a && b' }, caption: 'Our version of Figure 5.3: each “kills” cell is a truth assignment that distinguishes the mutant from p. Pick the rows that kill all four mutants and check what you have covered.' },
        { t: 'table', head: ['Criterion', 'Subsumed by mutation?', 'Reason'], rows: [
          [L('combinatorial-coverage', 'Combinatorial (COC)'), 'No', '2<sup>N</sup> requirements; no operator set produces that many mutants per predicate.'],
          [L('cacc', 'CACC') + ', ' + L('racc', 'RACC'), 'No', 'They require <i>pairs</i> of tests with related values; a mutant is killed (or not) by one test.'],
          [L('inactive-clause-coverage', 'GICC / RICC'), 'Unknown', 'Not determined by researchers.'],
          [L('all-defs-coverage', 'All-defs'), 'Yes — strong mutation', 'Delete each defining statement (Mothra\'s SDL). Killing it strongly requires a def-clear path from the def to a use that affects output.'],
          [L('all-uses-coverage', 'All-uses'), 'Possible', 'An operator could be designed, but none has been published or used in a tool.'],
        ] },
        { t: 'p', html: 'All-defs in a little more detail: let statement <i>s</i> define <i>x</i>, and the mutant delete <i>s</i>. Any test reaching <i>s</i> infects (x is not assigned). For the <i>output</i> to change, either x is output along a def-clear path, or x is used later — without redefinition — in a way that changes the output. Either way the test covers a ' + L('du-paths', 'def-clear path') + ' from the def to a ' + L('defs-and-uses', 'use') + ': the all-defs requirement for that def.' },
        { t: 'widget', type: 'syn-mutation-lab', config: { program: 'clamp', operators: ['BSR', 'ROR', 'SDL'], tests: [{ args: '5, 0, 10', expect: '5' }] }, caption: 'With only BSR, ROR (true/false and relational swaps) and SDL switched on, notice which tests you are forced to add: every statement, both outcomes of each decision, and each definition reaching its use.' },
        { t: 'quiz', q: 'Why can mutation not subsume RACC?', choices: ['RACC has too few requirements to be captured', 'RACC requirements are always infeasible', 'Mutation operators do not apply to predicates', 'RACC relates two tests (minor clauses fixed), but a mutant is killed by a single test'], answer: 3, whyNot: ['Too few requirements is never the obstacle — one mutant per requirement would do. The problem is the <i>shape</i> of RACC\'s requirements.', 'RACC can be infeasible for some predicates, but usually it is satisfiable; that is not the reason.', 'ROR, COR and LOR mutate predicates and clauses — that is how mutation subsumes GACC.', ''], why: 'Killing is a property of one test. RACC (and CACC) are about pairs of tests, which no single mutant can enforce.' },
      ],
    },

    // --------------------------------------------------------------------- module 53
    {
      id: 'integration-mutation', title: 'Integration (Interface) Mutation', module: 'syntax-integration-oo', kind: 'lesson',
      hook: 'Integration faults are mismatched assumptions between caller and callee. Interface mutation changes the values, calls and returns that cross that boundary.',
      aliases: ['interface mutation', 'integration mutation', 'IPVR', 'IUOI', 'IPEX', 'IMCD', 'IREM'],
      prereqs: ['program-mutation'],
      related: ['oo-mutation-operators', 'integration-testing', 'coupling-du-pairs', 'call-graphs', 'stubs-and-drivers'],
      bookRef: '§5.3 intro, §5.3.1, §5.3.2 (first part), pp. 191–193',
      takeaways: [
        'Integration faults usually come from <b>mismatched assumptions</b> between components (miles vs kilometres).',
        'Interface mutation changes the values sent by the caller, the call itself, values entering/leaving the callee, and its return statements.',
        'Operators: <b>IPVR</b> (parameter variable replacement), <b>IUOI</b> (unary insertion in arguments), <b>IPEX</b> (parameter exchange), <b>IMCD</b> (call deletion), <b>IREM</b> (return expression modification).',
        'BNF testing has no known use at the integration level (§5.3.1).',
      ],
      peek: [
        { t: 'list', items: ['<b>IPVR</b> argument → another compatible variable', '<b>IUOI</b> insert unary ops (++ -- -) on arguments', '<b>IPEX</b> swap compatible arguments', '<b>IMCD</b> delete a call (use a default value)', '<b>IREM</b> AOR/UOI on return expressions'] },
      ],
      body: [
        { t: 'callout', kind: 'intuition', title: 'Faults live in the hand-over', html: `The Mars Climate Orbiter (1999) was lost because one component sent a value in English units (pound-force seconds) and the receiving component assumed metric (newton seconds) — see ${L('testing-levels', 'testing levels')}. Neither unit was wrong on its own; the <i>connection</i> was. Interface mutation plants faults exactly at those hand-over points.` },
        { t: 'p', html: `The book uses “integration testing” for testing the connections between separately developed units — in Java, how classes, packages and components fit together (the full topic comes later, in ${L('integration-testing', 'integration testing')}; for now: testing that separately developed units work together through their interfaces). Whether a mismatch should be fixed in the caller, the callee or both depends on the design — but tests must notice it first.` },
        { t: 'list', items: ['Change the <b>calling</b> method by modifying the <b>values sent</b> to the callee.', 'Change the <b>calling</b> method by modifying the <b>call</b>.', 'Change the <b>called</b> method by modifying the values that enter and leave it (parameters and variables of a higher scope: class level, package, public).', 'Change the <b>called</b> method by modifying its <b>return</b> statements.'], ordered: true },
        { t: 'widget', type: 'syn-operator-gallery', config: { family: 'integration', families: ['integration'] }, caption: 'The five interface mutation operators, each with a before/after example of our own.' },
        { t: 'table', head: ['Operator', 'What changes'], rows: [
          ['IPVR — Integration Parameter Variable Replacement', 'each argument of a call → each other variable of compatible type in scope (objects too, in OO languages); incompatible types would be stillborn'],
          ['IUOI — Integration Unary Operator Insertion', 'insert every applicable unary operator before and after each argument expression (Java: ++ and -- as prefix and postfix)'],
          ['IPEX — Integration Parameter Exchange', 'exchange each argument with each other argument of compatible type: <code>max(a, b)</code> → <code>max(b, a)</code>'],
          ['IMCD — Integration Method Call Deletion', 'delete each call; if its value is used, substitute a default (primitive default, or <code>new</code> of the class)'],
          ['IREM — Integration Return Expression Modification', 'apply UOI and AOR to each return expression of the callee'],
        ] },
        { t: 'callout', kind: 'book', title: 'In the book', html: '§5.3.1 states that BNF testing has not been used at the integration level. §5.3.2 first gives these general interface operators (from work on C integration testing) and then turns to OO operators. Mutation at this level still uses a ground string, valid (compilable) mutants and killing.' },
        { t: 'exercise', prompt: 'A method calls <code>area = rect(width, height);</code> where <code>rect</code> multiplies its arguments. Which interface mutants of this call are equivalent, and why?', solution: 'IPEX <code>rect(height, width)</code> is equivalent, because multiplication is commutative — a good reminder that equivalence depends on the callee\'s semantics. IPVR (e.g. <code>rect(width, width)</code>) is killed by any non-square rectangle; IMCD (<code>area = 0</code>) by any non-zero area; IUOI <code>rect(width++, height)</code> changes the caller\'s <code>width</code> afterwards and is killed if width is used later or output.' },
        { t: 'predict', q: 'A caller computes <code>d = max(a, b) - min(a, b);</code>. Take the IPEX mutant <code>min(b, a)</code>. Which test kills it?', reveal: 'None: <code>min</code> is symmetric, so swapping its arguments never changes the result — the mutant is equivalent. Now take the same swap on a call to <code>subtract(a, b)</code>: any test with a ≠ b kills it. Whether an interface mutant can die depends on what the <i>callee</i> does with the values.' },
        { t: 'quiz', q: 'Which interface operator mutates the <i>callee</i>?', choices: ['IPEX', 'IREM', 'IPVR', 'IMCD'], answer: 1, whyNot: ['IPEX swaps arguments at the call site — a change in the caller.', '', 'IPVR replaces an argument by another variable — at the call site, in the caller.', 'IMCD deletes the call itself, in the caller.'], why: 'IREM modifies the callee\'s return expressions; the other three change the call site in the caller.' },
      ],
    },
    {
      id: 'oo-features-for-mutation', title: 'OO Features That Breed Faults', module: 'syntax-integration-oo', kind: 'lesson',
      hook: 'Access levels, hiding, overriding, constructors, polymorphism, overloading and static members are powerful — and often learned “on the job”. That is where OO mutation aims.',
      aliases: ['Java access levels', 'variable hiding', 'declared type vs actual type', 'overloading vs overriding'],
      prereqs: ['oo-essentials', 'integration-mutation'],
      related: ['oo-mutation-operators', 'oo-testing-issues', 'oo-fault-types', 'yo-yo-graph'],
      bookRef: '§5.3.2 “Object-Oriented Mutation Operators”, Table 5.1, pp. 193–195',
      takeaways: [
        'Java has four access levels: <b>private</b> (class only), <b>package</b> (default; same package), <b>protected</b> (adds subclasses), <b>public</b> (everyone).',
        'Subclasses can <b>override</b> methods and <b>hide</b> variables; constructors are not inherited — use <code>super(…)</code> as the first statement.',
        'Every object has a <b>declared type</b> and an <b>actual type</b> (a descendant); dynamic binding picks methods by the actual type.',
        '<b>Overloading</b> = same name, different signatures, same class; <b>overriding</b> = same signature in a descendant. Static members belong to the class.',
      ],
      peek: [
        { t: 'table', head: ['Specifier', 'Same class', 'Same package', 'Subclass elsewhere', 'World'], rows: [['private', 'Y', 'n', 'n', 'n'], ['package', 'Y', 'Y', 'n', 'n'], ['protected', 'Y', 'Y', 'Y', 'n'], ['public', 'Y', 'Y', 'Y', 'Y']] },
      ],
      body: [
        { t: 'callout', kind: 'intuition', title: 'Sharp tools, learned on the job', html: `Inheritance, polymorphism and dynamic binding solve hard design problems — and create hard testing problems, because the code that runs is decided by types at run time. Many programmers learned these features by doing, without the theory of how to use them well. Mutation operators for OO features check that each feature is used as intended. (Background: ${L('oo-essentials', 'OO essentials')}.)` },
        { t: 'h', text: 'Encapsulation and access levels' },
        { t: 'table', head: ['Specifier', 'Same class', 'Other class, same package', 'Subclass, other package', 'Non-subclass, other package'], rows: [['private', 'Y', 'n', 'n', 'n'], ['package (default)', 'Y', 'Y', 'n', 'n'], ['protected', 'Y', 'Y', 'Y', 'n'], ['public', 'Y', 'Y', 'Y', 'Y']], caption: 'Java\'s four access levels (our layout of the facts in the book\'s Table 5.1). Poorly understood and often not considered in design — a rich source of faults.' },
        { t: 'predict', q: 'Class <code>A</code> in package <code>p1</code> declares a field with <i>no</i> access modifier. Can a subclass of A in package <code>p2</code> read it? What would the AMC mutant that makes it <code>protected</code> change?', reveal: 'No: the default (package) level stops at the package boundary, even for subclasses. Making it <code>protected</code> lets p2\'s subclass in. Widening access like this rarely changes anything a test can observe, so such AMC mutants are often equivalent; narrowing access (say, to <code>private</code>) while another class uses the member gives a stillborn mutant. AMC mainly asks a design question: is each access level the intended one?' },
        { t: 'h', text: 'Inheritance' },
        { t: 'list', items: [
          '<b>Method overriding</b>: a subclass method with the same name, arguments and result type as a parent method — same signature, different implementation.',
          '<b>Variable hiding</b>: a child declares a variable with the same name and type as an inherited one, hiding the parent\'s.',
          '<b>Constructors</b> are not inherited; a parent constructor is used by calling <code>super(…)</code> as the first statement, with matching parameters.',
          '<code>super.m()</code> / <code>super.x</code> explicitly reach the parent\'s versions. Java has single class inheritance: one immediate parent.',
        ] },
        { t: 'h', text: 'Polymorphism, overloading, static' },
        { t: 'code', lang: 'java', src: `Parent p;            // declared type: Parent
p = new Child();     // actual type: Child (a descendant)
p.draw();            // dynamic binding: Child's draw() runs

void put(int k)  { … }   // overloading: same name,
void put(String k) { … } // different signatures, same class

static int count;        // one copy shared by all instances` },
        { t: 'p', html: 'A <b>polymorphic attribute</b> is an object reference whose actual type can differ between executions; a <b>polymorphic method</b> accepts parameters of different types (e.g. declared as <code>Object</code>), the basis of type abstraction such as generics. Overloading is easily confused with overriding: overloading happens within one class, overriding between a class and its descendant. Terminology for variables: <i>instance variables</i> are declared at class level for objects, <i>class variables</i> with <code>static</code>, <i>local variables</i> inside methods; static methods can use only static variables directly (they have no <code>this</code>; they can still reach instance fields through an object reference).' },
        { t: 'quiz', q: 'Class <code>A</code> in package <code>p1</code> has a <code>protected</code> field. Which class canNOT access it?', choices: ['A non-subclass in package p2', 'Another class in package p1', 'A subclass of A in package p2', 'A itself'], answer: 0, whyNot: ['', 'protected includes package access, so every class in p1 can use it.', 'protected adds subclasses in any package.', 'Every member is accessible inside its own class.'], why: 'protected = same class, same package, and subclasses anywhere — but not unrelated classes in other packages.' },
        { t: 'quiz', q: '<code>Shape s = new Circle(); s.area();</code> — whose <code>area()</code> runs if Circle overrides it?', choices: ['Shape\'s, because of the declared type', 'Circle\'s, because of dynamic binding on the actual type', 'Neither — compile error', 'Whichever was declared first'], answer: 1, whyNot: ['The declared type decides which methods may be <i>called</i>; the actual type decides which body runs.', '', 'Assigning a Circle to a Shape reference is legal, and Shape declares area().', 'Declaration order plays no role in method dispatch.'], why: 'Method calls are bound at run time by the actual type. (Field accesses, by contrast, follow the declared type — one reason hiding is error-prone.)' },
      ],
    },
    {
      id: 'oo-mutation-operators', title: 'Object-Oriented Mutation Operators', module: 'syntax-integration-oo', kind: 'lesson',
      hook: 'Twenty operators mutate access modifiers, hiding, overriding, super calls, constructors, declared/actual types, overloads, this, static and initialisations.',
      aliases: ['OO mutation', 'class mutation operators', 'AMC', 'HVD', 'HVI', 'OMD', 'OMM', 'OMR', 'SKD', 'PCD', 'ATC', 'DTC', 'PTC', 'RTC', 'OMC', 'AOC', 'ANC', 'TKD', 'static modifier change', 'VID', 'DCD', 'muJava'],
      prereqs: ['oo-features-for-mutation', 'integration-mutation'],
      related: ['oo-fault-types', 'mutation-tool-building', 'java-mutation-operators'],
      bookRef: '§5.3.2 “Object-Oriented Mutation Operators” 1–20, pp. 195–197',
      takeaways: [
        'Information hiding: <b>AMC</b>. Inheritance: <b>HVD, HVI, OMD, OMM, OMR, SKD, PCD</b>.',
        'Polymorphism: <b>ATC, DTC, PTC, RTC</b>. Overloading: <b>OMC, OMD, AOC, ANC</b>.',
        'Java-specific: <b>TKD, SMC, VID, DCD</b>.',
        'They are applied at the inter-method and inter-class levels, and test whether each OO feature is used correctly.',
      ],
      peek: [
        { t: 'table', head: ['Group', 'Operators'], rows: [['Information hiding', 'AMC'], ['Inheritance', 'HVD HVI OMD OMM OMR SKD PCD'], ['Polymorphism', 'ATC DTC PTC RTC'], ['Overloading', 'OMC OMD AOC ANC'], ['Java-specific', 'TKD SMC VID DCD']] },
      ],
      body: [
        { t: 'callout', kind: 'intuition', title: 'Swapping the hidden wiring', html: 'Ordinary mutants change what an expression computes. OO mutants change <i>which code is wired to which call</i>: delete an override and the parent\'s version answers; change the actual type and a sibling class answers; drop <code>super(…)</code> and a default constructor initialises the object. Tests must notice that the wrong piece of code was wired in.' },
        { t: 'widget', type: 'syn-operator-gallery', config: { family: 'oo', families: ['oo'] }, caption: 'All twenty operators of the book, grouped, each with our own before/after example and the fault it targets.' },
        { t: 'table', head: ['#', 'Operator', 'Mutation'], rows: [
          ['1', 'AMC — Access Modifier Change', 'change the access level of each instance variable and method'],
          ['2', 'HVD — Hiding Variable Deletion', 'delete each declaration of a hiding (overriding) variable'],
          ['3', 'HVI — Hiding Variable Insertion', 'add a declaration that hides each inherited variable'],
          ['4', 'OMD — Overriding Method Deletion', 'delete each overriding method declaration'],
          ['5', 'OMM — Overridden Method Moving', 'move each call to an overridden method to the first/last statement, and up/down one'],
          ['6', 'OMR — Overridden Method Rename', 'rename the parent\'s version so the override no longer affects it'],
          ['7', 'SKD — Super Keyword Deletion', 'delete each <code>super</code>'],
          ['8', 'PCD — Parent Constructor Deletion', 'delete each <code>super(…)</code> constructor call'],
          ['9', 'ATC — Actual Type Change', 'change the class in a <code>new</code> to another in the same type family'],
          ['10', 'DTC — Declared Type Change', 'change the declared type of a new object to an ancestor'],
          ['11', 'PTC — Parameter Type Change', 'as DTC, for parameters'],
          ['12', 'RTC — Reference Type Change', 'make the right side of an object assignment refer to another compatible object'],
          ['13', 'OMC — Overloading Method Change', 'interchange the bodies of same-named methods'],
          ['14', 'OMD — Overloading Method Deletion', 'delete each overloaded method, one at a time'],
          ['15', 'AOC — Argument Order Change', 'reorder call arguments to match another overload'],
          ['16', 'ANC — Argument Number Change', 'change the number of arguments to match another overload'],
          ['17', 'TKD — this Keyword Deletion', 'replace <code>this.x</code> by <code>x</code>'],
          ['18', 'SMC — Static Modifier Change', 'remove each <code>static</code>; add <code>static</code> to instance variables'],
          ['19', 'VID — Variable Initialization Deletion', 'remove the initialisation of each member variable'],
          ['20', 'DCD — Default Constructor Delete', 'delete each user-written no-argument constructor'],
        ] },
        { t: 'predict', q: 'Killing an OO mutant, step by step. <code>class Shape { double area() { return 0; } }</code> and <code>class Square extends Shape { double side; double area() { return side * side; } }</code>. The OMD mutant deletes <code>Square.area()</code>. Write reach, infect and propagate, and a killing test.', reveal: '<b>Reach</b>: call <code>area()</code> on an object whose actual type is Square (calls on a plain Shape never touch the deleted method). <b>Infect</b>: the parent\'s version now runs and returns 0 instead of side·side — different whenever side ≠ 0. <b>Propagate</b>: the result must be checked. Killing test: <code>new Square(2).area()</code> expecting 4 (the mutant gives 0). A test with side 0 reaches but does not infect.' },
        { t: 'callout', kind: 'pitfall', title: 'Two different OMDs', html: 'The book uses the acronym OMD twice: #4 Overriding Method Deletion and #14 Overloading Method Deletion. Say which one you mean.' },
                { t: 'callout', kind: 'aside', title: 'Names you will meet in muJava (outside the book)', html: 'The muJava tool and later papers use other acronyms for roughly the same class-level operators, for example HVD/HVI → IHD/IHI, OMD (overriding) → IOD, OMM → IOP, OMR → IOR, SKD → ISD, PCD → IPC, ATC → PNC, DTC → PMD, PTC → PPD, RTC → PRV, OMC → OMR (!), ANC → OAN, TKD → JTD, SMC → JSI/JSD, VID → JID, DCD → JDC, and add “common mistake” operators (EOA, EOC, EAM, EMM). This mapping is ours, not the book\'s; check the tool\'s documentation.' },
        { t: 'p', html: `The faults these operators model are catalogued in ${L('oo-fault-types', 'OO fault types')} (Ch. 7), and a model of polymorphic call sequences is the ${L('yo-yo-graph', 'yo-yo graph')}. Some operators (like HVD) change every reference to a variable and cannot be implemented with mutant schemata — one reason tools use reflection (${L('mutation-tool-building', '§8.2')}).` },
        { t: 'exercise', prompt: '<code>class Stack extends List</code> overrides <code>add()</code>; <code>List.addAll()</code> calls <code>add()</code> in a loop. Which operator targets the risk that Stack\'s <code>add()</code> breaks <code>addAll()</code>, and what must a killing test do?', solution: 'OMR (Overridden Method Rename): it renames List\'s <code>add()</code> so that inherited <code>addAll()</code> no longer reaches Stack\'s override. A killing test must call <code>addAll()</code> on a Stack and check a result that differs depending on which <code>add()</code> runs — exactly the interaction OMR is designed to expose.' },
        { t: 'quiz', q: 'Which operator checks that a child class\'s field really needs to exist (rather than using the parent\'s)?', choices: ['HVI', 'SKD', 'SMC', 'HVD'], answer: 3, whyNot: ['HVI <i>adds</i> a hiding declaration; it checks that the child does not need its own copy.', 'SKD deletes <code>super</code>, so the child\'s own member is used where the parent\'s was intended — the opposite direction.', 'SMC (static modifier change) tests whether a member should be shared by all instances.', ''], why: 'Hiding Variable Deletion removes the child\'s hiding declaration so references fall through to the parent\'s variable — killed only if that changes behaviour.' },
      ],
    },

    // --------------------------------------------------------------------- module 54
    {
      id: 'specification-mutation', title: 'Specification Mutation and Model Checking', module: 'syntax-spec-input', kind: 'lesson',
      hook: 'Mutate a finite-state specification (e.g. in SMV); a model checker then hands you a state sequence that the original allows and the mutant does not — a ready-made test.',
      aliases: ['specification-based mutation', 'SMV', 'model checker', 'counterexample as test', 'constant replacement'],
      prereqs: ['finite-state-machines', 'killing-mutants', 'equivalent-mutants'],
      related: ['fsm-testing', 'logic-in-fsms', 'syntax-flavours-compared'],
      bookRef: '§5.4 (5.4.1, 5.4.2), Figures 5.4–5.5, pp. 197–201',
      takeaways: [
        'FSMs can be written compactly: states = values of bounded variables, initial states = initial values, transitions = next-state rules (SMV).',
        'Mutate the description (e.g. <b>Constant Replacement</b>) to get a mutant machine.',
        'A test that kills it is a <b>sequence of states allowed by the original but not by the mutant</b>; a model checker produces it as a counterexample.',
        'The state space is finite, so equivalence is <b>decidable</b>: no counterexample ⇒ equivalent.',
        'BNF coverage of specifications exists only for algebraic specifications (§5.4.1), rarely used.',
      ],
      peek: [
        { t: 'p', html: 'Write the FSM in SMV, mutate a constant, and ask a model checker whether original and mutant always agree. The counterexample trace is the test. Finite states make the equivalent-mutant question decidable.' },
      ],
      body: [
        { t: 'callout', kind: 'intuition', title: 'Let a tireless explorer find the difference', html: 'For a program, finding an input that tells a mutant apart can be very hard. For a finite state machine it is a search problem over finitely many states — exactly what model checkers are built for. You mutate; the checker walks every reachable state and either hands you a distinguishing path or proves there is none.' },
        { t: 'p', html: `“Specification-based” covers formal languages (Z, SMV, OCL) and informal design notations (statecharts, FSMs, UML). An ${L('finite-state-machines', 'FSM')} is a graph with states, initial states and a transition relation — but large FSMs are written compactly:` },
        { t: 'list', items: ['States are implicit: declare variables with small ranges; the state space is the Cartesian product.', 'Initial states: restrict the variables\' initial values.', 'Transitions: rules giving each variable\'s next value (in SMV, <code>case</code> lists where the <b>first</b> true guard wins — no fall-through).'], ordered: true },
        { t: 'code', lang: 'text', src: `MODULE main
VAR
  x, y : boolean;
ASSIGN
  init (x) := false;
  init (y) := false;
  next (x) := case
    !x & y : true;
    !y     : true;
    x      : false;
    true   : x;
  esac;
  next (y) := case
    x & !y : false;
    x & y  : y;
    !x & y : false;
    true   : true;
  esac;`, caption: 'The book\'s SMV example: 2 boolean variables → 4 states. Following the rules: FF→TT, TT→FT, FT→TF, TF→TF.' },
        { t: 'widget', type: 'syn-fsm-mutator', config: { site: 8 }, caption: 'Preselected: the book\'s mutant (!x & y : false → true in next(y)). Click other constants, and “Check all” to see the one equivalent mutant.' },
        { t: 'p', html: 'For the book\'s mutant, the state FT now goes to TT instead of TF. The model checker (given a temporal-logic statement that the original rule and the mutated rule always agree) reports the counterexample <code>FF → TT → FT → TF</code> — a sequence the original allows and the mutant forbids. Our widget finds it by breadth-first search over the reachable states. (In SMV the statement is written <code>SPEC AG …</code>: AG p means p holds in <b>A</b>ll reachable states, <b>G</b>lobally.)' },
        { t: 'p', html: 'How does a state sequence test an <i>implementation</i>? Drive the implementation into state FF, apply whatever stimulus causes each step, and check after every step that the next state matches the sequence. At FT a correct implementation must move to TF; one that contains the mutant\'s fault moves to TT, and the check fails.' },
        { t: 'callout', kind: 'key', title: 'Why this matters', html: 'FSMs describe system behaviour at a level end users understand — good for the hardest part of testing, system testing. And verification tools are highly automated and produce explicit evidence (witnesses, counterexamples) that can be used directly as tests. Test generation from FSM specs is therefore easier to automate than from code.' },
        { t: 'callout', kind: 'aside', title: '§5.4.1 BNF of specifications', html: 'TSC and PDC have, as far as the book knows, been applied to just one kind of specification: algebraic specifications, by treating each equation as a production and deriving sequences of method calls. They are not widely used, and the book does not pursue them.' },
        { t: 'exercise', prompt: 'In the widget, the guard <code>true</code> of the last case of <code>next(x)</code> can be flipped to <code>false</code> and the mutant is equivalent. Explain why without the tool.', solution: 'That case is only consulted when the three earlier guards are all false: <code>!(!x &amp; y)</code>, <code>!(!y)</code> i.e. y, and <code>!x</code>. With y true and x false, <code>!x &amp; y</code> is true — contradiction. So the default case is never reached in any state, and changing it changes nothing.' },
        { t: 'quiz', q: 'Why is the equivalent mutant problem decidable here but not for programs?', choices: ['The specification has a finite state space that can be explored exhaustively', 'SMV has no loops, so every run is short', 'Model checkers try random inputs until they find a difference', 'It is not decidable here either'], answer: 0, whyNot: ['', 'SMV machines run forever and can cycle (TF → TF here); finiteness of the state space, not absence of loops, is what matters.', 'Model checkers explore states systematically; random search could never prove equivalence.', 'With finitely many states the search always terminates with an answer — decidable.'], why: 'With finitely many states (here 4), checking whether any reachable state behaves differently is a finite search. Programs over unbounded data have no such bound.' },
      ],
    },
    {
      id: 'input-grammars', title: 'Input Grammars and XML Schemas', module: 'syntax-spec-input', kind: 'lesson',
      hook: 'Describe a program\'s valid inputs with a grammar — BNF or an XML schema — and derive test inputs that cover every production.',
      aliases: ['input grammar', 'input space grammar', 'XML testing', 'bank grammar'],
      prereqs: ['bnf-coverage', 'input-domain'],
      related: ['invalid-input-generation', 'xml-schema-mutation', 'regex-and-fsm-grammars', 'web-services-testing'],
      bookRef: '§5.5.1 (BNF grammars; XML example), Figures 5.6–5.9, pp. 201–204',
      takeaways: [
        'A grammar can define the exact <b>syntax of a program\'s inputs</b>; TSC/PDC then generate valid test inputs.',
        'Writing the grammar from an informal description is valuable: it exposes ambiguities and omissions — do it early, before design.',
        'The grammar can also be used in the program for run-time <b>input validation</b>.',
        '<b>XML schemas</b> are grammars for XML messages; PDC on the books schema needs two messages (with and without the optional ISBN).',
      ],
      peek: [
        { t: 'p', html: 'Input grammars turn “what does a valid input look like?” into a precise definition. Derive inputs with PDC. XML schemas are grammars for XML messages: elements, sequence, minOccurs/maxOccurs, data types and facets.' },
      ],
      body: [
        { t: 'callout', kind: 'intuition', title: 'Writing down the input contract', html: 'Most bugs around inputs start with “I assumed the input would look like…”. Writing a grammar forces the assumptions into the open — and once they are written, a generator can churn out inputs that use every rule.' },
        { t: 'p', html: `This is the ${L('input-domain', 'input space')} again, but described by syntax rather than partitions. The book's bank example processes deposits and debits:` },
        { t: 'code', lang: 'bnf', src: `bank    ::= action*
action  ::= dep | deb
dep     ::= "deposit" account amount
deb     ::= "debit" account amount
account ::= digit{3}
amount  ::= "$" digit+ "." digit{2}
digit   ::= "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"` },
        { t: 'widget', type: 'syn-bnf-deriver', config: { grammar: 'bank', mutation: false }, caption: 'Derive transactions like deposit 739 $12.35. How few strings cover every production? (Hint: one stream can hold several lines.)' },
        { t: 'callout', kind: 'key', title: 'The grammar is a deliverable', html: 'Often only an informal input description exists. Formalising it is engineering work that pays off twice: it uncovers ambiguities and omissions in the requirements (so do it early, ideally before design), and the grammar can be built into the program to validate inputs at run time.' },
        { t: 'h', text: 'XML: a grammar language that ships with its inputs' },
        { t: 'p', html: `XML messages (documents) are plain text with nested, matching tags; they must be <b>well formed</b> — a single document element with all others properly nested, every tag closed. They are common in web applications and ${L('web-services-testing', 'web services')}. An <b>XML Schema</b> is a grammar for messages: it says which elements appear, in what order, how often (<code>minOccurs</code>, <code>maxOccurs</code>), and what data types and constraining <b>facets</b> their values have.` },
        { t: 'widget', type: 'syn-xml-mutator', config: { view: 'generate', views: ['generate', 'validate'] }, caption: 'Our version of the book\'s books schema (unbounded book elements; ISBN optional with a 10-digit pattern; price a decimal ≥ 0 with 2 fraction digits; year an int with at most 4 digits). PDC needs just two messages.' },
        { t: 'p', html: 'Applying production coverage to this schema: the only real choice is whether the optional ISBN appears, so PDC yields two messages — one with an ISBN, one without. (The repetition of <code>book</code> adds choices of “how many”, which the book treats as one.)' },
        { t: 'exercise', prompt: 'Take the clock grammar of the BNF-coverage lesson (24-hour times such as <code>17:45</code>; hours 0x, 1x or 2 followed by 0–3; minutes 0–5 then a digit). Write the smallest set of times that satisfies TSC. Does it satisfy PDC? Check both in the deriver (clock preset).', hint: 'The digits 6–9 can only appear as the second hour digit (after 0 or 1) or as the last minute digit.', solution: '<b>Three</b> times, e.g. <code>06:07</code>, <code>18:29</code>, <code>23:45</code>: together they contain <code>:</code> and all ten digits. Two cannot work: they hold only 8 digit positions for 10 digits (a brute-force check over all 1,440 times confirms no pair reaches TSC). The set does <b>not</b> satisfy PDC: of the four <code>low</code> productions only “3” is used, and PDC needs 7 times. Contrast the bank grammar: there every terminal is produced by exactly one production on its own path, so any TSC set is automatically a PDC set. Whether TSC implies PDC depends on the grammar.' },
        { t: 'callout', kind: 'aside', title: 'In practice today', html: 'JSON Schema and OpenAPI descriptions play the role XML Schema plays here: grammars for the messages of web APIs, with required and optional fields, types, and facet-like keywords such as <code>minimum</code>, <code>maxLength</code> and <code>pattern</code>. Schema validators are recognizers; contract-testing and fuzzing tools derive valid and invalid requests from these descriptions.' },
        { t: 'quiz', q: 'An XML schema says <code>&lt;ISBN minOccurs="0"&gt;</code> and everything else in a book is required. How many messages does PDC need?', choices: ['1', '2', '6', 'Infinitely many'], answer: 1, whyNot: ['One message either has an ISBN or not, so it uses only one of the two productions of the optional element.', '', 'Required elements each have a single production, so they do not need separate messages.', 'That would be derivation coverage with unbounded repetition; PDC needs each production once.'], why: 'Optional means two productions (with / without the element). Every other element has one way to appear, so two messages cover all productions.' },
      ],
    },
    {
      id: 'invalid-input-generation', title: 'Invalid Inputs: Mutating Grammars', module: 'syntax-spec-input', kind: 'lesson',
      hook: 'Mutate a production once during a derivation and you get an almost-valid input. Does the program reject it gracefully? Unhandled invalid inputs are how attacks start.',
      aliases: ['invalid input testing', 'grammar mutation', 'nonterminal replacement', 'terminal replacement', 'stutter operator', 'fuzzing with grammars'],
      prereqs: ['input-grammars', 'mutation-operator', 'mutation-coverage-criteria'],
      related: ['xml-schema-mutation', 'equivalent-mutants', 'ground-string', 'web-testing'],
      bookRef: '§5.5.2 (first part), pp. 204–207',
      takeaways: [
        'Invalid inputs lie outside the precondition — formally any behaviour is allowed, but in practice they are a key to <b>security</b> holes (buffer overflows, injected HTML/JavaScript/SQL).',
        'Four grammar operators: <b>nonterminal replacement</b>, <b>terminal replacement</b>, <b>deletion</b>, <b>duplication</b> (“stutter”).',
        'Usually applied <b>once per derivation</b> (inputs stay close to valid) rather than by corrupting the whole grammar.',
        'Some mutants are still valid (“equivalent”); a <b>recognizer</b> screens them out — decidable, unlike for programs.',
        'If a program accepts a subset of a larger language, the best invalid tests are in the large language but not the subset.',
      ],
      peek: [
        { t: 'list', items: ['<b>Nonterminal replacement</b>: dep ::= "deposit" amount amount', '<b>Terminal replacement</b>: amount ::= "$" digit+ "$" digit{2}', '<b>Deletion</b>: dep ::= "deposit" amount', '<b>Duplication</b>: dep ::= "deposit" account account amount'] },
        { t: 'p', html: 'The mutants are the tests; there is no ground string and no killing.' },
      ],
      body: [
        { t: 'callout', kind: 'intuition', title: 'Testing the bouncer, not the party', html: 'Most tests check that invited guests get in. Invalid-input tests check that the bouncer turns away the guest with a fake ticket, the one with two tickets, and the one with no ticket — politely, without letting them in through the kitchen.' },
        { t: 'p', html: 'Programmers focused on making a program do what it should easily forget to make it reject what it should not. From a correctness standpoint inputs outside the precondition permit any behaviour, even crashes. In practice invalid inputs hold the key to <i>unintended</i> functionality: a too-long input overflowing a buffer, or a string carrying malicious HTML, JavaScript or SQL. Software should behave “reasonably” with invalid inputs, and testers must decide what that means.' },
        { t: 'widget', type: 'syn-bnf-deriver', config: { grammar: 'bank', presets: ['bank', 'stream', 'clock'], mutate: true }, caption: 'Mutation mode: at any one step open “✱ mutated productions” and choose one. When the string is finished, the recognizer says whether it is a real invalid input or an “equivalent” valid one.' },
        { t: 'table', head: ['Operator', 'Rule', 'Example on the bank grammar', 'Resulting test'], rows: [
          ['Nonterminal replacement', 'replace a nonterminal in a production by another (preferably type-compatible) one', '<code>dep ::= "deposit" amount amount</code>', '<code>deposit $19.22 $12.35</code>'],
          ['Terminal replacement', 'replace a terminal by another terminal', '<code>amount ::= "$" digit+ "$" digit{2}</code>', '<code>deposit 739 $12$35</code>'],
          ['Terminal and nonterminal deletion', 'delete one symbol of a production', '<code>dep ::= "deposit" amount</code>', '<code>deposit $12.35</code>'],
          ['Terminal and nonterminal duplication', 'duplicate one symbol (the “stutter” operator)', '<code>dep ::= "deposit" account account amount</code>', '<code>deposit 739 739 $12.35</code>'],
        ], caption: 'The book treats this list as much less definitive than the program operators.' },
        { t: 'compare', items: [
          { title: 'Mutate the grammar, then generate', html: 'Corrupt a rule once and derive everything from the bad grammar. Inputs can be far from valid.' },
          { title: 'Mutate during the derivation (usual)', html: 'Use the correct grammar, but apply one operator to one production during each derivation. Inputs stay close to valid — the interesting cases.' },
        ] },
        { t: 'callout', kind: 'pitfall', title: '“Equivalent” input mutants', html: `Replacing the terminal <code>"deposit"</code> by <code>"debit"</code> gives <code>debit 739 $12.35</code> — perfectly valid (if sad for the customer). If you want only invalid inputs, screen mutants with a ${L('generator-vs-recognizer', 'recognizer')} built from the grammar. Unlike the ${L('equivalent-mutants', 'program equivalence problem')}, this is solvable: membership in a context-free language is decidable.` },
        { t: 'p', html: 'Nonterminal replacement can produce strings so far from valid that they test nothing; use grammar knowledge (types) to avoid useless replacements — the analogue of avoiding stillborn program mutants. And when a program accepts only a subset of a larger language (a web form accepting a subset of HTML), the most useful invalid tests are in the full language but outside the subset.' },
        { t: 'p', html: `Coverage is measured with ${L('mutation-coverage-criteria', 'MOC and MPC')}: there is no ground string and no killing; the mutated strings <i>are</i> the tests, and the oracle question is whether the program reacts correctly.` },
        { t: 'exercise', prompt: 'The clock preset describes 24-hour times such as <code>12:30</code>. Give one invalid input for each of the four grammar operators, and one mutation whose result is still valid.', solution: 'Nonterminal replacement (hour → minute, which allows 00–59): <code>47:10</code> — but <code>12:10</code> from the same mutation is still valid, so pick the value with care. Terminal replacement (":" → "5"): <code>12530</code>. Deletion (of ":"): <code>1230</code>. Duplication (of ":"): <code>12::30</code>. Still valid: replacing the terminal "1" by "0" in the hour gives <code>02:30</code> — an “equivalent” mutant that a recognizer screens out.' },
        { t: 'callout', kind: 'aside', title: 'In practice today', html: 'Grammar-based fuzzing is this lesson at scale: fuzzers derive inputs from a grammar and apply small mutations (replace, delete or duplicate a piece) to get near-valid inputs, and treat a crash, hang or sanitizer report as the oracle. Coverage-guided fuzzers keep the mutated inputs that reach new code. Parsers, file-format readers and network protocol handlers are tested this way.' },
        { t: 'quiz', q: 'Why are grammar mutation operators usually applied once per derivation instead of to the whole grammar?', choices: ['It is faster to compute', 'Whole-grammar mutation is undecidable', 'The inputs stay close to valid ones, which makes them sharper tests', 'Because MOC requires it'], answer: 2, whyNot: ['Speed is not the point; both are cheap. The difference is in what the inputs test.', 'Mutating a grammar is a simple edit; nothing undecidable is involved.', '', 'MOC only asks that each operator be used once; it does not prescribe where it is applied.'], why: 'Near-valid inputs probe the boundary of the input checker; wildly broken inputs are rejected at the first character and test little.' },
      ],
    },
    {
      id: 'xml-schema-mutation', title: 'Mutating XML Schemas', module: 'syntax-spec-input', kind: 'lesson',
      hook: 'Tweak a schema facet — minOccurs, fractionDigits, minInclusive, totalDigits, pattern — and the messages at the new edge become sharp invalid and boundary tests.',
      aliases: ['XML schema mutation', 'facet mutation', 'constraining facets', 'XML mutation'],
      prereqs: ['input-grammars', 'invalid-input-generation'],
      related: ['boundary-values', 'web-services-testing'],
      bookRef: '§5.5.2 “XML Example”, pp. 207–208; §5.6',
      takeaways: [
        'Programs may or may not validate XML against a schema; without a validating parser, invalid messages are a rich source of faults.',
        'If no schema exists, writing one is a good first step towards tests.',
        'Schemas have built-in datatypes with <b>constraining facets</b>; mutating facet values yields many targeted tests.',
        'A facet mutant suggests a message the real schema rejects (an <b>invalid test</b>) or accepts at its very edge (a <b>boundary test</b>).',
      ],
      peek: [
        { t: 'p', html: 'Mutate facets: <code>minOccurs 0→1</code>, <code>fractionDigits 2→1/3</code>, <code>minInclusive 0→1</code> or → <code>maxInclusive</code>, <code>totalDigits 4→5/0</code>, <code>[0-9]{10}</code> → <code>[0-8]{10}</code>, <code>[1-9]{10}</code>, <code>[0-9]{9}</code>.' },
      ],
      body: [
        { t: 'callout', kind: 'intuition', title: 'Moving the fence posts', html: `Each facet is a fence post: “at most two decimals”, “not below zero”, “ten digits”. Move a post a little and look at what lands between the old and new position — those messages sit exactly on the edge, like ${L('boundary-values', 'boundary values')} in input space partitioning.` },
        { t: 'p', html: 'Some programs validate incoming XML with a parser and the schema; then invalid messages are usually handled — but testers must still check. Others do not validate, and invalid messages become a rich source of faults. Many programs use XML with no explicit schema at all; writing one is then a very useful first step.' },
        { t: 'widget', type: 'syn-xml-mutator', config: { view: 'schema' }, caption: 'The ten schema mutants the book lists for the books schema. For each one the widget searches our candidate messages for an invalid test and a boundary test. (The <code>price</code> element shows facets as attributes — the book\'s shorthand; real XSD puts facets inside an <code>xs:simpleType</code>/<code>xs:restriction</code>, as <code>yearType</code> and <code>isbnType</code> do.)' },
        { t: 'table', head: ['Facet mutant', 'Message at the new edge', 'Kind'], rows: [
          ['ISBN minOccurs 0 → 1', 'a book with no ISBN', 'boundary (valid)'],
          ['price fractionDigits 2 → 1', 'price 12.35', 'boundary (valid)'],
          ['price fractionDigits 2 → 3', 'price 12.345', 'invalid'],
          ['price minInclusive 0 → 1', 'price 0', 'boundary (valid)'],
          ['price minInclusive → maxInclusive 0', 'price −0.01', 'invalid'],
          ['year totalDigits 4 → 5', 'year 10000', 'invalid'],
          ['year totalDigits 4 → 0', '— (schema itself invalid)', 'stillborn'],
          ['ISBN pattern [0-9] → [0-8], [1-9]', 'ISBN containing a 9 / a 0', 'boundary (valid)'],
          ['ISBN pattern {10} → {9}', 'a 9-digit ISBN', 'invalid'],
        ] },
        { t: 'callout', kind: 'pitfall', title: 'Stillborn schema mutants', html: 'XML Schema requires <code>totalDigits</code> to be a positive integer, so the mutant <code>totalDigits="0"</code> is not a legal schema — the schema analogue of a mutant program that does not compile.' },
        { t: 'widget', type: 'syn-xml-mutator', config: { view: 'message', views: ['message', 'validate'] }, caption: 'The four grammar operators applied to a message instead: delete, duplicate or rename an element, or corrupt a value. The validator (recognizer) sorts the valid “equivalent” ones out.' },
        { t: 'p', html: 'A note on words: the widget compares the original and the mutated schema the way we compare program mutants, and says a message “distinguishes” them. The book uses facet mutants simply as a source of invalid or edge messages; either way, the <i>messages</i> are the tests, and there is no mutation score to compute.' },
        { t: 'callout', kind: 'book', title: 'In the book', html: 'The bibliographic notes mention “data-based mutation”: generic classes of operators that work with any grammar, e.g. changing the length of value strings and whether a value belongs to a predefined set.' },
        { t: 'exercise', prompt: 'Design two facet mutants for <code>&lt;xs:element name="quantity" type="xs:int" minInclusive="1" maxInclusive="99"/&gt;</code> and give the message each suggests.', solution: 'E.g. <code>maxInclusive 99 → 100</code> suggests quantity 100 — rejected by the real schema: an invalid test (does the order system refuse 100?). <code>minInclusive 1 → 2</code> suggests quantity 1 — valid, the lowest boundary. Others: <code>maxInclusive → 98</code> (boundary 99), <code>minInclusive → 0</code> (invalid 0).' },
        { t: 'quiz', q: 'Mutating <code>fractionDigits="2"</code> to <code>"3"</code> on a price suggests the message <code>12.345</code>. What kind of test is that?', choices: ['A boundary test: the real schema accepts it at the edge', 'An invalid test: the real schema rejects it, so the program should refuse it', 'A stillborn mutant: the mutated schema is illegal', 'An equivalent mutant: no message tells the schemas apart'], answer: 1, whyNot: ['Three fraction digits break the real schema\'s limit of two — it is rejected, not accepted.', '', 'fractionDigits = 3 is a perfectly legal facet value; only a value like totalDigits = 0 is illegal.', '12.345 is exactly a message the mutant accepts and the original rejects, so the schemas differ.'], why: 'The mutated schema widens the limit; a message between the old and new limit is invalid for the real schema. (The other direction, 2 → 1, suggests 12.35: valid, right at the edge.)' },
      ],
    },
    {
      id: 'syntax-flavours-compared', title: 'Syntax Testing at a Glance', module: 'syntax-spec-input', kind: 'lesson',
      hook: 'Program, integration, specification, input space: for each, is there a ground string, are mutants valid, are they tests, and can they be killed?',
      aliases: ['syntax testing summary', 'mutation flavours'],
      prereqs: ['program-mutation', 'integration-mutation', 'specification-mutation', 'invalid-input-generation'],
      related: ['syntax-based-testing', 'mutation-coverage-criteria'],
      bookRef: '§5.1.2 summary table, p. 176; §§5.2.1, 5.3.1, 5.4.1',
      takeaways: [
        'Program, integration and specification mutation: ground string yes, mutants valid, mutants are <b>not</b> tests, killing applies.',
        'Input space mutation: no ground string needed, mutants usually invalid, mutants <b>are</b> the tests, no killing.',
        'BNF coverage is used for compilers (programs), algebraic specs (rare), and input languages (common); not at integration level.',
      ],
      peek: [
        { t: 'table', head: ['', 'Program', 'Integration', 'Specification', 'Input'], rows: [['Ground?', 'yes', 'yes', 'yes', 'no'], ['Valid?', 'yes (compile)', 'yes (compile)', 'yes', 'no'], ['Tests?', 'no', 'no', 'no', 'yes'], ['Killing?', 'yes', 'yes', 'yes', 'no']] },
      ],
      body: [
        { t: 'callout', kind: 'intuition', title: 'One idea, four costumes', html: 'Everywhere in this chapter the move is the same: a grammar plus small deliberate changes. What changes from costume to costume is the role of the changed strings — yardsticks for tests, or tests themselves.' },
        { t: 'table', head: ['', 'Program-based (§5.2)', 'Integration (§5.3)', 'Specification (§5.4)', 'Input space (§5.5)'], rows: [
          ['BNF grammar', 'programming languages', 'no known applications', 'algebraic specifications', 'input languages incl. XML'],
          ['BNF used for', 'compiler testing', '—', '(rare)', 'input space testing'],
          ['Mutation grammar', 'programming languages', 'programming languages', 'FSMs (SMV)', 'input languages incl. XML'],
          ['Mutation used for', 'mutating programs', 'testing integration (incl. OO)', 'model checking', 'error checking'],
          ['Ground string?', 'yes', 'yes', 'yes', 'no'],
          ['Mutants valid?', 'yes, must compile', 'yes, must compile', 'yes', 'no'],
          ['Mutants are tests?', 'no', 'no', 'no', 'yes'],
          ['Killing?', 'yes', 'yes', 'yes', 'no notion of killing'],
          ['Notes', 'strong & weak; subsumes many criteria', 'includes OO testing', 'automatic detection of equivalent mutants', 'sometimes the grammar is mutated, then strings produced'],
        ], caption: 'A rebuild of the book\'s summary table of syntax-testing flavours.' },
        { t: 'p', html: `Two questions sort every row. <b>Are the generated strings the tests?</b> Only for input grammars; elsewhere a mutant is a yardstick and the tests are ordinary inputs. <b>Is there an original to compare with?</b> Where there is a ground string, a test “kills” a mutant by making it behave differently; where there is none (input mutation), the question becomes whether the program handles the invalid input correctly. BNF <i>coverage</i> (${L('bnf-coverage', 'TSC, PDC, DC')}) matters mainly for compilers and input languages.` },
        { t: 'quiz', q: 'In which flavour is equivalent-mutant detection automatic and complete?', choices: ['Program-based', 'Integration', 'Specification (finite-state)', 'None'], answer: 2, whyNot: ['Program equivalence is undecidable; tools catch only some equivalent mutants.', 'Integration mutants are program mutants, so the same undecidability applies.', '', 'For finite-state specifications a model checker settles every case.'], why: 'Finite state spaces let model checkers decide equivalence. (For input mutants, “still valid” is also decidable with a recognizer, but there is no killing there.)' },
        { t: 'quiz', q: 'Which statements are true? (Choose all.)', choices: ['Program mutants are run as test inputs', 'Input-grammar mutants are test inputs', 'Integration mutants must compile', 'There is no ground string in specification mutation'], answer: [1, 2], whyNot: ['Program mutants are yardsticks: tests are run <i>on</i> them; they are never inputs.', 'True: the mutated strings are fed to the program as inputs.', 'True: they are program mutants, so a non-compiling one is stillborn.', 'The original machine is the ground string; the model checker compares the mutant with it.'], why: 'Program mutants grade tests; they are not tests. Integration mutants are program mutants, so they must compile. Specification mutation does use the original machine as ground string.' },
        { t: 'exercise', prompt: 'A team says: “We used mutation testing on our REST API: we sent 2,000 malformed JSON requests and got a mutation score of 97%.” What is conceptually off?', solution: 'Malformed requests are input-grammar mutants: they are tests themselves, with no ground string and no notion of killing — so “mutation score” does not apply. What they can report is MOC/MPC coverage of the JSON grammar and how many invalid inputs were handled correctly (rejected with a proper error). A mutation score belongs to program (or integration/specification) mutation, where tests are graded by killed mutants.' },
      ],
    },
  ];
  return { modules, concepts };
}
