import { h, clear, frame, btn, defineWidget } from './util.js';
import { parse, evaluate, evaluatedVars, variables, subexpressions, format, truthRows } from './logic-core.js';

const MAX_VARS = 6;

function mount(el, config, ctx) {
  const root = frame(el, 'tt', config.try || (config.compare !== undefined
    ? 'edit either expression. Rows where the two disagree turn red; if no row is red, the expressions are <b>logically equivalent</b>.'
    : 'edit the expression. Operators: <code>!</code> <code>&amp;&amp;</code> <code>||</code> <code>^</code> (xor) <code>-&gt;</code> (implies) <code>&lt;-&gt;</code> (iff), or the words not/and/or/xor/implies/iff.'), ctx);
  const order = config.order === 'FT' ? 'FT' : 'TF';
  const label = (v) => (config.labels === '10' ? (v ? '1' : '0') : (v ? 'T' : 'F'));
  let showSub = config.sub !== undefined ? !!config.sub : !ctx.inDrawer;
  const editable = config.editable !== false;
  const shortCircuit = !!config.shortCircuit && config.compare === undefined; // adds a “not evaluated in Java” column

  const mk = (val, name) => h('input', {
    type: 'text', value: val, class: 'w-fnd-expr', spellcheck: 'false', autocomplete: 'off',
    'aria-label': name, readonly: editable ? null : true, on: { input: render },
  });
  const inA = mk(config.expr || 'a && (b || !c)', 'Boolean expression');
  const inB = config.compare !== undefined ? mk(config.compare, 'Second expression') : null;
  const form = h('div', { class: 'w-fnd-ttform' },
    h('label', { class: 'w-fnd-label' }, inB ? 'A = ' : 'p = ', inA));
  if (inB) form.append(h('label', { class: 'w-fnd-label' }, 'B = ', inB));
  const subBtn = btn('', () => { showSub = !showSub; render(); }, 'w-fnd-chip');
  if (!inB) form.append(subBtn);
  const pretty = h('div', { class: 'w-fnd-pretty', 'aria-live': 'polite' });
  const out = h('div', { class: 'w-fnd-ttout' });
  const summary = h('p', { class: 'w-fnd-summary', 'aria-live': 'polite' });
  root.append(form, pretty, out, summary);
  if (Array.isArray(config.examples) && config.examples.length) {
    const ex = h('div', { class: 'w-fnd-presets' }, h('span', { class: 'w-fnd-muted', text: 'Examples: ' }));
    for (const e of config.examples) {
      ex.append(btn(Array.isArray(e) ? e.join('  vs  ') : String(e), () => {
        if (Array.isArray(e)) { inA.value = e[0]; if (inB) inB.value = e[1]; } else inA.value = e;
        render();
      }, 'w-fnd-chip'));
    }
    root.append(ex);
  }

  function render() {
    subBtn.textContent = showSub ? 'Hide sub-expressions' : 'Show sub-expressions';
    clear(pretty); clear(out); summary.textContent = '';
    let a; let b = null;
    try { a = parse(inA.value); } catch (e) { pretty.append(h('span', { class: 'w-fnd-bad-text', text: `A: ${e.message}${e.pos !== undefined ? ` (at character ${e.pos + 1})` : ''}` })); return; }
    if (inB) {
      try { b = parse(inB.value); } catch (e) { pretty.append(h('span', { class: 'w-fnd-bad-text', text: `B: ${e.message}${e.pos !== undefined ? ` (at character ${e.pos + 1})` : ''}` })); return; }
    }
    const vars = variables(a);
    if (b) variables(b, vars);
    if (vars.length > MAX_VARS) { pretty.append(h('span', { class: 'w-fnd-bad-text', text: `Too many variables (${vars.length}); keep it to ${MAX_VARS} (${1 << MAX_VARS} rows).` })); return; }
    pretty.append(h('span', { class: 'w-fnd-muted', text: 'Book notation: ' }), h('code', { text: format(a) }));
    if (b) pretty.append(h('span', { class: 'w-fnd-muted', text: '   vs   ' }), h('code', { text: format(b) }));
    const subs = !b && showSub ? subexpressions(a) : [];
    const head = [...vars.map((v) => h('th', { scope: 'col', class: 'w-fnd-var', text: v })), ...subs.map((s) => h('th', { scope: 'col', class: 'w-fnd-sub', text: s.text }))];
    if (b) head.push(h('th', { scope: 'col', text: 'A' }), h('th', { scope: 'col', text: 'B' }));
    else head.push(h('th', { scope: 'col', class: 'w-fnd-res', text: format(a) }));
    if (shortCircuit) head.push(h('th', { scope: 'col', text: 'not evaluated (Java && / ||)' }));
    const rows = truthRows(vars, order);
    let trueCount = 0; let diffs = 0; let skippedRows = 0;
    const tbody = h('tbody');
    rows.forEach((env, i) => {
      const va = evaluate(a, env);
      const vb = b ? evaluate(b, env) : null;
      if (va) trueCount++;
      const differ = b && va !== vb;
      if (differ) diffs++;
      const cells = [...vars.map((v) => h('td', { class: env[v] ? 'w-fnd-T' : 'w-fnd-F', text: label(env[v]) })),
        ...subs.map((s) => { const x = evaluate(s.ast, env); return h('td', { class: 'w-fnd-subcell ' + (x ? 'w-fnd-T' : 'w-fnd-F'), text: label(x) }); })];
      if (b) cells.push(h('td', { class: 'w-fnd-res ' + (va ? 'w-fnd-T' : 'w-fnd-F'), text: label(va) }), h('td', { class: 'w-fnd-res ' + (vb ? 'w-fnd-T' : 'w-fnd-F'), text: label(vb) }));
      else cells.push(h('td', { class: 'w-fnd-res ' + (va ? 'w-fnd-T' : 'w-fnd-F'), text: label(va) }));
      if (shortCircuit) {
        const read = evaluatedVars(a, env);
        const skipped = vars.filter((v) => !read.has(v));
        if (skipped.length) skippedRows++;
        cells.push(h('td', { class: skipped.length ? 'w-fnd-skip' : 'w-fnd-muted', text: skipped.length ? skipped.join(', ') : '—' }));
      }
      tbody.append(h('tr', { class: (differ ? 'w-fnd-diff' : '') + (!b && va ? ' w-fnd-rowtrue' : '') }, h('td', { class: 'w-fnd-rowno', text: String(i + 1) }), cells));
    });
    out.append(h('table', { class: 'w-fnd-table w-fnd-truth' }, h('thead', {}, h('tr', {}, h('th', { text: '#' }), head)), tbody));
    if (b) {
      summary.innerHTML = diffs === 0
        ? `<b class="w-fnd-ok-text">Equivalent</b>: A and B agree on all ${rows.length} rows.`
        : `<b class="w-fnd-bad-text">Not equivalent</b>: they disagree on ${diffs} of ${rows.length} rows (red).`;
    } else {
      const kind = trueCount === rows.length ? ' — a <b>tautology</b> (always true)' : trueCount === 0 ? ' — <b>unsatisfiable</b> (never true)' : '';
      summary.innerHTML = `True in ${trueCount} of ${rows.length} rows${kind}.` + (shortCircuit ? ` In ${skippedRows} row${skippedRows === 1 ? '' : 's'} Java never evaluates some clause, so a fault hidden there cannot be reached.` : '');
    }
  }
  render();
  return { destroy() { clear(el); } };
}

export default defineWidget({
  type: 'fnd-truth-table',
  title: 'Live truth table',
  demo: { expr: '(a || b) && !c', examples: ['a -> b', 'a ^ b', 'a && (b || c)'] },
  mount,
});
