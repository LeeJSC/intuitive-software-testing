// Renders SPEC §4.3 blocks into DOM elements. Each block is isolated: a
// failing block becomes an inline error box and never breaks the page.
import { h, icon } from './dom.js';
import { icons } from './icons.js';
import { highlightLines } from './highlight.js';
import { recordQuiz, getProgress } from './store.js';
import { widgetBlock, errorBox } from './widget-host.js';
import { reducedMotion } from './dom.js';

const CALLOUT = {
  intuition: { label: 'Intuition', icon: icons.intuition },
  analogy: { label: 'Analogy', icon: icons.analogy },
  pitfall: { label: 'Watch out', icon: icons.pitfall },
  key: { label: 'Key idea', icon: icons.key },
  book: { label: 'In the book', icon: icons.book },
  aside: { label: 'Aside', icon: icons.aside },
};
const LANG_LABEL = { java: 'Java', js: 'JavaScript', bnf: 'Grammar (BNF)', text: 'Text' };

let uid = 0;
const nextId = (p) => `${p}-${++uid}`;

/**
 * rc = { concept, inDrawer, scope, queue, keyPrefix }
 *   keyPrefix '' for body blocks, 'p' for peek blocks (storage/quiz keys).
 * Returns an array of elements. Prose elements get data-al (auto-link roots).
 */
export function renderBlocks(blocks, rc) {
  const out = [];
  (Array.isArray(blocks) ? blocks : []).forEach((b, i) => {
    let el;
    try {
      el = renderBlock(b, i, rc);
    } catch (e) {
      console.warn('[shell] block render failed', rc.concept && rc.concept.id, i, e);
      el = errorBox(`Could not show block ${i + 1}${b && b.t ? ` (${b.t})` : ''}.`, e && e.message);
    }
    if (el) { if (el.nodeType === 1) el.setAttribute('data-bi', String(i)); out.push(el); }
  });
  return out;
}

function renderBlock(b, i, rc) {
  if (!b || typeof b !== 'object') return errorBox(`Block ${i + 1} is empty.`);
  const key = `${rc.keyPrefix || ''}${i}`;
  switch (b.t) {
    case 'p': return h('p', { class: 'b-p', 'data-al': '', html: str(b.html) });
    case 'h': return h(rc.inDrawer ? 'h4' : 'h3', { class: 'b-h', text: str(b.text) });
    case 'list': {
      const el = h(b.ordered ? 'ol' : 'ul', { class: 'b-list', 'data-al': '' });
      for (const it of arr(b.items)) el.append(h('li', { html: str(it) }));
      return el;
    }
    case 'callout': return callout(b);
    case 'definition':
      return h('section', { class: 'b-def', 'aria-label': 'Definition' },
        h('div', { class: 'eyebrow' }, 'The precise version'),
        h('div', { class: 'def-term', html: str(b.term) }),
        h('div', { class: 'def-body', 'data-al': '', html: str(b.html) }));
    case 'code': return code(b);
    case 'table': return table(b);
    case 'compare': {
      const items = arr(b.items);
      const el = h('div', { class: `b-compare n${Math.min(4, Math.max(1, items.length))}`, 'data-al': '' });
      for (const it of items) {
        el.append(h('div', { class: 'compare-card' },
          h('h4', { class: 'compare-title', html: str(it && it.title) }),
          h('div', { class: 'compare-body', html: str(it && it.html) })));
      }
      return el;
    }
    case 'steps': return steps(b, rc);
    case 'predict': return predict(b);
    case 'quiz': return quiz(b, rc, key);
    case 'exercise': return exercise(b);
    case 'widget':
      return widgetBlock(b, { conceptId: rc.concept && rc.concept.id, storageKey: key, inDrawer: rc.inDrawer, scope: rc.scope, queue: rc.queue });
    case 'html': return h('div', { class: 'b-html', html: str(b.html) });
    default: return errorBox(`Unknown block type “${String(b.t)}”.`);
  }
}

