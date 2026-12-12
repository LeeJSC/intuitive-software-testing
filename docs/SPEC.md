# Intuitive Software Testing — Frozen Interface Spec (v1)

This document is the contract between all builders. **Do not change anything in
it.** If you believe a change is needed, finish your work within the contract and
list the proposed change in your final report under "Spec change requests".

Project root: `C:\Users\serve\Downloads\software testing\intuitive-testing\`
(served as a static site on GitHub Pages; repo root = project root).

Source text of the book (Ammann & Offutt, *Introduction to Software Testing*,
1st ed., 2008), already extracted per chapter, lives OUTSIDE the repo at
`C:\Users\serve\Downloads\software testing\_book_text\ch1.txt … ch9.txt`
(pages separated by form-feed; book page N ≈ PDF page N+24). **Never copy these
files, or the PDF, into the repo.**

---

## 1. Goals (what "good" means)

1. **Intuition first, formalism second.** Every concept opens with a plain-language
   hook, a concrete/visual example or analogy, and something the learner *does*
   (predict, click, build, break). Only then the precise definition, in the book's
   vocabulary, so the learner can read the book or pass an exam afterwards.
2. **Complete coverage of the book.** Every section/subsection of the book and
   every criterion in its "List of Criteria" maps to at least one concept. Each
   package keeps a coverage map in `docs/coverage/<pkg>.md`.
3. **Zero-friction refreshers.** Any term the learner meets is one click (or hover)
   away from a short refresher that opens in a side drawer *without leaving the
   page*. Refreshers can nest (drawer keeps a back-stack).
4. **Hands-on.** Interactive widgets that let the learner manipulate the actual
   objects of testing: graphs and paths, truth tables and clauses, partitions and
   combinations, grammars and mutants, programs and their states.
5. **Original writing.** Explain everything in your own words with your own
   examples. Never paste paragraphs from the book. You may *name* the book's
   examples ("the book's TriTyp program, §3.3") and build your own version of
   them. Quotes: at most one short phrase (< 15 words) per concept, attributed.
   Exercises must be your own, not the book's exercises.

## 2. Tech rules

- Plain static site: HTML + CSS + vanilla **ES modules**. **No build step, no npm
  runtime dependencies, no CDNs, no network calls.** Everything works when served
  from any static file server under a sub-path (GitHub Pages serves it at
  `https://<user>.github.io/<repo>/`) → **use only relative URLs**.
- `package.json` has `"type": "module"` so Node can import content files for
  validation. **No DOM access at module top level** in any content or widget
  module (Node imports them). Touch `document`/`window` only inside functions.
- Must work in current Chrome, Firefox, Safari, Edge; responsive down to 360px.
- Validate with `node tools/validate.mjs` (and `--strict` at integration).

## 3. File ownership (one owner per file — never edit another owner's files)

| Owner (pkg)  | Content file              | Widgets dir                  | Widget CSS                     | Type prefix |
|--------------|---------------------------|------------------------------|--------------------------------|-------------|
| shell        | —                         | —                            | `css/app.css`                  | —           |
| foundations  | `content/foundations.js`  | `js/widgets/foundations/`    | `css/widgets/foundations.css`  | `fnd-`      |
| isp          | `content/isp.js`          | `js/widgets/isp/`            | `css/widgets/isp.css`          | `isp-`      |
| graphs       | `content/graphs.js`       | `js/widgets/graphs/`         | `css/widgets/graphs.css`       | `gr-`       |
| logic        | `content/logic.js`        | `js/widgets/logic/`          | `css/widgets/logic.css`        | `lg-`       |
| syntax       | `content/syntax.js`       | `js/widgets/syntax/`         | `css/widgets/syntax.css`       | `syn-`      |
| practice     | `content/practice.js`     | `js/widgets/practice/`       | `css/widgets/practice.css`     | `prc-`      |

Shell owns: `index.html`, `css/app.css`, everything in `js/` except
`js/widgets/<pkg>/`, plus `dev/` and `README.md`. Orchestrator owns
`docs/SPEC.md`, `content/index.js`, `js/widgets/index.js`, `tools/validate.mjs`,
`package.json`.
Each package also owns `docs/coverage/<pkg>.md`.

