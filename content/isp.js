// Input Space Partitioning (Ammann & Offutt, Ch. 4) — the first technical topic of the learning path.
// Original explanations and examples; the book's classic examples (TriTyp, findElement, the abstract
// [A,B]x[1,2,3]x[x,y] model) are rebuilt in our own words. Coverage map: docs/coverage/isp.md

// ---------- block helpers (produce plain SPEC §4.3 block objects)
const p = (html) => ({ t: 'p', html });
const hd = (text) => ({ t: 'h', text });
const list = (items, ordered = false) => (ordered ? { t: 'list', items, ordered: true } : { t: 'list', items });
const callout = (kind, title, html) => ({ t: 'callout', kind, title, html });
const def = (term, html) => ({ t: 'definition', term, html });
const code = (lang, src, extra = {}) => ({ t: 'code', lang, src, ...extra });
const table = (head, rows, caption) => (caption ? { t: 'table', head, rows, caption } : { t: 'table', head, rows });
const compare = (items) => ({ t: 'compare', items });
const steps = (items, title) => (title ? { t: 'steps', items, title } : { t: 'steps', items });
const predict = (q, reveal) => ({ t: 'predict', q, reveal });
const quiz = (q, choices, answer, why, whyNot) => (whyNot ? { t: 'quiz', q, choices, answer, why, whyNot } : { t: 'quiz', q, choices, answer, why });
const exercise = (prompt, solution, hint) => (hint ? { t: 'exercise', prompt, hint, solution } : { t: 'exercise', prompt, solution });
const widget = (type, config, caption) => (caption ? { t: 'widget', type, config, caption } : { t: 'widget', type, config });
const raw = (html) => ({ t: 'html', html });
const c = (id, text) => `<a data-c="${id}">${text}</a>`;

// ---------- reusable widget configs
const triangleSetValues = [
  { label: '(4, 5, 6)', v: [4, 5, 6] },
  { label: '(3, 3, 4)', v: [3, 3, 4] },
  { label: '(3, 3, 3)', v: [3, 3, 3] },
  { label: '(3, 4, 8)', v: [3, 4, 8] },
  { label: '(1, 2, 3)', v: [1, 2, 3] },
  { label: '(0, 2, 2)', v: [0, 2, 2] },
];
const VALID_TRI = 'v[0]>0&&v[1]>0&&v[2]>0&&v[0]+v[1]>v[2]&&v[0]+v[2]>v[1]&&v[1]+v[2]>v[0]';

// =====================================================================================
// MODULE 1 — Slicing the input space
// =====================================================================================

const inputDomain = {
  id: 'input-domain',
  title: 'The Input Domain: Everything a Program Could Be Given',
  module: 'isp-slicing',
  kind: 'lesson',
  hook: 'All the inputs a function could ever receive — almost always far too many to try. Input space partitioning starts by naming that space.',
  aliases: ['input domain', 'input space', 'testable function', 'input parameters'],
  prereqs: ['sets', 'test-case-anatomy'],
  related: ['partitioning', 'characteristics-blocks', 'four-structures', 'black-box-white-box'],
  bookRef: 'Ch. 4 intro & §4.1, pp. 150–153',
  takeaways: [
    'The <b>input domain</b> is the set of all possible inputs of a testable function — parameters <i>and</i> state, files, globals and environment.',
    'A single test input is one point in that space: a tuple with one value per parameter.',
    'Testing always means picking a handful of points from a huge space; input space partitioning makes that choice explicit and systematic.',
    'The first two steps of input domain modeling are: find the testable functions, then list every parameter that can affect them.',
  ],
  peek: [
    p('The <b>input domain</b> of a testable function is the set of all values its inputs can take — formal parameters, but also object state, global variables, files and anything else that changes its behaviour. One test input is one point in that set.'),
    p(`It is almost always astronomically large, so a tester can only sample it. Input space partitioning samples it deliberately: split the domain into ${c('partitioning', 'blocks')} and take one value from each.`),
  ],
  body: [
    callout('intuition', 'A cinema ticket machine', `Imagine <code>ticketPrice(int age)</code>. A Java <code>int</code> has about 4.3 billion values. You will run maybe five tests. <i>Which</i> five? That one question is what this whole topic is about.`),
    p(`Every test you will ever write picks a few points out of an enormous set of possible inputs. The other big families of criteria (graphs, logic, syntax — see ${c('four-structures', 'the four structures')}) also divide the inputs, but indirectly: "all inputs that take this path", "all inputs that make this clause true". <b>Input space partitioning</b> (ISP) does it head-on: describe the inputs, cut them into regions whose values should behave alike, and take one value per region.`),
    predict(
      'The cinema charges a child price below 12, an adult price from 12 to 64 and a senior price from 65 on. Before reading on: how many genuinely <i>different kinds</i> of age are there, and which ages would you test?',
      'Three valid kinds (child, adult, senior) — plus at least one <i>invalid</i> kind: negative ages (and maybe absurd ones like 200). A tester who thinks in "kinds" might choose 7, 30, 80 and −1. A sharp tester also checks the edges, 11/12 and 64/65, where a <code>&lt;</code> written instead of <code>&lt;=</code> would hide. You have just partitioned an input domain and found its boundaries — the rest of this module makes both ideas precise.',
    ),
    widget('isp-boundary-line', { variable: 'age', spec: [{ op: '>=', k: 12 }, { op: '<', k: 65 }], min: 6, max: 70, budget: 6, story: 'Adult fare: from age 12 up to and including 64. Each faulty version of the "is adult?" check is caught when one of your ages gets a different answer from the correct check.' }, 'Feel the blocks and their edges before any vocabulary: you have six ages to spend. Where do they go?'),
    hd('What counts as "input"?'),
    p('More than the parameter list. The input domain contains <i>everything that can influence what the function does</i>:'),
    list([
      'For a stateless method: its formal parameters.',
      `For a method on an object: the object's current state too. <code>insert(x)</code> on a binary search tree behaves differently when <code>x</code> is already in the tree, so "the current tree" is an input (see ${c('program-state', 'program state')}).`,
      'For a method that reads a file: the file. <code>find(word)</code> in a document depends on the document as much as on <code>word</code>.',
      'For a whole system: user actions, settings, time, locale, network, … whatever the behaviour depends on.',
    ]),
    callout('pitfall', 'Hidden inputs', 'If you leave the state out of the model, you cannot even <i>describe</i> the test "insert a value that is already present". Forgotten inputs become untested behaviour.'),
    def('Input domain', `The <b>input domain</b> <i>D</i> of a testable function is the set of all possible values of all of its inputs (parameters, relevant state, environment). A <b>test input</b> is one element of <i>D</i>: a <i>tuple</i> (an ordered list — see ${c('math-notation', 'notation')}) with one value for each input. A <b>testable function</b> is a unit of behaviour you test on its own — a method, or a use case of a larger system.`),
    hd('Where input domain modeling begins'),
    steps([
      { title: '1. Find the testable functions', html: 'A one-method program has one. A Java class usually has one per public method — though the methods often share characteristics, so it pays to model the class once. A large system is sliced by use cases: an ATM\'s "withdraw cash" use case is a testable function, and the use case itself hints at useful questions ("is the card valid?", "does the request exceed the daily limit?").' },
      { title: '2. List every parameter', html: 'Not creative, but do it completely: formal parameters, state, files, globals. Together they form the input domain.' },
      { title: '3. Model the domain', html: `The creative step: describe the domain with ${c('characteristics-blocks', 'characteristics and blocks')} — an <b>input domain model</b> (IDM). Next lessons.` },
      { title: '4. Combine and refine', html: `Use a ${c('coverage-criterion', 'coverage criterion')} to decide which combinations of blocks to test, then pick concrete values and expected results.` },
    ], 'The input domain modeling process'),
    callout('key', 'Why ISP is the friendliest place to start', `You need no source code (it is ${c('black-box-white-box', 'black-box')} by nature), very little training and no tools; and it is easy to "tune": more blocks give more tests, fewer blocks give fewer.`),
    callout('book', 'In the book', 'Chapter 4 opens by calling all testing a matter of choosing elements from the input space. §4.1 lists the steps: identify <i>testable functions</i>, identify <i>parameters</i> (including state), then build the <i>input domain model (IDM)</i>. The book\'s examples of hidden parameters: a binary tree\'s state for <code>insert()</code> and the searched file for <code>find()</code>.'),
    quiz(
      'Which of these belong to the input domain of <code>account.withdraw(amount)</code>?',
      ['<code>amount</code>', 'The account\'s current balance', 'Whether the account is frozen', 'The name of a local loop variable inside <code>withdraw</code>'],
      [0, 1, 2],
      'Anything that changes the behaviour is an input: the parameter, and the account\'s state (balance, frozen flag). A local variable is not an input — the caller cannot choose it; it is computed inside the method.',
      [
        "Missed this? <code>amount</code> is the parameter itself — the most obvious part of the input domain.",
        "Missed this? The balance is object state: <code>withdraw</code> behaves differently when the amount exceeds it, so it is an input even though it is not a parameter.",
        "Missed this? A frozen flag is state that changes the behaviour (refuse everything), so it belongs to the input domain.",
        "A local loop variable is computed inside the method; no caller can choose it, so it is implementation, not input.",
      ],
    ),
    exercise(
      'A library system has <code>boolean canBorrow(Member m, Book b)</code>. List the inputs a tester should include in its input domain. (Think beyond the two parameters.)',
      'Parameters <code>m</code> and <code>b</code> (each may be <code>null</code>); the member\'s state — number of current loans, unpaid fines, membership expired or not; the book\'s state — on the shelf, already lent, reserved by someone else (or by this member); and environment such as today\'s date (for expiry and due dates). A model without the date cannot even express "membership expired yesterday".',
      'What about the member is stored inside the object? What about the book? Does time matter?',
    ),
  ],
};

const partitioning = {
  id: 'partitioning',
  title: 'Partitions: Slicing the Domain into Blocks',
  module: 'isp-slicing',
  kind: 'lesson',
  hook: 'Cut the inputs into blocks that cover everything and never overlap; then one value per block can stand in for the whole block.',
  aliases: ['equivalence class', 'equivalence partitioning', 'disjointness', 'completeness property', 'partition testing'],
  prereqs: ['input-domain', 'sets'],
  related: ['characteristics-blocks', 'checking-idm', 'choosing-blocks-values'],
  bookRef: 'Ch. 4 intro, pp. 150–152',
  takeaways: [
    'A <b>partition</b> splits a domain into <b>blocks</b> that are <b>disjoint</b> (no value in two blocks) and <b>complete</b> (every value in some block).',
    'The bet behind ISP: values in the same block are equally good at finding faults, so one value per block is enough.',
    'Gaps leave inputs untested by design; overlaps make "which block is this test?" ambiguous. Both usually signal muddled thinking.',
    'The cure for a messy partition is almost always: one characteristic = one question. Split mixed ideas into separate (often boolean) characteristics.',
  ],
  peek: [
    p(`A <b>partition</b> of a domain <i>D</i> is a set of <b>blocks</b> that are pairwise <b>disjoint</b> (b<sub>i</sub> ∩ b<sub>j</sub> = ∅) and together <b>complete</b> (their union is <i>D</i>) — see ${c('sets', 'sets')}. Every input lands in exactly one block.`),
    widget('isp-partition-builder', { mode: 'numeric', characteristic: 'Number of items in the cart', variable: 'n', min: -2, max: 7, allowReal: false, blocks: [{ op: '==', a: 0 }, { op: 'in', a: 1, b: 5 }, { op: '>=', a: 5 }] }),
  ],
  body: [
    callout('analogy', 'Laundry baskets', 'Whites, colours, delicates. Every garment should go into <i>exactly one</i> basket. A white silk shirt fits two baskets (an <b>overlap</b>); a leather jacket fits none (a <b>gap</b>). A good set of baskets has neither.'),
    p('Partitioning is the heart of ISP. We cut the input domain into <b>blocks</b> and make one bold assumption: <i>any value in a block is as good as any other for testing</i>. If the assumption holds, testing one value per block tells us about the whole block — and a domain of billions of values shrinks to a handful of tests.'),
    raw(`<svg viewBox="0 0 420 170" role="img" aria-label="Input domain D split into three blocks b1, b2, b3" style="max-width:420px;width:100%;color:currentColor">
  <rect x="10" y="10" width="400" height="150" rx="18" style="fill:var(--surface-2);stroke:currentColor" stroke-width="2"/>
  <path d="M150 10 L190 160" style="stroke:currentColor" stroke-width="2"/>
  <path d="M170 85 L410 70" style="stroke:currentColor" stroke-width="2"/>
  <text x="70" y="90" style="fill:currentColor;font-family:var(--font-sans)" font-size="20">b₁</text>
  <text x="280" y="48" style="fill:currentColor;font-family:var(--font-sans)" font-size="20">b₂</text>
  <text x="290" y="125" style="fill:currentColor;font-family:var(--font-sans)" font-size="20">b₃</text>
  <text x="20" y="32" style="fill:var(--muted);font-family:var(--font-sans)" font-size="13">input domain D</text>
</svg>`),
    hd('Try it: make a real partition'),
    p('A shop function behaves differently for an empty cart, a normal cart and a bulk order of five or more items. Below is a first attempt at blocks for "number of items". Something is wrong with it — two things, actually.'),
    widget('isp-partition-builder', { mode: 'numeric', characteristic: 'Number of items in the cart', variable: 'n', min: -2, max: 7, allowReal: false, blocks: [{ op: '==', a: 0 }, { op: 'in', a: 1, b: 5 }, { op: '>=', a: 5 }] }, 'Fix the blocks until the verdict is green.'),
    p('Two problems: <code>n = 5</code> sits in two blocks (overlap), and negative counts sit in none (gap). You might argue "a count can\'t be negative" — but the parameter is an <code>int</code>, so a caller <i>can</i> pass −1, and what the code does then is behaviour worth testing. A clean fix: <code>n &lt; 0</code> (invalid), <code>n = 0</code>, <code>1 ≤ n ≤ 4</code>, <code>n ≥ 5</code>.'),
    def('Partition (complete and disjoint)', `A <b>partition</b> <i>q</i> of a domain <i>D</i> is a set of <b>blocks</b> B<sub>q</sub> = {b<sub>1</sub>, …, b<sub>n</sub>} such that (∩ = "in both", ∪ = "in either", ∅ = the empty set — see ${c('math-notation', 'notation')})<br>• the blocks are <b>pairwise disjoint</b>: b<sub>i</sub> ∩ b<sub>j</sub> = ∅ for i ≠ j, and<br>• the blocks are <b>complete</b> (cover the domain): b<sub>1</sub> ∪ … ∪ b<sub>n</sub> = D.<br>Blocks are what mathematicians call <i>equivalence classes</i>: within a block, all values are treated as equivalent.`),
    hd('A classic trap: one question hiding two'),
    p('Suppose a sort routine\'s behaviour might depend on the order of its input list. A natural first try is one characteristic, "order of the list", with blocks <i>sorted ascending</i>, <i>sorted descending</i>, <i>arbitrary order</i>. Look at what happens to short lists:'),
    widget('isp-partition-builder', {
      mode: 'set', characteristic: 'Order of the list',
      values: [{ label: '[]', v: [] }, { label: '[7]', v: [7] }, { label: '[2, 5, 9]', v: [2, 5, 9] }, { label: '[9, 5, 2]', v: [9, 5, 2] }, { label: '[4, 4, 4]', v: [4, 4, 4] }, { label: '[3, 9, 1]', v: [3, 9, 1] }],
      pool: [
        { label: 'sorted ascending', expr: 'v.every((x,i)=>i===0||v[i-1]<=x)', on: true },
        { label: 'sorted descending', expr: 'v.every((x,i)=>i===0||v[i-1]>=x)', on: true },
        { label: 'arbitrary order', expr: 'true', on: true },
        { label: 'neither ascending nor descending', expr: '!v.every((x,i)=>i===0||v[i-1]<=x)&&!v.every((x,i)=>i===0||v[i-1]>=x)' },
        { label: 'length ≤ 1', expr: 'v.length<=1' },
        { label: 'length ≥ 2, ascending, not all equal', expr: 'v.length>=2&&v.every((x,i)=>i===0||v[i-1]<=x)&&v.some(x=>x!==v[0])' },
        { label: 'length ≥ 2, descending, not all equal', expr: 'v.length>=2&&v.every((x,i)=>i===0||v[i-1]>=x)&&v.some(x=>x!==v[0])' },
        { label: 'length ≥ 2, all equal', expr: 'v.length>=2&&v.every(x=>x===v[0])' },
      ],
      try: 'The three blocks switched on are the "natural" first try. Find the overlaps, then switch blocks on/off until every row shows exactly one ✓.',
    }),
    p('An empty or one-element list is sorted ascending <i>and</i> descending <i>and</i> in "arbitrary" order — it belongs to all three blocks. The root cause: two ideas (ascending? descending?) were lumped into one characteristic. The simplest repair is to split it into two characteristics, <b>"sorted ascending?" (true/false)</b> and <b>"sorted descending?" (true/false)</b>. Each is trivially a partition, and a short list is simply "true" for both. (The pool\'s five-block answer above works too; the book prefers two true/false questions because each one stays a single idea.)'),
    callout('key', 'Why insist on "complete" and "disjoint"?', 'Not for mathematical elegance. A partition that breaks either rule usually encodes two or three rationales at once, and that confusion leaks into the tests: a gap is a region of inputs your design never tests; an overlap makes it unclear which block a test covers, so coverage counts become meaningless. Fixing the partition almost always makes the model simpler and clearer.'),
    callout('book', 'In the book', 'The book writes a partition as <i>q</i> with block set B<sub>q</sub>, and states the two rules as b<sub>i</sub> ∩ b<sub>j</sub> = ∅ and ⋃ b = D. Its example of a broken partition is "order of file F" (ascending / descending / arbitrary), repaired by splitting it into two boolean characteristics. From then on the chapter assumes every partition is complete and disjoint.'),
    callout('aside', 'In practice today', 'Equivalence partitioning is still the everyday backbone of test design. Property-based testing tools such as Hypothesis (Python), jqwik (Java) and other QuickCheck-style libraries complement it: you describe a block as a generator ("any int from 1 to 4") and the tool tries many random values from it, then shrinks any failure to a minimal example. The partition says <i>which</i> regions matter; the tool samples inside them instead of trusting one value.'),
    quiz(
      'A thermostat reads a real temperature <i>t</i> in °C. Blocks: <code>t &lt; 0</code>, <code>0 &lt; t &lt; 30</code>, <code>t ≥ 30</code>. Which is true?',
      ['Complete and disjoint', 'Disjoint but not complete', 'Complete but not disjoint', 'Neither'],
      1,
      'No value is in two blocks, so it is disjoint. But <i>t</i> = 0 is in none of them: a gap. Exactly the kind of hole where a real fault (frost warning at exactly 0°?) can hide.',
      [
        "Disjoint, yes — but <i>t</i> = 0 satisfies neither <code>t &lt; 0</code> nor <code>0 &lt; t &lt; 30</code>, so it lands in no block: a gap.",
        "",
        "Nothing is in two blocks: <code>0 &lt; t &lt; 30</code> and <code>t ≥ 30</code> meet at 30 without sharing it. The flaw is the missing value 0, not an overlap.",
        "Only one rule is broken: the blocks never overlap; they just miss <i>t</i> = 0.",
      ],
    ),
    exercise(
      'A password checker uses the characteristic "kind of password" with blocks <i>contains a digit</i>, <i>contains an uppercase letter</i>, <i>only lowercase letters</i>. Give a password in two blocks and one in no block, then repair the model.',
      '<code>"aB3"</code> contains a digit and an uppercase letter (overlap). <code>""</code> or <code>"a-b"</code> fits no block (gap). Repair: one question per characteristic — "contains a digit?" (T/F), "contains an uppercase letter?" (T/F), "contains a symbol?" (T/F), "length": 0 / 1–7 / ≥ 8. Booleans are automatically complete and disjoint.',
      'Look for the same mistake as in the list-order example: several ideas in one characteristic.',
    ),
  ],
};

