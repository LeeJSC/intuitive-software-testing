// syn-bnf-deriver — derive strings from a BNF grammar by choosing productions (leftmost derivation),
// watch Terminal Symbol / Production Coverage grow, count Derivation Coverage, check strings with a
// recognizer, and (mutation mode) apply one grammar mutation per derivation to make invalid inputs.
import { h, clear, tryLine, errorBox, btn, safeMount, store } from './dom.js';
import * as G from './grammar.js';
const opName = (id) => ((G.GRAMMAR_OPERATORS.find((o) => o.id === id) || {}).name || id).toLowerCase();

export const bnfDeriver = {
  type: 'syn-bnf-deriver',
  title: 'BNF deriver & coverage',
  demo: { grammar: 'stream', presets: true },
  mount(el, config, ctx) { return safeMount(el, () => build(el, config || {}, ctx || {})); },
};

function fmtCount(n) {
  if (n === Infinity) return 'infinitely many';
  if (n >= 1e6) return n.toLocaleString('en-US') + ` (≈ ${n.toExponential(2)})`;
  return n.toLocaleString('en-US');
}

function build(el, cfg, ctx) {
  const st = store(ctx);
  const presetNames = cfg.presets === true ? Object.keys(G.PRESETS) : Array.isArray(cfg.presets) ? cfg.presets.filter((p) => G.PRESETS[p]) : [];
  const show = { coverage: cfg.coverage !== false, recognizer: cfg.recognizer !== false, mutation: cfg.mutation !== false, auto: cfg.auto !== false };
  const compact = !!ctx.inDrawer;
  const state = {
    grammarName: G.PRESETS[cfg.grammar] ? cfg.grammar : null,
    text: typeof cfg.text === 'string' ? cfg.text : (G.PRESETS[cfg.grammar] || G.PRESETS.stream).text,
    seps: cfg.seps || (G.PRESETS[cfg.grammar] || (typeof cfg.text === 'string' ? {} : G.PRESETS.stream)).seps || {},
    mutate: !!cfg.mutate,
    tests: [], // {text, prods:[...], terms:[...], muts:[{op,prodId}], valid}
    history: [],
    tree: null,
    editing: false,
    probe: '',
    probeRes: null,
    showMutants: false,
  };
  if (!state.grammarName && typeof cfg.text !== 'string') state.grammarName = 'stream';
  let g = null;

  function loadGrammar() {
    g = G.parseGrammar(state.text, { seps: state.seps, start: cfg.start });
    state.tree = g.errors.length ? null : G.startTree(g);
    state.history = state.tree ? [G.sententialForm(g, state.tree)] : [];
    const saved = st.get('tests-' + (state.grammarName || 'custom'));
    state.tests = Array.isArray(saved) ? saved : [];
  }
  const saveTests = () => st.set('tests-' + (state.grammarName || 'custom'), state.tests);

  function snapshot() { state.history.push(G.sententialForm(g, state.tree)); }
  function undo() {
    // rebuild by replaying is complex; we keep tree clones instead
    if (state.clones && state.clones.length) { state.tree = state.clones.pop(); state.history.pop(); render(); }
  }
  function pushClone() { state.clones = state.clones || []; state.clones.push(G.cloneTree(state.tree)); }

  function finishTest(tree) {
    const text = G.yieldOf(g, tree);
    const muts = G.mutationsIn(tree);
    const valid = G.recognize(g, text).ok;
    state.tests.push({ text, prods: [...G.usedProductions(tree)], terms: [...G.usedTerminals(tree)], muts: muts.map((m) => ({ op: m.op, prodId: m.prodId, desc: m.desc })), valid });
    saveTests();
  }

  function render() {
    clear(el);
    el.appendChild(tryLine(cfg.tryText || (state.mutate
      ? 'build a derivation and, at one step, pick a ✱ mutated production. Will the result still be in the grammar? The recognizer decides.'
      : 'expand the highlighted (leftmost) nonterminal by clicking a production. Finish strings and add them to the test set until every production is covered.')));
    el.appendChild(toolbar());
    if (state.editing) { el.appendChild(editor()); return; }
    if (g.errors.length) { el.appendChild(grammarView()); el.appendChild(errorBox('Grammar problem: ' + g.errors.join('; '))); return; }
    const grid = h('div', { class: 'w-syn-grid2' });
    grid.appendChild(h('div', null, grammarView()));
    grid.appendChild(h('div', null, derivationView()));
    el.appendChild(grid);
    el.appendChild(testSetView());
    if (show.coverage) el.appendChild(coverageView());
    if (show.recognizer) el.appendChild(recognizerView());
  }

  function toolbar() {
    const bar = h('div', { class: 'w-syn-toolbar' });
    if (presetNames.length > 1) {
      bar.appendChild(h('select', { 'aria-label': 'Choose a grammar', on: { change: (e) => { const p = G.PRESETS[e.target.value]; if (!p) return; state.grammarName = e.target.value; state.text = p.text; state.seps = p.seps || {}; state.clones = []; loadGrammar(); render(); } } },
        presetNames.map((n) => h('option', { value: n, selected: n === state.grammarName ? 'selected' : null }, G.PRESETS[n].title))));
    }
    if (cfg.editable !== false && !compact) bar.appendChild(btn(state.editing ? 'Cancel editing' : 'Edit grammar', () => { state.editing = !state.editing; render(); }, 'w-syn-btn-ghost'));
    if (show.mutation) {
      const lab = h('label', { class: 'w-syn-check' }, h('input', { type: 'checkbox', checked: state.mutate, on: { change: (e) => { state.mutate = e.target.checked; render(); } } }), ' mutation mode (invalid inputs)');
      bar.appendChild(lab);
    }
    return bar;
  }
  function editor() {
    const ta = h('textarea', { class: 'w-syn-textarea', rows: Math.max(8, state.text.split('\n').length + 1), spellcheck: 'false', 'aria-label': 'Grammar text' });
    ta.value = state.text;
    return h('div', { class: 'w-syn-editor' },
      h('p', { class: 'w-syn-note' }, 'Write one rule per line: name ::= alt | alt. Terminals in quotes; suffixes * + ? {n} {a,b}. The first rule is the start symbol.'),
      ta,
      h('div', { class: 'w-syn-toolbar' }, btn('Apply', () => { state.text = ta.value; state.seps = {}; state.grammarName = null; state.editing = false; state.clones = []; loadGrammar(); render(); })));
  }

  function grammarView() {
    const covered = new Set(state.tests.flatMap((t) => t.prods));
    const box = h('div', { class: 'w-syn-gram' });
    box.appendChild(h('div', { class: 'w-syn-label' }, 'Grammar (start symbol: ', h('code', null, g.start || '?'), ')'));
    if (g.errors.length) { box.appendChild(h('pre', { class: 'w-syn-code' }, state.text)); return box; }
    const list = h('div', { class: 'w-syn-rules' });
    for (const name of g.order) {
      const r = g.rules.get(name);
      const row = h('div', { class: 'w-syn-rule' }, h('code', { class: 'w-syn-nt' }, name), ' ::= ');
      r.alts.forEach((a, i) => {
        if (i) row.appendChild(h('span', { class: 'w-syn-bar-sym' }, ' | '));
        row.appendChild(h('code', { class: 'w-syn-prod' + (covered.has(a.id) ? ' is-cov' : ''), title: covered.has(a.id) ? 'covered by a test' : 'not yet covered' }, a.text));
      });
      list.appendChild(row);
    }
    box.appendChild(list);
    return box;
  }

  function derivationView() {
    const box = h('div', { class: 'w-syn-deriv' });
    box.appendChild(h('div', { class: 'w-syn-label' }, 'Derivation (leftmost nonterminal is rewritten next)'));
    const hist = h('ol', { class: 'w-syn-hist' });
    const lastN = compact ? 4 : 12;
    const hs = state.history.slice(-lastN);
    hs.forEach((form, k) => {
      const li = h('li', { class: 'w-syn-form' });
      if (k > 0 || state.history.length > lastN) li.appendChild(h('span', { class: 'w-syn-arrow' }, '⇒ '));
      let firstPending = true;
      form.forEach((p) => {
        const isLeft = p.pending && firstPending && k === hs.length - 1;
        if (p.pending) firstPending = false;
        li.appendChild(h('span', { class: p.pending ? 'w-syn-nt' + (isLeft ? ' is-next' : '') : 'w-syn-t' }, p.text));
        li.appendChild(document.createTextNode(' '));
      });
      if (!form.length) li.appendChild(h('span', { class: 'w-syn-muted' }, 'ε (empty string)'));
      hist.appendChild(li);
    });
    box.appendChild(hist);
    const node = G.leftmost(state.tree);
    const used = G.mutationsIn(state.tree).length > 0;
    if (node) {
      const choices = G.choicesFor(g, node, { mutate: state.mutate && !used });
      const normal = choices.filter((c) => c.kind !== 'mut');
      const muts = choices.filter((c) => c.kind === 'mut');
      const cbox = h('div', { class: 'w-syn-choices' });
      for (const c of normal) cbox.appendChild(btn(c.label, () => { pushClone(); c.apply(); snapshot(); render(); }, 'w-syn-choice'));
      box.appendChild(cbox);
      if (muts.length) {
        const det = h('details', { class: 'w-syn-mutchoices' }, h('summary', null, `✱ ${muts.length} mutated productions for ${node.name} (use one per derivation)`));
        const mb = h('div', { class: 'w-syn-choices' });
        for (const c of muts) mb.appendChild(btn(`✱ ${c.op} (${opName(c.op)}): ${c.label}`, () => { pushClone(); c.apply(); snapshot(); render(); }, 'w-syn-choice is-mut', c.desc));
        det.appendChild(mb);
        box.appendChild(det);
      } else if (state.mutate && used) box.appendChild(h('p', { class: 'w-syn-note' }, 'This derivation already contains its one mutation.'));
    } else {
      const text = G.yieldOf(g, state.tree);
      const ok = G.recognize(g, text).ok;
      const mut = G.mutationsIn(state.tree).length > 0;
      box.appendChild(h('p', null, 'Finished string: ', h('code', { class: 'w-syn-str' }, text || 'ε')));
      box.appendChild(h('p', { class: ok ? (mut ? 'w-syn-warn' : 'w-syn-ok') : 'w-syn-bad' },
        ok ? (mut ? 'Recognizer: still IN the grammar — this mutant is “equivalent” (a valid input). Not useful as an invalid test.' : 'Recognizer: in the grammar (a valid input).')
          : 'Recognizer: NOT in the grammar — an invalid input. Does the program reject it gracefully?'));
    }
    const bar = h('div', { class: 'w-syn-toolbar' });
    bar.appendChild(btn('Undo', undo, 'w-syn-btn-ghost'));
    if (node) bar.appendChild(btn('Finish randomly', () => { pushClone(); G.complete(g, state.tree); snapshot(); render(); }, 'w-syn-btn-ghost'));
    if (!node) bar.appendChild(btn('Add to test set', () => { finishTest(state.tree); state.tree = G.startTree(g); state.clones = []; state.history = [G.sententialForm(g, state.tree)]; render(); }));
    bar.appendChild(btn('New derivation', () => { state.tree = G.startTree(g); state.clones = []; state.history = [G.sententialForm(g, state.tree)]; render(); }, 'w-syn-btn-ghost'));
    if (!node && !G.mutationsIn(state.tree).length && show.mutation && !compact) bar.appendChild(btn(state.showMutants ? 'Hide its mutants' : 'Show all one-step mutants of this string', () => { state.showMutants = !state.showMutants; render(); }, 'w-syn-btn-ghost'));
    box.appendChild(bar);
    if (!node && state.showMutants && !G.mutationsIn(state.tree).length) box.appendChild(mutantsOfGround());
    return box;
  }

  function mutantsOfGround() {
    const list = G.derivationMutants(g, state.tree, { maxRepl: 2 });
    const box = h('div', { class: 'w-syn-scroll w-syn-tall' });
    const tbl = h('table', { class: 'w-syn-table' });
    tbl.appendChild(h('thead', null, h('tr', null, h('th', null, 'op'), h('th', null, 'where'), h('th', null, 'mutant string'), h('th', null, 'in grammar?'), h('th', null, ''))));
    const tb = h('tbody');
    for (const m of list) {
      tb.appendChild(h('tr', null, h('td', { class: 'w-syn-mono', title: opName(m.op) }, h('abbr', { title: opName(m.op) }, m.op)), h('td', { class: 'w-syn-mono' }, m.desc), h('td', null, h('code', { class: 'w-syn-str' }, m.text || 'ε')),
        h('td', { class: m.valid ? 'w-syn-muted' : 'w-syn-bad' }, m.valid ? 'yes (valid)' : 'no — invalid'),
        h('td', null, btn('+', () => { state.tests.push({ text: m.text, prods: [], terms: [], muts: [{ op: m.op, prodId: m.prodId, desc: m.desc }], valid: m.valid }); saveTests(); render(); }, 'w-syn-btn-x', 'add to test set'))));
    }
    tbl.appendChild(tb);
    box.appendChild(tbl);
    const inv = list.filter((m) => !m.valid).length;
    return h('div', null, h('p', { class: 'w-syn-note' }, `${list.length} distinct mutant strings (each operator applied once at each production used; replacements capped at 2 per spot) — ${inv} invalid, ${list.length - inv} still valid.`), box);
  }

  function testSetView() {
    const box = h('div', { class: 'w-syn-tset' });
    const bar = h('div', { class: 'w-syn-toolbar' }, h('span', { class: 'w-syn-label' }, `Test set (${state.tests.length})`));
    if (show.auto) {
      bar.appendChild(btn('Auto-generate a PDC set', () => {
        const set = G.coverProductions(g, { covered: new Set(state.tests.filter((t) => !t.muts.length).flatMap((t) => t.prods)) });
        for (const s of set) finishTest(s.tree);
        render();
      }, 'w-syn-btn-ghost', 'add derivations that use every production not yet covered'));
      bar.appendChild(btn('Random string', () => { finishTest(G.randomString(g).tree); render(); }, 'w-syn-btn-ghost'));
    }
    bar.appendChild(btn('Clear', () => { state.tests = []; saveTests(); render(); }, 'w-syn-btn-ghost'));
    box.appendChild(bar);
    if (!state.tests.length) { box.appendChild(h('p', { class: 'w-syn-muted' }, 'No tests yet.')); return box; }
    const ul = h('ol', { class: 'w-syn-tests' });
    state.tests.forEach((t, i) => {
      ul.appendChild(h('li', null, h('code', { class: 'w-syn-str' }, t.text || 'ε'),
        t.muts.length ? h('span', { class: 'w-syn-tag' }, `✱ ${t.muts[0].op}`) : null,
        h('span', { class: t.valid ? 'w-syn-tag is-ok' : 'w-syn-tag is-bad' }, t.valid ? 'valid' : 'invalid'),
        btn('×', () => { state.tests.splice(i, 1); saveTests(); render(); }, 'w-syn-btn-x', 'remove')));
    });
    box.appendChild(ul);
    return box;
  }

  function coverageView() {
    const valid = state.tests.filter((t) => !t.muts.length);
    const terms = new Set(valid.flatMap((t) => t.terms));
    const prods = new Set(valid.flatMap((t) => t.prods));
    const reachable = [...g.reachableProductions];
    const box = h('div', { class: 'w-syn-cov' });
    const tsc = h('div', { class: 'w-syn-covrow' }, h('b', null, `TSC ${g.terminals.filter((t) => terms.has(t)).length}/${g.terminals.length}`), ' terminals: ',
      g.terminals.map((t) => h('code', { class: 'w-syn-pill' + (terms.has(t) ? ' is-cov' : '') }, JSON.stringify(t))));
    const pdc = h('div', { class: 'w-syn-covrow' }, h('b', null, `PDC ${reachable.filter((p) => prods.has(p)).length}/${g.productions.length}`), ' productions (covered ones are highlighted in the grammar)');
    let dc;
    try { dc = G.countDerivations(g); } catch (e) { dc = NaN; }
    const dcr = h('div', { class: 'w-syn-covrow' }, h('b', null, 'DC'), ` would need every derivable string: ${fmtCount(dc)}.`);
    box.appendChild(tsc); box.appendChild(pdc); box.appendChild(dcr);
    if (state.mutate || state.tests.some((t) => t.muts.length)) {
      const opsUsed = new Set(state.tests.flatMap((t) => t.muts.map((m) => m.op)));
      const pairs = new Set(state.tests.flatMap((t) => t.muts.map((m) => `${m.op}:${m.prodId}`)));
      const req = G.mpcRequirements(g);
      box.appendChild(h('div', { class: 'w-syn-covrow' }, h('b', null, `MOC ${opsUsed.size}/4`), ' grammar mutation operators used: ',
        G.GRAMMAR_OPERATORS.map((o) => h('code', { class: 'w-syn-pill' + (opsUsed.has(o.id) ? ' is-cov' : ''), title: o.name }, o.id))));
      box.appendChild(h('p', { class: 'w-syn-note w-syn-legend' }, G.GRAMMAR_OPERATORS.map((o, k) => [k ? ' · ' : '', h('b', null, o.id), ' = ' + o.name.toLowerCase()])));
      box.appendChild(h('div', { class: 'w-syn-covrow' }, h('b', null, `MPC ${req.filter((r) => pairs.has(r)).length}/${req.length}`), ' (operator, production) pairs used.'));
    }
    return box;
  }

  function recognizerView() {
    const inp = h('input', { type: 'text', class: 'w-syn-in w-syn-in-wide', value: state.probe, placeholder: 'type a string, e.g. ' + (state.tests[0] ? state.tests[0].text.split('\n')[0] : ''), 'aria-label': 'string to recognise' });
    const go = () => { state.probe = inp.value; state.probeRes = G.recognize(g, inp.value.replace(/\s*;\s*/g, '\n')); render(); };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    const box = h('div', { class: 'w-syn-recog' }, h('span', { class: 'w-syn-label' }, 'Recognizer: '), inp, btn('Is it in the grammar?', go));
    if (state.probeRes) box.appendChild(h('span', { class: state.probeRes.ok ? 'w-syn-ok' : 'w-syn-bad' }, state.probeRes.error ? ' ' + state.probeRes.error : state.probeRes.ok ? ' ✓ yes — derivable' : ' ✗ no — not in the language'));
    box.appendChild(h('p', { class: 'w-syn-note' }, 'Separate several lines with “;”. Spacing between words is flexible; inside numbers it is not.'));
    return box;
  }

  loadGrammar();
  render();
  return { destroy() { clear(el); } };
}