`index.html` must `<link>` `css/app.css` and all six `css/widgets/*.css` files
(in the table order). Every package must create its CSS file even if empty.

## 4. Content model

`content/index.js` (fixed) imports the six content files and exports
`{ modules, concepts }` (arrays concatenated in table order).

Each content file:

```js
export default {
  modules: [ /* Module objects */ ],
  concepts: [ /* Concept objects */ ],
};
```

### 4.1 Module

```js
{
  id: 'graphs-structural',          // kebab-case, globally unique
  title: 'Paths Through Graphs',
  part: 'path',                     // 'toolkit' | 'path'  (toolkit = refresher shelf, not in main path)
  order: 30,                        // main-path ordering (see §6); toolkit modules use 0–9
  blurb: 'One or two sentences: what you will be able to do after this module.',
  concepts: ['graph-model', 'test-path', ...]  // learning order (intuition order, not book order)
}
```

### 4.2 Concept

```js
{
  id: 'prime-paths',                 // kebab-case, globally unique, stable (URLs use it)
  title: 'Prime Paths',
  module: 'graphs-structural',       // must match a module id; concept must be listed in that module
  kind: 'lesson',                    // 'lesson' (main) | 'refresher' (toolkit)
  hook: 'Plain-language one-liner (≤ 160 chars) — shown in hover cards, search, peek drawer.',
  aliases: ['PPC', 'prime path coverage', 'maximal simple path'],   // search + auto-linking terms
  prereqs: ['simple-paths'],         // concept ids the learner should know first
  related: ['tours-sidetrips-detours'],
  bookRef: '§2.2.1, pp. 35–40',      // where this lives in the book ('' if not from the book)
  takeaways: ['html', 'html'],       // 2–5 crisp bullets; shown at end of lesson AND in peek drawer
  peek: [ /* blocks */ ],            // OPTIONAL: short refresher (≤ ~150 words + optionally 1 small widget)
  body: [ /* blocks */ ],            // the full lesson
}
```

Recommended lesson arc for `body` (not enforced): hook/analogy → concrete example
→ hands-on widget or predict → precise definition (book vocabulary) → worked
example → pitfalls → quiz/exercise.

### 4.3 Blocks (the ONLY allowed block types)

All `html` fields are trusted HTML strings (inline tags only: `b i em strong code
a sub sup br span kbd`). Escape `<`, `>`, `&` in prose html as `&lt; &gt; &amp;`.

| `t`          | Fields                                                                 | Rendered as |
|--------------|------------------------------------------------------------------------|-------------|
| `p`          | `html`                                                                 | paragraph |
| `h`          | `text`                                                                 | sub-heading inside lesson |
| `list`       | `items: [html]`, `ordered?: bool`                                       | list |
| `callout`    | `kind: 'intuition'\|'analogy'\|'pitfall'\|'key'\|'book'\|'aside'`, `title?`, `html` | coloured box. `book` = "In the book's words / notation" mapping |
| `definition` | `term`, `html`                                                         | formal definition box ("The precise version") |
| `code`       | `lang: 'java'\|'js'\|'text'\|'bnf'`, `src` (raw text, NOT escaped), `caption?`, `highlight?: [lineNo]`, `numbers?: bool` | highlighted code |
| `table`      | `head: [html]`, `rows: [[html]]`, `caption?`                           | table |
| `compare`    | `items: [{ title, html }]` (2–4)                                        | side-by-side cards |
| `steps`      | `items: [{ title?, html }]`, `title?`                                   | click-through stepper (one step at a time, Next/Back) |
| `predict`    | `q` (html), `reveal` (html)                                             | "Think first" — learner commits, then reveals |
| `quiz`       | `q`, `choices: [html]`, `answer: index` or `[indices]`, `why` (html)    | MCQ with explanation; multiple answers allowed |
| `exercise`   | `prompt`, `hint?`, `solution` (html)                                    | try-it with progressive hint/solution reveal |
| `widget`     | `type` (registered widget type), `config: {}`, `caption?`               | interactive widget |
| `html`       | `html` (may be block-level, e.g. inline `<svg>` diagrams)              | raw block; SVG must use `currentColor`/CSS vars so it works in dark mode |