const characteristicsBlocks = {
  id: 'characteristics-blocks',
  title: 'Characteristics, Blocks and the Input Domain Model',
  module: 'isp-slicing',
  kind: 'lesson',
  hook: 'A characteristic is one question about an input ("is the list empty?"); its possible answers are the blocks. A set of such questions is your input domain model.',
  aliases: ['ISP characteristic', 'input domain model', 'IDM', 'input domain modeling'],
  prereqs: ['partitioning'],
  related: ['interface-based-idm', 'functionality-based-idm', 'isp-combination-explosion', 'test-requirement'],
  bookRef: 'Ch. 4 intro & §4.1, pp. 151–153',
  takeaways: [
    'A <b>characteristic</b> is a question about the inputs; its <b>blocks</b> are the possible answers and must form a partition.',
    'An <b>input domain model (IDM)</b> is a set of characteristics with their blocks (plus values and constraints).',
    'Every test input falls into exactly one block of <i>every</i> characteristic, so an abstract test is a tuple of blocks.',
    'Adding a characteristic with <i>n</i> blocks multiplies the number of block combinations by <i>n</i> — controlling that is the job of the combination criteria.',
    'Prefer many characteristics with few blocks: they are easier to get complete and disjoint.',
  ],
  peek: [
    p('A <b>characteristic</b> is a property of the inputs (e.g. "list is empty", "relation of x to 0"); its values form a partition into <b>blocks</b>. An <b>input domain model (IDM)</b> is the set of characteristics and blocks used to describe a function\'s inputs. A test input belongs to exactly one block per characteristic.'),
  ],
  body: [
    callout('intuition', 'Twenty questions', 'Describe a test input by asking questions about it: "Is the list empty?", "How often does x occur in it: never, once, more than once?", "Is the user logged in?". Each question is a <b>characteristic</b>; its possible answers are the <b>blocks</b>. Because every input gives exactly one answer to each question, the answers must be complete and disjoint — a partition.'),
    p('Characteristics can be about the parameters ("x is null"), about state ("the tree already contains x"), or about the environment ("the file is read-only"). Typical examples: <i>is the input reference null?</i>, <i>order of a file</i>, <i>minimum separation distance between two aircraft</i>, <i>number of items in a cart</i>.'),
    hd('An IDM in one table'),
    p('A web shop has <code>checkout(cart, user, coupon)</code>. Here is a small IDM for it:'),
    table(['Characteristic', 'b1', 'b2', 'b3', 'b4'], [
      ['Items in cart', 'none', '1–4', '5 or more', '—'],
      ['User', 'guest', 'logged in', '—', '—'],
      ['Coupon', 'none', 'valid', 'expired', 'unknown code'],
    ], 'Three characteristics; 3, 2 and 4 blocks.'),
    p(`An abstract test is now just a choice of one block per row — say (<i>1–4 items</i>, <i>guest</i>, <i>expired</i>). Each such choice, or each block or pair of blocks, can become a ${c('test-requirement', 'test requirement')}; which ones we require is decided by the ${c('coverage-criterion', 'coverage criterion')} (module "Combining blocks").`),
    predict(
      'How many different abstract tests (block combinations) does the checkout IDM allow? What happens if you add a fourth characteristic, "payment method", with 3 blocks?',
      `3 × 2 × 4 = <b>24</b> combinations. With "payment method" it becomes 24 × 3 = <b>72</b>. Each new characteristic with <i>n</i> blocks multiplies the total by <i>n</i> (the ${c('counting-combinations', 'multiplication principle')}). With a dozen characteristics, testing every combination is hopeless — which is why ISP comes with ${c('isp-combination-explosion', 'combination criteria')}.`,
    ),
    def('Characteristic, block, IDM', `A <b>characteristic</b> C is a property of the program's inputs, state or environment that defines a partition of the input domain; the partition's sets are C's <b>blocks</b>. An <b>input domain model (IDM)</b> represents the input domain abstractly as a set of characteristics with their blocks, usually together with representative values for each block and constraints between blocks.`),
    callout('key', 'Many questions, few answers', 'Prefer many characteristics with few blocks each over a few characteristics with many blocks. Small partitions (especially true/false ones) are far more likely to be complete and disjoint, and each one stays a single clear question.'),
    p('Give the same function to two testers and you will rarely get the same IDM back: creativity and experience shape which questions each one asks. That variance is the reason for the structured steps in the next module — sources of characteristics, strategies for blocks, and a final check — which make good models more likely whoever builds them.'),
    callout('pitfall', 'A characteristic that asks two questions', '"List size: small / large / sorted" mixes size and order — a small sorted list fits two blocks. Split it.'),
    callout('aside', 'Where this comes from', 'Describing inputs by characteristics and blocks goes back to the <i>category-partition method</i> (Ostrand and Balcer, 1988). <i>Classification trees</i> (Grochtmann and colleagues, 1993) draw the same information as a tree: characteristics as inner nodes, blocks as leaves.'),
    callout('book', 'In the book', 'The book speaks of "characteristic", "partition <i>q</i>", "block b<sub>i</sub>" and "input domain model (IDM)". It names the IDM-building step the key creative engineering step, and points out that one more characteristic with n blocks multiplies the number of combinations by n.'),
    quiz(
      'Which of these is <b>not</b> a well-formed characteristic?',
      ['"list is empty": true / false', '"occurrences of x in the list": 0 / 1 / more than 1', '"list size": small / large / sorted', '"x is null": true / false'],
      2,
      'It mixes two questions (size and order); a small sorted list is in two blocks, so the blocks are not disjoint.',
      [
        "A yes/no question: every list is either empty or not, so true/false is complete and disjoint.",
        "Every list contains x zero times, once, or more than once — exactly one of the three. A proper partition.",
        "",
        "A reference is either null or not; a boolean characteristic is always a partition.",
      ],
    ),
    exercise(
      'Write a small IDM (three characteristics, with blocks) for <code>String formatDate(Date d, Locale loc, boolean shortForm)</code>, then count its block combinations.',
      'One reasonable model: "d": null | ordinary date | 29 February | far past (year 1) — 4 blocks; "loc": null | English (US) | German | Japanese — 4 blocks; "shortForm": true | false — 2 blocks. Combinations: 4 × 4 × 2 = <b>32</b>. Your blocks may differ; check that each characteristic asks one question and that its blocks are complete and disjoint (e.g. "ordinary date" must exclude 29 February and the far past).',
      'One question per characteristic; remember null for each reference parameter.',
    ),
  ],
};

// =====================================================================================
// MODULE 2 — Building an input domain model
// =====================================================================================

const interfaceIdm = {
  id: 'interface-based-idm',
  title: 'Interface-Based Modeling: One Parameter at a Time',
  module: 'isp-modeling',
  kind: 'lesson',
  hook: 'Model each parameter on its own, from its type alone: ints around zero, null references, empty collections. Mechanical, fast, surprisingly effective.',
  aliases: ['interface-based input domain modeling', 'interface-based approach', 'interface-based IDM'],
  prereqs: ['characteristics-blocks'],
  related: ['functionality-based-idm', 'identifying-characteristics', 'choosing-blocks-values'],
  bookRef: '§4.1.1, pp. 153–154; §4.1.3, p. 155',
  takeaways: [
    'Interface-based IDMs build characteristics from each parameter in isolation, using only its type and obvious special values.',
    'Strengths: almost mechanical, needs no specification, and each abstract test translates directly into concrete argument values.',
    'Weaknesses: ignores what the function is <i>for</i>, so the model may be incomplete, and it cannot express relationships between parameters.',
  ],
  peek: [
    p('An <b>interface-based</b> IDM looks at each parameter separately and derives characteristics from its type: an <code>int</code> → "relation to 0"; a reference → "is null"; a collection → "is empty". Easy and mechanical, but blind to relationships between parameters and to the function\'s purpose.'),
  ],
  body: [
    callout('intuition', 'All you have is the signature', 'Someone hands you <code>int indexOf(List list, Object x)</code> and nothing else. You still know plenty: a reference can be <code>null</code>; a list can be empty; an <code>int</code> can be negative, zero or positive. Turning those type-level facts into characteristics, one parameter at a time, <i>is</i> interface-based modeling.'),
    code('java', `public int indexOf(List list, Object x)
// Returns the position of the first occurrence of x in list,
// or -1 if x does not occur. Throws NullPointerException
// if list is null.`, { caption: 'Our running example (a cousin of the book\'s findElement).' }),
    table(['Parameter', 'Characteristic', 'Blocks'], [
      ['<code>list</code>', 'list is null', 'true | false'],
      ['<code>list</code>', 'list is empty', 'true | false'],
      ['<code>x</code>', 'x is null', 'true | false'],
    ], 'An interface-based IDM for indexOf: each characteristic looks at one parameter only.'),
    predict(
      'Name a bug in <code>indexOf</code> that <i>no</i> test from the interface-based IDM above is forced to find.',
      `Anything that depends on the <i>relationship</i> between <code>x</code> and <code>list</code>: for example a version that returns the <i>last</i> occurrence instead of the first. The interface model never asks "how often does x occur?", so its tests may all have x occurring once. That question belongs to the ${c('functionality-based-idm', 'functionality-based')} view — next lesson.`,
    ),
    p('For the book\'s triangle program, which takes three <code>int</code> side lengths, the same recipe gives "relation of Side 1 to 0" (greater, equal, less), and identical characteristics for Side 2 and Side 3 — the three parameters have the same type, so they get the same questions.'),
    compare([
      { title: 'Strengths', html: '• Characteristics are easy to find — almost a mechanical translation of the signature.<br>• Each characteristic touches one parameter, so turning an abstract test into real argument values is trivial.<br>• Needs no specification at all.' },
      { title: 'Weaknesses', html: '• Knowledge that is not visible in the types never enters the model, so the IDM may be incomplete.<br>• Behaviour that depends on <i>combinations</i> of parameters (does x occur in list? do the sides form a triangle?) cannot be expressed, because each parameter is analysed alone.' },
    ]),
    callout('book', 'In the book', 'The book calls the approach "almost mechanical to follow, but the resulting tests are surprisingly good" (§4.1.1). Its interface-based characteristics for <code>findElement(list, element)</code> are "list is null" and "list is empty".'),
    callout('pitfall', 'Same type, same blindness', 'Three ints get three identical "relation to zero" characteristics, and none of them knows that together they are supposed to form a triangle.'),
    quiz(
      'Which characteristic is interface-based for <code>transfer(Account from, Account to, int amount)</code>?',
      ['amount compared to the balance of <code>from</code>', '<code>from</code> and <code>to</code> are the same account', '<code>amount</code> relation to 0', 'the transfer empties the source account'],
      2,
      'Only "amount relation to 0" looks at a single parameter through its type. The others relate several inputs or the intended behaviour, so they are functionality-based.',
      [
        "Comparing amount with the balance of <code>from</code> relates two inputs (a parameter and object state) — functionality-based.",
        "Whether <code>from</code> and <code>to</code> are the same object is a relationship between two parameters (aliasing); interface-based characteristics look at one parameter alone.",
        "",
        "\"Empties the source account\" describes the intended outcome — knowledge from the specification, so functionality-based.",
      ],
    ),
    exercise(
      'Build an interface-based IDM for <code>String repeat(String s, int n)</code> (returns <code>s</code> repeated <code>n</code> times). How many block combinations are there, and are they all possible?',
      '"s is null": true | false; "s is empty": true | false; "n relation to 0": &lt; 0 | = 0 | &gt; 0. That is 2 × 2 × 3 = 12 combinations, but a null string cannot also be empty, so the 3 combinations with (null = true, empty = true) are impossible: 9 remain. You have just met your first <a data-c="isp-constraints">constraint</a> between blocks.',
      'One or two type-level questions per parameter. Then look for a pair of answers that cannot both be true.',
    ),
  ],
};

const functionalityIdm = {
  id: 'functionality-based-idm',
  title: 'Functionality-Based Modeling: What the Function Is For',
  module: 'isp-modeling',
  kind: 'lesson',
  hook: 'Model the purpose rather than the parameter list: "a triangle" instead of three ints, "how often x occurs" instead of "x is null".',
  aliases: ['functionality-based input domain modeling', 'functionality-based approach', 'functionality-based IDM'],
  prereqs: ['interface-based-idm'],
  related: ['identifying-characteristics', 'isp-triangle-example', 'test-oracles'],
  bookRef: '§4.1.2, p. 154; §4.1.3, p. 155',
  takeaways: [
    'Functionality-based IDMs take their characteristics from the intended behaviour (spec, requirements), and one characteristic may involve several parameters.',
    'They carry more meaning, which tends to give better tests and makes expected results easier to state; they can also be built before any code exists.',
    'They are harder to invent and harder to turn into concrete inputs, because one block may constrain several parameters at once.',
    'In practice use both: each catches faults the other misses.',
  ],
  peek: [
    p('A <b>functionality-based</b> IDM derives characteristics from what the function is supposed to do — e.g. "number of occurrences of x in list: 0 / 1 / more than 1" or "geometric class of the triangle". More semantic, often better tests, usable before implementation; but harder to design and to turn into concrete argument values.'),
  ],
  body: [
    callout('analogy', 'Two ways to describe a chess position', '"There is a knight on e4 and a pawn on d5" describes the board square by square (interface). "White is in check" describes what the position <i>means</i> (functionality). The second is harder to state but far more useful for deciding what to test.'),
    p('A functionality-based IDM asks questions about the <i>behaviour</i>. For <code>indexOf(list, x)</code>, the function is about finding x, so natural questions are "how often does x occur?" and "where does it occur?". Such characteristics often span several parameters: "x occurs twice" is a fact about <code>list</code> and <code>x</code> together.'),
    table(['Function', 'Characteristic', 'Blocks'], [
      ['indexOf(list, x)', 'occurrences of x in list', '0 | 1 | more than 1'],
      ['indexOf(list, x)', 'x is the first element', 'true | false'],
      ['triangle(a, b, c)', 'geometric classification', 'scalene | isosceles (not equilateral) | equilateral | invalid'],
    ], 'Functionality-based characteristics.'),
    hd('Bug hunt: which model wins?'),
    widget('isp-idm-compare', { examples: ['indexOf', 'triangle'], example: 'indexOf' }, 'Each column is a small test set built from one IDM. Plant a bug and run both.'),
    p(`You should find that neither model dominates. For <code>indexOf</code>, only the functionality-based tests notice a loop that starts at index 1 or returns the last occurrence; only the interface-based tests notice a crash on an empty list or a null <code>x</code>. For the triangle, only the functionality-based tests catch a missing triangle-inequality check, while only the interface-based tests catch a forgotten <code>b == c</code>. And some bugs escape both — a hint that a model can be incomplete (see ${c('checking-idm', 'checking the IDM')} and ${c('boundary-values', 'boundary values')}).`),
    compare([
      { title: 'Interface-based', html: 'Characteristics from parameter types, one parameter at a time. Easy to build and to turn into code; misses semantics and parameter interactions.' },
      { title: 'Functionality-based', html: 'Characteristics from the specification. Richer tests and easier expected results; can start from requirements before coding; harder to design and to translate into argument values.' },
    ]),
    callout('key', 'Strengths and costs', `More semantic information in the IDM tends to mean better tests, and it makes it easier to say what the <i>expected result</i> should be (the ${c('test-oracles', 'oracle')} problem). Because requirements exist before code, functionality-based modeling can start early. The price: inventing characteristics for a large or informally specified system can be hard, and a block like "x occurs twice, not first" must be turned into a concrete <code>list</code> <i>and</i> <code>x</code> at the same time.`),
    callout('book', 'In the book', '§4.1.2 introduces the approach with the triangle (the input is "a triangle", not three integers) and §4.1.3 gives findElement\'s functionality-based characteristics: number of occurrences of the element (0, 1, more than 1) and "element occurs first in list".'),
    quiz(
      'Which characteristic of <code>transfer(from, to, amount)</code> is functionality-based?',
      ['amount relation to 0', '<code>from</code> is null', 'amount compared to the source balance: less / equal / greater', '<code>to</code> is null'],
      2,
      'It relates two inputs (amount and the state of <code>from</code>) and is motivated by what a transfer must do — refuse overdrafts, allow exactly emptying the account.',
      [
        "\"Relation to 0\" follows from the type of <code>amount</code> alone — interface-based.",
        "A null check comes from the parameter's type (a reference) — interface-based.",
        "",
        "Like \"from is null\": a type-level question about one parameter — interface-based.",
      ],
    ),
    exercise(
      'Write one interface-based and one functionality-based characteristic (with blocks and values) for <code>boolean isLeapYear(int year)</code>.',
      'Interface-based: "relation of year to 0": negative (−4), zero (0), positive (2023). Functionality-based, from the leap-year rule: "divisibility class": not divisible by 4 (2023), divisible by 4 but not 100 (2024), divisible by 100 but not 400 (1900), divisible by 400 (2000). The functionality-based model is exactly what catches the classic "forgot the 100/400 rule" bug; the interface-based one would very likely miss it.',
    ),
  ],
};

