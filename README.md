# Intuitive Software Testing

An intuition-first, hands-on study companion to Paul Ammann & Jeff Offutt's
*Introduction to Software Testing* (Cambridge University Press). Every concept
opens with a plain-language hook, a picture or analogy and something to *do*
(predict, click, build, break); the precise definition in the book's vocabulary
comes afterwards.

The defining feature is the **refresher system**: any concept you meet is one
click (or hover) away from a short refresher in a side drawer, so you never lose
your place. Refreshers nest: links inside the drawer push onto a back-stack.

> This is an original study companion. All explanations, examples, exercises and
> widgets are written from scratch; the textbook is not reproduced here. Section
> references ("Book §2.2.1") point you to where a topic lives in the book.

## Run it locally

No build step, no dependencies, no network. Serve the repository root with any
static file server, for example:

```sh
python -m http.server 8080
# then open http://localhost:8080/
```

(Opening `index.html` straight from disk does not work: browsers block ES module
imports from `file://`.)

Development flags:

| URL | What it does |
|-----|--------------|
| `index.html?fixtures` | Loads `dev/fixtures.js` instead of the real content (every block type, nested links, missing ids, a working, a broken and an unknown widget). |
| `dev/gallery.html` | Mounts every registered widget with its `demo` config. Options: `?fixtures`, `?twice` (mount each twice), `?drawer` (narrow, `inDrawer: true`), `?only=gr-` (type prefix filter). |
| `node dev/_tests.mjs` | Unit tests for the DOM-free modules (router, search ranking, auto-link matcher, DAG layout, highlighter, storage). |
| `node tools/validate.mjs [--strict] [--only <pkg>]` | Content/widget validator. |

## Using the site

- **Learning path** (home): modules in intuition order — input spaces, graphs, logic, syntax & mutation, then practice — with per-module progress and "continue where you left off". Optional side trips (modules with `optional: true`, such as "Side Trip: Testing in Context") are shown beside the main sequence: `[`/`]` and "continue" skip them on the main path, and their time is listed separately.
- **Toolkit** (`#/toolkit`): refreshers for the background the book assumes (sets, logic, graphs, grammars, Java, JUnit…).
- **Knowledge map** (`#/map`): the prerequisite graph of every concept, coloured by how well you know it; drag to pan, scroll to zoom, filter by module, click to refresh.
- **A–Z index** (`#/index`) and **Progress** (`#/progress`: review list of "shaky" concepts, export/import/reset).
- Keyboard: `/` or `Ctrl/⌘+K` search · `Enter` peek · `Shift+Enter` open lesson · `[` `]` previous/next lesson · `Esc` close · `t` theme · `?` all shortcuts. Select a word, phrase or sentence in a lesson and press **Look up**: the best-matching concept opens in the peek drawer (other matches listed; the search palette only when nothing matches).
- Settings (top-right): theme, auto-linking of terms, text size, reduced motion.

Progress and settings live only in your browser's `localStorage` (keys starting with `ist:`).

## Structure

```
index.html            app entry (links css/app.css + the six widget stylesheets)
404.html, .nojekyll   GitHub Pages support (404 redirects to index.html keeping the #route)
css/app.css           shell styles + design tokens (light & dark)
css/widgets/*.css     one stylesheet per content package
content/*.js          content packages (modules + concepts); content/index.js aggregates them
js/app.js             boot: loads content + widgets once, routing, global handlers
js/views/*.js         pages: home, lesson, module, toolkit, map, index, progress, not-found
js/blocks.js          renderer for every block type (code, steps, predict, quiz, exercise, widget…)
js/peek.js            the refresher drawer (back-stack, focus trap)
js/palette.js         search / command palette and "Look up" on selection
js/links.js           concept links, chips, hover cards
js/router.js, model.js, search.js, autolink.js, graph-layout.js, highlight.js, store.js
                      DOM-free logic (importable from Node, unit-tested)
js/widgets/<pkg>/     interactive widgets per package; js/widgets/index.js is the registry
dev/                  fixtures, widget gallery, unit tests
docs/SPEC.md          the content/widget contract; docs/coverage/ maps book sections to concepts
tools/validate.mjs    validator
```

## Deploying to GitHub Pages

Push the repository and enable Pages for the branch root. Everything uses
relative URLs, so it works under `https://<user>.github.io/<repo>/`. Routes are
hash-based (`#/c/prime-paths`), so deep links survive reloads.
