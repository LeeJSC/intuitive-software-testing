// gr-dataflow: code + CFG with defs/uses; pick a variable, see its du-paths, run tests, compare ADC/AUC/ADUPC.
import * as C from './core.js';
import { PROGRAMS, programGraph } from './programs.js';
import { createGraphView } from './render.js';
import { h, safeMount, tryLine, button, select, peekLink } from './dom.js';

function mountDataflow(el, config, ctx) {
  const P = PROGRAMS[config.program || 'avgpos'];
  if (!P) throw new Error(`unknown program "${config.program}" (known: ${Object.keys(PROGRAMS).join(', ')})`);
  const gcfg = programGraph(P);
  const g = C.makeGraph(gcfg);
  const vars = C.variables(g);
  let v = config.var && vars.includes(config.var) ? config.var : vars.includes('i') ? 'i' : vars[0];
  let crit = ['ADC', 'AUC', 'ADUPC'].includes(config.criterion) ? config.criterion : 'AUC';
  const presets = P.tests.map((inp) => ({ inp, label: P.describe(inp), ...P.run(inp) }));
  let chosen = new Set(Array.isArray(config.tests) ? config.tests.filter((i) => Number.isInteger(i) && i >= 0 && i < presets.length) : [0]);
  const custom = [];
  let hover = null;

  el.appendChild(tryLine(config.try || 'pick a variable, tick some tests, and compare how many requirements All-Defs, All-Uses and All-du-Paths ask for. Hover a du-path to see it in the code and on the graph.'));
  // optional numbered challenge strip: { steps: [text], goal: { var, criterion, maxTests } }
  const ch = config.challenge && Array.isArray(config.challenge.steps) ? config.challenge : null;
  const chStatus = h('span', { class: 'w-graphs-muted', 'aria-live': 'polite' });
  if (ch) {
    el.appendChild(h('div', { class: 'w-graphs-challenge' }, h('b', null, 'Challenge '), chStatus,
      h('ol', null, ...ch.steps.map((t) => h('li', null, String(t))))));
  }
  const top = h('div', { class: 'w-graphs-main' });
  const pre = h('pre', { class: 'w-graphs-code' });
  const lineEls = P.code.map((line, i) => { const ln = h('span', { class: 'w-graphs-cl' }, h('span', { class: 'w-graphs-ln' }, String(i + 1).padStart(2, ' ')), ` ${line}`); pre.append(ln, '\n'); return ln; });
  const view = createGraphView(gcfg, { height: config.height || 380, compact: ctx.inDrawer, showDefUse: true, onNodeHover: (id) => { lightLines(id ? nodeLines(id) : [], 'is-hl'); } });
  top.append(h('div', { class: 'w-graphs-codecol' }, pre), view.el);
  el.appendChild(top);

  const settings = h('div', { class: 'w-graphs-toolbar' });
  const testsBox = h('div', { class: 'w-graphs-chips' });
  const form = h('div', { class: 'w-graphs-toolbar' });
  const summary = h('div', { class: 'w-graphs-summary' });
  const table = h('div', { class: 'w-graphs-scroll' });
  el.append(settings, h('div', { class: 'w-graphs-h' }, 'Tests (tick to include in T)'), testsBox, form, summary, table);

  const nodeLines = (id) => (P.nodes.find((n) => n.id === id) || { lines: [] }).lines;
  const lightLines = (lines, cls) => lineEls.forEach((l, i) => l.classList.toggle(cls, lines.includes(i + 1)));
  function paint() {
    view.clear();
    if (hover) { view.highlightPath(hover, 'hl'); lightLines([...new Set(hover.flatMap(nodeLines))], 'is-hl'); } else lightLines([], 'is-hl');
  }

  // custom input form
  const fields = P.inputs.map((f) => h('input', { type: 'text', class: 'w-graphs-input', placeholder: f.placeholder, 'aria-label': f.name, size: 10 }));
  form.append(h('span', { class: 'w-graphs-muted' }, 'Your own test: '), ...P.inputs.flatMap((f, i) => [h('label', { class: 'w-graphs-lbl' }, `${f.name} `, fields[i])]),
    button('Run it', () => {
      const inp = Object.fromEntries(P.inputs.map((f, i) => [f.name, fields[i].value]));
      try { const r = P.run(inp); custom.push({ inp, label: P.describe(inp), ...r }); chosen.add(presets.length + custom.length - 1); update(); }
      catch (e) { summary.textContent = `Could not run: ${e.message}`; }
    }));

  function rebuildSettings() {
    settings.innerHTML = '';
    settings.append(h('label', { class: 'w-graphs-lbl' }, 'Variable ', select(vars.map((x) => ({ value: x, label: x })), v, (x) => { v = x; update(); }, 'variable')));
    const seg = h('div', { class: 'w-graphs-seg' });
    for (const c of ['ADC', 'AUC', 'ADUPC']) seg.appendChild(h('button', { type: 'button', class: c === crit ? 'is-on' : '', onclick: () => { crit = c; rebuildSettings(); update(); } }, c));
    settings.append(seg, peekLink(ctx, C.CRITERIA[crit].concept, `what is ${crit}?`));
  }

  function update() {
    const all = [...presets, ...custom];
    testsBox.innerHTML = '';
    all.forEach((t, i) => {
      const id = `t${i + 1}`;
      const cb = h('input', { type: 'checkbox', checked: chosen.has(i), onchange: (e) => { if (e.target.checked) chosen.add(i); else chosen.delete(i); update(); } });
      const lab = h('label', { class: `w-graphs-chip ${chosen.has(i) ? 'is-on' : ''}`, title: `path ${C.fmtPath(g, t.path)} → returns ${t.output}` }, cb, ` ${id} ${t.label} → ${t.output}`);
      lab.addEventListener('mouseenter', () => { hover = t.path; paint(); });
      lab.addEventListener('mouseleave', () => { hover = null; paint(); });
      testsBox.appendChild(lab);
    });
    const tests = [...chosen].map((i) => all[i]).filter(Boolean).map((t) => t.path);
    const idxOf = [...chosen].filter((i) => all[i]);
    const groups = C.duGroups(g, C.duPaths(g, v));
    const tour = (path) => C.evaluate(g, { alts: [path], v }, tests, 'sidetrip');
    const status = new Map(groups.distinct.map((d) => [d.path.join(','), tour(d.path)]));
    const st = (p) => status.get(p.join(','));
    const adc = groups.defPathSets.map((s) => s.paths.some((p) => st(p)));
    const auc = groups.defPairSets.map((s) => s.paths.some((p) => st(p)));
    const adupc = groups.distinct.map((d) => !!st(d.path));
    const cnt = (a) => `${a.filter(Boolean).length} / ${a.length}`;
    summary.innerHTML = '';
    summary.append(h('div', { class: 'w-graphs-tri' },
      ...[['ADC', 'All-Defs', 'one du-path per def', adc], ['AUC', 'All-Uses', 'one du-path per def–use pair', auc], ['ADUPC', 'All-du-Paths', 'every du-path', adupc]].map(([k, name, what, arr]) => h('div', { class: `w-graphs-tri-c ${k === crit ? 'is-on' : ''} ${arr.every(Boolean) ? 'is-done' : ''}` },
        h('b', null, `${k}  ${cnt(arr)}`), h('div', { class: 'w-graphs-muted' }, `${name}: ${what}`)))));
    if (ch && ch.goal) {
      const done = C.dataflowGoalMet(ch.goal, { v, crit, nTests: idxOf.length, met: { ADC: adc, AUC: auc, ADUPC: adupc } });
      chStatus.textContent = done ? '— done!' : '';
      chStatus.className = done ? 'w-graphs-badge is-ok' : 'w-graphs-muted';
    }
    // table of du-paths for v, grouped by def, then pair
    table.innerHTML = '';
    const tbl = h('table', { class: 'w-graphs-table' });
    tbl.appendChild(h('thead', null, h('tr', null, h('th', null, 'def'), h('th', null, 'use'), h('th', null, `du-path (${v})`), h('th', null, 'toured by'))));
    const tb = h('tbody');
    groups.defPathSets.forEach((ds, di) => {
      const pairs = groups.defPairSets.filter((p) => p.def === ds.def);
      let firstRow = true;
      pairs.forEach((pr) => {
        const pairMet = pr.paths.some((p) => st(p));
        pr.paths.forEach((p, pi) => {
          const hit = st(p);
          const need = crit === 'ADUPC' ? true : crit === 'AUC' ? pi === 0 : (firstRow && pi === 0);
          const met = crit === 'ADUPC' ? !!hit : crit === 'AUC' ? pairMet : adc[di];
          const tr = h('tr', { class: `${hit ? 'is-hit' : ''} ${need ? (met ? 'is-met' : 'is-need') : ''}`, tabindex: '0' },
            h('td', null, firstRow && pi === 0 ? `${ds.def}` : ''),
            h('td', null, pi === 0 ? (pr.use.edge ? `(${pr.use.edge[0]},${pr.use.edge[1]})` : pr.use.node) : ''),
            h('td', { class: 'w-graphs-mono' }, C.fmtPath(g, p)),
            h('td', null, hit ? `t${idxOf[hit.test] + 1}${hit.how !== 'direct' ? ' (sidetrip)' : ''}` : '—'));
          const on = () => { hover = p; paint(); }; const off = () => { hover = null; paint(); };
          tr.addEventListener('mouseenter', on); tr.addEventListener('mouseleave', off); tr.addEventListener('focus', on); tr.addEventListener('blur', off);
          tb.appendChild(tr);
          firstRow = false;
        });
      });
    });
    if (!groups.distinct.length) tb.appendChild(h('tr', null, h('td', { colspan: '4' }, `${v} has no du-paths (no def reaches a use).`)));
    tbl.appendChild(tb);
    table.appendChild(tbl);
    table.appendChild(h('p', { class: 'w-graphs-muted' }, crit === 'ADC' ? 'Bold rows: All-Defs needs just one row from each def group.' : crit === 'AUC' ? 'Bold rows: All-Uses needs one row from each (def, use) pair.' : 'All-du-Paths needs every row. Rows no input can execute are infeasible requirements.'));
    paint();
  }
  rebuildSettings();
  update();
  return {};
}

export default {
  type: 'gr-dataflow',
  title: 'Data flow explorer (defs, uses, du-paths, ADC/AUC/ADUPC)',
  demo: { program: 'avgpos', var: 'i', criterion: 'AUC', tests: [1, 3] },
  mount: safeMount(mountDataflow),
};
