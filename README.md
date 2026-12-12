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

### Continue on another device

Progress → **Continue on another device** (also in Settings) moves progress between browsers and devices without an account:

- **Sync link** — the progress snapshot is compressed into the link's `#fragment` (`#/sync?d=…`). Browsers never send fragments to a server, so nothing is uploaded. About 4 KB for a fully finished course.
- **Short code** (e.g. `K7QM-4XPA-9B`) — the snapshot is encrypted (AES-GCM, key derived from the code with PBKDF2) and parked for 12 hours on the public [ntfy](https://ntfy.sh) relay (free, open source, Apache-2.0/GPLv2), under a topic that is a hash of the code. The relay only sees ciphertext.

Bringing a snapshot in **merges** by default (visits are unioned, the newer self-rating wins, the quiz record with more attempts wins, saved widget state is only added), so doing it in both directions keeps two devices in step. "Replace" is offered too. Logic: `js/synccore.js` (unit-tested); UI: `js/sync.js`.

### Report a problem (anonymous GitHub issues)

Every lesson has **Report a problem** (bottom of the lesson, a flag beside each block on desktop, **Report** next to **Look up** when you select text, and in the refresher drawer). GitHub has no way to open issues anonymously, so reports go through a relay:

1. The browser posts a small JSON report to a public ntfy topic (`REPORT_TOPIC` in `js/relay.js`) — no sign-in.
2. `.github/workflows/anon-reports.yml` runs every 30 minutes, reads the last 13 hours of that topic, validates each report against the course content (real lesson id, known kind, length limits), skips duplicates (same relay message or same lesson + text), neutralises @mentions/HTML, and opens at most 10 issues per run with the repository's own `GITHUB_TOKEN`, labelled `content-report` + `anonymous`.
3. People who prefer GitHub get a prefilled link to the `content-report.yml` issue form.

Notes: the topic is public (reports become public issues anyway); GitHub may delay scheduled runs, and it pauses scheduled workflows in public repos after 60 days without repository activity (re-enable under Actions). Preview locally with `node tools/relay-reports.mjs --dry-run`, or run the workflow manually (dry run by default). To self-host the relay, run your own ntfy server and change `RELAY` in `js/relay.js`.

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
js/sync.js, synccore.js   continue on another device (link / short code, merge)
js/report.js, relay.js    report a problem → ntfy relay → GitHub issue; relay config
js/modal.js           shared dialog
js/router.js, model.js, search.js, autolink.js, graph-layout.js, highlight.js, store.js
                      DOM-free logic (importable from Node, unit-tested)
js/widgets/<pkg>/     interactive widgets per package; js/widgets/index.js is the registry
dev/                  fixtures, widget gallery, unit tests
docs/SPEC.md          the content/widget contract; docs/coverage/ maps book sections to concepts
tools/validate.mjs    validator
tools/relay-reports.mjs   files relayed reports as issues (run by .github/workflows/anon-reports.yml)
```

## Deploying to GitHub Pages

Push the repository and enable Pages for the branch root. Everything uses
relative URLs, so it works under `https://<user>.github.io/<repo>/`. Routes are
hash-based (`#/c/prime-paths`), so deep links survive reloads.
