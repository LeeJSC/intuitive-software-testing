// Development fixtures for the shell. Load the app with  index.html?fixtures
// They exercise every block type, nested links, missing ids, peek blocks,
// a peek-less concept (fallback), and fake widgets (one working, one broken,
// one unknown type), and an optional side-trip module (SPEC v1.2). Not real course content.

const counter = {
  type: 'fx-counter',
  title: 'Fixture counter (tests ctx)',
  demo: { start: 2, label: 'Clicks' },
  mount(el, config, ctx) {
    const cfg = config && typeof config === 'object' ? config : {};
    el.innerHTML = '';
    const hint = document.createElement('p');
    hint.className = 'widget-try';
    hint.textContent = 'Try: press + a few times, reload the page — the count is remembered (ctx.storage).';
    const out = document.createElement('div');
    out.style.cssText = 'font: 600 1.6rem var(--font-mono); color: var(--accent); margin: .4rem 0';
    const theme = document.createElement('small');
    theme.style.color = 'var(--muted)';
    let n = Number(ctx.storage.get('n') ?? cfg.start ?? 0);
    const draw = () => { out.textContent = `${cfg.label || 'Count'}: ${n}`; theme.textContent = `theme: ${ctx.theme()} · inDrawer: ${ctx.inDrawer}`; };
    const mk = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-sm'; b.textContent = label; b.addEventListener('click', fn); return b; };
    const row = document.createElement('div');
    row.style.cssText = 'display:flex; gap:.5rem; flex-wrap:wrap';
    row.append(
      mk('−', () => { n--; ctx.storage.set('n', n); draw(); }),
      mk('+', () => { n++; ctx.storage.set('n', n); draw(); }),
      mk('Peek “Sets”', () => ctx.peek('fx-sets')),
      mk('Go to Prime Paths', () => ctx.go('fx-prime-paths')),
    );
    el.append(hint, out, row, theme);
    draw();
    const off = ctx.onThemeChange(draw);
    return { destroy() { off(); el.innerHTML = ''; } };
  },
};

const broken = {
  type: 'fx-broken',
  title: 'Fixture widget that throws',
  demo: {},
  mount() { throw new Error('Intentional fixture failure (the shell must catch this).'); },
};

const svg = `<svg viewBox="0 0 220 70" width="220" height="70" role="img" aria-label="Three nodes in a row">
  <defs><marker id="fxarr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>
  <g fill="var(--node-fill)" stroke="var(--node-stroke)" stroke-width="2">
    <circle cx="30" cy="35" r="18"/><circle cx="110" cy="35" r="18"/><circle cx="190" cy="35" r="18"/></g>
  <g stroke="var(--edge)" stroke-width="2" marker-end="url(#fxarr)" color="var(--edge)">
    <line x1="48" y1="35" x2="90" y2="35"/><line x1="128" y1="35" x2="170" y2="35"/></g>
  <g font-family="var(--font-mono)" font-size="14" text-anchor="middle" fill="currentColor">
    <text x="30" y="40">1</text><text x="110" y="40">2</text><text x="190" y="40">3</text></g></svg>`;