const str = (v) => (v == null ? '' : String(v));
const arr = (v) => (Array.isArray(v) ? v : []);

function callout(b) {
  const kind = CALLOUT[b.kind] ? b.kind : 'aside';
  const meta = CALLOUT[kind];
  return h('aside', { class: `b-callout callout-${kind}` },
    h('div', { class: 'callout-head' }, icon(meta.icon), h('span', { class: 'callout-label', html: b.title ? str(b.title) : meta.label })),
    h('div', { class: 'callout-body', 'data-al': '', html: str(b.html) }));
}

function code(b) {
  const lang = LANG_LABEL[b.lang] ? b.lang : 'text';
  const lines = highlightLines(str(b.src), lang);
  const hl = new Set(arr(b.highlight).map(Number));
  const codeEl = h('code', { class: `lang-${lang}` });
  codeEl.innerHTML = lines.map((l, k) => `<span class="line${hl.has(k + 1) ? ' hl' : ''}"${b.numbers ? ` data-n="${k + 1}"` : ''}>${l || ' '}</span>`).join('');
  const pre = h('pre', { class: `code${b.numbers ? ' numbered' : ''}`, tabindex: '0' }, codeEl);
  const copy = h('button', {
    class: 'code-copy', type: 'button', 'aria-label': 'Copy code', title: 'Copy code',
    onclick: async () => {
      try { await navigator.clipboard.writeText(str(b.src)); copy.classList.add('done'); setTimeout(() => copy.classList.remove('done'), 1200); }
      catch { /* clipboard unavailable */ }
    },
  }, icon(icons.copy), icon(icons.check, 'ok'));
  return h('figure', { class: 'b-code' },
    h('div', { class: 'code-head' }, h('span', { class: 'code-lang' }, LANG_LABEL[lang]), copy),
    pre,
    b.caption ? h('figcaption', { html: str(b.caption) }) : null);
}

function table(b) {
  const t = h('table', { class: 'b-table' });
  if (b.caption) t.append(h('caption', { html: str(b.caption) }));
  const head = arr(b.head);
  if (head.length) {
    const tr = h('tr');
    for (const c of head) tr.append(h('th', { scope: 'col', html: str(c) }));
    t.append(h('thead', null, tr));
  }
  const tb = h('tbody');
  for (const row of arr(b.rows)) {
    const tr = h('tr');
    for (const c of arr(row)) tr.append(h('td', { html: str(c) }));
    tb.append(tr);
  }
  t.append(tb);
  const label = b.caption ? String(b.caption).replace(/<[^>]*>/g, '').trim() : head.length ? `Table: ${head.map((c) => String(c).replace(/<[^>]*>/g, '')).join(', ')}` : 'Table';
  return h('div', { class: 'table-wrap', 'data-al': '', tabindex: '0', role: 'region', 'aria-label': label.slice(0, 120) }, t);
}

