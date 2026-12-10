// gr-code-to-cfg: code beside its control flow graph; hover a line ↔ node; replay sample executions.
import { CFG_TEMPLATES } from './programs.js';
import { createGraphView } from './render.js';
import { h, safeMount, tryLine, button } from './dom.js';

function mountCodeCfg(el, config, ctx) {
  const names = (Array.isArray(config.templates) && config.templates.length ? config.templates : config.template ? [config.template] : Object.keys(CFG_TEMPLATES)).map(String);
  for (const n of names) if (!CFG_TEMPLATES[n]) throw new Error(`unknown template "${n}" (known: ${Object.keys(CFG_TEMPLATES).join(', ')})`);
  let cur = config.template && names.includes(String(config.template)) ? String(config.template) : names[0];
  let timer = null;
  const stop = () => { if (timer) { clearInterval(timer); timer = null; } };

  el.appendChild(tryLine(config.try || 'hover a line of code to find its node (and a node to find its lines). Press a run button to watch one execution trace a path.'));
  const tabs = h('div', { class: 'w-graphs-seg', role: 'tablist' });
  if (names.length > 1) el.appendChild(tabs);
  const body = h('div', { class: 'w-graphs-main' });
  el.appendChild(body);
  const runsBox = h('div', { class: 'w-graphs-toolbar' });
  const lesson = h('p', { class: 'w-graphs-explain' });
  el.append(runsBox, lesson);

  let view = null; let lineEls = []; let T = null;
  function lightLines(lines, cls) { lineEls.forEach((l, i) => l.classList.toggle(cls, lines.includes(i + 1))); }
  function nodeLines(id) { const n = T.nodes.find((x) => x.id === id); return n ? n.lines : []; }

  function build() {
    stop();
    T = CFG_TEMPLATES[cur];
    tabs.innerHTML = '';
    names.forEach((n) => tabs.appendChild(h('button', { type: 'button', role: 'tab', 'aria-selected': String(n === cur), class: n === cur ? 'is-on' : '', onclick: () => { cur = n; build(); } }, CFG_TEMPLATES[n].title)));
    body.innerHTML = '';
    const pre = h('pre', { class: 'w-graphs-code' });
    lineEls = T.code.map((line, i) => {
      const ln = h('span', { class: 'w-graphs-cl', 'data-line': String(i + 1) }, h('span', { class: 'w-graphs-ln' }, String(i + 1).padStart(2, ' ')), ` ${line}`);
      ln.addEventListener('mouseenter', () => { const ids = T.nodes.filter((n) => n.lines.includes(i + 1)).map((n) => n.id); view.clear('hl'); ids.forEach((id) => view.setNodeClass(id, 'hl')); lightLines([i + 1], 'is-hl'); });
      ln.addEventListener('mouseleave', () => { view.clear('hl'); lightLines([], 'is-hl'); });
      pre.appendChild(ln); pre.appendChild(document.createTextNode('\n'));
      return ln;
    });
    const spec = {
      nodes: T.nodes.map((n, i) => ({ id: n.id, label: n.id, initial: i === 0, final: !T.edges.some((e) => e.from === n.id), note: `${n.text ? `${n.text} — ` : ''}line${n.lines.length > 1 ? 's' : ''} ${n.lines.join(', ')}${n.role ? ` (${n.role} node)` : ''}` })),
      edges: T.edges,
    };
    view = createGraphView(spec, { height: config.height || 260, compact: ctx.inDrawer, onNodeHover: (id) => { view.clear('hl'); lightLines(id ? nodeLines(id) : [], 'is-hl'); if (id) view.setNodeClass(id, 'hl'); } });
    body.append(h('div', { class: 'w-graphs-codecol' }, pre), view.el);
    runsBox.innerHTML = '';
    runsBox.appendChild(h('span', { class: 'w-graphs-muted' }, 'Run: '));
    T.runs.forEach((r) => runsBox.appendChild(button(r.label, () => play(r.path))));
    lesson.innerHTML = `${T.lesson}${T.book ? ` <span class="w-graphs-muted">(book ${T.book})</span>` : ''}`;
  }
  function play(path) {
    stop();
    view.clear(); lightLines([], 'is-on'); lightLines([], 'is-hl');
    let i = 0;
    const stepOnce = () => {
      if (i >= path.length) { stop(); return; }
      view.setNodeClass(path[i], 'on');
      if (i > 0) view.setEdgeClass(path[i - 1], path[i], 'on');
      view.clear('cur'); view.setNodeClass(path[i], 'cur');
      lightLines(nodeLines(path[i]), 'is-on');
      i++;
    };
    stepOnce();
    timer = setInterval(stepOnce, 650);
  }
  build();
  return { destroy: stop };
}

export default {
  type: 'gr-code-to-cfg',
  title: 'Code ↔ control flow graph',
  demo: { templates: ['if', 'if-else', 'while', 'for', 'do-while', 'break', 'switch', 'switch-fallthrough', 'try'] },
  mount: safeMount(mountCodeCfg),
};