export default {
  widgets: [counter, broken],
  modules: [
    { id: 'fx-toolkit', title: 'Fixture Toolkit', part: 'toolkit', order: 0, blurb: 'Two tiny refreshers.', concepts: ['fx-sets', 'fx-boolean'] },
    { id: 'fx-start', title: 'Getting Started', part: 'path', order: 10, blurb: 'Why we test and what goes wrong.', concepts: ['fx-why-test', 'fx-fef'] },
    { id: 'fx-side', title: 'Side Trip: Fixture Context', part: 'path', order: 11, optional: true, blurb: 'Optional background vocabulary; take it any time.', concepts: ['fx-levels', 'fx-static'] },
    { id: 'fx-graphs', title: 'Graphs (fixture)', part: 'path', order: 30, blurb: 'Programs as graphs; paths as tests.', concepts: ['fx-graph-model', 'fx-prime-paths'] },
    { id: 'fx-logic', title: 'Logic (fixture)', part: 'path', order: 40, blurb: 'Predicates, clauses and who decides the outcome.', concepts: ['fx-cacc'] },
  ],
  concepts: [
    {
      id: 'fx-sets', title: 'Sets', module: 'fx-toolkit', kind: 'refresher',
      hook: 'A set is a bag of distinct things where order does not matter.',
      aliases: ['set theory', 'subset'], prereqs: [], related: ['fx-boolean'], bookRef: '',
      takeaways: ['A set has no duplicates and no order.', 'A <em>partition</em> splits a set into non-overlapping, covering blocks.'],
      peek: [{ t: 'p', html: 'Think of a set as a <b>guest list</b>: each name appears once, and the order on the page is irrelevant.' }],
      body: [
        { t: 'p', html: 'Sets are the vocabulary for input domains. See <a data-c="fx-boolean">Boolean logic</a> for the logic side.' },
        { t: 'list', items: ['Union: everything in either.', 'Intersection: only what is in both.', 'Complement: everything else.'] },
        { t: 'callout', kind: 'key', html: 'Prime paths form a set too — there is no ordering among them.' },
      ],
    },
    {
      id: 'fx-boolean', title: 'Boolean Logic', module: 'fx-toolkit', kind: 'refresher',
      hook: 'True/false values combined with and, or and not.',
      aliases: ['propositional logic', 'Boolean algebra'], prereqs: ['fx-sets'], related: [], bookRef: '',
      takeaways: ['<code>a &amp;&amp; b</code> is true only when both are.', 'De Morgan: <code>!(a || b) == !a &amp;&amp; !b</code>.'],
      peek: [
        { t: 'p', html: 'Two values, three everyday operators. Nested: open <a data-c="fx-sets">Sets</a> from here to test the drawer stack.' },
        { t: 'widget', type: 'fx-counter', config: { start: 0, label: 'Peek counter' } },
      ],
      body: [
        { t: 'p', html: 'Boolean logic is what predicates are made of.' },
        { t: 'table', head: ['a', 'b', 'a ∧ b'], rows: [['T', 'T', 'T'], ['T', 'F', 'F'], ['F', 'T', 'F'], ['F', 'F', 'F']], caption: 'Truth table for and' },
        { t: 'p', html: 'Correlated active clause coverage builds on this.' },
      ],
    },
    {
      id: 'fx-why-test', title: 'Why Test?', module: 'fx-start', kind: 'lesson',
      hook: 'Testing is how we find out, cheaply and early, that software does not do what we meant.',
      aliases: ['purpose of testing'], prereqs: [], related: ['fx-fef'], bookRef: '§1.1, pp. 3–8',
      takeaways: ['Testing shows the presence of failures, not their absence.', 'Earlier is cheaper.'],
      peek: [
        { t: 'p', html: 'We test to <b>reduce risk</b>: each test is a question we ask the program before a user does.' },
        { t: 'callout', kind: 'intuition', html: 'A smoke alarm does not prevent fires; it tells you early.' },
      ],
      body: [
        { t: 'callout', kind: 'analogy', title: 'A bridge inspection', html: 'You cannot prove a bridge will never fall, but you can look hard at the places where bridges usually fail.' },
        { t: 'p', html: 'Every program has an input space far too large to try exhaustively. So testers pick inputs cleverly, using structures such as graphs, logic and sets. A <a data-c="fx-fef">fault</a> is where it starts; see also <a data-c="not-written-yet">a concept nobody wrote yet</a>.' },
        { t: 'predict', q: 'A function takes two 32-bit integers. How long would it take to test every input pair at one billion tests per second?', reveal: 'About 2<sup>64</sup> / 10<sup>9</sup> seconds ≈ <b>585 years</b>. Exhaustive testing is hopeless, so we need criteria.' },
        { t: 'h', text: 'What a test can tell you' },
        { t: 'list', ordered: true, items: ['It can reveal a failure.', 'It can raise confidence.', 'It cannot prove there are no faults — unlike what Prime Path Coverage suggests to some people.'] },
        { t: 'definition', term: 'Software testing', html: 'Evaluating software by observing its execution on selected inputs, to reveal failures and gain confidence. Uses Boolean logic and Sets as tools.' },
        { t: 'quiz', q: 'Which statement is true?', choices: ['Passing all tests proves the program correct.', 'A failing test proves a fault exists.', 'Testing is only done after coding.'], answer: 1, why: 'A failure is observable evidence of a fault; passing tests prove nothing absolute.',
          whyNot: ['Tests sample a tiny part of the input space; passing them cannot rule out faults elsewhere.', '', 'Tests can be written from requirements and designs long before any code exists.'] },
      ],
    },
    {
      id: 'fx-fef', title: 'Faults, Errors and Failures', module: 'fx-start', kind: 'lesson',
      hook: 'A fault is the bug in the code, an error is a bad internal state, a failure is wrong visible behaviour.',
      aliases: ['fault error failure', 'software fault'], prereqs: ['fx-why-test', 'fx-boolean'], related: ['fx-why-test', 'fx-ghost-related'], bookRef: '§1.2, pp. 11–13',
      takeaways: ['Fault → (execution) → error → (propagation) → failure.', 'Not every fault causes a failure on every input.'],
      body: [
        { t: 'callout', kind: 'intuition', html: 'A typo in a recipe (fault) gives you salty batter (error) and then an inedible cake (failure).' },
        { t: 'code', lang: 'java', caption: 'A classic off-by-one', numbers: true, highlight: [4], src: 'public static int count(int[] xs, int v) {\n    // count occurrences of v\n    int n = 0;\n    for (int i = 1; i < xs.length; i++) { // fault: should start at 0\n        if (xs[i] == v) n++;\n    }\n    return n; /* "done" */\n}' },
        { t: 'steps', title: 'Tracing count([2, 7, 2], 2)', items: [
          { title: 'Start', html: '<code>n = 0</code>, loop begins at <code>i = 1</code> — the fault is executed.' },
          { title: 'Error', html: 'Element <code>xs[0]</code> is skipped: the state is now wrong (an <b>error</b>).' },
          { title: 'Failure', html: 'Return value 1 instead of 2 — the error propagated to output: a <b>failure</b>. Relates to Boolean logic.' },
        ] },
        { t: 'table', head: ['Input', 'Expected', 'Actual', 'Failure?'], rows: [['[2, 7, 2]', '2', '1', '<b>yes</b>'], ['[7, 2]', '1', '1', 'no'], ['[]', '0', '0', 'no']], caption: 'The fault only sometimes shows' },
        { t: 'compare', items: [{ title: 'Fault', html: 'Static defect in the code.' }, { title: 'Error', html: 'Incorrect internal state.' }, { title: 'Failure', html: 'Externally visible wrong behaviour; contrast with <a data-c="fx-why-test">Why Test?</a>' }] },
        { t: 'callout', kind: 'pitfall', html: 'A passing test is not proof of absence of a software fault.' },
        { t: 'callout', kind: 'key', html: 'Reach, infect, propagate.' },
        { t: 'callout', kind: 'book', title: 'Book notation', html: 'The book calls these <i>fault</i>, <i>error</i> and <i>failure</i> (§1.2).' },
        { t: 'callout', kind: 'aside', html: 'IEEE vocabulary differs slightly.' },
        { t: 'quiz', q: 'Select all inputs that cause a failure for the faulty <code>count</code> with <code>v = 2</code>.', choices: ['[2]', '[7, 2]', '[2, 2]', '[]'], answer: [0, 2], why: 'Only arrays whose first element is 2 lose a count.',
          whyNot: ['', 'The skipped element is 7, so the count of 2s is still right.', '', 'An empty array never enters the loop, so nothing is skipped.'] },
        { t: 'exercise', prompt: 'Write an input to <code>count</code> that executes the fault but does not produce a failure.', hint: 'The fault always executes; make <code>xs[0]</code> irrelevant.', solution: '<code>count([5, 2], 2)</code>: index 0 holds 5, so skipping it changes nothing.' },
        { t: 'widget', type: 'fx-counter', config: { start: 1 }, caption: 'A fixture widget using ctx.storage, ctx.peek and ctx.go.' },
        { t: 'widget', type: 'fx-broken', config: {}, caption: 'This widget throws on mount.' },
        { t: 'widget', type: 'zz-not-registered', config: {}, caption: 'Unknown widget type.' },
        { t: 'html', html: `<figure style="margin:0;text-align:center">${svg}<figcaption>Inline SVG using CSS variables.</figcaption></figure>` },
        { t: 'mystery', html: 'Unknown block type should render an inline error, not crash.' },
      ],
    },
    {
      id: 'fx-levels', title: 'Testing Levels (side trip)', module: 'fx-side', kind: 'lesson',
      hook: 'Unit, integration and system tests look at the same program from different distances.',
      aliases: ['test levels'], prereqs: ['fx-why-test'], related: ['fx-static'], bookRef: '§1.1.2',
      takeaways: ['Each level finds different faults.', 'This fixture module is optional: it is not on the main chain.'],
      body: [
        { t: 'callout', kind: 'aside', title: 'Optional side trip', html: 'Optional background. The core path continues with <a data-c="fx-graph-model">Graph Model</a>.' },
        { t: 'p', html: 'A unit test checks one method; a system test checks the whole program against its requirements.' },
        { t: 'list', items: ['Unit', 'Integration', 'System', 'Acceptance'] },
      ],
    },
    {
      id: 'fx-static', title: 'Static vs Dynamic (side trip)', module: 'fx-side', kind: 'lesson',
      hook: 'Static analysis reads the code; dynamic testing runs it.',
      aliases: ['static analysis'], prereqs: [], related: ['fx-levels'], bookRef: '',
      takeaways: ['Static: no execution.', 'Dynamic: run it and observe.'],
      body: [
        { t: 'callout', kind: 'aside', title: 'Optional side trip', html: 'Optional background. The core path continues with <a data-c="fx-graph-model">Graph Model</a>.' },
        { t: 'p', html: 'A compiler warning is static; a failing unit test is dynamic.' },
        { t: 'quiz', q: 'Which is dynamic?', choices: ['Code review', 'Running a unit test'], answer: 1, why: 'Only the unit test executes the program.', whyNot: ['A review reads code without running it.', ''] },
      ],
    },
    {
      id: 'fx-graph-model', title: 'Graph Model', module: 'fx-graphs', kind: 'lesson',
      hook: 'Code becomes nodes (blocks of statements) and edges (possible jumps) — a map you can walk.',
      aliases: ['control flow graph', 'CFG'], prereqs: ['fx-sets'], related: ['fx-prime-paths'], bookRef: '§2.1, pp. 27–33',
      takeaways: ['Nodes are basic blocks; edges are possible transfers of control.', 'A CFG has initial and final nodes.'],
      peek: [{ t: 'p', html: 'A <b>control flow graph</b> draws a program as boxes and arrows.' }, { t: 'html', html: svg }],
      body: [
        { t: 'p', html: 'Every if, while and return in a method becomes structure in its CFG. Sets of nodes and edges, plus a little Boolean logic on the branches.' },
        { t: 'code', lang: 'js', src: 'function abs(x) {\n  if (x < 0) return -x; // node 2\n  const re = /a+b/g;\n  return `x=${x}`;\n}' },
        { t: 'code', lang: 'bnf', src: '<stmt> ::= "if" <cond> <stmt> | <assign>\n<assign> ::= <id> "=" <expr>' },
        { t: 'code', lang: 'text', src: 'plain <text> & more\n  indented' },
        { t: 'p', html: 'Later you will meet prime paths and Correlated Active Clause Coverage.' },
      ],
    },
    {
      id: 'fx-prime-paths', title: 'Prime Paths', module: 'fx-graphs', kind: 'lesson',
      hook: 'Simple paths that are not part of any longer simple path — the backbone of strong graph criteria.',
      aliases: ['PPC', 'prime path coverage', 'maximal simple path'], prereqs: ['fx-graph-model', 'fx-missing-prereq'], related: ['fx-cacc'], bookRef: '§2.2.1, pp. 35–40',
      takeaways: ['A prime path is a maximal simple path.', 'Prime path coverage tours every prime path.'],
      peek: [{ t: 'p', html: 'Prime paths are the "longest simple journeys" in a <a data-c="fx-graph-model">graph</a>.' }, { t: 'quiz', q: 'Is a single node a simple path?', choices: ['Yes', 'No'], answer: 0, why: 'A path of length zero is simple.' }],
      body: [
        { t: 'p', html: 'Start from the CFG of a loop and enumerate the simple paths.' },
        { t: 'predict', q: 'How many prime paths does a graph with one loop of three nodes have?', reveal: 'Three — one starting at each node of the cycle.' },
        { t: 'p', html: 'We compare this with CACC in the logic module.' },
      ],
    },
    {
      id: 'fx-cacc', title: 'Correlated Active Clause Coverage', module: 'fx-logic', kind: 'lesson',
      hook: 'Each major clause must flip the predicate while the minor clauses hold it hostage.',
      aliases: ['CACC', 'masking MC/DC'], prereqs: ['fx-boolean'], related: ['fx-prime-paths'], bookRef: '§3.2, pp. 107–110',
      takeaways: ['The major clause determines the predicate.', 'Predicate values differ between the two tests.'],
      body: [
        { t: 'p', html: 'Builds on Boolean logic. Similar spirit to Prime Path Coverage: pick requirements that force informative tests.' },
        { t: 'callout', kind: 'intuition', html: 'Make one clause the "deciding vote", then flip it.' },
        { t: 'quiz', q: 'With p = a ∧ b, which pair satisfies CACC for a?', choices: ['(T,T) and (F,T)', '(T,F) and (F,F)', '(T,T) and (T,F)'], answer: 0, why: 'b must be true so that a determines p; then a flips p.' },
      ],
    },
  ],
};