const identifyingCharacteristics = {
  id: 'identifying-characteristics',
  title: 'Where Good Characteristics Come From',
  module: 'isp-modeling',
  kind: 'lesson',
  hook: 'Mine preconditions, postconditions, relationships between inputs and "missing factors" — and prefer the specification over the code.',
  aliases: ['identifying characteristics', 'finding characteristics'],
  prereqs: ['functionality-based-idm'],
  related: ['checking-idm', 'choosing-blocks-values', 'interface-based-idm'],
  bookRef: '§4.1.3, pp. 154–155',
  takeaways: [
    'Preconditions separate normal from exceptional behaviour — each one suggests a characteristic ("is the precondition met?").',
    'Postconditions (the different possible outcomes) suggest blocks: one per kind of result.',
    'Look for relationships between inputs (aliasing, equality, order) and for missing factors — things that affect behaviour but have no parameter.',
    'Derive characteristics from the specification, not the code; and prefer many small characteristics to a few big ones.',
  ],
  peek: [
    p('Good sources of characteristics: <b>preconditions</b> (met or not), <b>postconditions</b> (one block per kind of outcome), <b>relationships</b> between inputs (aliasing, equality), and <b>missing factors</b> (time, files, configuration). Prefer specifications over code; prefer many characteristics with few blocks.'),
  ],
  body: [
    callout('intuition', 'A detective\'s checklist', 'Interface-based characteristics fall out of the signature. Functionality-based ones must be <i>found</i>. Experienced testers find them by running through the same few questions every time — the checklist below.'),
    list([
      '<b>Preconditions.</b> They separate defined from undefined (or exceptional) behaviour, whether they are written down or hidden in the code as thrown exceptions. A method <code>choose()</code> that picks a value needs a value to be available — so "is a value available?" is a characteristic.',
      '<b>Postconditions.</b> Every distinct kind of outcome suggests a block. The triangle classifier has four outcomes, and that is exactly where its "geometric classification" characteristic comes from.',
      '<b>Relationships between inputs.</b> What if two object parameters <code>x</code> and <code>y</code> refer to the <i>same</i> object (aliasing)? To logically equal objects? Is one list a prefix of the other?',
      '<b>Missing factors.</b> Something that affects the execution but has no parameter: the clock, the locale, a configuration file, another thread. Give it a characteristic anyway.',
    ], true),
    predict(
      'For <code>copyRange(int[] src, int[] dst, int n)</code>, what characteristic does the "relationships between inputs" question suggest?',
      '"src and dst are the same array" (aliasing): true / false — and, if you want to go further, "the copied regions overlap". Copy routines that work perfectly on separate arrays often corrupt data when copying within one array.',
    ),
    hd('Worked example'),
    code('java', `void transfer(Account from, Account to, int amount)
// Moves amount from 'from' to 'to'.
// Throws IllegalArgumentException if amount <= 0,
// if from has insufficient funds, or if from == to.`),
    table(['Source', 'Characteristic', 'Blocks'], [
      ['precondition', 'amount relation to 0', '&lt; 0 | = 0 | &gt; 0'],
      ['precondition', 'amount vs. balance of from', 'less | equal | greater'],
      ['relationship (aliasing)', 'from and to are the same object', 'true | false'],
      ['postcondition', 'outcome the input should cause', 'succeeds, leaving a positive balance | succeeds, leaving exactly 0 (amount = balance) | rejected'],
      ['missing factor', 'account frozen', 'true | false'],
    ]),
    p('Notice how the postcondition row is phrased: not "the balance afterwards" (an output, which a tester cannot choose) but "the outcome this <i>input</i> should cause". Postcondition blocks are always expressed back over the inputs, so that each block tells you which inputs to pick.'),
    callout('key', 'Rules of thumb', `• Many characteristics with few blocks beat few characteristics with many blocks — small partitions are much more likely to be ${c('partitioning', 'complete and disjoint')}.<br>• Use specifications and other documentation rather than the code: the tester should think about the <i>problem</i>, not the implementation. (Sometimes the code is all you have — then use it, carefully.)<br>• The more meaning you put into characteristics, the better the tests tend to be.`),
    callout('pitfall', 'Copying the code\'s if-statements', 'Turning every <code>if</code> in the code into a characteristic quietly converts ISP into a weak form of white-box testing — and inherits the code\'s blind spots. If the programmer forgot a case, a model built from the code forgets it too.'),
    callout('book', 'In the book', '§4.1.3 lists preconditions, postconditions, relationships between variables (aliasing, logically equal objects) and missing factors, recommends many characteristics with few blocks, and recommends specifications over code. Its example contrasts interface-based and functionality-based characteristics for <code>findElement</code>.'),
    exercise(
      'List characteristics (with blocks) for <code>calendar.addEvent(Event e)</code>, which adds an event unless it clashes with an existing one. Use at least three of the four sources.',
      'Precondition: "e is null" (T/F); "e lies in the past" (T/F). Relationship with state: "overlap with existing events": none / partial overlap / exactly the same time slot / e contains another event / e lies inside another event (if e can clash with several events, add "number of clashing events: 0 / 1 / more than 1" rather than overloading this one). Postcondition, expressed over the inputs: "outcome this event should cause": added / refused. State: "calendar is empty" (T/F). Missing factor: "time zone of e differs from the calendar\'s" (T/F) — easy to forget, a classic source of real bugs.',
    ),
  ],
};

const choosingBlocksValues = {
  id: 'choosing-blocks-values',
  title: 'Choosing Blocks and Representative Values',
  module: 'isp-modeling',
  kind: 'lesson',
  hook: 'Blocks decide what counts as "different"; values make it concrete. Include valid, invalid, special and boundary values — and stay complete and disjoint.',
  aliases: ['choosing blocks', 'representative value of a block', 'special-value block', 'invalid-value block', 'valid-value block'],
  prereqs: ['characteristics-blocks'],
  related: ['boundary-values', 'isp-triangle-example', 'partitioning'],
  bookRef: '§4.1.4, pp. 156–157 (Tables 4.1–4.3)',
  takeaways: [
    'More blocks mean more tests and (maybe) more faults found; fewer blocks save effort. Blocks are the tuning knob of ISP.',
    'Strategies: valid values, sub-partitions of valid ranges, boundaries, normal use, invalid values, balance, and the checks for missing and overlapping blocks.',
    'Special values deserve their own blocks: <code>null</code>, empty containers, 0, 1, −1.',
    'Whether a partition is complete depends on the domain: {&gt;1, =1, =0, &lt;0} is fine for integers but leaves a gap between 0 and 1 for reals.',
    'Pick a candidate value per block while partitioning — concrete values sharpen your thinking.',
  ],
  peek: [
    p('When choosing blocks, include <b>valid</b> and <b>invalid</b> values, <b>sub-partition</b> valid ranges, look at <b>boundaries</b> and <b>normal use</b>, <b>balance</b> block counts, and check for <b>missing</b> and <b>overlapping</b> blocks. Give special values (<code>null</code>, empty, 0) their own blocks. Choose a representative value per block right away.'),
  ],
  body: [
    callout('intuition', 'A tuning knob', 'Blocks are where you decide how fine-grained "different" is. Split a block and you get more tests, more cost and perhaps more faults found; merge blocks and you save effort but may miss something. ISP lets you turn this knob explicitly instead of by accident.'),
    predict(
      'A method takes <code>int count</code>, and its specification says nothing special about any particular count. Which values would you still want to test, and why?',
      'Zero, one and minus one (the classic special values for an <code>int</code>), plus the extremes <code>Integer.MAX_VALUE</code> and <code>Integer.MIN_VALUE</code>, where arithmetic overflows. Code is full of loops, divisions and array sizes that behave differently there even when the specification is silent. Below, "special values" is one of the strategies.',
    ),
    hd('Strategies for blocks and values'),
    table(['Strategy', 'What it means'], [
      ['Valid values', 'Include at least one block of ordinary, valid values.'],
      ['Sub-partition', 'Split a range of valid values when different parts exercise different functionality (child / adult / senior).'],
      ['Boundaries', `Values at or next to a block's edge cause trouble surprisingly often — see ${c('boundary-values', 'boundary values')}.`],
      ['Normal use', 'If the software is used mostly in "normal" ways, its failure rate in use depends on non-boundary values too — test them.'],
      ['Invalid values', 'Include at least one block of invalid values (negative lengths, malformed input).'],
      ['Balance', 'It can be cheap to add blocks to a characteristic that has few, because the cost of some criteria depends only on the <i>largest</i> block count.'],
      ['Missing blocks', 'Check that the blocks together cover the whole domain of the characteristic (completeness).'],
      ['Overlapping blocks', 'Check that no value belongs to two blocks (disjointness).'],
    ]),
    callout('key', 'Special values', 'Some values are special for their type and nearly always deserve a block: <code>null</code> for references; "empty" for strings and containers; 0 (and often 1 and −1) for numbers; the largest and smallest representable values.'),
    hd('Worked example: the triangle\'s sides'),
    p('The triangle program takes three <code>int</code>s. A common interface-based characteristic for an integer is its relation to a special value such as zero. Refining it by separating out the value 1 gives four blocks:'),
    table(['Characteristic', 'b1', 'b2', 'b3', 'b4'], [
      ['Relation of Side <i>i</i> to 0 (first try)', '&gt; 0', '= 0', '&lt; 0', '—'],
      ['Length of Side <i>i</i> (refined)', '&gt; 1', '= 1', '= 0', '&lt; 0'],
      ['Representative value (refined)', '2', '1', '0', '−1'],
    ], 'The same partition is used for Side 1, Side 2 and Side 3.'),
    widget('isp-partition-builder', { mode: 'numeric', characteristic: 'Length of a side (int)', variable: 'side', min: -3, max: 4, allowReal: true, editable: false, blocks: [{ op: '>', a: 1 }, { op: '==', a: 1 }, { op: '==', a: 0 }, { op: '<', a: 0 }], try: 'This is the refined 4-block partition. It is valid for ints — now switch the domain to "reals".' }),
    p('If the sides were <code>double</code>s, the refined partition would no longer be complete: nothing between 0 and 1 belongs to any block. Completeness is always relative to the domain.'),
    p('Choosing values while you partition is worth it: a concrete value (2, 1, 0, −1) makes you think precisely about what each block means. The values may need adjusting later — for instance when several characteristics are combined into one test — but they are a good start.'),
    callout('pitfall', 'Valid and invalid in the same test', 'Some blocks give valid triangles and some cannot (no triangle has a side of length −1). When a test combines several invalid values, the first one detected often hides the effect of the others. Keep this in mind for the combination strategies.'),
    callout('book', 'In the book', 'Table 4.1 (relation to 0, three blocks), Table 4.2 (four blocks: &gt;1, =1, =0, &lt;0) and Table 4.3 (values 2, 1, 0, −1) — plus the remark that Table 4.2 would not be a valid partition for floating-point sides.'),
    quiz(
      'A booking form accepts 1 to 8 seats. Which block set for "seats requested" (an <code>int</code>) is the best start?',
      ['1–8', '&lt; 1 | 1–8 | &gt; 8', '&lt; 0 | 1–8 | &gt; 8', '1 | 2–7 | 8'],
      1,
      'It is complete and disjoint over all ints and contains both invalid regions. Choice C forgets 0 (a gap); choices A and D have no invalid blocks at all (and are not complete over ints). Inside 1–8 you might later sub-partition (1, 2–7, 8) to put the boundaries into focus.',
      [
        "One block has no invalid values and is not complete over ints: 0, −3 and 9 belong nowhere.",
        "",
        "\"&lt; 0\" leaves 0 out: 0 is in no block, a gap exactly where an off-by-one would hide.",
        "Splitting 1–8 is useful later, but this set ignores every invalid count (0, negatives, 9 and up), so it is not complete over ints.",
      ],
    ),
    exercise(
      'Choose blocks and values for <code>int percentage(int part, int whole)</code>, which returns <code>100 * part / whole</code> and throws if <code>whole</code> is 0.',
      'Characteristic "whole": &lt; 0 (−4), = 0 (0), &gt; 0 (4). Characteristic "part compared to whole" (when whole &gt; 0): part &lt; 0 (−1), part = 0 (0), 0 &lt; part &lt; whole (1), part = whole (4), part &gt; whole (9). The special value 0 for whole gets its own block because its behaviour (an exception) is completely different.',
    ),
  ],
};

const boundaryValues = {
  id: 'boundary-values',
  title: 'Boundary Values: Where the Bugs Live',
  module: 'isp-modeling',
  kind: 'lesson',
  hook: 'Faults cluster at the edges of blocks: < written instead of <=, a constant off by one. Test on the boundary and right next to it.',
  aliases: ['boundary value analysis', 'boundary value', 'BVA', 'off-by-one error'],
  prereqs: ['choosing-blocks-values'],
  related: ['partitioning', 'mutation-intuition', 'equivalent-mutants'],
  bookRef: '§4.1.4 ("Boundaries"), p. 156; §4.4, p. 166',
  takeaways: [
    'Values on a boundary and just beside it reveal off-by-one faults that values in the middle of a block cannot.',
    'For a condition <code>x ⊙ k</code> on integers, the trio k−1, k, k+1 catches every wrong relational operator and every constant off by one (unless the faulty version is equivalent).',
    'Boundaries exist between blocks of ordered domains; for unordered domains, think "special values" instead.',
  ],
  peek: [
    p('<b>Boundary values</b> sit at, and immediately on either side of, the edge between two blocks. For an integer condition like <code>total &gt;= 50</code>, testing 49, 50 and 51 catches a <code>&gt;</code> written for <code>&gt;=</code>, a 49 or 51 written for 50, and every other wrong operator.'),
    widget('isp-boundary-line', { variable: 'total', spec: [{ op: '>=', k: 50 }], min: 44, max: 56, budget: 3, story: 'Free shipping when the order total is at least 50.' }),
  ],
  body: [
    callout('intuition', 'Fences, not fields', 'Disputes between neighbours are about the fence, not the middle of the garden. Programs are the same: the code is almost always right for a "typical" value deep inside a block, and wrong — if at all — exactly where one block meets the next.'),
    code('java', `// Spec: shipping is free when the order total is at least 50.
if (total >= 50) shipping = 0;`),
    predict(
      'You test with <code>total = 20</code> and <code>total = 80</code>. Which plausible slips in that <code>if</code> would both tests miss?',
      'Writing <code>&gt;</code> instead of <code>&gt;=</code>, or 49 or 51 instead of 50 — all of these give the same answers as the correct code for 20 and 80. Only values at the edge (49, 50, 51) can tell them apart.',
    ),
    widget('isp-boundary-line', { variable: 'total', spec: [{ op: '>=', k: 50 }], min: 40, max: 60, budget: 3, story: 'Free shipping when the order total is at least 50.' }, 'Each faulty version is "caught" when one of your values makes it give a different answer from the correct condition.'),
    p('Why the trio k−1, k, k+1 works: the value <i>on</i> the boundary (50) separates <code>&gt;=</code> from <code>&gt;</code> (and from <code>&gt;= 51</code>, which behaves identically on integers); the value just <i>below</i> (49) separates the correct code from <code>&gt;= 49</code>; the value just <i>above</i> (51) separates it from <code>== 50</code>. Wildly wrong operators like <code>&lt;</code> are caught by almost anything.'),
    def('Boundary value', 'A <b>boundary value</b> is a value at, or immediately next to, the edge between two blocks of an ordered domain. <b>Boundary value analysis</b> chooses test values there, typically the edge value itself and its neighbours on both sides.'),
    hd('Two boundaries at once'),
    widget('isp-boundary-line', { variable: 'age', spec: [{ op: '>=', k: 18 }, { op: '<', k: 65 }], min: 14, max: 69, budget: 6, story: 'Adult fare: from 18 up to (but not including) 65.' }, 'A range has two edges. Six values are enough — where do they go?'),
    callout('key', 'Blocks and boundaries go together', 'Every edge between two blocks is a candidate place for a test value. When you choose the representative value for a block, choosing it <i>at the edge</i> often costs nothing extra and buys off-by-one detection.'),
    callout('pitfall', 'Two limits of the idea', `• Boundaries need an order. For a characteristic like "payment method: card / voucher / invoice" there is no edge; think of ${c('choosing-blocks-values', 'special values')} instead.<br>• Some "faults" are not faults: on integers <code>x &gt;= 50</code> and <code>x &gt; 49</code> are the same program. No test can tell them apart — such versions are ${c('equivalent-mutants', 'equivalent')}, and the widget leaves them out.`),
    callout('aside', 'In practice today', `The faulty versions in the widget are what ${c('mutation-intuition', 'mutation testing')} calls relational-operator and constant mutants. Mutation tools such as PIT (Java) and Stryker (JavaScript, C#) generate them automatically for real code and report which ones your test suite fails to kill — a mechanical check of whether your boundary values are sharp enough. Boundary value analysis is the hand-made way of killing them in advance.`),
    callout('book', 'In the book', 'Among the strategies of §4.1.4: values at or close to boundaries often cause problems. The bibliographic notes (§4.4) list boundary value analysis, with equivalence partitioning, category partition and domain testing, as members of the partition-testing family.'),
    quiz(
      'The code is <code>if (x &lt; 10)</code> on integers. Which three values form the classic boundary set?',
      ['0, 10, 20', '9, 10, 11', '10 only', '−10, 0, 10'],
      1,
      '9, 10, 11: the edge value and its two neighbours. The value 10 alone catches <code>x &lt;= 10</code> and <code>x == 10</code>, but misses <code>x &lt; 9</code> (wrong only at 9) and <code>x != 10</code> (wrong only above 10).',
      [
        "0 and 20 sit deep inside their blocks; only 10 is at the edge, so faults like <code>x &lt; 9</code> or <code>x != 10</code> slip through.",
        "",
        "One value cannot separate every faulty version: 10 alone misses <code>x &lt; 9</code> (wrong only at 9) and <code>x != 10</code> (wrong only above 10).",
        "−10 and 0 are far from the edge at 10; they test the same block twice and skip the neighbours 9 and 11.",
      ],
    ),
    exercise(
      '<code>isTeen(age)</code> should be true exactly for 13 ≤ age ≤ 19. List the boundary values. Which value catches <code>age &gt; 13</code> written for the lower condition, and which catches <code>age &lt; 19</code> written for the upper one?',
      'Boundary values: 12, 13, 14 and 18, 19, 20. <code>age &gt; 13</code> wrongly rejects 13 → caught by 13. <code>age &lt; 19</code> wrongly rejects 19 → caught by 19. Values like 15 or 30 catch neither.',
    ),
  ],
};

