// lg-fsm-guards — logic coverage of a state machine's transitions (book §3.5): a rebuilt
// memory-seat FSM. Pick a transition, get CACC tests for its trigger+guard predicate with
// the reachability prefix and the expected post-state computed from the whole machine.
import { h, s, clear, tryLine, safeMount, seg, btn, tf, uid } from './dom.js';
import { memorySeat as M } from './programs.js';
import { makeModel, minimalSet, check } from './criteria.js';
import { evaluate } from './expr.js';

function pathTo(target) {
  // BFS from Driver 1 using each transition's "all clauses true" input
  const prev = new Map([[1, null]]); const q = [1];
  while (q.length) {
    const x = q.shift();
    if (x === target) break;
    for (const t of M.transitions.filter((u) => u.from === x)) {
      const vals = t.clauses.map(() => true);
      if (!evaluate(t.ast, vals)) continue;
      const inp = M.inputFor(t, vals, { gearPark: true });
      const st = M.step(x, inp);
      if (st.ambiguous || st.next !== t.to || prev.has(t.to)) continue;
      prev.set(t.to, { from: x, t }); q.push(t.to);
    }
  }
  const steps = []; let cur = target;
  while (prev.get(cur)) { const p = prev.get(cur); steps.unshift(p.t); cur = p.from; }
  return steps;
}
const describe = (inp) => {
  const pressed = M.inputNames.filter((k) => inp[k]);
  return `${pressed.length ? 'press ' + pressed.join(' + ') : 'press nothing'}; gear ${inp.gearPark ? 'Park' : 'Drive'}; ignition ${inp.ignitionOn ? 'on' : 'off'}`;
};

