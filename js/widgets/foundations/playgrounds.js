// Toolkit playgrounds: small graphs, FSMs, regular expressions, counting, BNF derivations.
import { h, clear, frame, btn, drawGraph, defineWidget, esc } from './util.js';
import { reach, pathInfo, fsmStep, choose, perm, product, pairCount, baseChoiceCount, cartesian, combinations, parseGrammar, expand, leftmostNT, generate } from './core.js';

// ------------------------------------------------------------------ graph playground
const DEMO_GRAPH = {
  nodes: [{ id: '1', x: 0.1, y: 0.5, initial: true }, { id: '2', x: 0.38, y: 0.15 }, { id: '3', x: 0.38, y: 0.85 }, { id: '4', x: 0.66, y: 0.5 }, { id: '5', x: 0.92, y: 0.5, final: true }, { id: '6', x: 0.66, y: 0.05 }],
  edges: [['1', '2'], ['1', '3'], ['2', '4'], ['3', '4'], ['4', '1'], ['4', '5'], ['6', '2']],
};

function mountGraph(el, config, ctx) {
  const g = config.nodes ? config : DEMO_GRAPH;
  const nodes = g.nodes; const edges = (g.edges || []).map((e) => (Array.isArray(e) ? e : [e.from, e.to]));
  if (!Array.isArray(nodes) || !nodes.length) throw new Error('Config needs nodes:[{id,x,y}] and edges:[[from,to]]');
  const ids = new Set(nodes.map((n) => n.id));
  for (const [a, b] of edges) if (!ids.has(a) || !ids.has(b)) throw new Error(`Edge ${a}→${b} uses an unknown node`);
  let mode = config.mode === 'path' ? 'path' : 'reach';
  const initial = nodes.filter((n) => n.initial).map((n) => n.id);
  const final = nodes.filter((n) => n.final).map((n) => n.id);
  const root = frame(el, 'graph', config.try || 'in <b>reach</b> mode click a node to light up everything reachable from it. In <b>path</b> mode click nodes one after another to build a path.', ctx);
  const tools = h('div', { class: 'w-fnd-row' });
  const holder = h('div', { class: 'w-fnd-svgwrap' });
  const info = h('div', { class: 'w-fnd-info', 'aria-live': 'polite' });
  root.append(tools, holder, info);
  const drawn = drawGraph(420, config.height || 220, nodes, edges.map(([from, to]) => ({ from, to })), { clickable: true, r: 16, label: 'directed graph' });
  holder.append(drawn.svg);
  let picked = null; let path = [];
  const modeBtn = (m, label) => btn(label, () => { mode = m; picked = null; path = []; render(); }, 'w-fnd-chip');
  tools.append(modeBtn('reach', 'Reach mode'), modeBtn('path', 'Path mode'), btn('Clear', () => { picked = null; path = []; render(); }));
  for (const n of nodes) {
    const act = () => { if (mode === 'reach') picked = n.id; else path.push(n.id); render(); };
    drawn.nodeEls[n.id].addEventListener('click', act);
    drawn.nodeEls[n.id].addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
  }
  function render() {
    tools.querySelectorAll('button').forEach((b, i) => { if (i < 2) b.classList.toggle('w-fnd-vsel', (i === 0) === (mode === 'reach')); });
    clear(info);
    const lit = new Set(); const litEdges = new Set();
    if (mode === 'reach' && picked) {
      const r = reach(edges, [picked]);
      r.forEach((x) => lit.add(x));
      edges.forEach(([a, b], i) => { if (r.has(a) && r.has(b)) litEdges.add(i); });
      const unreached = nodes.map((n) => n.id).filter((x) => !r.has(x));
      info.append(h('p', { html: `reach(${esc(picked)}) = { ${[...r].map(esc).join(', ')} }` }),
        h('p', { class: 'w-fnd-muted', text: unreached.length ? `Not reachable from ${picked}: ${unreached.join(', ')}.` : 'Every node is reachable.' }));
    } else if (mode === 'path' && path.length) {
      const p = pathInfo(edges, path, initial, final);
      path.forEach((x) => lit.add(x));
      for (let i = 0; i + 1 < path.length; i++) edges.forEach(([a, b], j) => { if (a === path[i] && b === path[i + 1]) litEdges.add(j); });
      info.append(h('p', { html: `[${path.map(esc).join(', ')}]` }));
      if (!p.valid) info.append(h('p', { class: 'w-fnd-bad-text', text: `Not a path: there is no edge ${path[p.badAt]} → ${path[p.badAt + 1]}.` }));
      else {
        const facts = [`length ${p.length} (edges)`, p.simple ? 'simple (no node repeats, except maybe first = last)' : 'not simple (a node repeats)', p.cycle ? 'a cycle (starts and ends at the same node)' : null, p.testPath ? 'a test path (initial → final)' : (initial.length && final.length ? 'not a test path (must start at an initial node and end at a final node)' : null)].filter(Boolean);
        info.append(h('ul', { class: 'w-fnd-facts' }, facts.map((f) => h('li', { text: f }))));
      }
    } else info.append(h('p', { class: 'w-fnd-muted', text: mode === 'reach' ? 'Click a node.' : 'Click a start node, then its successors.' }));
    for (const n of nodes) drawn.nodeEls[n.id].setAttribute('class', 'w-fnd-node' + (lit.has(n.id) ? ' w-fnd-node-sub' : '') + ((mode === 'reach' && n.id === picked) || (mode === 'path' && n.id === path[path.length - 1]) ? ' w-fnd-node-sel' : ''));
    drawn.edgeEls.forEach(({ g: ge }, i) => ge.setAttribute('class', 'w-fnd-edge-g' + (litEdges.has(i) ? ' w-fnd-edge-on' : '')));
  }
  render();
  return { destroy() { clear(el); } };
}