const triangleExample = {
  id: 'isp-triangle-example',
  title: 'Worked Example: Classifying Triangles',
  module: 'isp-modeling',
  kind: 'lesson',
  hook: 'The book\'s classic: three ints that are really a triangle. Watch a natural partition fail (every equilateral triangle is isosceles) and get repaired.',
  aliases: ['triangle classification', 'geometric classification'],
  prereqs: ['choosing-blocks-values', 'functionality-based-idm'],
  related: ['isp-constraints', 'partitioning', 'base-choice-coverage'],
  bookRef: '§4.1.4, pp. 157–158 (Tables 4.4–4.6)',
  takeaways: [
    'The functionality-based view of TriTyp is one characteristic, "geometric classification".',
    'The textbook-geometry blocks (scalene / isosceles / equilateral / invalid) overlap, because an equilateral triangle is also isosceles; the fix is "isosceles, not equilateral".',
    'Alternative recommended by the book: four boolean characteristics (scalene?, isosceles?, equilateral?, valid?) — always partitions — with the dependencies expressed as constraints.',
    'Functionality-based models need domain knowledge: you must know the triangle inequality to choose an invalid triangle.',
  ],
  peek: [
    p('TriTyp classifies three side lengths. Functionality-based characteristic: <b>geometric classification</b> = scalene | isosceles, not equilateral | equilateral | invalid, with values (4,5,6), (3,3,4), (3,3,3), (3,4,8). The naive "isosceles" block overlaps "equilateral".'),
  ],
  body: [
    code('java', `String triangle(int a, int b, int c) {
  if (a <= 0 || b <= 0 || c <= 0) return "invalid";
  if (a + b <= c || a + c <= b || b + c <= a) return "invalid";
  if (a == b && b == c) return "equilateral";
  if (a == b || b == c || a == c) return "isosceles";
  return "scalene";
}`, { caption: 'Our version of the book\'s TriTyp (Chapter 3 uses it heavily).' }),
    p(`The interface-based view saw three integers. The ${c('functionality-based-idm', 'functionality-based')} view sees what they mean: <b>a triangle</b>. The obvious characteristic is its geometric classification, using middle-school geometry: <i>equilateral</i> — all sides equal; <i>isosceles</i> — at least two sides equal; <i>scalene</i> — any other valid triangle; <i>invalid</i> — not a triangle at all (some side is not positive, or too long).`),
    predict(
      'Is {scalene, isosceles, equilateral, invalid} a valid partition?',
      'No. "At least two sides equal" includes three equal sides, so every equilateral triangle is also isosceles — the blocks overlap. Repair: replace "isosceles" with <b>"isosceles, not equilateral"</b>.',
    ),
    widget('isp-partition-builder', {
      mode: 'set', characteristic: 'Geometric classification of (a, b, c)',
      values: triangleSetValues,
      pool: [
        { label: 'scalene', expr: `${VALID_TRI}&&v[0]!==v[1]&&v[1]!==v[2]&&v[0]!==v[2]`, on: true },
        { label: 'isosceles (≥ 2 equal sides)', expr: `${VALID_TRI}&&(v[0]===v[1]||v[1]===v[2]||v[0]===v[2])`, on: true },
        { label: 'equilateral', expr: `${VALID_TRI}&&v[0]===v[1]&&v[1]===v[2]`, on: true },
        { label: 'invalid', expr: `!(${VALID_TRI})`, on: true },
        { label: 'isosceles, not equilateral', expr: `${VALID_TRI}&&(v[0]===v[1]||v[1]===v[2]||v[0]===v[2])&&!(v[0]===v[1]&&v[1]===v[2])` },
      ],
      try: 'Find the row that lands in two blocks, then swap one block for another to repair the partition.',
    }),
    table(['Block', 'scalene', 'isosceles, not equilateral', 'equilateral', 'invalid'], [
      ['Value (a, b, c)', '(4, 5, 6)', '(3, 3, 4)', '(3, 3, 3)', '(3, 4, 8)'],
    ], 'The corrected geometric partition with one value per block.'),
    callout('pitfall', 'You need the domain knowledge', 'To pick an invalid triangle you must remember the triangle inequality: (3, 4, 8) is not a triangle because 3 + 4 &lt; 8. Note also the flat case (1, 2, 3), where 1 + 2 = 3 — it is a boundary between "valid" and "invalid" and a favourite hiding place for bugs.'),
    hd('An even cleaner alternative'),
    p(`Instead of one four-block characteristic, use four <b>boolean</b> characteristics: <i>Scalene?</i>, <i>Isosceles?</i>, <i>Equilateral?</i>, <i>Valid?</i> Each true/false partition is automatically complete and disjoint. The facts that tie them together — Equilateral = true forces Isosceles = true; Valid = false forces all the others to false — become ${c('isp-constraints', 'constraints')} between blocks. The book recommends this style highly.`),
    callout('book', 'In the book', 'Table 4.4 shows the flawed geometric partition, Table 4.5 the corrected one ("isosceles, not equilateral"), Table 4.6 the values (4,5,6), (3,3,4), (3,3,3), (3,4,8). The boolean alternative closes §4.1.4.'),
    exercise(
      'In the four-boolean model (Scalene?, Isosceles?, Equilateral?, Valid?), there are 2⁴ = 16 combinations of blocks. Which of them are feasible?',
      'Only four: (S, I, E, V) = (T, F, F, T) scalene; (F, T, F, T) isosceles but not equilateral; (F, T, T, T) equilateral (which is also isosceles); (F, F, F, F) invalid. The other 12 combinations are infeasible — in this style the knowledge lives in the constraints rather than in the blocks.',
      'A valid triangle is either scalene or isosceles, never both; an invalid one is none of the three.',
    ),
  ],
};

const multipleIdms = {
  id: 'multiple-idms',
  title: 'Using More Than One Input Domain Model',
  module: 'isp-modeling',
  kind: 'lesson',
  hook: 'Big function? Build several small models — for example one for valid inputs, covered thoroughly, and one for invalid inputs, covered lightly.',
  aliases: ['multiple IDMs', 'several input domain models'],
  prereqs: ['characteristics-blocks'],
  related: ['checking-idm', 'each-choice-coverage', 'base-choice-coverage'],
  bookRef: '§4.1.5, p. 158',
  takeaways: [
    'Several small IDMs can be easier to build and reason about than one big one (divide and conquer).',
    'Separate IDMs can be covered at different strengths: e.g. a valid-value IDM with pair-wise coverage, an invalid-value IDM covered one invalid value at a time.',
    'One invalid value per test comes from <b>base choice over a valid base</b>, not from each choice: ECC alone may put several invalid values into one test, where the first one masks the rest.',
    'IDMs may overlap as long as the resulting tests make sense, but overlapping models tend to need more constraints.',
  ],
  peek: [
    p('For complex functions, use <b>several small IDMs</b> instead of one large one. Typical split: a <i>valid-value</i> IDM tested with a strong criterion and an <i>invalid-value</i> IDM (error handling) tested lightly — one invalid value per test, which base choice over a <i>valid</i> base test gives you. IDMs may overlap; then expect more constraints.'),
  ],
  body: [
    callout('analogy', 'Maps at different scales', 'A city has a street map, a subway map and a cycling map. None of them shows everything; each is simpler and better for its purpose than one map with all of it.'),
    p('One giant IDM for a complex function quickly becomes unmanageable: dozens of characteristics, many constraints, and test counts that explode. Splitting it lets you model one concern at a time, and — just as important — choose a <i>different level of coverage</i> for each.'),
    hd('Example: a registration form'),
    table(['IDM', 'Characteristics (blocks)', 'Criterion'], [
      ['Valid inputs', 'username length (min, typical, max) · password strength (just acceptable, strong) · age (18, typical, 120) · newsletter (yes, no)', `${c('pair-wise-coverage', 'pair-wise')}: interactions matter here`],
      ['Invalid inputs', 'username (empty, too long, taken) · password (too short, no digit) · age (17, negative) · email (malformed) — plus one <b>valid</b> block per characteristic to serve as the base', `${c('base-choice-coverage', 'base choice')} with the all-valid base: exactly one invalid field per test`],
    ], 'register(username, password, email, age) modelled twice.'),
    callout('key', 'One invalid value per test', `Error handling usually stops at the first problem it detects, so a test with two invalid values only exercises one of them — the other is masked. That is why invalid-value IDMs are covered "one invalid value at a time". The criterion that delivers this is ${c('base-choice-coverage', 'base choice coverage')} with a <b>valid</b> base test: every variation swaps in exactly one invalid block. ${c('each-choice-coverage', 'Each choice')} does <i>not</i> — it only asks that every block appear somewhere, and would happily put all four invalid values into one test.`),
    predict(
      'Suppose you apply <b>each choice</b> to the invalid-value IDM <i>exactly as tabulated</i> (no valid blocks). How many invalid values does each test contain?',
      'Four — every one of them. A test takes one block from <i>every</i> characteristic, and every block here is invalid, so each ECC test looks like (empty, too short, 17, malformed). Only the username check ever runs; the other three are masked. Even after adding valid blocks, ECC still allows tests with 2, 3 or 4 invalid values, because it says nothing about <i>how</i> blocks are combined. Base choice with an all-valid base (taken, say, from the valid IDM) gives 1 + 3 + 2 + 2 + 1 = 9 tests: the base plus 8 tests with exactly one invalid field each.',
    ),
    p(`Overlapping IDMs are allowed when the tests they produce make sense. But the more the models overlap, the more ${c('isp-constraints', 'constraints')} you will need to keep them consistent. When you ${c('checking-idm', 'check')} completeness, check it relative to the part of the domain each IDM is meant to cover.`),
    callout('book', 'In the book', '§4.1.5: several small IDMs allow divide-and-conquer and varying levels of coverage; the book\'s example is a valid-value IDM with higher coverage and an invalid-value IDM with lower coverage.'),
    quiz(
      'Why give the invalid-value IDM a <i>weaker</i> criterion than the valid-value IDM?',
      ['Invalid inputs never reveal faults', 'Combining several invalid values in one test mostly wastes tests, since the first error masks the rest', 'Weaker criteria find more faults', 'Invalid inputs cannot be combined at all'],
      1,
      'Error handling is mostly about each invalid value on its own. Combining them blindly (e.g. pair-wise) generates many tests in which all but one invalid value never gets checked.',
      [
        "Invalid inputs reveal plenty of faults — missing checks, wrong messages. They need care, just not combinations.",
        "",
        "A weaker criterion requires fewer tests; on the same model it never finds more faults than a stronger one. The reason is cost.",
        "They can be combined — it just wastes tests, because the first error detected masks the others.",
      ],
    ),
    quiz(
      'The invalid-value IDM has 4 characteristics, every block invalid. You need each invalid value checked <i>on its own</i>. Which approach guarantees that?',
      ['Each choice coverage on the IDM as it is', 'Pair-wise coverage on the IDM as it is', 'Add a valid block to each characteristic and use base choice with the all-valid base test', 'Each choice coverage after adding a valid block to each characteristic'],
      2,
      'Only base choice over a valid base varies one characteristic at a time, so every non-base test holds exactly one invalid value. With no valid blocks, every test from any criterion contains four invalid values.',
      [
        "With every block invalid, every ECC test holds four invalid values; only the first one checked is exercised.",
        "Pair-wise deliberately combines blocks, so every test still holds four invalid values — maximum masking.",
        "",
        "Valid blocks help, but ECC still says nothing about how blocks are combined: the lab's ECC set then contains tests with 4, 3 and 2 invalid values.",
      ],
    ),
    exercise(
      'Write the base choice tests for the invalid-value IDM, using the valid base test (<code>"alice"</code>, <code>"Secr3tpw"</code>, 30, <code>"a@b.org"</code>) — username, password, age, email. Give each test\'s expected result.',
      'Base: ("alice", "Secr3tpw", 30, "a@b.org") → registered. Username: ("", …) → "username required"; (a 40-character name, …) → "username too long"; ("bob", …) with bob already registered → "username taken". Password: ("alice", "S3c", …) → "password too short"; ("alice", "Secretpw", …) → "password needs a digit". Age: (…, 17, …) → "must be 18"; (…, −5, …) → "invalid age". Email: (…, "a@@b") → "invalid email". 1 + 3 + 2 + 2 + 1 = <b>9 tests</b>, each non-base test with exactly one invalid field, so each error message is checked on its own.',
      'Start from the all-valid base and change one field at a time to each of its invalid blocks.',
    ),
  ],
};