function mountFsm(el, cfg, ctx) {
  const compact = !!ctx.inDrawer;
  const st = { tid: M.transitions.some((t) => t.id === cfg.transition) ? cfg.transition : '3-4', crit: ['PC', 'CACC', 'GICC'].includes(cfg.criterion) ? cfg.criterion : 'CACC', gearDefault: cfg.gearPark === false ? false : true };
  clear(el);
  el.appendChild(tryLine(cfg.try || 'choose a transition. The table gives tests for its predicate, the inputs that realise them, and the state the machine should end up in — watch for false tests that accidentally fire another transition.'));
  const wrap = h('div', { class: 'w-lg-split' });
  const pic = h('div', { class: 'w-lg-fsmpic' });
  const panel = h('div', { class: 'w-lg-cpanel' });
  wrap.appendChild(pic); wrap.appendChild(panel);
  el.appendChild(wrap);
  const mid = uid('lg-fa');

  function drawFsm() {
    clear(pic);
    const W = compact ? 300 : 380; const H = compact ? 230 : 280;
    const P = (id) => { const x = M.states.find((q) => q.id === id); return [x.x * (W - 80) + 40, x.y * (H - 50) + 25]; };
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'w-lg-fsvg', role: 'img', 'aria-label': 'Memory seat state machine' });
    svg.appendChild(s('defs', null, s('marker', { id: mid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'w-lg-harrow' }))));
    const sel = M.transitions.find((t) => t.id === st.tid);
    const pairs = [...new Set(M.transitions.map((t) => `${t.from}-${t.to}`))];
    for (const pr of pairs) {
      const [a, b] = pr.split('-').map(Number);
      const [x1, y1] = P(a); const [x2, y2] = P(b);
      const dx = x2 - x1; const dy = y2 - y1; const len = Math.hypot(dx, dy);
      const nx = -dy / len; const ny = dx / len; const off = 14;
      const sx = x1 + dx * (22 / len) + nx * 6; const sy = y1 + dy * (22 / len) + ny * 6;
      const ex = x2 - dx * (24 / len) + nx * 6; const ey = y2 - dy * (24 / len) + ny * 6;
      const cx = (x1 + x2) / 2 + nx * off; const cy = (y1 + y2) / 2 + ny * off;
      const active = sel && `${sel.from}-${sel.to}` === pr;
      const path = s('path', { d: `M${sx},${sy} Q${cx},${cy} ${ex},${ey}`, class: 'w-lg-fedge' + (active ? ' w-lg-factive' : ''), 'marker-end': `url(#${mid})` });
      const first = M.transitions.find((t) => `${t.from}-${t.to}` === pr);
      path.addEventListener('click', () => { st.tid = first.id; render(); });
      svg.appendChild(path);
    }
    for (const q of M.states) {
      const [x, y] = P(q.id);
      const g = s('g', null, s('circle', { cx: x, cy: y, r: 19, class: 'w-lg-fnode' + (sel && (sel.from === q.id) ? ' w-lg-fpre' : sel && sel.to === q.id ? ' w-lg-fpost' : '') }),
        s('text', { x, y: y + 5, 'text-anchor': 'middle', class: 'w-lg-htext' }, String(q.id)), s('title', null, q.name));
      svg.appendChild(g);
    }
    pic.appendChild(svg);
    pic.appendChild(h('div', { class: 'w-lg-small w-lg-muted' }, M.states.map((q) => `${q.id} = ${q.name}`).join(' · ')));
  }

  function render() {
    drawFsm();
    clear(panel);
    const sel = h('select', { class: 'w-lg-select', 'aria-label': 'Transition' }, M.transitions.map((t) => h('option', { value: t.id, selected: t.id === st.tid }, `${t.from} → ${t.to}: ${t.expr.replace(/&&/g, '∧').replace(/\|\|/g, '∨')}`)));
    sel.addEventListener('change', () => { st.tid = sel.value; render(); });
    panel.appendChild(sel);
    panel.appendChild(h('div', { class: 'w-lg-ctl' }, seg(['PC', 'CACC', 'GICC'].map((c) => ({ value: c, label: c })), st.crit, (v) => { st.crit = v; render(); }, 'Criterion'),
      h('label', { class: 'w-lg-small' }, h('input', { type: 'checkbox', checked: st.gearDefault, on: { change: (e) => { st.gearDefault = e.target.checked; render(); } } }), ' don’t-care gear = Park')));
    const t = M.transitions.find((x) => x.id === st.tid) || M.transitions[0];
    const m = makeModel(t.expr, { names: t.clauses.map((c) => c.replace(/ = /, '=')) });
    const rows = minimalSet(m, st.crit);
    const res = check(m, st.crit, rows);
    const prefix = pathTo(t.from);
    panel.appendChild(h('div', { class: 'w-lg-small' }, h('b', null, 'Prefix (reach state ' + t.from + '): '), 'put gear in Park and press Button1 (from any start state this lands in 1)',
      prefix.map((u) => ` → ${describe(M.inputFor(u, u.clauses.map(() => true), { gearPark: true }))} (→ ${u.to})`).join('')));
    const tab = h('table', { class: 'w-lg-table' });
    tab.appendChild(h('thead', null, h('tr', null, h('th', null, '#'), m.names.map((nm) => h('th', null, nm)), h('th', null, 'p'), h('th', { class: 'w-lg-left' }, 'test inputs'), h('th', null, 'expected'))));
    const tb = h('tbody');
    for (const r of rows) {
      const vals = m.rows[r - 1].vals; const p = m.p(r);
      const inp = M.inputFor(t, vals, { gearPark: st.gearDefault });
      const stp = M.step(t.from, inp);
      let note = '';
      if (stp.ambiguous) note = '⚠ two transitions enabled — ambiguous model';
      else if (!p && stp.next !== t.from) note = `⚠ another transition fires (${stp.fired.map((f) => f.from + '→' + f.to).join(', ')})`;
      tb.appendChild(h('tr', { class: note ? 'w-lg-warnrow' : null }, h('td', { class: 'w-lg-muted' }, r), vals.map((v) => h('td', null, tf(v))), h('td', null, tf(p)),
        h('td', { class: 'w-lg-left w-lg-small' }, describe(inp)),
        h('td', null, h('b', null, stp.ambiguous ? '?' : String(stp.next)), note ? h('div', { class: 'w-lg-small w-lg-warn' }, note) : null)));
    }
    tab.appendChild(tb);
    panel.appendChild(h('div', { class: 'w-lg-scroll' }, tab));
    panel.appendChild(h('div', { class: 'w-lg-small w-lg-muted' }, `${st.crit}: ${res.metCount}/${res.feasibleCount} requirements met by these ${rows.length} tests` + (res.infeasibleCount ? `, ${res.infeasibleCount} infeasible` : '') +
      '. Expected output = post-state when p is true, pre-state when p is false — unless another transition happens to fire.'));
  }
  render();
  return { destroy() { clear(el); } };
}

export default {
  type: 'lg-fsm-guards',
  title: 'State machine guards: logic coverage of FSM transitions',
  demo: { transition: '3-4', criterion: 'CACC' },
  mount(el, config, ctx) { return safeMount(el, () => mountFsm(el, config || {}, ctx || {})); },
};
void btn;