// ------------------------------------------------------------------ FSM simulator
const DEMO_FSM = {
  states: [{ id: 'Off', x: 0.08, y: 0.5, initial: true, final: true }, { id: 'Idle', x: 0.42, y: 0.5 }, { id: 'Playing', x: 0.85, y: 0.15 }, { id: 'Paused', x: 0.85, y: 0.85 }],
  transitions: [
    { from: 'Off', to: 'Idle', event: 'power' }, { from: 'Idle', to: 'Off', event: 'power' },
    { from: 'Idle', to: 'Playing', event: 'play' }, { from: 'Playing', to: 'Paused', event: 'pause' },
    { from: 'Paused', to: 'Playing', event: 'play' }, { from: 'Playing', to: 'Idle', event: 'stop' }, { from: 'Paused', to: 'Idle', event: 'stop' },
  ],
};
function mountFsm(el, config, ctx) {
  const fsm = config.states ? config : DEMO_FSM;
  if (!Array.isArray(fsm.states) || !fsm.states.length || !Array.isArray(fsm.transitions)) throw new Error('Config needs states:[{id,x,y,initial?,final?}] and transitions:[{from,to,event}]');
  const ids = new Set(fsm.states.map((s) => s.id));
  for (const t of fsm.transitions) if (!ids.has(t.from) || !ids.has(t.to)) throw new Error(`Transition ${t.from}→${t.to} uses an unknown state`);
  const events = [...new Set(fsm.transitions.map((t) => t.event))];
  const start = (fsm.states.find((s) => s.initial) || fsm.states[0]).id;
  const root = frame(el, 'fsm', config.try || 'press event buttons to drive the machine. Events with no transition from the current state are ignored. Can you visit every state? Use every transition?', ctx);
  const holder = h('div', { class: 'w-fnd-svgwrap' });
  const evRow = h('div', { class: 'w-fnd-row' });
  const info = h('div', { class: 'w-fnd-info', 'aria-live': 'polite' });
  root.append(holder, evRow, info);
  // merge parallel transitions' labels
  const merged = [];
  for (const t of fsm.transitions) {
    const m = merged.find((x) => x.from === t.from && x.to === t.to);
    if (m) m.label += ', ' + t.event; else merged.push({ from: t.from, to: t.to, label: t.event });
  }
  const drawn = drawGraph(420, config.height || 230, fsm.states.map((s) => ({ ...s, label: s.label || s.id })), merged, { box: true, r: 16, label: 'state machine' });
  holder.append(drawn.svg);
  let state = start; let history = [start]; let usedT = new Set(); let lastMsg = '';
  for (const ev of events) evRow.append(btn(ev, () => fire(ev), 'w-fnd-chip'));
  evRow.append(btn('Reset', () => { state = start; history = [start]; usedT = new Set(); lastMsg = ''; render(); }));
  function fire(ev) {
    const nxt = fsmStep(fsm, state, ev);
    if (nxt === null) lastMsg = `“${ev}” is ignored in state ${state} (no transition).`;
    else { usedT.add(`${state}|${nxt}`); lastMsg = `${state} --${ev}--> ${nxt}`; state = nxt; history.push(ev, nxt); }
    render();
  }
  function render() {
    const visited = new Set(history.filter((_, i) => i % 2 === 0));
    for (const s of fsm.states) drawn.nodeEls[s.id].setAttribute('class', 'w-fnd-node' + (s.id === state ? ' w-fnd-node-sel' : visited.has(s.id) ? ' w-fnd-node-sub' : ''));
    drawn.edgeEls.forEach(({ e, g }) => g.setAttribute('class', 'w-fnd-edge-g' + (usedT.has(`${e.from}|${e.to}`) ? ' w-fnd-edge-on' : '')));
    clear(info);
    const st = fsm.states.find((s) => s.id === state);
    info.append(h('p', { html: `Current state: <b>${esc(state)}</b>${st.final ? ' (a final / accepting state)' : ''}` }));
    if (lastMsg) info.append(h('p', { class: lastMsg.includes('ignored') ? 'w-fnd-bad-text' : '', text: lastMsg }));
    info.append(h('p', { class: 'w-fnd-muted', text: `Event sequence so far: ${history.filter((_, i) => i % 2 === 1).join(' · ') || '(none)'}` }));
    const pairs = new Set(fsm.transitions.map((t) => `${t.from}|${t.to}`));
    info.append(h('p', { class: 'w-fnd-muted', text: `States visited ${visited.size}/${fsm.states.length} · transitions used ${[...usedT].length}/${pairs.size}` }));
  }
  render();
  return { destroy() { clear(el); } };
}