const checkingIdm = {
  id: 'checking-idm',
  title: 'Checking the Input Domain Model',
  module: 'isp-modeling',
  kind: 'lesson',
  hook: 'Before generating tests, audit the model: is any behaviour left unmodelled? Is every characteristic complete and disjoint?',
  aliases: ['checking the IDM', 'IDM review'],
  prereqs: ['partitioning', 'identifying-characteristics'],
  related: ['multiple-idms', 'boundary-values', 'isp-workflow'],
  bookRef: '§4.1.6, pp. 158–159',
  takeaways: [
    'Ask whether any information about the function\'s behaviour is missing from every characteristic — an informal but essential review.',
    'Check each characteristic explicitly: complete (covers its domain) and disjoint (choosing one block excludes all others).',
    'With several IDMs, judge completeness relative to the part of the domain each one models.',
  ],
  peek: [
    p('Checking an IDM has two parts: (1) an informal review — is any behaviour of the function not reflected in some characteristic? (2) a formal check of each characteristic for <b>completeness</b> and <b>disjointness</b>. With multiple IDMs, completeness is relative to the part each one models.'),
  ],
  body: [
    callout('intuition', 'Proofread before you print', 'Everything downstream — the combinations, the test count, the concrete tests — is computed from the IDM. A hole in the model becomes a hole in every test set derived from it, no matter how strong the criterion.'),
    p(`Remember the ${c('functionality-based-idm', 'bug hunt')}: for <code>indexOf</code>, a loop that stopped one element short slipped past <i>both</i> models. Neither model ever asked whether x sits at the end of the list. That is precisely the kind of gap a review should find.`),
    predict(
      'Which characteristic would have caught "loop stops one short"? Try to make it a proper partition.',
      '"Position of the first occurrence of x": absent | first | strictly in the middle | last (in a list longer than one). The tempting version "first | last | other" is not a partition — try it below.',
    ),
    widget('isp-partition-builder', {
      mode: 'set', characteristic: 'Position of x in list (indexOf)',
      values: [
        { label: '([9, 4, 2], 9)', v: { l: [9, 4, 2], x: 9 } },
        { label: '([4, 9, 2], 9)', v: { l: [4, 9, 2], x: 9 } },
        { label: '([4, 2, 9], 9)', v: { l: [4, 2, 9], x: 9 } },
        { label: '([9], 9)', v: { l: [9], x: 9 } },
        { label: '([4, 2], 7)', v: { l: [4, 2], x: 7 } },
        { label: '([], 7)', v: { l: [], x: 7 } },
      ],
      pool: [
        { label: 'x is first', expr: 'v.l.indexOf(v.x)===0', on: true },
        { label: 'x is last', expr: 'v.l.indexOf(v.x)>=0&&v.l.indexOf(v.x)===v.l.length-1', on: true },
        { label: 'x is somewhere else', expr: 'v.l.indexOf(v.x)>0&&v.l.indexOf(v.x)<v.l.length-1', on: true },
        { label: 'x is absent', expr: 'v.l.indexOf(v.x)<0' },
        { label: 'x is last, list longer than 1', expr: 'v.l.indexOf(v.x)>0&&v.l.indexOf(v.x)===v.l.length-1' },
      ],
      try: 'The three blocks switched on look reasonable. Which list is in two blocks? Which are in none? Repair the partition.',
    }),
    hd('The checklist'),
    list([
      '<b>Nothing missing?</b> Walk through the specification sentence by sentence. Every behaviour (every outcome, every exception, every special case) should be reflected in some characteristic. This is necessarily informal — it is a review, not a computation. It is not a formality either: Chen and colleagues, who studied testers building such models, found the same kinds of modelling mistakes made again and again.',
      '<b>Each characteristic complete?</b> Do its blocks cover the whole domain of that characteristic?',
      '<b>Each characteristic disjoint?</b> Does selecting one block really exclude all the others?',
      `<b>Several IDMs?</b> Then check completeness relative to the slice of the domain each IDM is meant to model (see ${c('multiple-idms', 'multiple IDMs')}).`,
      `<b>Then</b> choose combinations and record ${c('isp-constraints', 'constraints')} between blocks.`,
    ], true),
    callout('pitfall', 'Samples are not proofs', 'The partition checker tries a handful of sample inputs. It can show you a gap or an overlap, but a green verdict only means "no counterexample among these samples". Completeness and disjointness are finally established by reasoning about the block definitions.'),
    callout('book', 'In the book', '§4.1.6: ask whether information about the function\'s behaviour is missing from the characteristics; check each characteristic for completeness and disjointness; with multiple IDMs, completeness is relative to the modelled portion of the domain.'),
    exercise(
      'Audit this IDM for <code>account.withdraw(amount)</code>: "amount: negative | zero | positive" and "balance: zero | positive". What is missing?',
      'The relationship between the two: "amount compared to balance: less | equal | greater" — the heart of the function (overdraft!). Also: "balance negative", if overdrafts can exist (otherwise the balance partition is not complete); "account frozen" (state); and "daily limit reached" (a missing factor).',
    ),
  ],
};

// =====================================================================================
// MODULE 3 — Combining blocks: the ISP coverage criteria
// =====================================================================================

const combinationProblem = {
  id: 'isp-combination-explosion',
  title: 'From Blocks to Tests: The Combination Problem',
  module: 'isp-combining',
  kind: 'lesson',
  hook: 'Each test picks one block from every characteristic. Which combinations should you run? "All of them" explodes; the ISP criteria are smarter answers.',
  aliases: ['combination strategy', 'combination strategies', 'combinatorial explosion'],
  prereqs: ['characteristics-blocks', 'counting-combinations', 'coverage-criterion'],
  related: ['all-combinations-coverage', 'each-choice-coverage', 'pair-wise-coverage', 'base-choice-coverage', 'combinatorial-coverage'],
  bookRef: '§4.2 intro, p. 160',
  takeaways: [
    'Assumption: any value of a block is as good as any other, so a test is fully described by the blocks it picks.',
    'The open question is which <i>combinations of blocks</i> to test; each combination strategy is a coverage criterion that answers it.',
    'Two families: "blind" strategies (ECC → PWC → TWC → ACoC) and strategies using domain knowledge (BCC, MBCC).',
  ],
  peek: [
    p('With several characteristics, every test chooses one block from each. Testing all combinations is the product of the block counts and quickly becomes impractical. ISP\'s <b>combination strategies</b> — ACoC, ECC, PWC, TWC, BCC, MBCC — are coverage criteria that select which combinations to test.'),
  ],
  body: [
    callout('analogy', 'The food critic\'s problem', 'A restaurant offers 3 starters, 5 mains and 4 desserts: 3 × 5 × 4 = 60 different dinners. A critic cannot eat 60 dinners. Sensible plans: "taste every dish at least once" (5 dinners), "make sure every starter–main, main–dessert and starter–dessert pairing has been eaten in some dinner" (more dinners), or "order the house menu, then swap one course at a time". Those three plans are, almost exactly, Each Choice, Pair-Wise and Base Choice coverage.'),
    p(`The partition assumption says any value of a block is as good as any other, so we only need one value per block. What remains open is <b>which combinations of blocks</b> to put together into tests. Should we test "block 1 of the first characteristic with block 3 of the second"? Each answer to that question is a ${c('coverage-criterion', 'coverage criterion')} whose ${c('test-requirement', 'test requirements')} are blocks, pairs of blocks, or whole combinations.`),
    p('Try it on a realistic model: five characteristics of a web shop checkout (3, 4, 3, 3 and 3 blocks; Safari only runs on macOS). All combinations give 324 tests, 270 of them feasible. Click through the criteria and watch the count.'),
    widget('isp-combinator', { preset: 'web', criterion: 'ACoC', heatmap: false, editable: false, show: { constraints: false } }, 'Each button is a different combination strategy over the same IDM.'),
    p(`Reading the formulas below: there are Q characteristics and characteristic i has B<sub>i</sub> blocks. <b>Σ</b> means "add up over all characteristics i", <b>∏</b> means "multiply them all", <b>max</b> means "the largest" — so for block counts 2, 3, 2: Σ B<sub>i</sub> = 7, ∏ B<sub>i</sub> = 12, max B<sub>i</sub> = 3 (see ${c('math-notation', 'notation')} and ${c('counting-combinations', 'counting')}).`),
    table(['Criterion', 'Idea in one line', 'Its test requirements are…', 'Size'], [
      [c('all-combinations-coverage', 'ACoC'), 'every combination of blocks', 'each combination (∏ B<sub>i</sub> of them)', '∏ B<sub>i</sub>'],
      [c('each-choice-coverage', 'ECC'), 'every block at least once', 'each block (Σ B<sub>i</sub> of them)', 'at least max B<sub>i</sub>'],
      [c('pair-wise-coverage', 'PWC'), 'every pair of blocks (from two characteristics) together in some test', 'each pair of blocks from two different characteristics (Σ<sub>i&lt;j</sub> B<sub>i</sub>·B<sub>j</sub>)', 'at least the product of the two largest B<sub>i</sub>'],
      [c('t-wise-coverage', 'TWC'), 'every t-tuple of blocks together in some test', 'each t-tuple of blocks from t different characteristics', 'at least the product of the t largest B<sub>i</sub>'],
      [c('base-choice-coverage', 'BCC'), 'a base test, then vary one characteristic at a time', 'the base test and each one-change variation of it (1 + Σ (B<sub>i</sub> − 1))', '1 + Σ (B<sub>i</sub> − 1)'],
      [c('multiple-base-choice-coverage', 'MBCC'), 'several base tests, each varied one characteristic at a time', 'each base test and each one-change variation of each', 'at most M + Σ M(B<sub>i</sub> − m<sub>i</sub>)'],
    ], 'Q characteristics; characteristic i has B<sub>i</sub> blocks.'),
    p('Notice the two different kinds of requirement. For the blind criteria a requirement is a <i>piece</i> of a test (a block, a pair, a tuple), and one test can meet many of them at once — that is why their test counts are far below their requirement counts. For BCC and MBCC each requirement is a <i>whole test</i>, so the count of requirements is the count of tests.'),
    callout('key', 'Two families', 'ECC, PWC, TWC and ACoC combine blocks "blindly", only caring <i>that</i> certain combinations appear. BCC and MBCC bring in a small but crucial piece of domain knowledge: which block is the most important, "normal" one.'),
    callout('book', 'In the book', `§4.2 poses the question "how should we consider multiple partitions at the same time?" and compares it to ${c('combinatorial-coverage', 'Combinatorial Coverage')} in logic testing: all combinations is impractical beyond two or three partitions. The book illustrates every criterion with the abstract model [A, B] × [1, 2, 3] × [x, y] and with TriTyp's four-block partition (Tables 4.2–4.3).`),
    quiz(
      'An IDM has 5 characteristics with 3 blocks each. How many combinations are there in total?',
      ['15', '125', '243', '3⁵ − 5'],
      2,
      '3 × 3 × 3 × 3 × 3 = 3⁵ = 243. Each characteristic multiplies the count by its number of blocks.',
      [
        "15 adds (5 × 3 = number of blocks); combinations multiply — each characteristic multiplies the count by 3.",
        "125 = 5³ swaps base and exponent: 5 characteristics with 3 choices each give 3⁵.",
        "",
        "Nothing is subtracted: every one of the 3⁵ combinations counts.",
      ],
    ),
    quiz(
      'Base choice coverage on three characteristics with 3, 2 and 4 blocks. How many test requirements are there?',
      ['7', '9', '24', '26'],
      0,
      'The base test plus every one-change variation: 1 + (3 − 1) + (2 − 1) + (4 − 1) = 1 + 2 + 1 + 3 = 7. For BCC each requirement is a whole test.',
      ['', '9 is Σ B<sub>i</sub>, the number of blocks — those are ECC\'s requirements. BCC does not count the base blocks again: each characteristic adds only its non-base blocks.', '24 is ∏ B<sub>i</sub>, every combination — ACoC\'s requirements.', '26 is the number of pairs, Σ<sub>i&lt;j</sub> B<sub>i</sub>·B<sub>j</sub> = 6 + 12 + 8 — PWC\'s requirements.'],
    ),
    exercise(
      'An IDM has three characteristics with 2, 3 and 3 blocks. How many test requirements do ECC, PWC, BCC and ACoC each have?',
      'ECC: one per block, 2 + 3 + 3 = <b>8</b>. PWC: one per pair of blocks from two characteristics, 2·3 + 2·3 + 3·3 = 6 + 6 + 9 = <b>21</b>. BCC: the base test plus variations, 1 + 1 + 2 + 2 = <b>6</b>. ACoC: every combination, 2 · 3 · 3 = <b>18</b>. Note that PWC has more requirements than ACoC has tests here — yet PWC needs only about 9 tests, because each test meets three pairs at once.',
      'Use the "test requirements are…" column of the table.',
    ),
  ],
};

const acoc = {
  id: 'all-combinations-coverage',
  title: 'All Combinations Coverage (ACoC)',
  module: 'isp-combining',
  kind: 'lesson',
  hook: 'Test every combination of blocks. Thorough and simple — and the count is the product of the block counts, which explodes.',
  aliases: ['ACoC', 'All Combinations Coverage', 'all combinations'],
  prereqs: ['isp-combination-explosion'],
  related: ['t-wise-coverage', 'isp-subsumption', 'combinatorial-coverage'],
  bookRef: '§4.2, Criterion 4.23, p. 160',
  takeaways: [
    'ACoC requires every combination of blocks, one from each characteristic: ∏ B<sub>i</sub> tests.',
    'It sits at the top of the ISP subsumption hierarchy — and is usually economically impossible.',
    'With constraints, infeasible combinations are simply dropped.',
  ],
  peek: [
    p('<b>All Combinations Coverage (ACoC)</b>: all combinations of blocks from all characteristics must be used. Number of tests = B<sub>1</sub> × B<sub>2</sub> × … × B<sub>Q</sub>. TriTyp with four blocks per side: 4 × 4 × 4 = 64.'),
  ],
  body: [
    callout('intuition', 'The odometer', 'Picture a car odometer with one wheel per characteristic, each wheel showing that characteristic\'s blocks. ACoC turns the wheels through every position.'),
    def('All Combinations Coverage (ACoC)', `Every combination of blocks — one block from each characteristic — must appear in a test. With Q characteristics and B<sub>i</sub> blocks in characteristic i, that is B<sub>1</sub> × B<sub>2</sub> × … × B<sub>Q</sub> tests, written ∏ B<sub>i</sub> (see ${c('math-notation', 'notation')}).`),
    p('For the abstract model with characteristics P = [A, B], Q = [1, 2, 3] and R = [x, y], ACoC needs 2 × 3 × 2 = 12 tests: (A,1,x), (A,1,y), (A,2,x), … , (B,3,y).'),
    widget('isp-combinator', { preset: 'abc', criterion: 'ACoC', criteria: ['ACoC', 'ECC', 'PWC'], show: { constraints: false } }, 'Open the pair-coverage heatmap: how many times is each pair covered?'),
    predict(
      'In the 12 ACoC tests, how many tests contain the pair (A, x)? And (A, 1)?',
      '(A, x) appears with each of 1, 2, 3 — three tests. (A, 1) appears with x and y — two tests. ACoC covers every pair several times over: that redundancy is what the cheaper criteria remove.',
    ),
    p('For TriTyp, with the four-block partition (&gt; 1, = 1, = 0, &lt; 0) for each side, ACoC requires 4 × 4 × 4 = 64 tests. Add a fourth characteristic with four blocks and it is 256. That is almost always more than necessary and usually more than anyone can afford.'),
    callout('pitfall', 'Infeasible combinations', `When some block combinations cannot occur (see ${c('isp-constraints', 'constraints')}), they are dropped from ACoC's requirements: nothing else can be done about them.`),
    callout('book', 'In the book', 'Criterion 4.23 (ACoC), the 12-test listing for [A, B] × [1, 2, 3] × [x, y], the product formula ∏<sub>i=1..Q</sub> B<sub>i</sub>, and 64 tests for TriTyp.'),
    quiz(
      'Four characteristics have 2, 3, 4 and 5 blocks. How many tests does ACoC require?',
      ['14', '24', '120', '5⁴ = 625'],
      2,
      '2 × 3 × 4 × 5 = 120: the product of the block counts.',
      [
        "14 is the sum of the block counts — the number of blocks (ECC's requirements), not of combinations.",
        "24 = 2 × 3 × 4 leaves out the fourth characteristic; every characteristic multiplies the count.",
        "",
        "(max B<sub>i</sub>)<sup>Q</sup> would be right only if every characteristic had 5 blocks.",
      ],
    ),
  ],
};

const ecc = {
  id: 'each-choice-coverage',
  title: 'Each Choice Coverage (ECC)',
  module: 'isp-combining',
  kind: 'lesson',
  hook: 'Use every block at least once, in any combination. Very cheap — as few tests as the largest block count — and very weak.',
  aliases: ['ECC', 'Each Choice Coverage', 'each choice'],
  prereqs: ['all-combinations-coverage'],
  related: ['pair-wise-coverage', 'base-choice-coverage', 'isp-subsumption'],
  bookRef: '§4.2, Criterion 4.24, pp. 160–161',
  takeaways: [
    'ECC: one value from each block of each characteristic must appear in at least one test.',
    'Minimum size: max B<sub>i</sub>, the largest block count — reachable when there are no constraints.',
    'ECC says nothing about <i>how</i> blocks are combined, so it allows very poor test sets; it is a weak criterion.',
  ],
  peek: [
    p('<b>Each Choice Coverage (ECC)</b>: every block of every characteristic is used in at least one test. Needs at least max B<sub>i</sub> tests. Example: (A,1,x), (B,2,y), (A,3,x) for [A,B] × [1,2,3] × [x,y]. Weak, because it ignores how blocks are combined.'),
  ],
  body: [
    callout('analogy', 'Taste every dish once', 'The critic with 3 starters, 5 mains and 4 desserts can taste every dish in just 5 dinners: the 5 mains force 5 dinners, and the starters and desserts can ride along. Nothing says which starter goes with which main.'),
    def('Each Choice Coverage (ECC)', `Every block of every characteristic is used — through one of its values — in at least one test. A satisfying test set has at least max<sub>i</sub> B<sub>i</sub> tests (the largest block count; see ${c('math-notation', 'notation')}): the largest characteristic needs one test per block.`),
    p('For [A, B] × [1, 2, 3] × [x, y], three tests suffice, e.g. (A,1,x), (B,2,y), (A,3,x). For TriTyp with four blocks per side: at least four tests.'),
    widget('isp-combinator', { preset: 'triangle', criterion: 'ECC', criteria: ['ECC', 'PWC', 'ACoC'], show: { constraints: false } }, 'Look at the four tests ECC produces for the triangle — and at the "also satisfies" row.'),
    p('The tests (2,2,2), (1,1,1), (0,0,0), (−1,−1,−1) satisfy ECC for TriTyp. They are also obviously poor: one equilateral triangle, then three invalid inputs that all fail for the same kind of reason. ECC was happy because every block appeared somewhere.'),
    callout('pitfall', 'Freedom is weakness', 'ECC leaves all the combining decisions to the tester. A thoughtful tester may combine blocks well; the criterion does not force it. The heatmap shows how few pairs ECC covers.'),
    callout('key', 'When ECC is the right choice', `Cheap smoke tests, and a quick first pass over a valid-value model. Since the cost is governed by the <i>largest</i> characteristic, adding blocks to the smaller ones is nearly free (the "balance" strategy). ${c('multiple-idms', 'Invalid-value IDMs')} are <b>not</b> a good fit: ECC may combine several invalid values in one test, where the first masks the rest — use ${c('base-choice-coverage', 'base choice')} with a valid base instead.`),
    callout('book', 'In the book', 'Criterion 4.24 (ECC), the example (A,1,x), (B,2,y), (A,3,x), the bound max<sub>i=1..Q</sub> B<sub>i</sub>, and the TriTyp set {(2,2,2), (1,1,1), (0,0,0), (−1,−1,−1)} — called a relatively "weak" criterion.'),
    quiz(
      'Characteristics have 2, 5 and 3 blocks. What is the minimum size of an ECC test set (no constraints)?',
      ['3', '5', '10', '30'],
      1,
      'max(2, 5, 3) = 5. Each of the five blocks of the largest characteristic needs its own test; the others fit alongside.',
      [
        "3 is the number of characteristics. The 5-block characteristic alone needs 5 different tests.",
        "",
        "10 is the total number of blocks, but blocks of different characteristics can share a test.",
        "30 is every combination (ACoC). ECC needs only as many tests as the largest characteristic has blocks.",
      ],
    ),
    exercise(
      'Give a minimum ECC test set for [A, B, C] × [1, 2] × [w, x, y, z].',
      'Four tests (max = 4), for example (A,1,w), (B,2,x), (C,1,y), (A,2,z). Every letter, digit and last-position symbol appears at least once.',
    ),
    widget('isp-combinator', {
      chars: [{ name: 'P', blocks: ['A', 'B', 'C'] }, { name: 'Q', blocks: ['1', '2'] }, { name: 'R', blocks: ['w', 'x', 'y', 'z'] }],
      mode: 'build', goal: { criterion: 'ECC', max: 4 }, criteria: ['ECC', 'PWC', 'BCC'], editable: false, show: { constraints: false }, heatmap: false,
      challenge: ['Pick one block per characteristic and press "+ add test".', 'Reach the goal: every block used, in at most 4 tests.', 'Then read the badges: how many pairs does your ECC set cover? Open the pair map to see them.'],
    }, 'Build it yourself: check your exercise answer here.'),
  ],
};

