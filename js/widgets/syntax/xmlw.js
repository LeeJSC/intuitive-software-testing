// syn-xml-mutator — a schema (grammar for XML messages), valid messages generated from it,
// schema-facet mutants that suggest invalid / boundary messages, and message mutation.
import { h, clear, tryLine, btn, safeMount } from './dom.js';
import * as X from './xmlschema.js';

export const xmlMutator = {
  type: 'syn-xml-mutator',
  title: 'XML schema & message mutator',
  demo: { view: 'schema' },
  mount(el, config, ctx) { return safeMount(el, () => build(el, config || {}, ctx || {})); },
};

function build(el, cfg, ctx) {
  const model = X.BOOKS_SCHEMA;
  const views = [
    { id: 'generate', label: 'Valid messages (PDC)' },
    { id: 'schema', label: 'Mutate the schema' },
    { id: 'message', label: 'Mutate a message' },
    { id: 'validate', label: 'Validator' },
  ];
  const allowed = Array.isArray(cfg.views) ? views.filter((v) => cfg.views.includes(v.id)) : views;
  const state = { view: allowed.some((v) => v.id === cfg.view) ? cfg.view : allowed[0].id, sel: 1, text: X.messageText(model, X.SAMPLE_BOOKS), res: null, msel: null };
  const fms = X.facetMutants(model);

  function schemaView(hlKey, mutModel) {
    const lines = X.schemaLines(model);
    const mlines = mutModel ? X.schemaLines(mutModel) : null;
    const pre = h('pre', { class: 'w-syn-code w-syn-xml' });
    lines.forEach((l) => {
      if (l.key === hlKey && mlines) {
        pre.appendChild(h('span', { class: 'w-syn-ln is-del' }, l.text));
        const ml = mlines.find((x) => x.key === l.key);
        pre.appendChild(h('span', { class: 'w-syn-ln is-mut' }, ml ? ml.text : ''));
      } else pre.appendChild(h('span', { class: 'w-syn-ln' }, l.text));
    });
    return pre;
  }

  function render() {
    clear(el);
    el.appendChild(tryLine({
      generate: 'compare the two messages production coverage asks for — the schema’s only choice is the optional ISBN.',
      schema: 'click each schema mutant. Each one suggests a message at its edge: rejected by the real schema (an invalid test) or accepted by it (a boundary test).',
      message: 'apply the four grammar mutation operators to a message. Which mutants are still valid (“equivalent”) and which are invalid tests?',
      validate: 'edit the message and run the validator — it is the recognizer for this grammar.',
    }[state.view]));
    if (allowed.length > 1) {
      const seg = h('div', { class: 'w-syn-seg', role: 'tablist' });
      for (const v of allowed) seg.appendChild(h('button', { type: 'button', role: 'tab', class: state.view === v.id ? 'is-on' : '', 'aria-selected': state.view === v.id ? 'true' : 'false', on: { click: () => { state.view = v.id; render(); } } }, v.label));
      el.appendChild(h('div', { class: 'w-syn-toolbar' }, seg));
    }
    if (state.view === 'generate') {
      const grid = h('div', { class: 'w-syn-grid2' });
      grid.appendChild(h('div', null, h('div', { class: 'w-syn-label' }, 'Schema'), schemaView()));
      const right = h('div');
      for (const p of X.pdcMessages(model)) {
        const v = X.validateBooks(model, p.books);
        right.appendChild(h('div', { class: 'w-syn-label' }, `${p.label} — `, h('span', { class: v.valid ? 'w-syn-ok' : 'w-syn-bad' }, v.valid ? 'valid' : 'invalid')));
        right.appendChild(h('pre', { class: 'w-syn-code w-syn-xml' }, X.messageText(model, p.books)));
      }
      grid.appendChild(right);
      el.appendChild(grid);
    } else if (state.view === 'schema') {
      const chips = h('div', { class: 'w-syn-ops' });
      for (const fm of fms) chips.appendChild(h('button', { type: 'button', class: 'w-syn-chip' + (state.sel === fm.id ? ' is-on' : ''), on: { click: () => { state.sel = fm.id; render(); } } }, `S${fm.id}`));
      el.appendChild(chips);
      const fm = fms.find((x) => x.id === state.sel) || fms[0];
      const d = X.distinguish(model, fm);
      el.appendChild(h('div', { class: 'w-syn-label' }, `Schema mutant S${fm.id}: ${fm.desc}`));
      el.appendChild(schemaView(fm.key, fm.model));
      const card = h('div', { class: 'w-syn-card' });
      if (d.stillborn) card.appendChild(h('p', { class: 'w-syn-warn' }, `Stillborn: the schema language itself forbids this (${fm.problem}). Like a mutant program that does not compile, it is thrown away.`));
      else {
        if (d.invalid) card.appendChild(h('p', null, h('b', { class: 'w-syn-bad' }, 'Invalid test: '), 'the mutant schema accepts ', h('code', null, d.invalid.desc), ' but the real schema rejects it. Does the program reject it too?'));
        if (d.boundary) card.appendChild(h('p', null, h('b', { class: 'w-syn-ok' }, 'Boundary test: '), 'the real schema accepts ', h('code', null, d.boundary.desc), ' but the mutant rejects it — a valid input right at the edge the facet defines.'));
        if (d.equivalent) card.appendChild(h('p', { class: 'w-syn-muted' }, 'No message among our candidates tells the two schemas apart.'));
      }
      el.appendChild(card);
    } else if (state.view === 'message') {
      const books = [X.SAMPLE_BOOKS[0]];
      const muts = X.messageMutants(model, books);
      el.appendChild(h('div', { class: 'w-syn-label' }, 'Ground message (valid):'));
      el.appendChild(h('pre', { class: 'w-syn-code w-syn-xml' }, X.messageText(model, books)));
      const tbl = h('table', { class: 'w-syn-table' });
      tbl.appendChild(h('thead', null, h('tr', null, h('th', null, 'op'), h('th', null, 'change'), h('th', null, 'valid?'))));
      const tb = h('tbody');
      muts.forEach((m, i) => tb.appendChild(h('tr', { class: state.msel === i ? 'is-sel' : '', tabindex: '0', on: { click: () => { state.msel = i; render(); } } },
        h('td', { class: 'w-syn-mono' }, m.op), h('td', null, m.desc), h('td', { class: m.valid ? 'w-syn-muted' : 'w-syn-bad' }, m.valid ? 'still valid' : 'invalid'))));
      tbl.appendChild(tb);
      el.appendChild(h('div', { class: 'w-syn-scroll w-syn-tall' }, tbl));
      const inv = muts.filter((m) => !m.valid).length;
      el.appendChild(h('p', { class: 'w-syn-note' }, `${muts.length} mutants: ${inv} invalid, ${muts.length - inv} still valid (these would be screened out by the validator if we want only invalid tests).`));
      if (state.msel !== null && muts[state.msel]) {
        const m = muts[state.msel];
        el.appendChild(h('pre', { class: 'w-syn-code w-syn-xml' }, X.messageText(model, m.books)));
        const v = X.validateBooks(model, m.books);
        if (!v.valid) el.appendChild(h('p', { class: 'w-syn-bad' }, v.errors.join('; ')));
      }
    } else {
      const ta = h('textarea', { class: 'w-syn-textarea w-syn-xml', rows: 14, spellcheck: 'false', 'aria-label': 'XML message' });
      ta.value = state.text;
      el.appendChild(ta);
      el.appendChild(h('div', { class: 'w-syn-toolbar' }, btn('Validate', () => { state.text = ta.value; state.res = X.validate(model, ta.value); render(); }), btn('Reset message', () => { state.text = X.messageText(model, X.SAMPLE_BOOKS); state.res = null; render(); }, 'w-syn-btn-ghost')));
      if (state.res) el.appendChild(state.res.valid ? h('p', { class: 'w-syn-ok' }, '✓ valid against the books schema') : h('ul', { class: 'w-syn-bad' }, state.res.errors.map((e) => h('li', null, e))));
      if (!ctx.inDrawer) el.appendChild(h('details', null, h('summary', null, 'Show the schema'), schemaView()));
    }
  }
  render();
  return { destroy() { clear(el); } };
}