function steps(b, rc) {
  const items = arr(b.items);
  const total = items.length;
  let cur = 0;
  let all = false;
  const id = nextId('steps');
  const counter = h('span', { class: 'steps-count', 'aria-live': 'polite' });
  const panes = items.map((it, k) => h('div', { class: 'step', id: `${id}-${k}`, role: 'group', 'aria-label': `Step ${k + 1} of ${total}` },
    it && it.title ? h('h4', { class: 'step-title' }, h('span', { class: 'step-num' }, String(k + 1)), h('span', { html: str(it.title) })) : null,
    h('div', { class: 'step-body', html: str(it && it.html) })));
  const dots = items.map((_, k) => h('button', { class: 'dot', type: 'button', 'aria-label': `Go to step ${k + 1}`, onclick: () => go(k) }));
  const back = h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => go(cur - 1) }, icon(icons.chevronLeft), 'Back');
  const next = h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => go(cur + 1) }, 'Next', icon(icons.chevronRight));
  const toggle = h('button', { class: 'btn btn-link btn-sm steps-all', type: 'button', onclick: () => { all = !all; draw(); } });
  const body = h('div', { class: 'steps-body', 'data-al': '' }, panes);
  const root = h('section', { class: 'b-steps', tabindex: '-1' },
    h('div', { class: 'steps-head' }, h('span', { class: 'eyebrow' }, b.title ? h('span', { html: str(b.title) }) : 'Step by step'), counter),
    body,
    h('div', { class: 'steps-nav' }, back, h('div', { class: 'dots' }, dots), next),
    h('div', { class: 'steps-foot' }, toggle));
  const go = (k) => { cur = Math.max(0, Math.min(total - 1, k)); draw(); };
  const draw = () => {
    panes.forEach((p, k) => { p.hidden = !all && k !== cur; p.classList.toggle('enter', !all && k === cur && !reducedMotion()); });
    dots.forEach((d, k) => { d.classList.toggle('on', k === cur); d.classList.toggle('done', k < cur); d.setAttribute('aria-current', k === cur ? 'step' : 'false'); });
    back.disabled = all || cur === 0;
    next.disabled = all || cur === total - 1;
    next.innerHTML = '';
    next.append(cur === total - 2 ? 'Last step' : 'Next', icon(icons.chevronRight));
    counter.textContent = all ? `${total} steps` : `${cur + 1} / ${total}`;
    toggle.textContent = all ? 'One step at a time' : 'Show all steps';
    root.classList.toggle('show-all', all);
  };
  root.addEventListener('keydown', (e) => {
    if (e.target.closest('input,textarea')) return;
    if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); }
  });
  if (!total) return errorBox('This stepper has no steps.');
  draw();
  void rc;
  return root;
}

function predict(b) {
  const note = h('textarea', { class: 'predict-note', rows: '2', placeholder: 'Jot down your guess…', 'aria-label': 'Your prediction' });
  const guessEl = h('blockquote', { class: 'predict-guess', hidden: true });
  const reveal = h('div', { class: 'predict-reveal', hidden: true, tabindex: '-1' },
    h('div', { class: 'eyebrow' }, 'What actually happens'),
    guessEl,
    h('div', { 'data-al': '', html: str(b.reveal) }));
  const btn = h('button', {
    class: 'btn btn-primary', type: 'button',
    onclick: () => {
      const guess = note.value.trim();
      if (!guess && !nudged) {
        // Ask once for a commitment; a second press reveals anyway.
        nudged = true;
        nudge.textContent = 'Even a one-word guess helps you remember. Type one, or press again to reveal anyway.';
        btn.textContent = 'Reveal anyway';
        note.focus();
        return;
      }
      if (guess) { guessEl.hidden = false; guessEl.textContent = ''; guessEl.append(h('span', { class: 'muted' }, 'You said: '), guess); }
      reveal.hidden = false;
      row.hidden = true;
      note.hidden = true;
      reveal.focus({ preventScroll: true });
    },
  }, "I've made my prediction");
  let nudged = false;
  const nudge = h('span', { class: 'muted small', 'aria-live': 'polite' }, 'Commit to an answer first — even a rough one.');
  const row = h('div', { class: 'predict-actions' }, btn, nudge);
  return h('section', { class: 'b-predict' },
    h('div', { class: 'block-head' }, icon(icons.think), h('span', { class: 'eyebrow' }, 'Think first')),
    h('div', { class: 'predict-q', 'data-al': '', html: str(b.q) }),
    note, row, reveal);
}

/**
 * Which whyNot entries to show after grading (SPEC v1.1 §1). Pure; exported for tests.
 * Single-select: the selected wrong choice. Multi-select: selected-but-wrong and missed choices.
 * Returns [{ k, html, kind: 'wrong'|'missed' }] in choice order, skipping empty entries.
 */