// ------------------------------------------------------------------ regex lab
function mountRegex(el, config, ctx) {
  const root = frame(el, 'regex', config.try || 'edit the pattern or the test strings (one per line). Green = the whole string matches. Try to make every “should match” string green and every “should not” red.', ctx);
  const pat = h('input', { type: 'text', class: 'w-fnd-expr', value: config.pattern ?? '(ab)*c', spellcheck: 'false', 'aria-label': 'Regular expression', on: { input: render } });
  const strings = Array.isArray(config.strings) ? config.strings : ['c', 'abc', 'ababc', 'abac', 'ab'];
  const area = h('textarea', { class: 'w-fnd-area', rows: Math.min(8, Math.max(3, strings.length)), spellcheck: 'false', 'aria-label': 'Test strings, one per line', on: { input: render } });
  area.value = strings.join('\n');
  const want = config.expect && typeof config.expect === 'object' ? config.expect : null; // { string: true|false }
  const out = h('div', { class: 'w-fnd-info', 'aria-live': 'polite' });
  root.append(h('label', { class: 'w-fnd-label' }, h('code', { text: '^' }), pat, h('code', { text: '$' })), area, out,
    h('p', { class: 'w-fnd-note', html: 'Cheat sheet: <code>ab</code> a then b · <code>a|b</code> a or b · <code>a*</code> zero or more · <code>a+</code> one or more · <code>a?</code> optional · <code>(…)</code> group · <code>[0-9]</code> one digit · <code>a{3}</code> exactly three · <code>.</code> any character' }));
  function render() {
    clear(out);
    let re;
    try { re = new RegExp('^(?:' + pat.value + ')$'); } catch (e) { out.append(h('p', { class: 'w-fnd-bad-text', text: 'Invalid pattern: ' + e.message })); return; }
    const lines = area.value.split(/\r?\n/).slice(0, 40);
    const ul = h('ul', { class: 'w-fnd-checklist' });
    let goals = 0; let met = 0;
    for (const s of lines) {
      const m = re.test(s);
      let goal = '';
      if (want && Object.prototype.hasOwnProperty.call(want, s)) { goals++; const ok = want[s] === m; if (ok) met++; goal = want[s] ? ' (should match)' : ' (should NOT match)'; }
      ul.append(h('li', { class: m ? 'w-fnd-done' : 'w-fnd-wrong' }, h('span', { class: 'w-fnd-check', text: m ? '✓' : '✗' }), ' ', h('code', { text: s === '' ? '(empty string)' : s }), h('span', { class: 'w-fnd-muted', text: goal })));
    }
    out.append(ul);
    if (goals) out.append(h('p', { class: met === goals ? 'w-fnd-ok-text' : 'w-fnd-muted', text: `${met}/${goals} goals met` }));
  }
  render();
  return { destroy() { clear(el); } };
}