### 4.4 Inline concept links (the refresher mechanism)

Inside any `html` field write `<a data-c="concept-id">visible text</a>`.
The shell turns it into a link that **opens the concept's peek in the side drawer**
(hover shows the hook). Use these generously — every time you mention a concept
the learner might need to refresh, link it. Link to ids from the Anchor Registry
(§5) or ids you define yourself.

The shell also auto-links the first occurrence of other concepts' `aliases` in
prose (user-toggleable) — so pick aliases that are specific (avoid generic words
like "test", "path", "graph" as aliases).

## 5. Anchor Registry (ids each package MUST define; you may add more)

Use these ids for cross-package links. Additional ids you create must be
descriptive and globally unique (the validator reports duplicates).

**foundations** — modules `toolkit-logic`, `toolkit-graphs`, `toolkit-languages`, `toolkit-code` (part `toolkit`, order 0–9) and `big-picture` (part `path`, order 10):
- toolkit refreshers (kind `refresher`): `sets`, `boolean-logic`, `truth-tables`,
  `logical-equivalences` (De Morgan, distribution, absorption, xor),
  `implication`, `directed-graphs`, `graph-paths-and-cycles`, `reachability`,
  `regular-expressions`, `grammars-bnf`, `finite-state-machines`,
  `counting-combinations`, `java-essentials`, `oo-essentials`
  (inheritance, overriding, overloading, polymorphism, dynamic binding),
  `junit-basics`, `program-state`, `exceptions-and-control-flow`
- Chapter 1 (kind `lesson`): `why-test`, `fault-error-failure`, `rip-model`,
  `testing-vs-debugging`, `verification-vs-validation`, `test-case-anatomy`
  (test case values, expected results, prefix/postfix, verification & exit
  values, test set), `observability-controllability`, `testing-levels`
  (V-model: acceptance/system/integration/module/unit), `beizer-maturity`,
  `test-activities` (design criteria/human, automation, execution, evaluation),
  `test-requirement`, `coverage-criterion`, `coverage-level`,
  `infeasible-test-requirements`, `subsumption`, `good-criterion-traits`,
  `generator-vs-recognizer`, `four-structures` (the book's big idea: graphs,
  logic, input space, syntax), `black-box-white-box`, `top-down-bottom-up`,
  `static-vs-dynamic-testing`

**isp** — module(s) order 20–29:
`input-domain`, `partitioning`, `interface-based-idm`, `functionality-based-idm`,
`characteristics-blocks`, `choosing-blocks-values`, `boundary-values`,
`multiple-idms`, `checking-idm`, `all-combinations-coverage`,
`each-choice-coverage`, `pair-wise-coverage`, `t-wise-coverage`,
`base-choice-coverage`, `multiple-base-choice-coverage`, `isp-constraints`,
`isp-subsumption`

**graphs** — modules order 30–39:
`graph-model`, `test-path`, `syntactic-semantic-reach`, `sese-graph`,
`test-requirements-on-graphs` (tour), `node-coverage`, `edge-coverage`,
`edge-pair-coverage`, `complete-path-coverage`, `specified-path-coverage`,
`simple-paths`, `prime-paths`, `prime-path-coverage`, `round-trip-coverage`,
`tours-sidetrips-detours`, `best-effort-touring`, `defs-and-uses`, `du-paths`,
`all-defs-coverage`, `all-uses-coverage`, `all-du-paths-coverage`,
`graph-subsumption`, `cfg-construction`, `data-flow-source-code`,
`call-graphs`, `coupling-du-pairs`, `design-graph-coverage`,
`sequencing-constraints`, `fsm-testing`, `use-case-graphs`,
`path-expressions`, `counting-paths`, `complementary-operations`

**logic** — modules order 40–49:
`predicates-and-clauses`, `predicate-coverage`, `clause-coverage`,
`combinatorial-coverage`, `determination`, `active-clause-coverage`,
`gacc`, `cacc`, `racc`, `inactive-clause-coverage` (GICC/RICC),
`logic-subsumption`, `finding-determination` (xor method),
`finding-satisfying-values`, `logic-in-programs` (reachability, internal
variables, predicate transformation), `logic-from-specifications`,
`logic-in-fsms`, `dnf-basics` (implicants, prime/redundant implicants),
`implicant-coverage`, `unique-true-points`, `near-false-points` (CUTPNFP),
`karnaugh-maps`, `dnf-fault-classes`