const pwc = {
  id: 'pair-wise-coverage',
  title: 'Pair-Wise Coverage (PWC)',
  module: 'isp-combining',
  kind: 'lesson',
  hook: 'Every block of every characteristic meets every block of every other characteristic in some test. Catches two-way interaction faults at a fraction of the cost.',
  aliases: ['PWC', 'Pair-Wise Coverage', 'pairwise testing', 'all-pairs testing', 'covering array'],
  prereqs: ['each-choice-coverage'],
  related: ['t-wise-coverage', 'base-choice-coverage', 'isp-constraints', 'isp-subsumption'],
  bookRef: '§4.2, Criterion 4.25, p. 161; §4.4, pp. 166–167',
  takeaways: [
    'PWC: take any two characteristics; every block of the one must meet every block of the other in at least one test.',
    'One test covers many pairs at once (one per pair of characteristics), so PWC needs far fewer tests than ACoC.',
    'Lower bound: the product of the two largest block counts (the book writes (max B<sub>i</sub>)², which is the same when the two largest are equal).',
    'Finding a minimum pair-wise set is hard; tools use greedy or algebraic constructions (AETG, IPO, covering arrays).',
  ],
  peek: [
    p('<b>Pair-Wise Coverage (PWC)</b>: every pair of blocks from two different characteristics appears together in some test. Needs at least the product of the two largest block counts (16 for TriTyp\'s 4 × 4 × 4). Generated by greedy or combinatorial algorithms; much cheaper than ACoC.'),
  ],
  body: [
    callout('intuition', 'Most bugs need only two ingredients', 'Many real failures are triggered by the interaction of just two settings: the voucher payment fails, but only on Safari; the export crashes, but only for an empty document with a non-default page size. Pair-wise coverage guarantees that every such two-way interaction is tried at least once.'),
    def('Pair-Wise Coverage (PWC)', 'For any two different characteristics, every block of the first must appear together in a test with every block of the second, through values drawn from those blocks. The test requirements are all pairs (block of characteristic i, block of characteristic j) with i ≠ j.'),
    p('For [A, B] × [1, 2, 3] × [x, y] the requirements are 2·3 + 2·2 + 3·2 = <b>16 pairs</b>: (A,1) … (B,3), (A,x) … (B,y) and (1,x) … (3,y). Since a single test such as (A,1,x) covers three pairs at once, far fewer than 16 tests are needed.'),
    predict(
      'What is the smallest possible number of PWC tests for [A, B] × [1, 2, 3] × [x, y]? Why can\'t it be smaller?',
      'Six. The 2 × 3 = 6 pairs between the first two characteristics must each be in a different test, because a test contains only one block of each. And six is enough — build such a set below. In general the product of the two largest block counts is a lower bound.',
    ),
    widget('isp-combinator', {
      preset: 'abc', criterion: 'PWC', criteria: ['ECC', 'PWC', 'BCC', 'ACoC'], show: { constraints: false }, editable: false,
      mode: 'build', goal: { criterion: 'PWC', max: 6 },
      challenge: ['Open the pair coverage map: all 16 cells start red.', 'Add tests one at a time, each turning as many red cells green as possible.', 'Reach PWC in 6 tests. Then switch to "Generate" and compare with the lab\'s greedy set.'],
    }, 'Build it yourself: a pair-wise set for the abstract model, checked live.'),
    code('java', `// P = membership [A standard, B premium], Q = tier [1, 2, 3],
// R = shipping [x standard, y express].
// Spec: premium members at tier 3 ship free; tier 2 and up
// get 200 off; express costs 900, standard 500.
int fee(boolean premium, int tier, boolean express) {
  int base = express ? 900 : 500;
  if (premium && tier == 3) return base;  // bug: should be 0
  if (tier >= 2) return base - 200;
  return base;
}`, { caption: 'A faulty fee function over the abstract model.' }),
    predict(
      '<b>Catch it.</b> Two test sets for <code>fee</code>. Set 1 (ECC): (A,1,x), (B,2,y), (A,3,x). Set 2 (PWC, the lab\'s greedy set): (A,1,x), (B,2,y), (A,3,y), (B,3,x), (A,2,x), (B,1,y). Which set finds the fault?',
      'Only Set 2. Its test (B,3,x) — premium, tier 3, standard shipping — expects 0 and gets 500. The fault needs <i>two</i> ingredients at once, premium <i>and</i> tier 3, and Set 1 never puts B together with 3: it uses B once (with 2) and 3 once (with A). Each Choice is satisfied the moment every block appears somewhere; Pair-Wise forces the pair (B, 3) into some test. (Base choice with base (A, 1, x) would miss it too: it never combines two non-base blocks.)',
    ),
    callout('book', 'In the book', 'Criterion 4.25 (PWC). The book lists the 16 pairs for the abstract example and combines them into 8 tests; it states a bound of (max<sub>i</sub> B<sub>i</sub>)² tests, giving 16 for TriTyp. Careful: when the two largest characteristics differ in size, the true lower bound is their product (here 3 × 2 = 6, and 6 tests suffice), so read (max B<sub>i</sub>)² as exact only when the two largest are equal, as in TriTyp.'),
    hd('Where pair-wise shines'),
    widget('isp-combinator', { preset: 'web', criterion: 'PWC', editable: false, show: { constraints: true } }, 'Five characteristics, one constraint (Safari only on macOS). Compare PWC with ACoC.'),
    p('Here PWC needs about 18 tests where ACoC needs 270 feasible ones, and every pair of settings — every OS with every payment method, every browser with every cart state — is still exercised.'),
    callout('key', 'How the tests are generated', 'The lab uses a <b>greedy</b> algorithm in the style of AETG: each new test is built to cover as many still-uncovered pairs as possible. It always reaches full pair coverage but not necessarily with the fewest tests (finding the true minimum is a hard combinatorial problem). Published alternatives include in-parameter-order (IPO) generation, orthogonal arrays and covering arrays, and search techniques such as simulated annealing, genetic algorithms and ant colony optimisation.'),
    callout('pitfall', 'Blind combining', 'PWC does not care <i>which</i> pairs are meaningful. It will happily put two invalid values into the same test, where one masks the other, and it treats "normal" and "weird" blocks alike.'),
    callout('aside', 'Covering arrays vs orthogonal arrays', 'An orthogonal array is <i>balanced</i>: every pair appears the same number of times. Pair-wise testing only needs each pair at least once — a covering array — which is usually smaller and exists for every problem size.'),
    callout('aside', 'In practice today', 'Nobody builds large pair-wise sets by hand. Generators such as Microsoft\'s PICT and NIST\'s ACTS read a model file — characteristics, blocks and constraints, i.e. your IDM — and print a pair-wise (or t-wise) test set, much like this lab. Teams then feed the rows into a parameterized test, one row per test. Pair-wise testing is common for configuration matrices: browsers × operating systems × settings.'),
    quiz(
      'Three characteristics have 2, 2 and 3 blocks. How many pairs must PWC cover?',
      ['7', '12', '16', '12 × 2'],
      2,
      '2·2 + 2·3 + 2·3 = 4 + 6 + 6 = 16 pairs. (At least 2 × 3 = 6 tests are needed to cover them.)',
      [
        "7 is the number of blocks. A pair takes one block from each of two different characteristics.",
        "12 is the number of whole combinations (2 × 2 × 3), not of pairs.",
        "",
        "There is no such formula: count pairs per pair of characteristics — 2·2 + 2·3 + 2·3.",
      ],
    ),
    exercise(
      'Four boolean characteristics (T/F each). The lab\'s greedy generator finds 6 pair-wise tests. Can you find 5? Can 4 ever work?',
      'Five work, e.g. FFFF, FTTT, TFTT, TTFT, TTTF: the first row gives (F,F) for every pair of positions; among the other four rows, each has a single F in a different position, giving (F,T), (T,F) and (T,T) for every pair. Four is impossible for four booleans — the lower bound 2 × 2 = 4 is not always reachable (it is for three booleans). Lower bounds are not promises.',
      'Start with an all-F row. Then each further row can contain exactly one F.',
    ),
  ],
};

const twc = {
  id: 't-wise-coverage',
  title: 'T-Wise Coverage (TWC)',
  module: 'isp-combining',
  kind: 'lesson',
  hook: 'Generalise pairs to t-tuples: every combination of blocks across any t characteristics. t = 1 is Each Choice, t = Q is All Combinations.',
  aliases: ['TWC', 'T-Wise Coverage', 't-way testing', 'n-wise testing'],
  prereqs: ['pair-wise-coverage'],
  related: ['all-combinations-coverage', 'isp-subsumption'],
  bookRef: '§4.2, Criterion 4.26, p. 161; §4.4, p. 167',
  takeaways: [
    'TWC: for each group of t characteristics, a value from each of their blocks must be combined in a test.',
    'It is a dial: t = 1 gives ECC, t = 2 gives PWC, t = Q gives ACoC.',
    'Cost grows fast with t (at least the product of the t largest block counts); the book reports that going beyond pairs rarely pays off.',
  ],
  peek: [
    p('<b>T-Wise Coverage (TWC)</b>: every combination of blocks across every group of t characteristics appears in some test. t = 2 is PWC; t = Q (the number of characteristics) is ACoC. At least the product of the t largest block counts; rarely worth going beyond t = 2.'),
  ],
  body: [
    callout('intuition', 'A dial between cheap and complete', 'Turn t up and you demand that ever larger groups of blocks meet: single blocks (t = 1), pairs (t = 2), triples (t = 3), … until t equals the number of characteristics and you are back at all combinations.'),
    def('T-Wise Coverage (TWC)', 'For each group of t characteristics, a value from each of their blocks must be combined in a test. If t equals the number of characteristics Q, TWC is the same as ACoC. A satisfying test set has at least as many tests as the product of the t largest block counts.'),
    widget('isp-combinator', { preset: 'web', criterion: 'TWC', t: 3, criteria: ['ECC', 'PWC', 'TWC', 'ACoC'], editable: false, show: { constraints: false }, heatmap: false }, 'Change t and watch the count climb.'),
    table(['t', 'Requirements (t-tuples)', 'Greedy test count'], [
      ['1 (= ECC)', '16', '4'],
      ['2 (= PWC)', '102', '18'],
      ['3', '324', '≈ 50'],
      ['4', '513', '≈ 127'],
      ['5 (= ACoC)', '324 combinations', '270 (feasible ones)'],
    ], 'The web-shop model (blocks 3, 4, 3, 3, 3; one constraint). Requirement counts ignore the constraint; test counts respect it.'),
    callout('aside', 'Variable strength', 'You can mix strengths: require 3-wise coverage among a few characteristics you suspect interact strongly, and only pair-wise for the rest. This "variable strength" idea is mentioned in the book\'s bibliographic notes.'),
    exercise(
      'Four characteristics have 2, 2, 2 and 3 blocks. For t = 3, how many 3-tuples must TWC cover, and what is the lower bound on the number of tests?',
      'Choose 3 of the 4 characteristics in every way and multiply their block counts: (2,2,2) gives 8, and the three choices that include the 3-block characteristic give 2·2·3 = 12 each. Total 8 + 12 + 12 + 12 = <b>44</b> triples. Lower bound: the product of the three largest block counts, 3 · 2 · 2 = <b>12</b> tests — and the lab\'s greedy generator does reach 12 for this model, so here the bound is exact.',
      'A t-tuple takes one block from each of t different characteristics. List the groups of three characteristics first.',
    ),
    callout('book', 'In the book', 'Criterion 4.26 (TWC). The book states a size of at least (max B<sub>i</sub>)<sup>t</sup> (again exact when the t largest characteristics are equally big; in general the product of the t largest is the bound), notes that t = Q equals ACoC, and that experience suggests going beyond pair-wise does not help much.'),
    quiz(
      'TWC with t equal to the number of characteristics is the same as…',
      ['ECC', 'PWC', 'BCC', 'ACoC'],
      3,
      'If every group of Q characteristics — i.e. all of them — must take every combination, that is all combinations.',
      [
        "ECC is t = 1: single blocks, not whole combinations.",
        "PWC is t = 2: pairs only.",
        "BCC is on the other branch of the hierarchy; t-wise never uses base choices.",
        "",
      ],
    ),
  ],
};

const bcc = {
  id: 'base-choice-coverage',
  title: 'Base Choice Coverage (BCC)',
  module: 'isp-combining',
  kind: 'lesson',
  hook: 'Pick the most important block of each characteristic, build one "base" test from them, then vary one characteristic at a time.',
  aliases: ['BCC', 'Base Choice Coverage', 'base choice', 'base choice test', 'default testing'],
  prereqs: ['each-choice-coverage'],
  related: ['multiple-base-choice-coverage', 'pair-wise-coverage', 'isp-constraints', 'multiple-idms'],
  bookRef: '§4.2, Criterion 4.27, p. 162; §4.4, p. 166',
  takeaways: [
    'BCC: choose a base block per characteristic; the base test uses all of them; every other test changes exactly one characteristic to a non-base block.',
    'Size: 1 + Σ (B<sub>i</sub> − 1). TriTyp: 1 + 3 + 3 + 3 = 10.',
    'The base choice is a design decision (simplest, smallest, first, or most likely); document why you chose it.',
    'Each test differs from a known "normal" test in one place, which makes failures easy to diagnose and avoids masking — but pairs of non-base blocks are never tried.',
  ],
  peek: [
    p('<b>Base Choice Coverage (BCC)</b>: pick a base block for each characteristic; the base test combines them; then, for each characteristic, replace its base block by each non-base block while keeping the others at base. 1 + Σ(B<sub>i</sub> − 1) tests. TriTyp with base "&gt; 1": (2,2,2) plus 9 variations.'),
  ],
  body: [
    callout('analogy', 'A controlled experiment', 'A scientist keeps every condition at its normal setting and changes one variable at a time; a mechanic swaps one part at a time. If something changes, you know exactly what caused it. Base choice testing applies the same discipline to inputs.'),
    def('Base Choice Coverage (BCC)', `Pick one <b>base choice</b> block per characteristic — usually the most important or most typical one. The <b>base test</b> uses the base choice everywhere. Every further test starts from the base test and swaps exactly one characteristic to one of its non-base blocks, until each non-base block has been used once. Size: 1 + Σ<sub>i</sub> (B<sub>i</sub> − 1), where Σ adds up over the characteristics (see ${c('math-notation', 'notation')}).`),
    p('For [A, B] × [1, 2, 3] × [x, y] with base choices A, 1 and x: the base test is (A,1,x), and the variations are (B,1,x), (A,2,x), (A,3,x), (A,1,y) — 1 + 1 + 2 + 1 = 5 tests.'),
    widget('isp-combinator', {
      preset: 'triangle', criterion: 'BCC', criteria: ['BCC', 'PWC', 'ECC'], show: { constraints: false }, editable: false,
      mode: 'build', goal: { criterion: 'BCC', max: 10, text: 'Write the TriTyp base choice tests yourself, with base choice "> 1" (value 2) for every side.' },
      challenge: ['Add the base test first: "> 1" for all three sides.', 'Add the variations: change one side at a time to each of its other blocks.', 'When the goal turns green, switch to "Generate" and compare; then try other base choices there.'],
    }, 'Build it yourself, then compare with the generated base choice set. ★ marks the base choices; click a block to change one.'),
    p('For TriTyp, the most likely block is "&gt; 1", so the base test is (2, 2, 2) and the variations are (2,2,1), (2,2,0), (2,2,−1), (2,1,2), (2,0,2), (2,−1,2), (1,2,2), (0,2,2), (−1,2,2): 1 + 3 + 3 + 3 = 10 tests.'),
    predict(
      'In the lab\'s "Generate" view (criterion BCC), make "= 0" the base choice for every side. What happens to the tests, and why is that a bad idea?',
      'The base test becomes (0,0,0), and every variation still has two zero sides — every single test is an invalid triangle, rejected by the very first check. The "normal" behaviour is never tested. Base choices should normally be valid, typical blocks.',
    ),
    callout('key', 'Why base choice works well', '• Each test differs from the base test in exactly one characteristic, so when it fails you know which block is to blame.<br>• If the base choices are valid, each test contains at most one unusual or invalid value, so one error cannot mask another.<br>• It uses domain knowledge that blind strategies ignore.'),
    p('How to choose the base: the simplest, the smallest, the first in some ordering, or — very often — the most likely from the user\'s point of view. The choice can greatly change the tests, so write down the reasoning so that later testing can revisit it.'),
    compare([
      { title: 'BCC', html: 'Domain knowledge (the base). TriTyp: 10 tests. Never combines two non-base blocks, e.g. two sides of length 1.' },
      { title: 'PWC', html: 'Blind. TriTyp: at least 16 tests. Combines every pair, but has no notion of a normal test, and may mix invalid values.' },
    ]),
    p(`Neither criterion subsumes the other — see the "also satisfies" badges in the lab and the ${c('isp-subsumption', 'subsumption diagram')}.`),
    callout('aside', 'Relatives', 'The AETG tool has a variant called "default testing" (vary one characteristic, others at a default). Another published variant sets all characteristics but one to a default and the remaining one to its maximum or minimum; that variant does not necessarily satisfy each choice coverage.'),
    callout('book', 'In the book', 'Criterion 4.27 (BCC), the example with base A, 1, x, the formula 1 + Σ<sub>i=1..Q</sub>(B<sub>i</sub> − 1), the TriTyp base test (2,2,2) and its 9 variations; advice on choosing base choices and the warning that combining more than one invalid value is usually not useful.'),
    quiz(
      'Characteristics have 2, 3, 4 and 2 blocks. How many tests does BCC require?',
      ['8', '9', '11', '48'],
      0,
      '1 + (2−1) + (3−1) + (4−1) + (2−1) = 1 + 1 + 2 + 3 + 1 = 8.',
      [
        "",
        "One too many: the base test is counted once, and each characteristic adds only its non-base blocks.",
        "11 is Σ B<sub>i</sub>, the number of blocks — it counts every base block as an extra test.",
        "48 is every combination (ACoC).",
      ],
    ),
    exercise(
      'OS = [Windows, macOS, Linux], Browser = [Chrome, Firefox, Safari], Device = [phone, desktop]; base (Windows, Chrome, desktop). List the BCC tests. Do you notice a problem?',
      'Base (Windows, Chrome, desktop); vary OS: (macOS, Chrome, desktop), (Linux, Chrome, desktop); vary Browser: (Windows, Firefox, desktop), (Windows, Safari, desktop); vary Device: (Windows, Chrome, phone). Six tests = 1 + 2 + 2 + 1. Problem: Safari does not run on Windows, so one variation is infeasible. The fix (see <a data-c="isp-constraints">constraints</a>) is to change the offending base choice for that test: (macOS, Safari, desktop).',
    ),
  ],
};