// ------------------------------------------------------------------ counting
function mountCounting(el, config, ctx) {
  const root = frame(el, 'count', config.try || 'change the numbers. Notice how fast “all combinations” grows compared with the other counts.', ctx);
  let mode = config.mode === 'choose' ? 'choose' : 'product';
  const tabs = h('div', { class: 'w-fnd-row' });
  const body = h('div');
  root.append(tabs, body);
  const tab = (m, label) => btn(label, () => { mode = m; render(); }, 'w-fnd-chip');
  tabs.append(tab('product', 'Combining choices'), tab('choose', 'Choosing k of n'));
  const sizesIn = h('input', { type: 'text', class: 'w-fnd-expr', value: (config.sizes || [3, 2, 4]).join(', '), 'aria-label': 'Number of choices per parameter, comma separated', on: { input: () => draw() } });
  const nIn = h('input', { type: 'number', min: '0', max: '30', value: String(config.n ?? 5), class: 'w-fnd-num', 'aria-label': 'n', on: { input: () => draw() } });
  const kIn = h('input', { type: 'number', min: '0', max: '30', value: String(config.k ?? 2), class: 'w-fnd-num', 'aria-label': 'k', on: { input: () => draw() } });
  const out = h('div', { class: 'w-fnd-info', 'aria-live': 'polite' });
  function render() {
    tabs.querySelectorAll('button').forEach((b, i) => b.classList.toggle('w-fnd-vsel', (i === 0) === (mode === 'product')));
    clear(body);
    if (mode === 'product') body.append(h('label', { class: 'w-fnd-label' }, 'Values per parameter: ', sizesIn), out);
    else body.append(h('label', { class: 'w-fnd-label' }, 'n = ', nIn), h('label', { class: 'w-fnd-label' }, ' k = ', kIn), out);
    draw();
  }
  function draw() {
    clear(out);
    if (mode === 'product') {
      const sizes = sizesIn.value.split(/[,\s]+/).filter(Boolean).map(Number);
      if (!sizes.length || sizes.some((x) => !Number.isInteger(x) || x < 1 || x > 20) || sizes.length > 8) { out.append(h('p', { class: 'w-fnd-bad-text', text: 'Enter 1–8 whole numbers between 1 and 20.' })); return; }
      const letters = 'ABCDEFGH';
      const rows = [
        ['All combinations (multiply)', '∏ nᵢ', sizes.join(' × ') + ' = ' + product(sizes)],
        ['Every value at least once — at minimum the largest count', 'max nᵢ', String(Math.max(...sizes))],
        ['Distinct value pairs across two different parameters', 'Σᵢ<ⱼ nᵢ·nⱼ', String(pairCount(sizes))],
        ['Sum (if you only vary one parameter at a time)', 'Σ nᵢ', sizes.join(' + ') + ' = ' + sizes.reduce((a, b) => a + b, 0)],
        ['One base test plus one change per other value (base choice, Ch. 4)', '1 + Σ(nᵢ − 1)', String(baseChoiceCount(sizes))],
      ];
      out.append(h('table', { class: 'w-fnd-table' },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'Count' }), h('th', { scope: 'col', text: 'Formula' }), h('th', { scope: 'col', text: 'Value' }))),
        h('tbody', {}, rows.map(([a, f, b]) => h('tr', {}, h('th', { scope: 'row', text: a }), h('td', { class: 'w-fnd-mono', text: f }), h('td', { text: b }))))));
      const lists = sizes.map((s, i) => Array.from({ length: s }, (_, j) => letters[i] + (j + 1)));
      const all = cartesian(lists, 48);
      if (all) out.append(h('p', { class: 'w-fnd-muted', text: 'All combinations: ' + all.map((c) => '(' + c.join(',') + ')').join(' ') }));
      else out.append(h('p', { class: 'w-fnd-muted', text: 'Too many to list (> 48).' }));
    } else {
      const n = Number(nIn.value); const k = Number(kIn.value);
      if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0 || n > 30 || k > 30) { out.append(h('p', { class: 'w-fnd-bad-text', text: 'Use whole numbers 0–30.' })); return; }
      const rows = [
        [`C(${n},${k}) — subsets of size ${k} (order doesn’t matter)`, String(choose(n, k))],
        [`P(${n},${k}) — ordered selections of ${k}`, String(perm(n, k))],
        [`2^${n} — all subsets of ${n} items (or all rows of a ${n}-variable truth table)`, String(2 ** n)],
      ];
      out.append(h('table', { class: 'w-fnd-table' }, h('tbody', {}, rows.map(([a, b]) => h('tr', {}, h('th', { scope: 'row', text: a }), h('td', { text: b }))))));
      const items = Array.from({ length: n }, (_, i) => String.fromCharCode(97 + (i % 26)));
      const cs = n <= 26 ? combinations(items, k, 60) : null;
      if (cs) out.append(h('p', { class: 'w-fnd-muted', text: 'The subsets: ' + (cs.length ? cs.map((c) => '{' + c.join(',') + '}').join(' ') : '(none)') }));
    }
  }
  render();
  return { destroy() { clear(el); } };
}

