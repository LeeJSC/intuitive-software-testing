// syn-mutation-lab — generate mutants of a small Java-like method, run your tests against them,
// see which are killed (strongly / weakly), mark equivalent mutants, read the mutation score,
// and inspect reachability / infection / propagation for any mutant and test.
import { h, clear, tryLine, errorBox, btn, safeMount, store } from './dom.js';
import { parseArgs, parseExpected, formatOutcome, formatValue, sameOutcome } from './minijava.js';
import { buildMutants, Analyzer, PROGRAM_OPERATORS, DEFAULT_OPS } from './mutate.js';
import { PROGRAMS } from './programs.js';
import { processOrder, isObviousEquivalent, searchSmallInputs, argsText, opGloss, SMALL_DOMAIN_TEXT } from './labcore.js';

const keyOf = (m) => `${m.op}@${m.s}:${m.e}:${m.text}`;

export const mutationLab = {
  type: 'syn-mutation-lab',
  title: 'Mutation lab',
  demo: { program: 'min', presets: true, editable: true },
  mount(el, config, ctx) {
    return safeMount(el, () => build(el, config || {}, ctx || {}));
  },
};

function build(el, cfg, ctx) {
  const st = store(ctx);
  const presetNames = cfg.presets === true ? Object.keys(PROGRAMS) : Array.isArray(cfg.presets) ? cfg.presets.filter((p) => PROGRAMS[p]) : [];
  const initialProgram = () => {
    if (typeof cfg.src === 'string') return { src: cfg.src, tests: cfg.tests };
    const p = PROGRAMS[cfg.program] || (presetNames.length ? PROGRAMS[presetNames[0]] : PROGRAMS.min);
    return { src: p.src, tests: cfg.tests || p.tests };
  };
  const normTests = (t) => (Array.isArray(t) ? t : []).map((x) => (typeof x === 'string' ? { args: x, expect: '' } : { args: String(x.args ?? ''), expect: String(x.expect ?? '') }));
  const saved = st.get('lab') || {};
  const init = initialProgram();
  const state = {
    src: typeof saved.src === 'string' ? saved.src : init.src,
    tests: normTests(Array.isArray(saved.tests) ? saved.tests : init.tests),
    ops: new Set(Array.isArray(saved.ops) ? saved.ops : (Array.isArray(cfg.operators) ? cfg.operators : DEFAULT_OPS)),
    eq: new Set(Array.isArray(saved.eq) ? saved.eq : []),
    mode: cfg.mode === 'weak' ? 'weak' : 'strong',
    sel: null,
    filter: 'all',
    editing: false,
    selTest: 0,
    note: '',
    search: null, // { id, mode, result }
  };
  const custom = Array.isArray(cfg.custom) && cfg.custom.length ? cfg.custom : null;
  const showWeak = cfg.showWeak !== false;
  const compact = !!(cfg.compact || ctx.inDrawer);
  let data = null;

  const save = () => st.set('lab', { src: state.src, tests: state.tests, ops: [...state.ops], eq: [...state.eq] });

  function recompute() {
    const b = buildMutants(state.src, { ops: [...state.ops], custom });
    data = { ...b, rows: [], parsedTests: [], an: null };
    if (b.errors.length) return;
    const params = b.program.params;
    data.parsedTests = state.tests.map((t) => {
      try {
        const args = parseArgs(t.args, params);
        let exp = null;
        try { exp = parseExpected(t.expect, b.program.retType); } catch (e) { return { args, expErr: e.message }; }
        return { args, exp };
      } catch (e) { return { err: e.message }; }
    });
    data.an = new Analyzer(b.program);
    data.origOut = data.parsedTests.map((p) => (p.args ? data.an.runOriginal(p.args) : null));
    data.rows = b.mutants.map((m) => ({ m, res: data.parsedTests.map((p) => (p.args ? data.an.analyse(m, p.args) : null)) }));
    if (cfg.select && state.sel === null) state.sel = cfg.select;
  }
  // the book's process (Fig. 5.2): in test order, dead mutants are not run again
  const proc = () => processOrder(data.rows.map((r) => r.res.map((x) => !!(x && (state.mode === 'weak' ? x.weak : x.strong)))), state.tests.length);

  const killedBy = (row) => row.res.map((r, i) => (r && (state.mode === 'weak' ? r.weak : r.strong) ? i : -1)).filter((i) => i >= 0);

  function render() {
    clear(el);
    el.appendChild(tryLine(cfg.tryText || (custom
      ? 'add a test (inputs separated by commas) that kills a live mutant, then click a mutant to see <i>why</i> it lives or dies.'
      : 'add tests until the mutation score reaches 100%. Click a mutant to see reachability, infection and propagation. Tick “equivalent” for mutants no test can kill.')));
    if (Array.isArray(cfg.challenge) && cfg.challenge.length) {
      el.appendChild(h('div', { class: 'w-syn-challenge' }, h('b', null, 'Challenge'),
        h('ol', null, cfg.challenge.map((c) => h('li', { html: String(c) })))));
    }
    el.appendChild(toolbar());
    if (state.editing) { el.appendChild(editor()); return; }
    if (data.errors.length) {
      el.appendChild(codeView(state.src, data.errors.map((e) => e.line)));
      el.appendChild(errorBox('The method does not compile: ' + data.errors.map((e) => `line ${e.line}: ${e.message}`).join('; ')));
      return;
    }
    const top = h('div', { class: 'w-syn-lab-top' });
    const sel = data.rows.find((r) => r.m.id === state.sel);
    top.appendChild(h('div', { class: 'w-syn-lab-code' }, h('div', { class: 'w-syn-label' }, 'Program under test (the ground string)'), codeView(state.src, sel ? [sel.m.line] : [])));
    top.appendChild(testsPanel());
    el.appendChild(top);
    if (!custom) el.appendChild(opsPanel());
    el.appendChild(scorePanel());
    el.appendChild(mutantList());
    if (sel) el.appendChild(detail(sel));
  }

  function toolbar() {
    const bar = h('div', { class: 'w-syn-toolbar' });
    if (presetNames.length > 1 && !custom) {
      const selEl = h('select', { 'aria-label': 'Choose a method', on: { change: (e) => loadPreset(e.target.value) } },
        h('option', { value: '' }, 'Load a method…'),
        presetNames.map((n) => h('option', { value: n }, PROGRAMS[n].title)));
      bar.appendChild(selEl);
    }
    if (cfg.editable && !custom) bar.appendChild(btn(state.editing ? 'Cancel editing' : 'Edit the method', () => { state.editing = !state.editing; render(); }, 'w-syn-btn-ghost'));
    if (showWeak) {
      const seg = h('div', { class: 'w-syn-seg', role: 'group', 'aria-label': 'Killing criterion' });
      for (const md of ['strong', 'weak']) {
        seg.appendChild(h('button', { type: 'button', class: state.mode === md ? 'is-on' : '', 'aria-pressed': state.mode === md ? 'true' : 'false', on: { click: () => { state.mode = md; render(); } } }, md === 'strong' ? 'Strong kill (output)' : 'Weak kill (state)'));
      }
      bar.appendChild(seg);
    }
    bar.appendChild(btn('Reset', () => { const i = initialProgram(); state.src = i.src; state.tests = normTests(i.tests); state.eq.clear(); state.sel = null; state.ops = new Set(Array.isArray(cfg.operators) ? cfg.operators : DEFAULT_OPS); save(); recompute(); render(); }, 'w-syn-btn-ghost'));
    return bar;
  }
  function loadPreset(name) {
    const p = PROGRAMS[name];
    if (!p) return;
    state.src = p.src; state.tests = normTests(p.tests); state.eq.clear(); state.sel = null;
    save(); recompute(); render();
  }
  function editor() {
    const ta = h('textarea', { class: 'w-syn-textarea', rows: Math.max(8, state.src.split('\n').length + 1), spellcheck: 'false', 'aria-label': 'Method source' });
    ta.value = state.src;
    const box = h('div', { class: 'w-syn-editor' },
      h('p', { class: 'w-syn-note' }, 'One Java-style method using int, boolean, int[]; if/else, while, for, return; operators + - * / % << >> >>> & | ^ && || ! and comparisons; a.length, a[i], Math.abs/min/max.'),
      ta,
      h('div', { class: 'w-syn-toolbar' }, btn('Apply', () => { state.src = ta.value; state.editing = false; state.eq.clear(); state.sel = null; save(); recompute(); render(); })));
    return box;
  }

  function codeView(src, hl = [], hlClass = 'is-hl') {
    const pre = h('pre', { class: 'w-syn-code' });
    src.split('\n').forEach((ln, i) => {
      pre.appendChild(h('span', { class: 'w-syn-ln' + (hl.includes(i + 1) ? ' ' + hlClass : '') }, h('span', { class: 'w-syn-lno' }, String(i + 1)), ln || ' '));
    });
    return pre;
  }

  function testsPanel() {
    const box = h('div', { class: 'w-syn-lab-tests' });
    const params = data.program.params;
    box.appendChild(h('div', { class: 'w-syn-label' }, `Tests — inputs: ${params.map((p) => p.type + ' ' + p.name).join(', ') || '(none)'}`));
    const tbl = h('table', { class: 'w-syn-table' });
    tbl.appendChild(h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, 'inputs'), h('th', null, 'expected'), h('th', null, 'original gives'), h('th', { title: 'In test order, as in the book\'s process: mutants already killed by an earlier test are not run again' }, 'new kills'), h('th', { title: 'All mutants this test would kill on its own' }, 'kills (all)'), h('th', null, ''))));
    const tb = h('tbody');
    const po = proc();
    state.tests.forEach((t, i) => {
      const p = data.parsedTests[i];
      const out = data.origOut[i];
      const kills = po.total[i];
      const fresh = po.newKills[i];
      const ineffective = !!(fresh === 0 && p && p.args && data.rows.length);
      let verdict = '';
      if (p && p.exp && out) verdict = sameOutcome(out, { ...p.exp, argsAfter: out.argsAfter }) ? ' ✓' : ' ✗ fails!';
      const args = h('input', { type: 'text', class: 'w-syn-in', value: t.args, 'aria-label': `inputs of test ${i + 1}`, on: { change: (e) => { t.args = e.target.value; save(); recompute(); render(); } } });
      const exp = h('input', { type: 'text', class: 'w-syn-in w-syn-in-s', value: t.expect, placeholder: 'optional', 'aria-label': `expected output of test ${i + 1}`, on: { change: (e) => { t.expect = e.target.value; save(); recompute(); render(); } } });
      tb.appendChild(h('tr', { class: ineffective ? 'is-ineffective' : '' },
        h('td', { 'data-label': 'test' }, 't' + (i + 1)),
        h('td', { 'data-label': 'inputs' }, args),
        h('td', { 'data-label': 'expected' }, exp),
        h('td', { class: 'w-syn-mono', 'data-label': 'original gives' }, p && p.err ? h('span', { class: 'w-syn-bad' }, p.err) : (out ? formatOutcome(out) : ''), p && p.expErr ? h('span', { class: 'w-syn-bad' }, ' (' + p.expErr + ')') : '', verdict ? h('span', { class: verdict.includes('✓') ? 'w-syn-ok' : 'w-syn-bad' }, verdict) : ''),
        h('td', { 'data-label': 'new kills', title: ineffective ? (kills ? 'every mutant it kills was already dead: ineffective in the book\'s process' : 'kills no mutant: ineffective') : '' }, h('b', null, String(fresh)), ineffective ? h('span', { class: 'w-syn-warn' }, ' ineffective') : ''),
        h('td', { 'data-label': 'kills (all)' }, String(kills)),
        h('td', null, btn('×', () => { state.tests.splice(i, 1); save(); recompute(); render(); }, 'w-syn-btn-x', `remove test ${i + 1}`))));
    });
    tbl.appendChild(tb);
    tbl.className += ' w-syn-stack';
    box.appendChild(h('div', { class: 'w-syn-scroll' }, tbl));
    const nin = h('input', { type: 'text', class: 'w-syn-in', placeholder: params.map((p) => (p.type.endsWith('[]') ? '[1, 2]' : p.type === 'boolean' ? 'true' : '3')).join(', '), 'aria-label': 'inputs of a new test' });
    const addT = () => { if (!nin.value.trim() && params.length) return; state.tests.push({ args: nin.value, expect: '' }); save(); recompute(); render(); };
    nin.addEventListener('keydown', (e) => { if (e.key === 'Enter') addT(); });
    box.appendChild(h('div', { class: 'w-syn-toolbar' }, nin, btn('Add test', addT)));
    return box;
  }

  function opsPanel() {
    const box = h('div', { class: 'w-syn-ops' });
    box.appendChild(h('span', { class: 'w-syn-label' }, 'Mutation operators: '));
    for (const o of PROGRAM_OPERATORS) {
      const n = data.rows.filter((r) => r.m.op === o.id).length;
      const on = state.ops.has(o.id);
      box.appendChild(h('button', { type: 'button', class: 'w-syn-chip' + (on ? ' is-on' : ''), 'aria-pressed': on ? 'true' : 'false', title: `${o.name}: ${o.short}`, on: { click: () => { if (on) state.ops.delete(o.id); else state.ops.add(o.id); state.sel = null; save(); recompute(); render(); } } }, `${o.id}${on ? ' ' + n : ''}`));
    }
    if (data.stillborn.length) box.appendChild(h('details', { class: 'w-syn-note w-syn-stillborn' }, h('summary', null, `${data.stillborn.length} stillborn (rejected by the compiler, not counted)`),
      h('ul', null, data.stillborn.slice(0, 12).map((s) => h('li', null, `${s.op} line ${s.line}: `, h('code', null, s.before), ' → ', h('code', null, s.after), ` (${s.reason})`)))));
    return box;
  }

  function counts() {
    let killed = 0; let eq = 0; let eqButKilled = 0;
    for (const r of data.rows) {
      const k = killedBy(r).length > 0;
      const marked = state.eq.has(keyOf(r.m));
      if (k) { killed++; if (marked) eqButKilled++; } else if (marked) eq++;
    }
    return { total: data.rows.length, killed, eq, eqButKilled, alive: data.rows.length - killed - eq };
  }

  function scorePanel() {
    const c = counts();
    const denom = c.total - c.eq;
    const score = denom > 0 ? c.killed / denom : 0;
    const pct = Math.round(score * 1000) / 10;
    const box = h('div', { class: 'w-syn-score' });
    box.appendChild(h('div', { class: 'w-syn-score-nums' },
      h('span', null, h('b', null, String(c.total)), ' mutants'),
      h('span', { class: 'w-syn-ok' }, h('b', null, String(c.killed)), state.mode === 'weak' ? ' weakly killed' : ' killed'),
      h('span', null, h('b', null, String(c.alive)), ' alive'),
      h('span', { class: 'w-syn-muted' }, h('b', null, String(c.eq)), ' marked equivalent'),
      h('span', { class: 'w-syn-big' }, 'Mutation score = ', h('b', null, `${c.killed} / (${c.total} − ${c.eq}) = ${denom > 0 ? pct + '%' : '—'}`))));
    const bar = h('div', { class: 'w-syn-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct) }, h('div', { class: 'w-syn-bar-fill', style: `width:${Math.min(100, pct)}%` }));
    box.appendChild(bar);
    if (c.eqButKilled) box.appendChild(h('p', { class: 'w-syn-warn' }, `${c.eqButKilled} mutant(s) you marked equivalent are killed by a test — so they are not equivalent after all.`));
    if (c.total && denom > 0 && c.killed === denom) box.appendChild(h('p', { class: 'w-syn-ok' }, 'Mutation-adequate: every non-equivalent mutant is killed.'));
    return box;
  }

  function statusOf(r) {
    const k = killedBy(r);
    const marked = state.eq.has(keyOf(r.m));
    if (k.length) return { cls: 'is-killed', text: `killed by ${k.map((i) => 't' + (i + 1)).join(', ')}` };
    if (marked) return { cls: 'is-eq', text: 'equivalent (marked)' };
    if (state.mode === 'strong') {
      const weak = r.res.map((x, i) => (x && x.weak ? i : -1)).filter((i) => i >= 0);
      if (weak.length) return { cls: 'is-alive', text: `alive — infected by ${weak.map((i) => 't' + (i + 1)).join(', ')} but not propagated` };
    }
    const reachedBy = r.res.map((x, i) => (x && x.reached ? 't' + (i + 1) : null)).filter(Boolean);
    return { cls: 'is-alive', text: reachedBy.length ? `alive — reached by ${reachedBy.join(', ')} but never infected` : 'alive — never reached' };
  }

  function mutantList() {
    const box = h('div', { class: 'w-syn-mlist' });
    const seg = h('div', { class: 'w-syn-seg', role: 'group', 'aria-label': 'Filter mutants' });
    for (const f of ['all', 'alive', 'killed']) seg.appendChild(h('button', { type: 'button', class: state.filter === f ? 'is-on' : '', on: { click: () => { state.filter = f; render(); } } }, f));
    const obvious = data.rows.filter((r) => isObviousEquivalent(r.m) && !killedBy(r).length && !state.eq.has(keyOf(r.m)));
    box.appendChild(h('div', { class: 'w-syn-toolbar' }, h('span', { class: 'w-syn-label' }, 'Mutants'), seg,
      obvious.length ? btn(`Auto-mark ${obvious.length} obvious equivalent(s) (+e, −0)`, () => {
        obvious.forEach((r) => state.eq.add(keyOf(r.m)));
        state.note = `Marked ${obvious.length} mutant(s) that only insert a unary + or negate a literal 0: on ints these never change a value. That is a syntactic argument for these patterns only — real tools usually do not even generate them. Every other “equivalent” tick still needs your RIP argument.`;
        save(); render();
      }, 'w-syn-btn-ghost', 'Mark mutants that insert a unary + or turn 0 into -0') : ''));
    if (state.note) box.appendChild(h('p', { class: 'w-syn-note', role: 'status' }, state.note));
    const tbl = h('table', { class: 'w-syn-table w-syn-mtable' });
    tbl.appendChild(h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, 'op'), h('th', null, 'line'), h('th', null, 'change'), h('th', null, 'status'), h('th', null, 'equivalent?'))));
    const tb = h('tbody');
    for (const r of data.rows) {
      const stt = statusOf(r);
      const isK = stt.cls === 'is-killed';
      if (state.filter === 'alive' && isK) continue;
      if (state.filter === 'killed' && !isK) continue;
      const key = keyOf(r.m);
      const cb = h('input', { type: 'checkbox', checked: state.eq.has(key), 'aria-label': `mark mutant ${r.m.id} as equivalent`, on: { click: (e) => e.stopPropagation(), change: (e) => { if (e.target.checked) state.eq.add(key); else state.eq.delete(key); save(); render(); } } });
      const tr = h('tr', { class: `${stt.cls}${state.sel === r.m.id ? ' is-sel' : ''}`, tabindex: '0', on: {
        click: () => { state.sel = state.sel === r.m.id ? null : r.m.id; render(); },
        keydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); state.sel = state.sel === r.m.id ? null : r.m.id; render(); } },
      } },
      h('td', { 'data-label': '#' }, (r.m.label || 'M' + r.m.id)),
      h('td', { class: 'w-syn-mono', 'data-label': 'op', title: opGloss(r.m.op) || undefined }, h('abbr', { title: opGloss(r.m.op) || undefined }, r.m.op)),
      h('td', { 'data-label': 'line' }, String(r.m.line)),
      h('td', { class: 'w-syn-mono w-syn-change', 'data-label': 'change' }, h('del', null, r.m.before), ' → ', h('ins', null, r.m.after)),
      h('td', { 'data-label': 'status' }, stt.text),
      h('td', { 'data-label': 'equivalent?' }, cb));
      tb.appendChild(tr);
    }
    tbl.appendChild(tb);
    tbl.className += ' w-syn-stack';
    box.appendChild(h('div', { class: 'w-syn-scroll' + (compact ? ' w-syn-short' : ' w-syn-tall') }, tbl));
    const used = [...new Set(data.rows.map((r) => r.m.op))].filter((id) => opGloss(id));
    if (used.length) box.appendChild(h('p', { class: 'w-syn-note w-syn-legend' }, h('b', null, 'Operators: '), used.map((id, k) => [k ? ' · ' : '', h('abbr', { title: opGloss(id) }, id), ' = ' + opGloss(id).split(':')[0]])));
    return box;
  }

  function detail(r) {
    const m = r.m;
    const box = h('div', { class: 'w-syn-detail' });
    box.appendChild(h('div', { class: 'w-syn-label' }, `${m.label || 'Mutant M' + m.id} (${m.op}) — line ${m.line}: `, h('code', null, m.before), ' → ', h('code', null, m.after)));
    const mutLines = m.src.split('\n');
    const origLines = state.src.split('\n');
    const changed = mutLines.map((l, i) => (l !== origLines[i] ? i + 1 : 0)).filter(Boolean);
    box.appendChild(h('div', { class: 'w-syn-label' }, 'The mutant program (a separate program — one small change):'));
    box.appendChild(codeView(m.src, changed, 'is-mut'));
    const tbl = h('table', { class: 'w-syn-table' });
    tbl.appendChild(h('thead', null, h('tr', null, h('th', null, 'test'), h('th', { title: 'Does execution reach the mutated statement?' }, 'Reach'), h('th', { title: 'Is the program state different right after the mutated statement? (= weakly killed)' }, 'Infect'), h('th', { title: 'Is the final output different? (= strongly killed)' }, 'Propagate'), h('th', null, 'original'), h('th', null, 'mutant'))));
    const tb = h('tbody');
    r.res.forEach((x, i) => {
      if (!x) { tb.appendChild(h('tr', null, h('td', null, 't' + (i + 1)), h('td', { colspan: '5', class: 'w-syn-muted' }, 'inputs do not parse'))); return; }
      const mark = (b) => h('td', { class: b ? 'w-syn-yes' : 'w-syn-no' }, b ? '✓' : '✗');
      tb.appendChild(h('tr', { class: state.selTest === i ? 'is-sel' : '', tabindex: '0', on: { click: () => { state.selTest = i; render(); } } },
        h('td', null, `t${i + 1} (${state.tests[i].args})`), mark(x.reached), mark(x.weak), mark(x.strong),
        h('td', { class: 'w-syn-mono' }, formatOutcome(x.orig)), h('td', { class: 'w-syn-mono' }, formatOutcome(x.mut))));
    });
    tbl.appendChild(tb);
    box.appendChild(h('div', { class: 'w-syn-scroll' }, tbl));
    box.appendChild(searchPanel(r));
    const x = r.res[state.selTest] || r.res.find(Boolean);
    if (x) box.appendChild(ripExplain(x, state.selTest < r.res.length && r.res[state.selTest] ? state.selTest : r.res.indexOf(x)));
    return box;
  }

  function searchPanel(r) {
    const box = h('div', { class: 'w-syn-toolbar' });
    const params = data.program.params;
    box.appendChild(btn('Search small inputs for a killing test', () => {
      state.search = { id: r.m.id, mode: state.mode, result: searchSmallInputs(data.an, r.m, params, state.mode) };
      render();
    }, 'w-syn-btn-ghost', 'Try every input of a small domain on this mutant'));
    const s = state.search;
    if (s && s.id === r.m.id && s.mode === state.mode) {
      if (s.result.found) {
        const txt = argsText(s.result.found);
        box.appendChild(h('span', { role: 'status' }, `Input (${txt}) ${s.mode === 'weak' ? 'weakly' : 'strongly'} kills it — so it is not equivalent. `,
          btn('Add as a test', () => { state.tests.push({ args: txt, expect: '' }); state.search = null; save(); recompute(); render(); })));
      } else {
        box.appendChild(h('span', { role: 'status', class: 'w-syn-note' }, `No input in the small domain (${SMALL_DOMAIN_TEXT}; ${s.result.tried} tried${s.result.exhaustive ? '' : ', sampled'}) ${s.mode === 'weak' ? 'weakly' : 'strongly'} kills it. That is evidence, not proof: equivalence is undecidable in general. Argue it with RIP — is the infection or propagation condition unsatisfiable?`));
      }
    }
    return box;
  }

  function stateText(rec) {
    if (!rec) return '(not reached)';
    if (rec.crash) return `crashes: ${rec.crash}`;
    const parts = [];
    if ('val' in rec) parts.push(`condition = ${rec.val}`);
    if ('ret' in rec) parts.push(`returns ${formatValue(rec.ret)}`);
    parts.push(Object.entries(rec.vars || {}).map(([k, v]) => `${k}=${formatValue(v)}`).join(', '));
    return parts.filter(Boolean).join('; ');
  }
  function ripExplain(x, i) {
    const p = h('div', { class: 'w-syn-rip' });
    const t = 't' + (i + 1);
    if (!x.reached) { p.appendChild(h('p', null, `${t} never executes the mutated statement, so original and mutant behave identically (no Reachability ⇒ no kill).`)); return p; }
    if (!x.weak) { p.appendChild(h('p', null, `${t} reaches the mutated statement, but right after it the state is the same in both programs (no Infection). Try inputs that make the changed part compute a different value.`)); return p; }
    p.appendChild(h('p', null, `${t}: state right after the mutated statement${x.infectAt > 0 ? ` (execution #${x.infectAt + 1} of it)` : ''}:`));
    p.appendChild(h('div', { class: 'w-syn-states' },
      h('div', null, h('b', null, 'original: '), h('code', null, stateText(x.oRec))),
      h('div', null, h('b', null, 'mutant: '), h('code', null, stateText(x.mRec)))));
    if (x.strong) p.appendChild(h('p', { class: 'w-syn-ok' }, `The difference propagates to the output (${formatOutcome(x.orig)} vs ${formatOutcome(x.mut)}): ${t} strongly kills the mutant.`));
    else p.appendChild(h('p', { class: 'w-syn-warn' }, `Infected but not propagated: the output is the same (${formatOutcome(x.orig)}). ${t} kills this mutant only under weak mutation.`));
    return p;
  }

  recompute();
  render();
  return { destroy() { clear(el); } };
}