**syntax** — modules order 50–59:
`syntax-based-testing`, `bnf-coverage` (TSC/PDC/DC), `mutation-intuition`,
`ground-string`, `mutant`, `mutation-operator`, `killing-mutants`
(strong vs weak), `equivalent-mutants`, `mutation-score`,
`mutation-coverage-criteria`, `java-mutation-operators`,
`mutation-subsumes-others`, `integration-mutation`,
`specification-mutation`, `input-grammars` (XML/schemas),
`invalid-input-generation`, `regex-and-fsm-grammars`

**practice** — modules order 60–79:
`regression-testing`, `stubs-and-drivers`, `integration-testing`,
`class-integration-test-order`, `test-process-lifecycle`, `test-plans`,
`test-oracles` (direct verification, redundant computations, consistency
checks, data redundancy), `oo-testing-issues`, `yo-yo-graph`,
`oo-fault-types`, `oo-coupling-dataflow`, `web-testing`,
`web-services-testing`, `gui-testing`, `real-time-testing`,
`instrumentation`, `mutation-tool-building`, `emergent-properties`,
`testability`, `future-of-testing`

## 6. Main learning path (module `order`) — intuition-first, NOT book order

| order | package     | theme |
|-------|-------------|-------|
| 0–9   | foundations | Refresher toolkit (part `toolkit`) |
| 10    | foundations | The big picture (Ch. 1) |
| 20–29 | isp         | Input space partitioning (Ch. 4) — most intuitive criterion first |
| 30–39 | graphs      | Graph coverage (Ch. 2) |
| 40–49 | logic       | Logic coverage (Ch. 3) |
| 50–59 | syntax      | Syntax-based testing & mutation (Ch. 5, + mutation tools of §8.2 as a link to practice) |
| 60–79 | practice    | Practice & technologies (Ch. 6, 7, 8, 9) |

A package may split its material into several modules within its order range.

## 7. Widget contract

Each package's `js/widgets/<pkg>/index.js` default-exports an **array** of
widget definitions:

```js
export default [
  {
    type: 'gr-graph',                 // MUST start with the package's type prefix
    title: 'Graph explorer',          // human name (used by dev gallery)
    demo: { /* a valid config used by the dev gallery */ },
    mount(el, config, ctx) {          // el: an empty <div class="widget"> owned by you
      // build UI inside el only; never touch DOM outside el
      return { destroy() { /* remove listeners, timers */ } };
    },
  },
];
```

`ctx` provided by the shell:

```js
ctx = {
  peek(conceptId),          // open concept refresher in the side drawer
  go(conceptId),            // navigate to the full lesson
  storage: { get(key), set(key, value) },  // JSON-serialisable, namespaced per widget instance
  theme(),                  // 'light' | 'dark'
  onThemeChange(cb),        // returns unsubscribe fn
  inDrawer,                 // boolean: mounted inside the peek drawer (be compact)
}
```

Widget rules:
- Pure DOM/SVG/Canvas, no libraries. Keyboard accessible where reasonable.
- Must handle being mounted multiple times on one page and inside the drawer.
- Must never throw on a bad config: render a visible error message in `el`.
- Any code a widget "runs" must be JS executed locally (e.g. mutants as JS
  functions built with `new Function`), never fetched.
- Give each widget a short "what to try" instruction line at its top.
- Use CSS classes prefixed `w-<pkg>-` and the design tokens below; no hard-coded
  colours except via tokens.

### Shared widget `gr-graph` (owned by graphs, usable by every package)

Config (frozen; the graphs package may accept extra optional keys):