const mbcc = {
  id: 'multiple-base-choice-coverage',
  title: 'Multiple Base Choice Coverage (MBCC)',
  module: 'isp-combining',
  kind: 'lesson',
  hook: 'When one "normal" value is not enough, allow several base choices per characteristic: several base tests, each varied one characteristic at a time.',
  aliases: ['MBCC', 'Multiple Base Choice Coverage', 'multiple base choices', 'MBC'],
  prereqs: ['base-choice-coverage'],
  related: ['isp-subsumption', 'pair-wise-coverage'],
  bookRef: '§4.2, Criterion 4.28, pp. 162–163',
  takeaways: [
    'MBCC: one or more base choices per characteristic; base tests use each base choice at least once; each base test is varied through every non-base block.',
    'Size: at most M + Σ M (B<sub>i</sub> − m<sub>i</sub>) for M base tests and m<sub>i</sub> base choices in characteristic i.',
    'Variations of different base tests can coincide, so duplicates are removed and the formula is an upper bound (TriTyp: 18 by formula, 16 distinct).',
  ],
  peek: [
    p('<b>Multiple Base Choice Coverage (MBCC)</b>: allow m<sub>i</sub> ≥ 1 base choices per characteristic, form M base tests that use every base choice, and vary each base test one characteristic at a time through the non-base blocks. At most M + Σ M(B<sub>i</sub> − m<sub>i</sub>) tests, after removing duplicates.'),
  ],
  body: [
    callout('intuition', 'Two kinds of normal', 'A shop may have two equally typical customers: the phone user paying by card and the desktop user paying by invoice. Forcing one of them to be "the" base would make the other look exotic. MBCC lets both be normal.'),
    def('Multiple Base Choice Coverage (MBCC)', `Give each characteristic one or more base choice blocks, and form base tests so that every base choice turns up in at least one of them. Then treat each base test as BCC does: swap one characteristic at a time to each of its non-base blocks. With m<sub>i</sub> base choices in characteristic i and M base tests, that is at most M + Σ<sub>i</sub> M · (B<sub>i</sub> − m<sub>i</sub>) tests (Σ adds up over the characteristics — see ${c('math-notation', 'notation')}).`),
    steps([
      { title: 'Choose base choices', html: 'TriTyp, four blocks per side. Side 1 gets two base choices, "&gt; 1" and "= 1"; Sides 2 and 3 keep one ("&gt; 1"). So m<sub>1</sub> = 2, m<sub>2</sub> = m<sub>3</sub> = 1.' },
      { title: 'Form the base tests', html: 'Every base choice must appear in some base test: (2, 2, 2) and (1, 2, 2). M = 2.' },
      { title: 'Apply the formula', html: '2 + 2·(4 − 2) + 2·(4 − 1) + 2·(4 − 1) = 2 + 4 + 6 + 6 = <b>18</b>.' },
      { title: 'Vary each base test', html: 'From (2,2,2): (0,2,2), (−1,2,2), (2,1,2), (2,0,2), (2,−1,2), (2,2,1), (2,2,0), (2,2,−1). From (1,2,2): (0,2,2), (−1,2,2), (1,1,2), (1,0,2), (1,−1,2), (1,2,1), (1,2,0), (1,2,−1).' },
      { title: 'Remove duplicates', html: '(0,2,2) and (−1,2,2) were produced twice. 18 − 2 = <b>16</b> distinct tests. The formula is an upper bound.' },
    ], 'MBCC on TriTyp, step by step'),
    widget('isp-combinator', { preset: 'triangle-mbcc', presets: ['triangle-mbcc', 'abc'], criterion: 'MBCC', criteria: ['BCC', 'MBCC', 'PWC'], show: { constraints: false } }, 'Under MBCC, click blocks to add or remove base choices; watch the formula and the duplicate count.'),
    callout('pitfall', 'Formula ≠ count', 'Because variations of different base tests can coincide, the MBCC formula only gives an upper bound. Always eliminate duplicate tests.'),
    callout('aside', 'How the lab forms base tests', 'The lab builds M = max m<sub>i</sub> base tests and lets base test k use the k-th base choice of each characteristic (cycling through characteristics with fewer base choices). That satisfies "each base choice at least once" with the fewest base tests; the book leaves the exact pairing to the tester.'),
    callout('book', 'In the book', 'Criterion 4.28 (MBCC, labelled MBC in Figure 4.2), the formula M + Σ<sub>i=1..Q</sub> (M · (B<sub>i</sub> − m<sub>i</sub>)), the TriTyp example with two base choices for Side 1 (18 by formula, duplicates (0,2,2) and (−1,2,2)).'),
    quiz(
      'M = 2 base tests; characteristic 1 has 3 blocks with 2 base choices, characteristic 2 has 4 blocks with 1 base choice. What does the MBCC formula give?',
      ['8', '10', '12', '14'],
      1,
      '2 + 2·(3 − 2) + 2·(4 − 1) = 2 + 2 + 6 = 10 (an upper bound; duplicates may reduce it).',
      [
        "8 forgets the M = 2 base tests themselves: the formula starts with M.",
        "",
        "12 treats characteristic 1 as having one base choice; with two, only 3 − 2 = 1 of its blocks is non-base.",
        "14 uses B<sub>1</sub> = 3 instead of B<sub>1</sub> − m<sub>1</sub> = 1 for characteristic 1: base choices are never varied into.",
      ],
    ),
    exercise(
      'Use the abstract model [A, B] × [1, 2, 3] × [x, y] with base choices A for P, <b>both</b> 1 and 2 for Q, and x for R. Form the base tests, list all MBCC tests, and compare the count with the formula.',
      'M = 2 base tests: (A,1,x) and (A,2,x). Variations of (A,1,x): (B,1,x), (A,3,x), (A,1,y). Variations of (A,2,x): (B,2,x), (A,3,x), (A,2,y). Formula: 2 + 2·(2 − 1) + 2·(3 − 2) + 2·(2 − 1) = 8. But (A,3,x) appears twice, so there are <b>7 distinct tests</b>. You can check this in the lab above: load the abstract example, choose MBCC and click "2" to make it a second base choice.',
      'Q has two base choices, so only "3" is non-base for Q.',
    ),
  ],
};

const constraints = {
  id: 'isp-constraints',
  title: 'Constraints Among Partitions',
  module: 'isp-combining',
  kind: 'lesson',
  hook: 'Some block combinations cannot happen (a side of length −1 in a scalene triangle). Record them; then drop infeasible requirements or repair the base test.',
  aliases: ['constraints among partitions', 'ISP constraints', 'infeasible combinations'],
  prereqs: ['pair-wise-coverage', 'base-choice-coverage', 'infeasible-test-requirements'],
  related: ['isp-triangle-example', 'all-combinations-coverage', 'multiple-idms'],
  bookRef: '§4.3, pp. 165–166 (Table 4.7)',
  takeaways: [
    'A constraint relates blocks of different characteristics: "can never be combined with" or "must be combined with".',
    'Constraints must be documented in the IDM — e.g. as a list of invalid pairs, or as inequalities or logical conditions.',
    'ACoC, PWC, TWC: infeasible requirements are simply dropped. BCC/MBCC: change the conflicting base choice so that the variation becomes feasible.',
  ],
  peek: [
    p('<b>Constraints</b> say which blocks cannot (or must) be combined, e.g. "Side 1 &lt; 0" can only go with "invalid". For ACoC/PWC/TWC, infeasible combinations or pairs are dropped from the requirements; for BCC/MBCC, the conflicting base choice is changed so the variation is feasible.'),
  ],
  body: [
    callout('intuition', 'Impossible orders', 'You cannot order a Safari browser on a Windows laptop, and a list with a single element cannot contain x "more than once". Some combinations of blocks simply do not exist. A test generator that ignores this produces tests nobody can run.'),
    p('Constraints come in two kinds:'),
    list([
      '<b>Cannot combine</b>: block a of one characteristic is never used with block b of another ("Side 1 &lt; 0" with "scalene").',
      '<b>Must combine</b>: whenever block a is used, another characteristic must take block b ("Side 1 = 0" requires "invalid").',
    ]),
    hd('Example: searching a list'),
    table(['Characteristic', 'b1', 'b2', 'b3', 'b4', 'b5'], [
      ['A: list shape', 'empty', 'one element', 'several, unsorted', 'several, sorted, not all equal', 'several, all equal'],
      ['B: occurrences of x', '0', 'exactly 1', 'more than 1', '—', '—'],
    ], 'Infeasible pairs: (empty, exactly 1), (empty, more than 1), (one element, more than 1) and (several all equal, exactly 1).'),
    widget('isp-combinator', { preset: 'search', criterion: 'PWC', criteria: ['ACoC', 'PWC', 'ECC', 'BCC'] }, 'The × cells in the heatmap are infeasible pairs — they are not required.'),
    p('An empty list contains x zero times — "empty requires 0", a must-combine constraint. A list with one element cannot contain x twice; a list whose elements are all equal contains x either zero times or more than once. 5 × 3 = 15 combinations exist on paper, 11 are feasible — and, because this IDM has only two characteristics, PWC and ACoC coincide here. (Without the "empty" block, list shape would not be a complete partition: the empty list would belong to no block.)'),
    hd('How each criterion handles constraints'),
    compare([
      { title: 'ACoC, PWC, TWC', html: 'Drop the infeasible combinations, pairs or t-tuples from the requirements. If PWC requires a pair that cannot exist, no amount of cleverness makes it feasible — it is an <a data-c="infeasible-test-requirements">infeasible test requirement</a>.' },
      { title: 'BCC, MBCC', html: 'A variation may clash with a base choice of <i>another</i> characteristic. Then change that base choice for this test so the variation becomes feasible: varying "Side 1" to "&lt; 0" forces "Geometric class" from scalene to invalid.' },
    ]),
    widget('isp-combinator', { preset: 'triangle-geo', criterion: 'BCC', criteria: ['BCC', 'PWC', 'ACoC'] }, 'Repaired cells are highlighted: the base choice "scalene" had to give way to "invalid".'),
    callout('key', 'Recording constraints', 'In the simplest form a constraint list is a set of invalid pairs; in general you may need inequalities or logical expressions over blocks. The lab supports "never with" (one forbidden pair) and "requires" (which forbids every other block of the second characteristic).'),
    hd('A messier example: sorting'),
    p('Think of a sort routine that returns the sorted array plus its maximum and minimum. Plausible characteristics: <b>length</b> {0, 1, 2–100, 101 or more}, <b>type of elements</b> {int, char, string, other}, <b>max value</b> and <b>min value</b> (blocks such as 0, 1, &gt; 1 for ints or particular characters for chars), and the <b>position</b> of max and of min {first, somewhere in the middle, last}. Many combinations are meaningless: with length 0 nothing else matters at all; certain max/min blocks only exist for ints, others only for chars; with length 1 the max and min are in the same position.'),
    callout('pitfall', 'Constraints are the price of good characteristics', `Splitting a messy characteristic into clean boolean ones (as in the ${c('isp-triangle-example', 'triangle example')}) moves knowledge into constraints. That is a good trade — but identifying and satisfying constraints when choosing values is genuinely hard work.`),
    callout('book', 'In the book', '§4.3: constraints must be documented in the IDM; the two kinds ("cannot be combined", "must be combined"); Table 4.7 (a version of findElement with invalid pairs (A1, B3) and (A4, B2); our rebuild adds an "empty" block so that list shape is complete); dropping infeasible pairs for ACoC/PWC/TWC versus changing the base case for BCC ("less than zero" vs "scalene" → "invalid"); the sorting example. The bibliographic notes mention Grindal\'s comparison of constraint-handling methods.'),
    quiz(
      'PWC requires the pair (one element, more than one occurrence), which is impossible. What should you do?',
      ['Change the list shape for that test', 'Drop the pair from the requirements', 'Switch to ACoC', 'Report the IDM as invalid'],
      1,
      'For ACoC, PWC and TWC the only reasonable option is to drop the infeasible requirement. Repairing a test is the base-choice strategy, where the requirement is a whole test that can be adjusted.',
      [
        "Changing a test to dodge a constraint is the base-choice repair. For PWC the requirement is the pair itself, and no test can contain it.",
        "",
        "ACoC drops the same impossible combination — switching criteria cannot make an impossible pair possible.",
        "An IDM with constraints is normal, not broken: constraints are part of the model.",
      ],
    ),
    exercise(
      'Payment = [card, voucher, invoice], Customer = [guest, registered], and "invoice requires registered". How many of the pair requirements between these two characteristics are infeasible?',
      'One: (invoice, guest). "Requires" forbids invoice with every other Customer block, and there is just one other block. So 6 − 1 = 5 pairs remain to be covered.',
    ),
  ],
};