// ------------------------------------------------------------------ BNF derivation stepper
const DEMO_GRAMMAR = 'time ::= hour ":" minute\nhour ::= digit | "1" digit | "2" low\nminute ::= high digit\nlow ::= "0" | "1" | "2" | "3"\nhigh ::= "0" | "1" | "2" | "3" | "4" | "5"\ndigit ::= "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"';
function mountBnf(el, config, ctx) {
  const g = parseGrammar(config.grammar || DEMO_GRAMMAR);
  const root = frame(el, 'bnf', config.try || 'build a string by repeatedly rewriting the <b>leftmost nonterminal</b> (highlighted) with one of its alternatives. Or let the grammar act as a <b>generator</b> and produce random strings.', ctx);
  root.append(h('pre', { class: 'w-fnd-pre w-fnd-small', text: (config.grammar || DEMO_GRAMMAR).trim() }));
  const formBox = h('div', { class: 'w-fnd-form' });
  const choices = h('div', { class: 'w-fnd-row' });
  const hist = h('ol', { class: 'w-fnd-hist' });
  const gen = h('p', { class: 'w-fnd-muted', 'aria-live': 'polite' });
  const tools = h('div', { class: 'w-fnd-row' });
  root.append(formBox, choices, tools, gen, hist);
  let form = [{ t: false, v: g.start }];
  let history = [form];
  const show = (f) => f.map((s) => (s.t ? JSON.stringify(s.v) : s.v)).join(' ') || 'ε';
  tools.append(btn('Undo', () => { if (history.length > 1) { history.pop(); form = history[history.length - 1]; render(); } }), btn('Restart', () => { form = [{ t: false, v: g.start }]; history = [form]; render(); }),
    btn('Generate 5 random strings', () => { const xs = []; for (let i = 0; i < 5; i++) { const s = generate(g); if (s !== null) xs.push(s === '' ? 'ε' : s); } gen.textContent = 'Generated: ' + xs.join('   '); }));
  function render() {
    clear(formBox); clear(choices); clear(hist);
    const i = leftmostNT(form);
    form.forEach((s, j) => formBox.append(h('span', { class: s.t ? 'w-fnd-term' : (j === i ? 'w-fnd-nt w-fnd-nt-cur' : 'w-fnd-nt'), text: s.t ? s.v : s.v }), ' '));
    if (!form.length) formBox.append(h('span', { class: 'w-fnd-term', text: 'ε' }));
    if (i < 0) choices.append(h('span', { class: 'w-fnd-ok-text', html: `Derived the string <code>${esc(form.map((s) => s.v).join('') || 'ε')}</code> — only terminals remain.` }));
    else {
      choices.append(h('span', { class: 'w-fnd-muted', text: `${form[i].v} ::= ` }));
      g.rules[form[i].v].forEach((alt, k) => choices.append(btn(alt.length ? alt.map((s) => (s.t ? JSON.stringify(s.v) : s.v)).join(' ') : 'ε', () => { form = expand(form, g, k); history.push(form); render(); }, 'w-fnd-chip')));
    }
    history.forEach((f, k) => hist.append(h('li', { text: (k ? '⇒ ' : '') + show(f) })));
  }
  render();
  return { destroy() { clear(el); } };
}

export const graphPlay = defineWidget({ type: 'fnd-graph-play', title: 'Graph playground (reach & paths)', demo: { mode: 'reach' }, mount: mountGraph });
export const fsmSim = defineWidget({ type: 'fnd-fsm-sim', title: 'Finite state machine simulator', demo: {}, mount: mountFsm });
export const regexLab = defineWidget({ type: 'fnd-regex-lab', title: 'Regular expression lab', demo: { pattern: '(ab)*c', strings: ['c', 'abc', 'ababc', 'abac', 'ab'] }, mount: mountRegex });
export const counting = defineWidget({ type: 'fnd-counting', title: 'Counting combinations', demo: { sizes: [3, 2, 4] }, mount: mountCounting });
export const bnfDerive = defineWidget({ type: 'fnd-bnf-derive', title: 'BNF derivation stepper', demo: {}, mount: mountBnf });
