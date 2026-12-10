// gr-graph: the shared graph widget (SPEC §7). Modes: view | path | coverage.
import * as C from './core.js';
import { createGraphView } from './render.js';
import { h, safeMount, tryLine, button, select, peekLink } from './dom.js';

const TOUR_LABEL = { direct: 'direct tours only', sidetrip: 'allow sidetrips', detour: 'allow detours' };
const HOW_ICON = { direct: '✓', sidetrip: '↺', detour: '⤳' };

function normalisePaths(list) {
  if (!Array.isArray(list)) return [];
  return list.map((x, i) => (Array.isArray(x) ? { label: `p${i + 1}`, path: x.map(String) } : x && Array.isArray(x.path) ? { label: x.label || `p${i + 1}`, path: x.path.map(String) } : null)).filter(Boolean);
}

function mountGraph(el, config, ctx) {
  const g = C.makeGraph(config);
  const mode = ['view', 'path', 'coverage'].includes(config.mode) ? config.mode : 'view';
  const L = (id) => C.label(g, id);
  const fp = (p) => `[${p.map(L).join(', ')}]`;
  const cleanups = [];

  const defaultTry = {
    view: 'hover a node to see what it stands for' + (normalisePaths(config.highlight).length ? '; click a path chip to light it up on the graph.' : '.'),
    path: 'click nodes one after another to build a path. The checks below update after every click.',
    coverage: 'click nodes to build a test path, press “Add test path”, and watch the test requirements light up. Hover a requirement to see it on the graph.',
  };
  el.appendChild(tryLine(config.try || defaultTry[mode]));
  const main = h('div', { class: 'w-graphs-main' });
  const side = h('div', { class: 'w-graphs-side' });
  el.appendChild(main);

  let current = [];
  let tests = [];
  if (mode === 'coverage') {
    tests = normalisePaths(config.tests).map((x) => x.path).filter((p) => C.isTestPath(g, p));
    const saved = ctx.storage && ctx.storage.get ? ctx.storage.get('tests') : null;
    if (Array.isArray(saved) && saved.every((p) => Array.isArray(p) && C.isTestPath(g, p.map(String)))) tests = saved.map((p) => p.map(String));
  }
  let hoverPath = null;
  let pinned = null; // { path, cls }

  const view = createGraphView(
    { nodes: g.nodes, edges: g.edges },
    {
      height: config.height, compact: ctx.inDrawer, showDefUse: config.showDefUse,
      clickable: mode !== 'view',
      onNodeClick: (id) => clickNode(id),
      ariaLabel: config.ariaLabel || `graph with ${g.nodes.length} nodes and ${g.edges.length} edges`,
    },
  );
  main.appendChild(view.el);
  main.appendChild(side);

  const legend = h('div', { class: 'w-graphs-legend' },
    h('span', null, h('span', { class: 'w-graphs-lg-init' }), ' initial node'),
    h('span', null, h('span', { class: 'w-graphs-lg-final' }), ' final node'),
    g.initInferred || g.finInferred ? h('span', { class: 'w-graphs-muted' }, '(inferred from the edges)') : null);

  const msg = h('div', { class: 'w-graphs-msg', 'aria-live': 'polite' });
  const say = (text, kind = '') => { msg.textContent = text; msg.className = `w-graphs-msg ${kind ? `is-${kind}` : ''}`; };

  function paint() {
    view.clear();
    if (pinned) view.highlightPath(pinned.path, pinned.cls || 'ok');
    if (hoverPath) view.highlightPath(hoverPath, 'hl');
    if (current.length) {
      view.highlightPath(current, 'on');
      view.setNodeClass(current[current.length - 1], 'cur');
    }
  }

  // each mode installs its own refresh (block-scoped functions are not visible here)
  let refresh = () => paint();
  function clickNode(id) {
    if (mode === 'view') return;
    if (!current.length) { current = [id]; say(''); }
    else {
      const last = current[current.length - 1];
      if (!g.has(last, id)) { view.flash(id); say(`There is no edge (${L(last)}, ${L(id)}) — a path can only follow edges.`, 'bad'); return; }
      current = [...current, id];
      say('');
    }
    refresh();
  }
  const undo = () => { current = current.slice(0, -1); say(''); refresh(); };
  const clear = () => { current = []; say(''); refresh(); };

  // ------------------------------------------------------------------ view mode
  if (mode === 'view') {
    const chips = normalisePaths(config.highlight);
    if (chips.length) {
      const row = h('div', { class: 'w-graphs-chips' });
      chips.forEach((c) => {
        const b = h('button', { type: 'button', class: 'w-graphs-chip', title: fp(c.path) }, `${c.label}: ${fp(c.path)}`);
        b.addEventListener('click', () => {
          const on = pinned && pinned.path === c.path;
          pinned = on ? null : { path: c.path, cls: 'ok' };
          row.querySelectorAll('.w-graphs-chip').forEach((x) => x.classList.remove('is-on'));
          if (!on) b.classList.add('is-on');
          paint();
        });
        b.addEventListener('mouseenter', () => { hoverPath = c.path; paint(); });
        b.addEventListener('mouseleave', () => { hoverPath = null; paint(); });
        row.appendChild(b);
      });
      side.appendChild(row);
    } else side.remove();
    el.appendChild(legend);
    paint();
    return { destroy() { cleanups.forEach((f) => f()); } };
  }

  // ------------------------------------------------------------------ path builder (shared)
  const pathLine = h('div', { class: 'w-graphs-pathline' });
  const controls = h('div', { class: 'w-graphs-toolbar' }, button('Undo', undo, { title: 'remove the last node' }), button('Clear', clear, { class: 'is-ghost' }));
  side.append(h('div', { class: 'w-graphs-h' }, mode === 'path' ? 'Your path' : 'Build a test path'), pathLine, controls, msg);

  // ------------------------------------------------------------------ path mode
  if (mode === 'path') {
    const checks = h('ul', { class: 'w-graphs-checks' });
    const goalBox = h('div', { class: 'w-graphs-goal' });
    const tourBox = h('div', { class: 'w-graphs-tourbox' });
    side.append(checks, tourBox, goalBox);
    const target = Array.isArray(config.tourTarget) ? config.tourTarget.map(String) : null;
    const challenge = config.challenge;
    const CHALLENGES = {
      path: 'Build any path of length 3 or more.',
      simple: 'Build a simple path of length 3 or more.',
      prime: 'Build a prime path (a simple path that cannot be extended at either end).',
      test: 'Build a test path: start at an initial node, end at a final node.',
      'round-trip': 'Build a round trip: a prime path that starts and ends at the same node.',
      'not-simple': 'Build a path that is NOT simple (some node repeats in the middle).',
    };
    const row = (okv, title, why, concept) => h('li', { class: okv ? 'is-yes' : 'is-no' },
      h('span', { class: 'w-graphs-mark', 'aria-hidden': 'true' }, okv ? '✓' : '✗'),
      h('span', null, concept ? peekLink(ctx, concept, title) : title, why ? h('span', { class: 'w-graphs-why' }, ` — ${why}`) : null));
    function update() {
      paint();
      pathLine.textContent = current.length ? `${fp(current)}  (length ${current.length - 1})` : 'Click a node to start.';
      checks.innerHTML = '';
      tourBox.innerHTML = '';
      if (!current.length) { goalBox.innerHTML = challenge && CHALLENGES[challenge] ? '' : ''; if (challenge && CHALLENGES[challenge]) goalBox.append(h('b', null, 'Goal: '), CHALLENGES[challenge]); return; }
      const c = C.classify(g, current);
      const rep = current.find((x, i) => current.indexOf(x) !== i && !(i === current.length - 1 && x === current[0]));
      checks.append(
        row(c.valid, 'a path', 'every consecutive pair is an edge', 'graph-model'),
        row(c.simple, 'simple', c.simple ? (c.cycle ? 'no repeats except first = last' : 'no node repeats') : `node ${L(rep)} repeats inside the path`, 'simple-paths'),
        row(c.prime, 'prime', c.prime ? (c.cycle ? 'a simple cycle can never be extended' : 'cannot be extended at either end') : !c.simple ? 'not simple, so not prime' : [c.extendStart.length ? `extend at the start with ${c.extendStart.map(L).join(' or ')}` : '', c.extendEnd.length ? `extend at the end with ${c.extendEnd.map(L).join(' or ')}` : ''].filter(Boolean).join('; '), 'prime-paths'),
        row(c.test, 'a test path', c.test ? 'starts at an initial node and ends at a final node' : [!c.startsInitial ? `${L(current[0])} is not an initial node` : '', !c.endsFinal ? `${L(current[current.length - 1])} is not a final node` : ''].filter(Boolean).join('; '), 'test-path'),
        row(c.roundTrip, 'a round trip', c.roundTrip ? 'a prime path that returns to its start' : 'needs to be prime and start = end', 'round-trip-coverage'),
      );
      if (target) {
        const m = { direct: C.tourMatch(current, target, 'direct'), sidetrip: C.tourMatch(current, target, 'sidetrip'), detour: C.tourMatch(current, target, 'detour') };
        tourBox.append(h('div', { class: 'w-graphs-h' }, 'Does your path tour ', h('code', null, fp(target)), '?'),
          h('ul', { class: 'w-graphs-checks' },
            row(!!m.direct, 'directly', 'the subpath appears exactly, in one piece', 'tours-sidetrips-detours'),
            row(!!m.sidetrip, 'with sidetrips', 'every edge of it appears, in order (loops back to the same node allowed)', null),
            row(!!m.detour, 'with detours', 'every node of it appears, in order (edges may be skipped)', null)));
      }
      goalBox.innerHTML = '';
      if (challenge && CHALLENGES[challenge]) {
        const done = {
          path: c.valid && c.length >= 3, simple: c.simple && c.length >= 3, prime: c.prime, test: c.test, 'round-trip': c.roundTrip, 'not-simple': c.valid && !c.simple,
        }[challenge];
        goalBox.append(h('b', null, 'Goal: '), CHALLENGES[challenge], ' ', done ? h('span', { class: 'w-graphs-badge is-ok' }, 'done!') : '');
      }
    }
    el.appendChild(legend);
    refresh = update;
    update();
    return { destroy() { cleanups.forEach((f) => f()); } };
  }

  // ------------------------------------------------------------------ coverage mode
  const allowed = Array.isArray(config.criteria) && config.criteria.length
    ? config.criteria.filter((c) => C.CRITERIA[c])
    : [config.criterion && C.CRITERIA[config.criterion] ? config.criterion : 'NC', ...['NC', 'EC', 'EPC', 'PPC'].filter((c) => c !== config.criterion)];
  const hasDU = C.variables(g).length > 0;
  const critList = allowed.filter((c) => (C.DATAFLOW.has(c) ? hasDU : true));
  let crit = config.criterion && critList.includes(config.criterion) ? config.criterion : critList[0] || 'NC';
  let touring = ['direct', 'sidetrip', 'detour'].includes(config.touring) ? config.touring : 'direct';
  let varFilter = config.var ? String(config.var) : '';

  const addBtn = button('Add test path', () => {
    if (!C.isTestPath(g, current)) return;
    tests = [...tests, current]; current = []; save(); say('Added.', 'ok'); update();
  });
  controls.appendChild(addBtn);
  const testsBox = h('div', { class: 'w-graphs-tests' });
  const settings = h('div', { class: 'w-graphs-toolbar' });
  const summary = h('div', { class: 'w-graphs-summary' });
  const trBox = h('div', { class: 'w-graphs-trs' });
  const bottom = h('div', { class: 'w-graphs-bottom' }, settings, summary, trBox);
  side.append(h('div', { class: 'w-graphs-h' }, 'Test set T'), testsBox,
    h('div', { class: 'w-graphs-toolbar' },
      button('Suggest a test set', () => { const trs = currentTRs(); if (!trs) return; const r = C.suggestTests(g, trs); tests = r.tests; save(); say(r.unreachable.length ? `${r.unreachable.length} requirement(s) cannot be extended to a test path.` : `Built with the book's method: extend the longest unmet requirement to a test path, repeat, then drop redundant tests.`, 'ok'); update(); }, { class: 'is-ghost', title: 'let the widget build test paths for this criterion' }),
      button('Clear tests', () => { tests = []; save(); update(); }, { class: 'is-ghost' })));
  el.appendChild(bottom);
  el.appendChild(legend);

  function save() { try { if (ctx.storage && ctx.storage.set) ctx.storage.set('tests', tests); } catch { /* ignore */ } }
  function currentTRs() {
    if (crit === 'SPC') return C.requirements(g, 'SPC', { specified: normalisePaths(config.specified).map((x) => x.path) });
    return C.requirements(g, crit, { v: varFilter || null });
  }
  function rebuildSettings() {
    settings.innerHTML = '';
    if (critList.length > 1) settings.append(h('label', { class: 'w-graphs-lbl' }, 'Criterion ', select(critList.map((c) => ({ value: c, label: `${c} — ${C.CRITERIA[c].name}` })), crit, (v) => { crit = v; rebuildSettings(); update(); }, 'coverage criterion')));
    else settings.append(h('span', { class: 'w-graphs-lbl' }, 'Criterion: ', peekLink(ctx, C.CRITERIA[crit].concept, `${crit} — ${C.CRITERIA[crit].name}`)));
    if (config.touring !== 'fixed') settings.append(h('label', { class: 'w-graphs-lbl' }, 'Touring ', select(Object.entries(TOUR_LABEL).map(([value, label]) => ({ value, label })), touring, (v) => { touring = v; update(); }, 'touring rule')));
    if (C.DATAFLOW.has(crit)) settings.append(h('label', { class: 'w-graphs-lbl' }, 'Variable ', select([{ value: '', label: 'all variables' }, ...C.variables(g).map((v) => ({ value: v, label: v }))], varFilter, (v) => { varFilter = v; update(); }, 'variable')));
  }

  function update() {
    paint();
    pathLine.textContent = current.length ? `${fp(current)}` : 'Click a node to start a test path.';
    const isTP = current.length && C.isTestPath(g, current);
    addBtn.disabled = !isTP;
    addBtn.title = isTP ? 'add this path to T' : current.length ? 'a test path must start at an initial node and end at a final node' : 'build a path first';
    testsBox.innerHTML = '';
    if (!tests.length) testsBox.appendChild(h('div', { class: 'w-graphs-muted' }, 'No tests yet.'));
    tests.forEach((t, i) => {
      const chip = h('span', { class: `w-graphs-chip ${pinned && pinned.path === t ? 'is-on' : ''}`, tabindex: '0', role: 'button', title: 'click to show on the graph' }, `t${i + 1}: ${fp(t)}`,
        h('button', { type: 'button', class: 'w-graphs-x', 'aria-label': `remove test ${i + 1}`, onclick: (ev) => { ev.stopPropagation(); tests = tests.filter((_, j) => j !== i); if (pinned && pinned.path === t) pinned = null; save(); update(); } }, '×'));
      const toggle = () => { pinned = pinned && pinned.path === t ? null : { path: t, cls: 'ok' }; update(); };
      chip.addEventListener('click', toggle);
      chip.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') toggle(); });
      testsBox.appendChild(chip);
    });
    trBox.innerHTML = '';
    const trs = currentTRs();
    if (trs === null) {
      summary.innerHTML = '';
      summary.append(h('div', { class: 'w-graphs-msg is-bad' }, 'This graph has a cycle, so it has infinitely many paths: complete path coverage cannot be satisfied. That is exactly why the book turns to prime paths.'));
      return;
    }
    const cov = C.coverage(g, trs, tests, touring);
    const pct = trs.length ? Math.round((100 * cov.met) / trs.length) : 100;
    summary.innerHTML = '';
    summary.append(
      h('div', { class: 'w-graphs-bar', role: 'progressbar', 'aria-valuenow': String(pct), 'aria-valuemin': '0', 'aria-valuemax': '100' }, h('span', { style: `width:${pct}%` })),
      h('div', null, h('b', null, `${cov.met} / ${trs.length}`), ` test requirements met for ${crit}`, cov.complete && trs.length ? h('span', { class: 'w-graphs-badge is-ok' }, ` T satisfies ${crit}!`) : null,
        !trs.length ? h('span', { class: 'w-graphs-muted' }, ' (no requirements: anything satisfies it)') : null),
    );
    const sidetripped = cov.results.filter((r) => r.hit && r.hit.how !== 'direct').length;
    if (sidetripped) summary.append(h('div', { class: 'w-graphs-muted' }, `${sidetripped} met only with a ${touring === 'detour' ? 'sidetrip or detour' : 'sidetrip'} (amber). Best-effort touring accepts that only when a direct tour is infeasible.`));
    const list = h('ul', { class: 'w-graphs-trlist' });
    for (const r of cov.results) {
      const how = r.hit ? r.hit.how : null;
      const li = h('li', { class: `w-graphs-tr ${how ? `is-${how}` : 'is-unmet'}`, tabindex: '0' },
        h('span', { class: 'w-graphs-mark', 'aria-hidden': 'true' }, how ? HOW_ICON[how] : '○'),
        h('span', { class: 'w-graphs-trlabel' }, r.tr.label),
        r.tr.alts.length > 1 ? h('span', { class: 'w-graphs-muted' }, ` any of ${r.tr.alts.length} du-paths`) : null,
        r.hit ? h('span', { class: 'w-graphs-muted' }, ` by t${r.hit.test + 1}${how !== 'direct' ? ` (${how})` : ''}`) : null);
      li.title = r.tr.alts.map(fp).join('\n');
      const on = () => { hoverPath = r.hit ? r.hit.alt : r.tr.alts[0]; paint(); };
      const off = () => { hoverPath = null; paint(); };
      li.addEventListener('mouseenter', on); li.addEventListener('mouseleave', off);
      li.addEventListener('focus', on); li.addEventListener('blur', off);
      list.appendChild(li);
    }
    trBox.appendChild(list);
  }
  rebuildSettings();
  refresh = update;
  update();
  return { destroy() { cleanups.forEach((f) => f()); } };
}

export default {
  type: 'gr-graph',
  title: 'Graph explorer (view / build paths / coverage)',
  demo: {
    nodes: [{ id: '0', initial: true }, { id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }, { id: '5' }, { id: '6', final: true }],
    edges: [['0', '1'], ['0', '4'], ['1', '2'], ['1', '5'], ['2', '3'], ['3', '1'], ['4', '4'], ['4', '6'], ['5', '6']].map(([from, to]) => ({ from, to })),
    mode: 'coverage', criterion: 'PPC', criteria: ['NC', 'EC', 'EPC', 'PPC', 'CRTC'], height: 320,
  },
  mount: safeMount(mountGraph),
};