const ispSubsumption = {
  id: 'isp-subsumption',
  title: 'How the ISP Criteria Relate (Subsumption)',
  module: 'isp-combining',
  kind: 'lesson',
  hook: 'ACoC on top; TWC → PWC → ECC on one branch, MBCC → BCC → ECC on the other. Pair-wise and base choice do not compare.',
  aliases: ['ISP subsumption', 'subsumption among ISP criteria'],
  prereqs: ['subsumption', 't-wise-coverage', 'multiple-base-choice-coverage'],
  related: ['all-combinations-coverage', 'each-choice-coverage', 'graph-subsumption', 'logic-subsumption'],
  bookRef: '§4.2, Figure 4.2, p. 163',
  takeaways: [
    'ACoC subsumes TWC and MBCC; TWC subsumes PWC; MBCC subsumes BCC; PWC and BCC both subsume ECC.',
    'The two branches are incomparable: a pair-wise set need not contain the base-choice tests, and a base-choice set need not cover all pairs.',
    'Subsumption compares requirements over the same IDM (and the same base choices); it says nothing about cost-effectiveness.',
  ],
  peek: [
    p('ISP subsumption (book Figure 4.2): <b>ACoC → TWC → PWC → ECC</b> and <b>ACoC → MBCC → BCC → ECC</b>. PWC/TWC and BCC/MBCC are incomparable.'),
    raw(`<svg viewBox="0 0 300 200" role="img" aria-label="ACoC subsumes TWC and MBCC; TWC subsumes PWC; MBCC subsumes BCC; PWC and BCC subsume ECC" style="max-width:300px;width:100%;color:currentColor;font-family:var(--font-mono)">
  <g style="stroke:currentColor" stroke-width="1.5"><line x1="150" y1="28" x2="80" y2="62"/><line x1="150" y1="28" x2="220" y2="62"/><line x1="70" y1="82" x2="70" y2="118"/><line x1="230" y1="82" x2="230" y2="118"/><line x1="80" y1="138" x2="145" y2="172"/><line x1="220" y1="138" x2="155" y2="172"/></g>
  <g style="fill:currentColor" font-size="14" text-anchor="middle"><text x="150" y="22">ACoC</text><text x="70" y="78">TWC</text><text x="230" y="78">MBCC</text><text x="70" y="134">PWC</text><text x="230" y="134">BCC</text><text x="150" y="190">ECC</text></g>
</svg>`),
  ],
  body: [
    p(`Recall ${c('subsumption', 'subsumption')}: criterion C1 subsumes C2 if every test set that satisfies C1 also satisfies C2. For ISP this gives two chains that meet at the top and the bottom.`),
    raw(`<svg viewBox="0 0 420 270" role="img" aria-label="Subsumption among ISP criteria: ACoC at the top subsumes TWC and MBCC; TWC subsumes PWC; MBCC subsumes BCC; PWC and BCC subsume ECC at the bottom" style="max-width:440px;width:100%;color:currentColor;font-family:var(--font-sans)">
  <defs><marker id="isp-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" style="fill:currentColor"/></marker></defs>
  <g style="fill:var(--surface-2);stroke:currentColor" stroke-width="1.5">
    <rect x="135" y="10" width="150" height="40" rx="8"/><rect x="20" y="85" width="150" height="40" rx="8"/><rect x="250" y="85" width="150" height="40" rx="8"/>
    <rect x="20" y="160" width="150" height="40" rx="8"/><rect x="250" y="160" width="150" height="40" rx="8"/><rect x="135" y="220" width="150" height="40" rx="8"/>
  </g>
  <g style="stroke:currentColor" stroke-width="1.5" marker-end="url(#isp-arrow)">
    <line x1="180" y1="50" x2="110" y2="84"/><line x1="240" y1="50" x2="310" y2="84"/><line x1="95" y1="125" x2="95" y2="159"/><line x1="325" y1="125" x2="325" y2="159"/>
    <line x1="110" y1="200" x2="175" y2="219"/><line x1="310" y1="200" x2="245" y2="219"/>
  </g>
  <g style="fill:currentColor" font-size="13" text-anchor="middle">
    <text x="210" y="35">All Combinations (ACoC)</text><text x="95" y="110">T-Wise (TWC)</text><text x="325" y="110">Multiple Base (MBCC)</text>
    <text x="95" y="185">Pair-Wise (PWC)</text><text x="325" y="185">Base Choice (BCC)</text><text x="210" y="245">Each Choice (ECC)</text>
  </g>
</svg>`),
    p('An arrow from C1 to C2 means "C1 subsumes C2". Why each arrow holds:'),
    list([
      '<b>ACoC → TWC</b>: all combinations contain every t-tuple. <b>ACoC → MBCC</b>: every base test and every variation is one of the combinations.',
      '<b>TWC → PWC</b> (for t ≥ 2): every pair is part of some t-tuple that must be covered.',
      '<b>MBCC → BCC</b>: if one of the base tests uses all the BCC base choices, that base test and its variations are exactly the BCC tests.',
      '<b>PWC → ECC</b>: each block appears in some pair, hence in some test. <b>BCC → ECC</b>: each block is either in the base test or is used in a variation.',
    ]),
    widget('isp-combinator', { preset: 'triangle', criterion: 'PWC', show: { constraints: false }, heatmap: false }, 'Switch criteria and read the "also satisfies" badges — a live subsumption check.'),
    table(['Criterion', 'TriTyp tests (4 × 4 × 4)', 'Satisfies…'], [
      ['ACoC', '64', 'everything'],
      ['TWC, t = 3', '64 (= ACoC here, since Q = 3)', 'everything'],
      ['PWC', '≥ 16 (the lab finds 16)', 'ECC — but not BCC'],
      ['MBCC (2 base choices for Side 1)', '≤ 18 (16 distinct)', 'BCC, ECC — but not PWC'],
      ['BCC', '10', 'ECC — covers only 21 of the 48 pairs'],
      ['ECC', '4', 'only itself — covers 12 of the 48 pairs'],
    ]),
    callout('key', 'Incomparable is not "equally good"', 'PWC and BCC test different things: PWC guarantees interactions between any two characteristics; BCC guarantees a meaningful "normal" test and single, diagnosable deviations from it. Strong test plans often use both, or MBCC plus pair-wise on the valid-value IDM.'),
    hd('Incomparable in action: two planted faults'),
    predict(
      '<b>Catch it.</b> The web-shop checkout (OS × browser × device × payment × cart) has a fault: paying by <i>voucher</i> fails, but only in <i>Safari</i>. Set 1 is the lab\'s ECC set (4 tests); Set 2 is its PWC set (18 tests). Which set finds the fault? And would the 12 BCC tests around the base (Windows, Chrome, desktop, card, 1 item) find it?',
      'Only Set 2: its test 17, (macOS, Safari, tablet, voucher, many items), fails. The ECC set uses Safari once (with card) and voucher once (with Firefox): every block appears, but the two never meet. BCC misses it as well: Safari appears only in the variation (macOS, Safari, desktop, card, 1 item) and voucher only in (Windows, Chrome, desktop, voucher, 1 item), because base choice never combines two non-base blocks. Pair-wise is the only one of the three that <i>guarantees</i> every two-block interaction is tried.',
    ),
    widget('isp-combinator', { preset: 'web', criterion: 'PWC', criteria: ['ECC', 'BCC', 'PWC'], editable: false, heatmap: false, show: { constraints: false }, fault: { when: [[1, 2], [3, 1]], label: 'checkout fails only when Browser = Safari and Payment = voucher.' } }, 'Switch between ECC, BCC and PWC: the "result" column marks the failing tests.'),
    p('Now the flip side. Suppose the fault sits on the most ordinary path: card payment fails on desktop Chrome — an interaction of <i>three</i> normal choices. BCC\'s base test fails at once (5 of its 12 tests fail). None of the 18 PWC tests puts Chrome, desktop and card together: pair-wise guarantees pairs, not triples. Each branch of the hierarchy catches a fault that the other misses — that is what "incomparable" means in practice.'),
    widget('isp-combinator', { preset: 'web', criterion: 'BCC', criteria: ['ECC', 'BCC', 'PWC'], editable: false, heatmap: false, show: { constraints: false }, fault: { when: [[1, 0], [2, 2], [3, 0]], label: 'card payment fails only on desktop Chrome (Browser = Chrome, Device = desktop, Payment = card).' } }, 'The same model with a three-way fault around the base test.'),
    callout('pitfall', 'Read subsumption carefully', 'The relations compare criteria on the <i>same</i> IDM — and, for MBCC versus BCC, with the BCC base choices among the MBCC ones. A higher criterion is not automatically better value: ACoC subsumes everything and is usually unaffordable.'),
    callout('book', 'In the book', 'Figure 4.2 shows ACoC at the top, TWC and MBCC (labelled "MBC") below it, PWC (labelled "PW") under TWC, BCC under MBCC, and ECC at the bottom. Compare with the hierarchies for graph and logic criteria in Chapters 2 and 3.'),
    quiz(
      'Which pairs of criteria are <b>incomparable</b> (neither subsumes the other)?',
      ['PWC and BCC', 'TWC and MBCC', 'ECC and BCC', 'ACoC and PWC'],
      [0, 1],
      'PWC/TWC are on one branch and BCC/MBCC on the other, so criteria from different branches do not subsume each other. BCC subsumes ECC, and ACoC subsumes PWC.',
      [
        "Missed this? PWC and BCC sit on different branches of Figure 4.2: neither set of requirements contains the other.",
        "Missed this? TWC and MBCC are on different branches too; only ACoC sits above both.",
        "BCC subsumes ECC: every block is either in the base test or in some variation.",
        "ACoC subsumes PWC: all combinations contain every pair.",
      ],
    ),
    quiz(
      'A test set satisfies BCC. Which of these must it also satisfy?',
      ['ECC', 'PWC', 'MBCC', 'ACoC'],
      0,
      'Only ECC is below BCC in the hierarchy.',
      [
        "",
        "A BCC set never combines two non-base blocks, so most pairs are missing (TriTyp: 21 of 48).",
        "MBCC is stronger than BCC: it adds base tests and their variations.",
        "ACoC is at the top; BCC is far below it (TriTyp: 10 tests versus 64).",
      ],
    ),
  ],
};

const workflow = {
  id: 'isp-workflow',
  title: 'Putting It Together: ISP from Start to Finish',
  module: 'isp-combining',
  kind: 'lesson',
  hook: 'A complete run: from a method signature to two IDMs, constraints, a criterion per IDM, and concrete tests with expected results.',
  aliases: ['ISP workflow', 'category-partition method', 'category partition'],
  prereqs: ['isp-subsumption', 'isp-constraints', 'checking-idm'],
  related: ['multiple-idms', 'boundary-values', 'test-case-anatomy', 'base-choice-coverage'],
  bookRef: 'Ch. 4 overall; §4.4 bibliographic notes, pp. 166–167',
  takeaways: [
    'The ISP recipe: testable function → parameters → characteristics and blocks → values → check the IDM → constraints → criterion → concrete tests with expected results.',
    'Split valid and invalid inputs into separate IDMs and cover them at different strengths.',
    'Every decision (characteristics, blocks, base choices, criterion) is a documented engineering choice that can be revisited.',
  ],
  peek: [
    p('ISP in one line: <b>function → parameters → characteristics &amp; blocks → values → check → constraints → criterion → tests</b>. Typical practice: a valid-value IDM covered pair-wise or with (multiple) base choice, and an invalid-value IDM covered one invalid value at a time.'),
  ],
  body: [
    code('java', `int shippingCost(double weightKg, String zone, boolean express)
// weightKg must be > 0 and <= 30, otherwise IllegalArgumentException.
// zone is "DOM", "EU" or "INTL"; any other zone -> IllegalArgumentException.
// Price depends on weight class and zone; express doubles it.
// Express is not offered for "INTL" -> IllegalArgumentException.`),
    steps([
      { title: '1. Testable function and parameters', html: `One function. Parameters: <code>weightKg</code>, <code>zone</code>, <code>express</code>; no state. (${c('input-domain', 'input domain')})` },
      { title: '2. Characteristics and blocks', html: `Weight: ≤ 0 | (0, 2] light | (2, 10] medium | (10, 30] heavy | &gt; 30. Zone: DOM | EU | INTL | other. Express: yes | no. Both interface-based (the double's range) and functionality-based (weight classes from the price table). (${c('characteristics-blocks', 'characteristics')})` },
      { title: '3. Split into two IDMs', html: `Valid IDM: weight {light, medium, heavy} × zone {DOM, EU, INTL} × express {no, yes}. Invalid IDM: weight ≤ 0, weight &gt; 30, unknown zone, INTL with express — one invalid aspect per test. (${c('multiple-idms', 'multiple IDMs')})` },
      { title: '4. Values', html: `Prefer boundaries: light = 2.0 (edge of the block), medium = 10.0, heavy = 30.0, invalid weights 0.0 and 30.01. (${c('boundary-values', 'boundary values')})` },
      { title: '5. Check the IDM', html: `Complete? Is 2.0 in exactly one weight block? Anything unmodelled — rounding of weights, case of zone strings ("eu")? (${c('checking-idm', 'checking')})` },
      { title: '6. Constraints', html: `In the valid IDM, (INTL, express = yes) is outside its scope: forbid it. It is tested in the invalid IDM instead. (${c('isp-constraints', 'constraints')})` },
      { title: '7. Criterion per IDM', html: `Valid IDM: pair-wise — 3 × 3 × 2 = 18 combinations, 15 feasible; at least 9 pair-wise tests. Invalid IDM: base choice around a valid base test, so each test contains exactly one problem (plain each choice would not guarantee that). (${c('pair-wise-coverage', 'PWC')}, ${c('base-choice-coverage', 'BCC')})` },
      { title: '8. Concrete tests', html: `Turn each abstract test into values plus an expected result from the price table, e.g. (2.0, "EU", true) → twice the light-EU price; (30.01, "DOM", false) → IllegalArgumentException. (${c('test-case-anatomy', 'test cases')})` },
    ], 'shippingCost, start to finish'),
    widget('isp-combinator', {
      chars: [
        { name: 'Weight', blocks: [{ label: 'light', value: '2.0' }, { label: 'medium', value: '10.0' }, { label: 'heavy', value: '30.0' }], base: [0] },
        { name: 'Zone', blocks: [{ label: 'DOM', value: '"DOM"' }, { label: 'EU', value: '"EU"' }, { label: 'INTL', value: '"INTL"' }], base: [0] },
        { name: 'Express', blocks: [{ label: 'no', value: 'false' }, { label: 'yes', value: 'true' }], base: [0] },
      ],
      constraints: [{ kind: 'never', a: [1, 2], b: [2, 1] }],
      criterion: 'PWC',
      try: 'This is the valid-value IDM with its constraint. Compare PWC with ACoC and BCC. The greedy PWC result has one test more than the 9 that are possible — can you see which test could be merged away?',
    }, 'The valid-value IDM for shippingCost.'),
    callout('key', 'Every step is a decision', 'Which characteristics, which blocks, which base choices, which criterion: each choice changes the tests. Write the reasons down so that you, or a later tester, can revisit them when faults escape.'),
    callout('aside', 'In practice today', 'An ISP table maps directly onto a parameterized test. In JUnit 5, a <code>@ParameterizedTest</code> fed by <code>@CsvSource</code> takes one row per abstract test — values plus expected result — and pytest\'s <code>parametrize</code> does the same in Python. The valid IDM\'s pair-wise rows can come straight from a generator such as PICT; the invalid IDM\'s base-choice rows become a second parameterized test that asserts the exception.'),
    callout('aside', 'Where these ideas come from', 'The derivation of characteristics, blocks and values goes back to the category-partition method (Ostrand and Balcer, 1988); classification trees (Grochtmann and colleagues) draw IDMs as trees; much of the chapter\'s modeling advice comes from Grindal\'s doctoral work; each choice and base choice were introduced by Ammann and Offutt (1994); pair-wise generation was popularised by the AETG tool. What other authors call "test frames" the book simply calls test requirements.'),
    callout('book', 'In the book', `The chapter flows exactly in this order: input domain modeling (§4.1), combination strategies (§4.2), constraints (§4.3), and bibliographic notes (§4.4). Next on the learning path: ${c('graph-model', 'graph coverage')}, where the test requirements come from paths instead of blocks.`),
    exercise(
      'Write the invalid-value IDM tests for <code>shippingCost</code> using base choice: base test (2.0, "DOM", false); vary one aspect at a time into an invalid block. Give expected results.',
      'Base (2.0, "DOM", false) → light-DOM price. (0.0, "DOM", false) → exception (weight ≤ 0). (30.01, "DOM", false) → exception (weight &gt; 30). (2.0, "XX", false) → exception (unknown zone). (2.0, "INTL", true) → exception (express to INTL). Exactly one problem per test, so each exception is attributable to one cause. (The last test changes two <i>parameters</i> relative to the base, but only one <i>aspect</i> of the invalid IDM: "INTL with express" is a single invalid block of a combined zone/express characteristic, so it is still one variation.)',
    ),
    quiz(
      'In the workflow above, why is (INTL, express) a <i>constraint</i> in the valid IDM but a <i>block</i> in the invalid IDM?',
      ['Because constraints are only for invalid values', 'Because the valid IDM models only requests that should succeed; that combination is a legal call whose specified behaviour is an exception, so it belongs to the IDM that models errors', 'Because pair-wise cannot handle errors', 'It is a mistake; it should be in both'],
      1,
      'Completeness and constraints are relative to the slice of the domain each IDM models. The combination is perfectly possible as input — its expected behaviour is an exception, which the invalid IDM tests deliberately.',
      [
        "Constraints describe any impossible or out-of-scope combination, not only invalid values.",
        "",
        "Pair-wise could generate that combination; the point is which slice of the domain each IDM is meant to model.",
        "In both, it would be tested twice; in the valid IDM it is out of scope, so it is forbidden there and tested in the invalid IDM.",
      ],
    ),
  ],
};

// =====================================================================================
// Modules and export
// =====================================================================================

const modules = [
  {
    id: 'isp-slicing',
    title: 'Slicing the Input Space',
    part: 'path',
    order: 20,
    blurb: 'See a function\'s inputs as a space, cut it into blocks that cover everything without overlaps, and describe inputs with characteristics — your first coverage criterion, built from scratch.',
    concepts: ['input-domain', 'partitioning', 'characteristics-blocks'],
  },
  {
    id: 'isp-modeling',
    title: 'Building an Input Domain Model',
    part: 'path',
    order: 21,
    blurb: 'Design interface-based and functionality-based models, choose blocks and boundary values, work through the triangle example, and audit a model before trusting it.',
    concepts: ['interface-based-idm', 'functionality-based-idm', 'identifying-characteristics', 'choosing-blocks-values', 'boundary-values', 'isp-triangle-example', 'multiple-idms', 'checking-idm'],
  },
  {
    id: 'isp-combining',
    title: 'Combining Blocks: The ISP Criteria',
    part: 'path',
    order: 22,
    blurb: 'Decide which combinations of blocks to test with ACoC, ECC, PWC, TWC, BCC and MBCC, count the tests exactly, handle impossible combinations, and see how the criteria subsume each other.',
    concepts: ['isp-combination-explosion', 'all-combinations-coverage', 'each-choice-coverage', 'pair-wise-coverage', 't-wise-coverage', 'base-choice-coverage', 'multiple-base-choice-coverage', 'isp-constraints', 'isp-subsumption', 'isp-workflow'],
  },
];

const concepts = [
  inputDomain, partitioning, characteristicsBlocks,
  interfaceIdm, functionalityIdm, identifyingCharacteristics, choosingBlocksValues, boundaryValues, triangleExample, multipleIdms, checkingIdm,
  combinationProblem, acoc, ecc, pwc, twc, bcc, mbcc, constraints, ispSubsumption, workflow,
];

export default { modules, concepts };