```js
{
  nodes: [{ id: '1', label?: '1', x?: 0..1, y?: 0..1, initial?: bool, final?: bool,
            note?: 'html shown on hover', defs?: ['x'], uses?: ['y'] }],
  edges: [{ from: '1', to: '2', label?: 'a>b', defs?: [], uses?: [] }],
  mode?: 'view' | 'path' | 'coverage',   // view = static picture; path = learner clicks a path;
                                          // coverage = learner builds test paths and sees which TRs are met
  criterion?: 'NC'|'EC'|'EPC'|'PPC'|'ADC'|'AUC'|'ADUPC',   // for mode 'coverage'
  directedLabels?: bool,
  height?: number                           // px, default 300
}
```
If `x`/`y` are omitted the widget auto-lays-out the graph (layered top-to-bottom).

## 8. Design tokens (defined by shell in `css/app.css` for light and dark)

```
--bg --surface --surface-2 --text --muted --border
--accent --accent-soft --accent-2 --ok --ok-soft --bad --bad-soft --warn --warn-soft
--code-bg --code-text --hl (highlight background)
--radius --radius-sm --shadow
--font-sans --font-mono --font-serif
--node-fill --node-stroke --edge --edge-active --node-active
```
Dark mode = `:root[data-theme="dark"]` (shell sets the attribute).
Widgets must look right in both.

## 9. Validator

`node tools/validate.mjs [--strict] [--only <pkg>]` checks: shapes and block types,
unique ids, modules↔concepts consistency, `prereqs`/`related`/`data-c` references,
widget types used in content exist, every widget's `demo` config, and anchor ids.
Unresolved cross-package references are warnings unless `--strict`.
Run it before you finish; your package must have **zero errors** with `--only <pkg>`.

## 10. Final report format (every builder)

1. Files created/changed (paths).
2. Concepts and modules added (ids), and how they map to book sections (point to `docs/coverage/<pkg>.md`).
3. Widgets added (type, what it teaches).
4. Validator output (paste the summary line).
5. Known gaps / things not verified.
6. Spec change requests (if any).

## Integration notes
- A quiz `answer` that is an array means multi-select.
- Widgets in peek blocks use the storage key `ist:w:<id>:p<index>`.
- Dev fixtures: `index.html?fixtures`, `dev/gallery.html?fixtures[&twice][&drawer][&only=<prefix>]`.

## v1.1 additions (review-fix round, 2026-12-10) — frozen

Decided by the orchestrator after the teaching-quality review (`../review/SUMMARY.md`, outside the repo).
Everything above still holds; these are the only additions.

1. **Quiz per-choice feedback.** `quiz` gains optional `whyNot: [html]`, same length as `choices`.
   Entry *k* explains why choice *k* is wrong (use `''` for correct choices). Shown under the verdict
   when the learner selected that wrong choice (single-select) or got that choice wrong (multi-select:
   selected-but-wrong or missed). Every quiz should get one. The validator checks the length.
