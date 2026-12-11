// isp-combinator: edit an input domain model, pick a combination strategy (ACoC, ECC, PWC, TWC,
// BCC, MBCC), see the generated tests, the size formula, a pair-coverage heatmap, constraints,
// and which other criteria the generated set happens to satisfy (subsumption, live).
// Optional (backward-compatible) extras:
//   mode: 'build' | build: true  — a "Build it yourself" view: the learner appends test rows and the
//                                  badges / heatmap judge which criteria the hand-made set satisfies;
//   goal: { criterion, t?, max?, text? } — goal line for the build view (e.g. PWC in at most 6 tests);
//   fault: { when: [[ci, bi], ...], label?, hidden? } — a planted interaction fault that fails only
//                                  when all listed blocks meet in one test; shows "caught by" per criterion;
//   challenge: ['step', ...]      — a numbered challenge strip at the top.
import { h, clear, safeMount, tryLine, colorClass, storageGet, storageSet } from './ui.js';
import {
  CRITERIA, CRITERION_NAMES, normalizeModel, generate, formula, requirementCount, pairCounts, pairKey,
  forbiddenPairs, satisfies, makeChecker, normalizeFault, faultHits, faultCatch, normalizeTests, goalStatus,
} from './combinatorics.js';
import { PRESETS } from './presets.js';

export const combinatorDemo = { preset: 'triangle', criterion: 'PWC', presets: ['abc', 'triangle', 'triangle-mbcc', 'triangle-geo', 'search', 'web'] };