export function whyNotEntries(whyNot, answers, selected, isMulti) {
  if (!Array.isArray(whyNot)) return [];
  const ans = answers instanceof Set ? answers : new Set(answers);
  const sel = selected instanceof Set ? selected : new Set(selected);
  const out = [];
  whyNot.forEach((html, k) => {
    const text = html == null ? '' : String(html).trim();
    if (!text) return;
    if (sel.has(k) && !ans.has(k)) out.push({ k, html: text, kind: 'wrong' });
    else if (isMulti && ans.has(k) && !sel.has(k)) out.push({ k, html: text, kind: 'missed' });
  });
  return out;
}

function quiz(b, rc, key) {
  const choices = arr(b.choices);
  const answers = new Set((Array.isArray(b.answer) ? b.answer : [b.answer]).map(Number));
  // Array form = "select all that apply" (even with one correct answer).
  const isMulti = Array.isArray(b.answer);
  const qkey = `${rc.concept ? rc.concept.id : '_'}:${key}`;
  const selected = new Set();
  let done = false;
  const verdict = h('div', { class: 'verdict' });
  const whyNotBox = h('div', { class: 'why-not', 'data-al': '' });
  const why = h('div', { class: 'why', 'data-al': '', html: str(b.why) });
  const feedback = h('div', { class: 'quiz-feedback', 'aria-live': 'polite', hidden: true }, verdict, whyNotBox, why);
  const prior = getProgress().quiz[qkey];
  const name = nextId('quiz');
  const letter = (k) => String.fromCharCode(65 + k);
  const buttons = choices.map((c, k) => h('button', {
    class: 'choice', type: 'button', role: isMulti ? 'checkbox' : 'radio', 'aria-checked': 'false',
    onclick: () => choose(k),
    onkeydown: (e) => onKey(e, k),
  }, h('span', { class: 'choice-mark', 'aria-hidden': 'true' }, letter(k)), h('span', { class: 'choice-text', html: str(c) }),
  h('span', { class: 'choice-verdict', 'aria-hidden': 'true' })));
  const check = h('button', { class: 'btn btn-primary btn-sm', type: 'button', disabled: true, onclick: () => grade() }, 'Check');
  const hint = h('span', { class: 'muted small quiz-hint' }, isMulti ? 'Pick every choice that applies, then Check.' : 'Pick one, then Check (or press Enter again).');
  const retry = h('button', { class: 'btn btn-ghost btn-sm', type: 'button', hidden: true, onclick: () => reset() }, icon(icons.reset), 'Try again');
  const list = h('div', { class: 'choices', role: isMulti ? 'group' : 'radiogroup', 'aria-labelledby': `${name}-q` }, buttons);

  function choose(k) {
    if (done) return;
    if (isMulti) {
      if (selected.has(k)) selected.delete(k); else selected.add(k);
    } else {
      selected.clear(); selected.add(k);
    }
    buttons.forEach((btn, j) => { btn.setAttribute('aria-checked', String(selected.has(j))); btn.classList.toggle('selected', selected.has(j)); });
    check.disabled = selected.size === 0;
  }
  function onKey(e, k) {
    if (done) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const n = buttons.length;
      const j = (k + (e.key === 'ArrowDown' ? 1 : n - 1)) % n;
      buttons[j].focus();
      if (!isMulti) choose(j);
      e.preventDefault();
    } else if (e.key === 'Enter' && !isMulti && selected.has(k)) {
      // Enter on the already-chosen answer = Check (keeps keyboard answering fast).
      e.preventDefault();
      grade();
    }
  }
  function grade() {
    if (done || selected.size === 0) return;
    done = true;
    const correct = selected.size === answers.size && [...selected].every((k) => answers.has(k));
    buttons.forEach((btn, k) => {
      btn.setAttribute('aria-checked', String(selected.has(k)));
      btn.classList.toggle('selected', selected.has(k));
      const isAns = answers.has(k);
      const v = btn.querySelector('.choice-verdict');
      v.innerHTML = '';
      if (isAns && selected.has(k)) { btn.classList.add('is-correct'); v.append(icon(icons.check)); }
      else if (isAns) { btn.classList.add('is-missed'); v.append(icon(icons.check)); }
      else if (selected.has(k)) { btn.classList.add('is-wrong'); v.append(icon(icons.x)); }
      else btn.classList.add('is-dim');
      btn.setAttribute('aria-disabled', 'true');
    });
    feedback.hidden = false;
    feedback.className = `quiz-feedback ${correct ? 'ok' : 'bad'}`;
    verdict.innerHTML = '';
    verdict.append(icon(correct ? icons.check : icons.x), correct ? 'Correct.' : (isMulti ? 'Not quite — compare the marked choices.' : 'Not quite.'));
    whyNotBox.innerHTML = '';
    for (const e of whyNotEntries(b.whyNot, answers, selected, isMulti)) {
      whyNotBox.append(h('p', { class: `why-not-item ${e.kind}` },
        h('span', { class: 'why-not-label' }, `${letter(e.k)} — ${e.kind === 'missed' ? 'you missed this one' : 'why not'}: `),
        h('span', { html: e.html })));
    }
    whyNotBox.hidden = !whyNotBox.childNodes.length;
    check.hidden = true; hint.hidden = true;
    retry.hidden = false;
    try { recordQuiz(qkey, correct); } catch { /* ignore */ }
    retry.focus({ preventScroll: true });
  }
  function reset() {
    done = false; selected.clear();
    buttons.forEach((btn) => { btn.className = 'choice'; btn.setAttribute('aria-checked', 'false'); btn.removeAttribute('aria-disabled'); btn.querySelector('.choice-verdict').innerHTML = ''; });
    feedback.hidden = true; feedback.className = 'quiz-feedback';
    check.hidden = false; check.disabled = true; hint.hidden = false; retry.hidden = true;
    buttons[0] && buttons[0].focus();
  }
  return h('section', { class: 'b-quiz' },
    h('div', { class: 'block-head' }, icon(icons.quiz), h('span', { class: 'eyebrow' }, 'Check yourself'),
      isMulti ? h('span', { class: 'pill' }, 'Select all that apply') : null,
      prior ? h('span', { class: `pill ${prior.last ? 'pill-ok' : ''}`, title: `${prior.attempts} attempt(s)` }, prior.last ? 'Answered correctly before' : 'Tried before') : null),
    h('div', { class: 'quiz-q', id: `${name}-q`, html: str(b.q) }),
    list,
    h('div', { class: 'quiz-actions' }, check, hint, retry),
    feedback);
}