2. **"In practice today" asides.** `callout` with `kind: 'aside'`, `title: 'In practice today'`, ≤ 80 words,
   tied to the concept it sits in (how the idea shows up in today's tools or practice). Name tools only —
   **no URLs**, no version-specific claims you are unsure of. Aim for about one per module where it
   genuinely helps; never more than one per lesson.
3. **"Catch it" fault examples.** A `predict` block whose `q` starts with `<b>Catch it.</b>`: a tiny
   faulty program or model, two test sets (one satisfying the weaker criterion, one the stronger), and
   the question "which set finds the fault?" — the `reveal` names the failing test and why the weaker
   criterion misses it. Every claim verified with a Node script.
4. **Notation refresher.** `foundations` adds the refresher concept **`math-notation`** (module
   `toolkit`, kind `refresher`): Σ, ∏, max/min, |S|, ∈, ⊆, ∪, ∩, ×, tuples, set-builder, ¬ ∧ ∨ ⊕ → ↔,
   ∀ ∃, with one plain-language reading and one tiny example each. Other packages link to it
   (`<a data-c="math-notation">`) wherever such notation first appears in a lesson.
5. **Time estimates** are computed by the shell from content (no schema field).
6. **Alias ownership** (the shell auto-links the first occurrence, so one term should belong to one concept).
   General rule: the toolkit refresher keeps general vocabulary; the lesson package keeps technique and
   criterion names. Specific assignments for the current collisions (the *other* package removes the alias):
   foundations keeps: short-circuit evaluation, initial node, final node, path length, subpath,
   activity diagram, nonterminal, start symbol, xml schema, acceptance testing, system testing,
   intra-method testing, inter-class testing.
   isp keeps: combinatorial explosion, triangle classification. logic keeps: trityp, internal variable problem.
   graphs keeps: coupling variable. practice keeps: coverage analysis tool.
   syntax keeps: selective mutation, mutant sampling, mujava, invalid input testing.
   Within-package duplicates (unique-cause mcdc in logic; smc in syntax) are resolved by that package.
   Remove these ordinary-word aliases everywhere: term, contract, deadline, probe, safety, security,
   cookie, ic, tr, nf, mc, msg.
7. **Learning-path order is unchanged** (no module reordering, no new main-path modules) — the user has not
   decided on splitting the Big Picture module.

## v1.2 addition (2026-12-11): optional side-trip modules — frozen

The user approved splitting the Big Picture module into a core part and an optional part.

1. **Module field `optional?: boolean`** (only meaningful with `part: 'path'`). An optional module is a
   *side trip*: it is listed with the learning path but is not a stop on the main "continue" chain.
   - Navigation: the main path's next/previous chain skips optional modules. Inside an optional
     module, lessons chain to each other; its last lesson's "next" returns to the main path (the first
     lesson of the first non-optional module with a higher `order`), and its first lesson's "previous"
     goes to the last lesson of the core module it hangs off (the nearest non-optional module with a
     lower `order`).
   - Home, module page, lesson header, progress, map, search: label it clearly as
     "Optional side trip" (e.g. a pill/eyebrow), show it beside (not inside) the main sequence, and keep
     its time estimate separate from the main-path totals ("~N min on the path · +M min optional").
     Progress counts it, but "left on the path" figures exclude it.
   - Validator: accepts `optional` (boolean only; error otherwise).
2. **Big Picture split.** `big-picture` (order 10) keeps the 11 core lessons:
   why-test, testing-limits, fault-error-failure, rip-model, test-case-anatomy, test-requirement,
   coverage-criterion, coverage-level, infeasible-test-requirements, subsumption, four-structures.
   New module **`big-picture-context`**, title "Side Trip: Testing in Context", `part: 'path'`,
   `order: 11`, `optional: true`, holding the 11 context lessons:
   testing-vs-debugging, observability-controllability, test-activities, testing-levels,
   verification-vs-validation, beizer-maturity, generator-vs-recognizer, good-criterion-traits,
   black-box-white-box, top-down-bottom-up, static-vs-dynamic-testing.
   Concept ids are unchanged (URLs and links keep working); only `module` fields and module lists change.
   The in-lesson "Context lesson: skim on a first pass" callouts become "Optional side trip" notes.
   This supersedes v1.1 §7 for this one module; all other module order is unchanged.

## v1.3 addition (2026-12-12): sync and anonymous reports — frozen

1. Route `#/sync?d=<snapshot>` or `#/sync?code=<code>`. Snapshot = `{ s:1, app:'ist', at, p:<progress>, w:{ 'w:<cid>:<idx>': state } }`,
   packed as `'z' + base64url(deflate-raw(JSON))` (`'j'` + base64url(UTF-8) where CompressionStream is missing).
2. Progress gains `assessTs: { <id>: ms }`, written on every rating change including clears. Merge rules live in
   `js/synccore.js#mergeProgress` (union visits / newer rating / more quiz attempts / newer `last`).
3. Short codes: 10 Crockford-base32 chars; topic `ists-` + first 32 hex of SHA-256("ist-sync-topic:"+code); AES-GCM-256 with
   PBKDF2(code, "ist-sync-v1", 150000, SHA-256); relay messages `ISTS1 <group> <i> <n> <piece>` of ≤ 3000 chars.
4. Every top-level rendered block carries `data-bi="<index>"`.
5. Reports: relay message `ISTR1 ` + JSON `{ v:1, c:<conceptId>, k:<kind>, b:<blockIndex|'peek'|null>, q?, d, x?, n }`,
   kinds `wrong|confusing|typo|broken|other`, ≤ 3900 bytes; validated by `js/relay.js#parseReportMessage` on both ends.