const MAX_ROWS = 300;
const MAX_HEAT_BLOCKS = 32;
const MAX_BUILT = 60;
const narrowScreen = () => { try { return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(max-width: 480px)').matches; } catch { return false; } };

function cloneRaw(src) {
  return {
    chars: (src.chars || []).map((c) => ({
      name: c.name,
      blocks: (c.blocks || []).map((b) => (b && typeof b === 'object' ? { label: String(b.label), value: b.value ?? null } : { label: String(b), value: null })),
      base: Array.isArray(c.base) ? c.base.slice() : Number.isInteger(c.base) ? [c.base] : [0],
    })),
    constraints: (src.constraints || []).map((k) => ({ kind: k.kind, a: k.a.slice(), b: k.b.slice() })),
  };
}

function mountCombinator(el, config, ctx) {
  el.classList.add('w-isp', 'w-isp-comb');
  const presetIds = Array.isArray(config.presets) ? config.presets.filter((p) => PRESETS[p]) : [];
  const startPreset = PRESETS[config.preset] ? config.preset : null;
  const fromConfig = Array.isArray(config.chars) ? { chars: config.chars, constraints: config.constraints || [] } : null;
  const initialRaw = cloneRaw(fromConfig || PRESETS[startPreset || 'abc']);
  const initialModel = normalizeModel(initialRaw); // validate early: a bad config renders an error
  if (config.fault) normalizeFault(initialModel, config.fault);
  const buildable = config.mode === 'build' || config.build === true;
  const goal = config.goal && typeof config.goal === 'object' ? config.goal : null;
  if (goal && goal.criterion && !CRITERIA.includes(goal.criterion)) throw new Error(`goal: unknown criterion ${goal.criterion}`);
  const challenge = Array.isArray(config.challenge) ? config.challenge.map(String).slice(0, 6) : [];

  const editable = config.editable !== false;
  const show = { heatmap: true, constraints: true, compare: true, ...(config.show || {}) };
  const allowed = Array.isArray(config.criteria) ? config.criteria.filter((c) => CRITERIA.includes(c)) : CRITERIA;
  const saved = storageGet(ctx, 'state', null);
  const state = {
    raw: saved && saved.raw ? saved.raw : initialRaw,
    preset: saved && saved.preset !== undefined ? saved.preset : (fromConfig ? null : startPreset || 'abc'),
    crit: saved && allowed.includes(saved.crit) ? saved.crit : (allowed.includes(config.criterion) ? config.criterion : allowed[0]),
    t: saved && saved.t ? saved.t : Number(config.t) || 2,
    heat: saved && typeof saved.heat === 'boolean' ? saved.heat : config.heatmap !== false && !ctx.inDrawer && !narrowScreen(),
    view: buildable ? (saved && (saved.view === 'build' || saved.view === 'gen') ? saved.view : (config.mode === 'build' ? 'build' : 'gen')) : 'gen',
    built: saved && Array.isArray(saved.built) ? saved.built : [],
    pick: saved && Array.isArray(saved.pick) ? saved.pick : [],
    revealed: !!(saved && saved.revealed),
  };
  try { normalizeModel(state.raw); } catch { state.raw = initialRaw; }

  const root = h('div');
  el.appendChild(root);
  const persist = () => storageSet(ctx, 'state', state);

  function setRaw(raw, presetId) { state.raw = raw; state.preset = presetId; persist(); render(); }

  function render() {
    clear(root);
    let model;
    try { model = normalizeModel(state.raw); } catch (e) { root.appendChild(h('div.w-isp-error', null, String(e.message))); model = null; }
    root.appendChild(tryLine(config.try || (state.view === 'build'
      ? 'Build your own test set: choose one block per characteristic and add the row. The badges and the pair map show which criteria your set satisfies.'
      : 'Pick a criterion and watch the test set change. Then edit blocks, pick base choices (click a block under BCC/MBCC) or add a constraint, and see how the count and the pair coverage react.')));
    if (challenge.length) root.appendChild(h('div.w-isp-challenge', null, h('b', null, 'Challenge'), h('ol', null, challenge.map((x) => h('li', null, x)))));
    if (buildable) {
      const seg = h('div.w-isp-seg.w-isp-views', { role: 'group', 'aria-label': 'view' });
      [['build', 'Build it yourself'], ['gen', 'Generate with a criterion']].forEach(([v, lab]) => seg.appendChild(h('button', { type: 'button', class: state.view === v ? 'is-on' : '', 'aria-pressed': String(state.view === v), onclick: () => { state.view = v; persist(); render(); } }, lab)));
      root.appendChild(h('div.w-isp-toolbar', null, seg));
    }

    // ---- preset bar
    if (presetIds.length) {
      const sel = h('select', { 'aria-label': 'load an example model', onchange: (e) => { const id = e.target.value; if (PRESETS[id]) setRaw(cloneRaw(PRESETS[id]), id); } },
        h('option', { value: '' }, '— load an example —'),
        presetIds.map((id) => h('option', { value: id, selected: state.preset === id ? 'selected' : null }, PRESETS[id].title)));
      root.appendChild(h('div.w-isp-toolbar', null, h('span.w-isp-muted', null, 'Example:'), sel,
        h('button.w-isp-btn.w-isp-btn-ghost', { type: 'button', onclick: () => setRaw(cloneRaw(fromConfig || PRESETS[startPreset || 'abc']), fromConfig ? null : (startPreset || 'abc')) }, 'reset')));
    }
    if (!model) {
      root.appendChild(h('button.w-isp-btn', { type: 'button', onclick: () => setRaw(cloneRaw(initialRaw), fromConfig ? null : (startPreset || 'abc')) }, 'reset the model'));
      return;
    }
    let fault = null;
    if (config.fault) {
      try { fault = normalizeFault(model, config.fault); } catch { root.appendChild(h('div.w-isp-notebox', null, 'The planted fault no longer fits the edited model, so it is switched off. Reset the model to bring it back.')); }
    }
    if (fault) root.appendChild(faultPanel(fault));
    if (state.view === 'build') { renderBuild(model, fault); return; }

    // ---- criterion bar
    const critBar = h('div.w-isp-seg.w-isp-crits', { role: 'group', 'aria-label': 'coverage criterion' });
    allowed.forEach((c) => critBar.appendChild(h('button', { type: 'button', class: c === state.crit ? 'is-on' : '', 'aria-pressed': String(c === state.crit), title: CRITERION_NAMES[c], onclick: () => { state.crit = c; persist(); render(); } }, c)));
    const critRow = h('div.w-isp-toolbar', null, critBar);
    if (state.crit === 'TWC') {
      const Q = model.chars.length;
      critRow.appendChild(h('label.w-isp-muted', null, 't = ', h('input.w-isp-num', { type: 'number', min: '1', max: String(Q), value: String(Math.min(state.t, Q)), 'aria-label': 't for t-wise',
        onchange: (e) => { const n = Math.max(1, Math.min(Q, Number(e.target.value) | 0)); state.t = n; persist(); render(); } })));
    }
    root.appendChild(critRow);
    root.appendChild(h('div.w-isp-critname', null, CRITERION_NAMES[state.crit], ' Coverage', state.crit === 'TWC' ? ` (t = ${Math.min(state.t, model.chars.length)})` : ''));

    // ---- model editor
    root.appendChild(charEditor(model));
    if (show.constraints && !ctx.inDrawer) root.appendChild(constraintEditor(model));

    // ---- generate
    let res;
    try { res = generate(model, state.crit, state.t); } catch (e) { root.appendChild(h('div.w-isp-error', null, String(e.message))); return; }
    const f = formula(model, state.crit, state.t);
    const nTests = res.tests ? res.tests.length : res.total;
    const boundWord = { exact: '=', min: '≥ (lower bound)', max: '≤ (upper bound)' }[f.bound];
    const summary = h('div.w-isp-summary');
    summary.appendChild(h('div.w-isp-big', null, h('b', null, String(nTests)), nTests === 1 ? ' test' : ' tests'));
    summary.appendChild(h('div', null,
      h('div', null, 'Formula: ', h('span.w-isp-mono', null, `${f.symbolic} = ${f.expr} = ${f.value}`), ` ${boundWord}`),
      f.book && f.book !== `${f.symbolic}` && !f.book.endsWith(`= ${f.value}`) ? h('div.w-isp-muted', null, `The book writes ${f.book}; the tighter bound shown here uses the two (or t) largest characteristics.`) : null,
      h('div.w-isp-muted', null, f.note),
      reqLine(model, res)));
    root.appendChild(summary);
    if (state.crit === 'PWC' || state.crit === 'TWC' || state.crit === 'ECC') root.appendChild(h('p.w-isp-note', null, 'Generated by a greedy algorithm (each new test grabs as many still-uncovered combinations as it can). It always reaches full coverage but is not guaranteed to find the smallest possible test set.'));
    const notes = (res.notes || []).slice(0, 6);
    if (state.crit === 'MBCC' && res.duplicates) notes.unshift({ kind: 'warn', text: `${res.duplicates} duplicate test(s) removed — that is why MBCC's formula is only an upper bound.` });
    notes.forEach((n) => root.appendChild(h('div.w-isp-notebox', { class: n.kind === 'bad' ? 'is-bad' : 'is-warn' }, n.text)));

    // ---- tests table
    if (res.tests) root.appendChild(testTable(model, res, fault));
    if (fault && res.tests) root.appendChild(caughtByRow(model, fault));

    // ---- satisfies (live subsumption)
    if (res.tests && show.compare) root.appendChild(satisfiesRow(model, res.tests));

    // ---- heatmap
    if (res.tests && show.heatmap && model.chars.length >= 2) {
      root.appendChild(h('div.w-isp-toolbar', null, h('button.w-isp-btn', { type: 'button', 'aria-expanded': String(state.heat), onclick: () => { state.heat = !state.heat; persist(); render(); } }, state.heat ? 'Hide pair coverage' : 'Show pair coverage heatmap')));
      if (state.heat) root.appendChild(heatmap(model, res.tests));
    }
  }

  function reqLine(model, res) {
    const crit = state.crit;
    const Q = model.chars.length;
    if (crit === 'BCC' || crit === 'MBCC') {
      const bases = model.chars.map((c) => (crit === 'BCC' ? [c.base[0]] : c.base));
      return h('div.w-isp-muted', null, 'Base choices: ', model.chars.map((c, i) => `${c.name} = ${bases[i].map((b) => c.blocks[b].label).join(' / ')}`).join(' · '));
    }
    const tt = crit === 'ECC' ? 1 : crit === 'PWC' ? Math.min(2, Q) : crit === 'ACoC' ? Q : Math.min(state.t, Q);
    const word = tt === 1 ? 'blocks' : tt === Q && crit === 'ACoC' ? 'combinations' : tt === 2 ? 'pairs' : `${tt}-tuples`;
    const total = requirementCount(model, crit === 'TWC' ? 'TWC' : crit, tt);
    const inf = crit === 'ACoC' ? res.infeasibleCount : (res.infeasible || []).length;
    return h('div.w-isp-muted', null, `Test requirements: ${total} ${word}${inf ? `, of which ${inf} infeasible` : ''}.`);
  }

  // ---------------- characteristic editor
  function charEditor(model) {
    const box = h('div.w-isp-chars');
    const raw = state.raw;
    const crit = state.crit;
    const baseMode = crit === 'BCC' ? 'single' : crit === 'MBCC' ? 'multi' : null;
    raw.chars.forEach((c, ci) => {
      const row = h('div.w-isp-charrow');
      if (editable) {
        row.appendChild(h('input.w-isp-name', { type: 'text', value: c.name, 'aria-label': `name of characteristic ${ci + 1}`,
          onchange: (e) => { c.name = e.target.value.trim() || `C${ci + 1}`; state.preset = null; persist(); render(); } }));
      } else row.appendChild(h('span.w-isp-name', null, c.name));
      const chips = h('div.w-isp-chiprow');
      c.blocks.forEach((b, bi) => {
        const isBase = (c.base || [0]).includes(bi) && (baseMode !== 'single' || (c.base || [0])[0] === bi);
        const label = [b.label, b.value !== null && b.value !== undefined && b.value !== '' && b.value !== b.label ? h('span.w-isp-val', null, ` ${b.value}`) : null];
        if (baseMode) {
          chips.appendChild(h('button.w-isp-chip.w-isp-chipbtn', { type: 'button', class: `${colorClass(bi)} ${isBase ? 'is-base' : ''}`, 'aria-pressed': String(isBase), title: isBase ? 'base choice (click to change)' : 'click to make this a base choice',
            onclick: () => {
              if (baseMode === 'single') c.base = [bi, ...(c.base || []).filter((x) => x !== bi)];
              else if ((c.base || []).includes(bi)) { if (c.base.length > 1) c.base = c.base.filter((x) => x !== bi); } else c.base = [...(c.base || []), bi];
              persist(); render();
            } }, isBase ? '★ ' : '', label));
        } else chips.appendChild(h('span.w-isp-chip', { class: colorClass(bi) }, label));
      });
      row.appendChild(chips);
      if (editable) {
        const txt = c.blocks.map((b) => b.label).join(', ');
        row.appendChild(h('input.w-isp-blocksin', { type: 'text', value: txt, 'aria-label': `blocks of ${c.name}, comma separated`, title: 'blocks, comma separated',
          onchange: (e) => {
            const labels = e.target.value.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10);
            if (!labels.length) { render(); return; }
            const old = new Map(c.blocks.map((b) => [b.label, b.value]));
            c.blocks = labels.map((l) => ({ label: l, value: old.has(l) ? old.get(l) : null }));
            c.base = (c.base || [0]).filter((x) => x < c.blocks.length); if (!c.base.length) c.base = [0];
            raw.constraints = raw.constraints.filter((k) => k.a[1] < (raw.chars[k.a[0]]?.blocks.length ?? 0) && k.b[1] < (raw.chars[k.b[0]]?.blocks.length ?? 0));
            state.preset = null; persist(); render();
          } }));
        row.appendChild(h('button.w-isp-btn.w-isp-btn-ghost', { type: 'button', 'aria-label': `remove ${c.name}`, title: 'remove characteristic', disabled: raw.chars.length <= 1 ? 'disabled' : null,
          onclick: () => {
            raw.chars.splice(ci, 1);
            raw.constraints = raw.constraints.filter((k) => k.a[0] !== ci && k.b[0] !== ci).map((k) => ({ ...k, a: [k.a[0] > ci ? k.a[0] - 1 : k.a[0], k.a[1]], b: [k.b[0] > ci ? k.b[0] - 1 : k.b[0], k.b[1]] }));
            state.preset = null; persist(); render();
          } }, '✕'));
      }
      box.appendChild(row);
    });
    if (editable && raw.chars.length < 8) {
      box.appendChild(h('button.w-isp-btn', { type: 'button', onclick: () => { raw.chars.push({ name: `C${raw.chars.length + 1}`, blocks: [{ label: 'b1', value: null }, { label: 'b2', value: null }], base: [0] }); state.preset = null; persist(); render(); } }, '+ characteristic'));
    }
    if (baseMode) box.appendChild(h('p.w-isp-note', null, baseMode === 'single' ? '★ = base choice. Click a block to make it the base choice of its characteristic.' : '★ = base choices. Click blocks to add or remove base choices (at least one per characteristic).'));
    return box;
  }

  // ---------------- constraint editor
  function constraintEditor(model) {
    const box = h('details.w-isp-cons', { open: model.constraints.length ? 'open' : null });
    box.appendChild(h('summary', null, `Constraints (${model.constraints.length})`));
    const raw = state.raw;
    const name = (ci, bi) => `${model.chars[ci].name} = ${model.chars[ci].blocks[bi].label}`;
    const ul = h('ul.w-isp-conslist');
    raw.constraints.forEach((k, i) => {
      if (!model.chars[k.a[0]] || !model.chars[k.b[0]] || !model.chars[k.a[0]].blocks[k.a[1]] || !model.chars[k.b[0]].blocks[k.b[1]]) return;
      ul.appendChild(h('li', null, h('span.w-isp-mono', null, name(...k.a)), k.kind === 'requires' ? ' requires ' : ' never with ', h('span.w-isp-mono', null, name(...k.b)),
        h('button.w-isp-btn.w-isp-btn-ghost', { type: 'button', 'aria-label': 'remove constraint', onclick: () => { raw.constraints.splice(i, 1); state.preset = null; persist(); render(); } }, '✕')));
    });
    box.appendChild(ul);
    if (model.chars.length >= 2) {
      const opts = () => model.chars.flatMap((c, ci) => c.blocks.map((b, bi) => h('option', { value: `${ci}:${bi}` }, `${c.name} = ${b.label}`)));
      const selA = h('select', { 'aria-label': 'first block' }, opts());
      const selK = h('select', { 'aria-label': 'constraint kind' }, h('option', { value: 'never' }, 'never with'), h('option', { value: 'requires' }, 'requires'));
      const selB = h('select', { 'aria-label': 'second block' }, opts());
      if (model.chars.length > 1) selB.value = `1:0`;
      const msg = h('span.w-isp-muted');
      box.appendChild(h('div.w-isp-toolbar', null, selA, selK, selB, h('button.w-isp-btn', { type: 'button', onclick: () => {
        const [a0, a1] = selA.value.split(':').map(Number), [b0, b1] = selB.value.split(':').map(Number);
        if (a0 === b0) { msg.textContent = 'Pick blocks of two different characteristics.'; return; }
        raw.constraints.push({ kind: selK.value, a: [a0, a1], b: [b0, b1] }); state.preset = null; persist(); render();
      } }, 'add'), msg));
      box.appendChild(h('p.w-isp-note', null, '"never with" forbids one pair of blocks. "requires" means: whenever the first block is chosen, the second characteristic must take exactly that block.'));
    }
    return box;
  }

  // ---------------- test table
  function testTable(model, res, fault) {
    const tests = res.tests;
    const meta = res.meta || null;
    const table = h('table.w-isp-table.w-isp-tests');
    table.appendChild(h('thead', null, h('tr', null, h('th', null, '#'), model.chars.map((c) => h('th', null, c.name)), meta ? h('th', null, 'role') : null, fault ? h('th', null, 'result') : null)));
    const tb = h('tbody');
    tests.slice(0, MAX_ROWS).forEach((t, r) => {
      const m = meta ? meta[r] : null;
      tb.appendChild(h('tr', { class: m && m.role === 'base' ? 'is-base' : '' },
        h('td.w-isp-muted', null, String(r + 1)),
        t.map((b, c) => {
          const blk = model.chars[c].blocks[b];
          const varied = m && m.varied === c;
          const repaired = m && m.repaired && m.repaired.includes(c);
          return h('td', { class: `${varied ? 'is-varied' : ''} ${repaired ? 'is-repaired' : ''}`, title: varied ? 'varied from the base test' : repaired ? 'changed to satisfy a constraint' : null },
            h('span.w-isp-dot', { class: colorClass(b) }), blk.label, blk.value !== null && blk.value !== blk.label ? h('span.w-isp-val', null, ` ${blk.value}`) : null);
        }),
        m ? h('td.w-isp-muted', null, m.role === 'base' ? `base ${model.chars.some((c) => c.base.length > 1) && state.crit === 'MBCC' ? m.baseIndex + 1 : ''}` : m.repaired ? 'varied + repaired' : 'varied') : null,
        fault ? resultCell(t, fault) : null));
    });
    table.appendChild(tb);
    const wrap = h('div.w-isp-scroll', null, table);
    if (tests.length > MAX_ROWS) wrap.appendChild(h('p.w-isp-note', null, `Showing the first ${MAX_ROWS} of ${tests.length} tests.`));
    if (!tests.length) wrap.appendChild(h('p.w-isp-note', null, 'No feasible tests.'));
    return wrap;
  }

  // ---------------- planted fault
  function resultCell(test, fault) {
    const fails = faultHits(test, fault);
    return h('td', { class: fails ? 'w-isp-fail' : 'w-isp-pass' }, fails ? '✗ FAILS' : 'pass');
  }
  function faultPanel(fault) {
    const shown = !fault.hidden || state.revealed;
    return h('div.w-isp-fault', null,
      h('b', null, 'Planted fault: '),
      shown ? fault.label : 'the program fails for one specific combination of blocks. Which criteria\'s tests trigger it?',
      fault.hidden && !state.revealed ? h('button.w-isp-btn.w-isp-btn-ghost', { type: 'button', onclick: () => { state.revealed = true; persist(); render(); } }, 'reveal the trigger') : null);
  }
  function caughtByRow(model, fault) {
    const row = h('div.w-isp-sat', null, h('span.w-isp-muted', null, 'Generated sets that catch this fault: '));
    for (const r of faultCatch(model, fault, allowed, state.t)) {
      row.appendChild(h('span.w-isp-badge', { class: r.caught ? 'is-ok' : 'is-bad', title: r.caught ? `${r.failing.length} of ${r.size} tests fail` : `none of its ${r.size} tests triggers the fault` },
        r.caught ? '✓ ' : '✗ ', r.crit, h('small', null, ` ${r.failing.length}/${r.size}`)));
    }
    return row;
  }

  // ---------------- build-it-yourself view
  function renderBuild(model, fault) {
    const Q = model.chars.length;
    const checker = makeChecker(model);
    const tests = normalizeTests(model, state.built);
    const pick = model.chars.map((c, ci) => (Number.isInteger(state.pick[ci]) && state.pick[ci] < c.blocks.length ? state.pick[ci] : 0));
    state.pick = pick; // the selects below edit this array in place
    const goalCrit = goal && goal.criterion ? goal.criterion : null;
    // base choices matter for the BCC / MBCC badges: let the learner set them
    const saveCrit = state.crit;
    state.crit = goalCrit === 'MBCC' ? 'MBCC' : 'BCC';
    root.appendChild(charEditor(model));
    state.crit = saveCrit;
    if (show.constraints && !ctx.inDrawer && model.constraints.length) root.appendChild(constraintEditor(model));

    if (goal) {
      const g = goalStatus(model, tests, goal);
      const what = goal.text || `Satisfy ${CRITERION_NAMES[g.crit]} Coverage${g.max ? ` with at most ${g.max} tests` : ''}.`;
      const status = g.ok ? 'Goal reached ✓' : !g.satisfied ? `${g.covered} of ${g.required} requirements met so far` : !g.within ? `${g.crit} satisfied, but with ${tests.length} tests — can you do it in ${g.max}?` : `${g.infeasible} test(s) break a constraint`;
      root.appendChild(h('div.w-isp-goal', { class: g.ok ? 'is-ok' : '' }, h('b', null, 'Goal: '), what, h('div', null, status)));
    }

    // composer: one select per characteristic, then "add test"
    const msg = h('span.w-isp-muted', { 'aria-live': 'polite' });
    const comp = h('div.w-isp-composer');
    model.chars.forEach((c, ci) => {
      comp.appendChild(h('label.w-isp-pickc', null, h('span', null, c.name),
        h('select', { 'aria-label': `block of ${c.name} for the new test`, onchange: (e) => { pick[ci] = Number(e.target.value); persist(); } },
          c.blocks.map((b, bi) => h('option', { value: String(bi), selected: pick[ci] === bi ? 'selected' : null }, b.label)))));
    });
    const add = () => {
      const row = pick.slice();
      if (tests.length >= MAX_BUILT) { msg.textContent = `At most ${MAX_BUILT} tests.`; return; }
      if (tests.some((x) => x.join(',') === row.join(','))) { msg.textContent = 'That test is already in your set.'; return; }
      state.built = [...tests, row]; persist(); render();
    };
    comp.appendChild(h('button.w-isp-btn', { type: 'button', onclick: add }, '+ add test'));
    comp.appendChild(h('button.w-isp-btn.w-isp-btn-ghost', { type: 'button', disabled: tests.length ? null : 'disabled', onclick: () => { state.built = []; persist(); render(); } }, 'clear all'));
    comp.appendChild(msg);
    root.appendChild(comp);

    // the learner's table
    const table = h('table.w-isp-table.w-isp-tests');
    table.appendChild(h('thead', null, h('tr', null, h('th', null, '#'), model.chars.map((c) => h('th', null, c.name)), fault ? h('th', null, 'result') : null, h('th', null, h('span.w-isp-sr', null, 'remove')))));
    const tb = h('tbody');
    tests.forEach((t, r) => {
      const bad = !checker.feasible(t);
      tb.appendChild(h('tr', { class: bad ? 'is-missed' : '', title: bad ? 'breaks a constraint' : null },
        h('td.w-isp-muted', null, String(r + 1)),
        t.map((b, c) => { const blk = model.chars[c].blocks[b]; return h('td', null, h('span.w-isp-dot', { class: colorClass(b) }), blk.label, blk.value !== null && blk.value !== blk.label ? h('span.w-isp-val', null, ` ${blk.value}`) : null); }),
        fault ? resultCell(t, fault) : null,
        h('td', null, h('button.w-isp-btn.w-isp-btn-ghost', { type: 'button', 'aria-label': `remove test ${r + 1}`, onclick: () => { state.built = tests.filter((_, i) => i !== r); persist(); render(); } }, '✕'))));
    });
    table.appendChild(tb);
    const wrap = h('div.w-isp-scroll', null, table);
    if (!tests.length) wrap.appendChild(h('p.w-isp-note', null, 'No tests yet — pick a block for each characteristic above and press "+ add test".'));
    root.appendChild(h('div.w-isp-big', null, h('b', null, String(tests.length)), tests.length === 1 ? ' test in your set' : ' tests in your set'));
    root.appendChild(wrap);
    if (fault && tests.length) {
      const n = tests.filter((t) => faultHits(t, fault)).length;
      root.appendChild(h('div.w-isp-notebox', { class: n ? '' : 'is-bad' }, n ? `Your set catches the planted fault: ${n} test(s) fail.` : 'Your set does not trigger the planted fault — every test passes.'));
    }
    if (show.compare) root.appendChild(satisfiesRow(model, tests, true));
    if (show.heatmap && Q >= 2) {
      root.appendChild(h('div.w-isp-toolbar', null, h('button.w-isp-btn', { type: 'button', 'aria-expanded': String(state.heat), onclick: () => { state.heat = !state.heat; persist(); render(); } }, state.heat ? 'Hide pair coverage' : 'Show pair coverage heatmap')));
      if (state.heat) root.appendChild(heatmap(model, tests));
    }
  }

  // ---------------- satisfies row
  function satisfiesRow(model, tests, own = false) {
    const Q = model.chars.length;
    const row = h('div.w-isp-sat', null, h('span.w-isp-muted', null, own ? 'Your test set satisfies: ' : 'This test set also satisfies: '));
    const items = [['ECC'], ['PWC'], ['TWC', 3], ['BCC'], ['MBCC'], ['ACoC']];
    for (const [c, t] of items) {
      if (c === 'TWC' && Q < 4) continue; // t = 3 with 3 chars is ACoC
      if (c === 'MBCC' && !model.chars.some((x) => x.base.length > 1)) continue; // identical to BCC then
      if (c === 'ACoC' && model.chars.reduce((p, x) => p * x.blocks.length, 1) > 20000) continue;
      let s;
      try { s = satisfies(model, tests, c, t || 2); } catch { continue; }
      const label = c === 'TWC' ? '3-wise' : c;
      row.appendChild(h('span.w-isp-badge', { class: s.ok ? 'is-ok' : 'is-bad', title: `${s.covered} of ${s.required} requirements met` }, s.ok ? '✓ ' : '✗ ', label, h('small', null, ` ${s.covered}/${s.required}`)));
    }
    return row;
  }

  // ---------------- heatmap
  function heatmap(model, tests) {
    const nBlocks = model.chars.reduce((s, c) => s + c.blocks.length, 0);
    if (nBlocks > MAX_HEAT_BLOCKS) return h('p.w-isp-note', null, `Too many blocks (${nBlocks}) to draw the pair map; it is shown for up to ${MAX_HEAT_BLOCKS} blocks.`);
    const counts = pairCounts(model, tests);
    const forb = forbiddenPairs(model);
    const checker = makeChecker(model);
    const Q = model.chars.length;
    const cells = []; // [ci, bi]
    model.chars.forEach((c, ci) => c.blocks.forEach((_, bi) => cells.push([ci, bi])));
    let covered = 0, needed = 0;
    for (let i = 0; i < Q; i++) for (let j = i + 1; j < Q; j++) for (let a = 0; a < model.chars[i].blocks.length; a++) for (let b = 0; b < model.chars[j].blocks.length; b++) {
      const k = pairKey(i, a, j, b);
      const assign = new Array(Q).fill(-1); assign[i] = a; assign[j] = b;
      if (forb.has(k) || !checker.complete(assign)) continue;
      needed++; if (counts.get(k)) covered++;
    }
    const table = h('table.w-isp-heat', { 'aria-label': 'pair coverage map' });
    const hr1 = h('tr', null, h('th', { colspan: '2' }));
    model.chars.forEach((c, ci) => hr1.appendChild(h('th.w-isp-heatgroup', { colspan: String(c.blocks.length), class: ci % 2 ? 'is-alt' : '' }, c.name)));
    const hr2 = h('tr', null, h('th', { colspan: '2' }));
    cells.forEach(([ci, bi]) => hr2.appendChild(h('th.w-isp-heatcol', { class: ci % 2 ? 'is-alt' : '', title: `${model.chars[ci].name} = ${model.chars[ci].blocks[bi].label}` }, model.chars[ci].blocks[bi].label)));
    table.appendChild(h('thead', null, hr1, hr2));
    const tb = h('tbody');
    cells.forEach(([ci, bi], r) => {
      const tr = h('tr');
      if (bi === 0) tr.appendChild(h('th.w-isp-heatgroup', { rowspan: String(model.chars[ci].blocks.length), class: ci % 2 ? 'is-alt' : '' }, model.chars[ci].name));
      tr.appendChild(h('th.w-isp-heatrow', { class: ci % 2 ? 'is-alt' : '' }, model.chars[ci].blocks[bi].label));
      cells.forEach(([cj, bj]) => {
        if (ci === cj) { tr.appendChild(h('td.is-self')); return; }
        const k = pairKey(ci, bi, cj, bj);
        const assign = new Array(Q).fill(-1); assign[ci] = bi; assign[cj] = bj;
        const infeasible = forb.has(k) || !checker.complete(assign);
        const n = counts.get(k) || 0;
        const desc = `${model.chars[ci].name}=${model.chars[ci].blocks[bi].label} with ${model.chars[cj].name}=${model.chars[cj].blocks[bj].label}`;
        tr.appendChild(h('td', { class: infeasible ? 'is-inf' : n ? 'is-hit' : 'is-miss', title: infeasible ? `${desc}: infeasible` : `${desc}: covered by ${n} test(s)` }, infeasible ? '×' : String(n)));
      });
      tb.appendChild(tr);
      void r;
    });
    table.appendChild(tb);
    return h('div', null,
      h('div.w-isp-muted', null, `Pairs covered: ${covered} of ${needed} feasible pairs${covered === needed ? ' — every pair is covered ✓' : ''}. Each cell counts the tests that use both blocks; × = infeasible pair.`),
      h('div.w-isp-scroll', null, table));
  }

  render();
  return { destroy() { clear(el); } };
}

export const combinator = {
  type: 'isp-combinator',
  title: 'Combination strategy lab (ACoC/ECC/PWC/TWC/BCC/MBCC)',
  demo: combinatorDemo,
  mount: safeMount('Combination lab', mountCombinator),
};