function exercise(b) {
  const hint = b.hint ? h('div', { class: 'ex-hint', hidden: true }, h('div', { class: 'eyebrow' }, 'Hint'), h('div', { 'data-al': '', html: str(b.hint) })) : null;
  const sol = h('div', { class: 'ex-solution', hidden: true }, h('div', { class: 'eyebrow' }, 'One possible solution'), h('div', { 'data-al': '', html: str(b.solution) }));
  const hintBtn = hint ? h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { hint.hidden = false; hintBtn.hidden = true; } }, 'Show a hint') : null;
  const solBtn = h('button', {
    class: 'btn btn-ghost btn-sm', type: 'button',
    onclick: () => { sol.hidden = false; solBtn.hidden = true; if (hintBtn) hintBtn.hidden = true; if (hint) hint.hidden = false; },
  }, 'Show solution');
  return h('section', { class: 'b-exercise' },
    h('div', { class: 'block-head' }, icon(icons.pencil), h('span', { class: 'eyebrow' }, 'Try it yourself')),
    h('div', { class: 'ex-prompt', 'data-al': '', html: str(b.prompt) }),
    h('textarea', { class: 'ex-scratch', rows: '3', placeholder: 'Scratch space — work it out here before peeking.', 'aria-label': 'Scratch space' }),
    h('div', { class: 'ex-actions' }, hintBtn, solBtn),
    hint, sol);
}
