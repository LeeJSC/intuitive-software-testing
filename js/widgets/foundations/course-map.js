import { h, clear, frame, btn, defineWidget } from './util.js';

const STRUCTS = [
  { id: 'isp', name: 'Input space', chapter: 'Ch. 4 · Input Space Partitioning', anchor: 'input-domain',
    idea: 'Model the possible inputs, split them into blocks of “equally good” values, then choose combinations of blocks.',
    criteria: 'Each Choice, Pair-Wise, Base Choice, All Combinations' },
  { id: 'graphs', name: 'Graphs', chapter: 'Ch. 2 · Graph Coverage', anchor: 'graph-model',
    idea: 'Turn the artifact into nodes and edges; tests become paths; criteria say which nodes, edges or sub-paths the paths must tour.',
    criteria: 'Node, Edge, Edge-Pair, Prime Path, All-Defs, All-Uses, All-du-Paths' },
  { id: 'logic', name: 'Logic expressions', chapter: 'Ch. 3 · Logic Coverage', anchor: 'predicates-and-clauses',
    idea: 'Find the decisions (predicates) and their parts (clauses); criteria say which truth-value combinations tests must produce.',
    criteria: 'Predicate, Clause, Active Clause (GACC/CACC/RACC), Inactive Clause, Implicant' },
  { id: 'syntax', name: 'Syntax', chapter: 'Ch. 5 · Syntax-Based Testing', anchor: 'syntax-based-testing',
    idea: 'Describe the artifact with a grammar; derive valid strings from it, or make small deliberate changes (mutants) and demand tests that notice them.',
    criteria: 'Terminal Symbol, Production, Derivation, Mutation (strong / weak)' },
];
const ARTIFACTS = ['Source code', 'Design / integration', 'Specifications & models', 'Inputs & requirements'];
// cells[structure][artifact] = { text, links:[[id,label]] } or null
const CELLS = {
  isp: [
    { text: 'The parameters of a method, taken one at a time (interface-based modelling).', links: [['interface-based-idm', 'interface-based IDM']] },
    null,
    { text: 'What the spec says the function does: pre/postconditions suggest the blocks (functionality-based modelling).', links: [['functionality-based-idm', 'functionality-based IDM']] },
    { text: 'Any system with inputs — a form, a file, a command line — can be partitioned.', links: [['input-domain', 'input domain'], ['partitioning', 'partitioning']] },
  ],
  graphs: [
    { text: 'Control-flow graphs of methods, plus where variables are defined and used.', links: [['cfg-construction', 'control-flow graphs'], ['data-flow-source-code', 'data flow']] },
    { text: 'Call graphs between units; data passed across interfaces.', links: [['call-graphs', 'call graphs'], ['coupling-du-pairs', 'coupling du-pairs']] },
    { text: 'Finite state machines and sequencing constraints (e.g. “open before read”).', links: [['fsm-testing', 'FSMs'], ['sequencing-constraints', 'sequencing constraints']] },
    { text: 'Use cases drawn as activity graphs.', links: [['use-case-graphs', 'use-case graphs']] },
  ],
  logic: [
    { text: 'Every if / while / for condition is a predicate made of clauses.', links: [['logic-in-programs', 'logic in programs']] },
    null,
    { text: 'Preconditions, invariants and the guards on FSM transitions.', links: [['logic-from-specifications', 'logic from specs'], ['logic-in-fsms', 'logic in FSMs']] },
    { text: 'Requirements written as logical rules, often in disjunctive normal form.', links: [['dnf-basics', 'DNF']] },
  ],
  syntax: [
    { text: 'The program’s own grammar: mutate statements, operators and variables.', links: [['mutation-operator', 'mutation operators'], ['java-mutation-operators', 'Java mutation operators']] },
    { text: 'Mutate the connections between units (calls, parameters, return values).', links: [['integration-mutation', 'integration mutation']] },
    { text: 'Mutate FSMs and formal specifications.', links: [['specification-mutation', 'specification mutation']] },
    { text: 'Input languages: grammars, XML schemas; valid and deliberately invalid inputs.', links: [['input-grammars', 'input grammars'], ['invalid-input-generation', 'invalid inputs']] },
  ],
};

function mount(el, config, ctx) {
  const root = frame(el, 'map', config.try || 'click a column heading or a cell. Every coverage criterion in the course is one of four structures applied to some artifact — this table is the map.', ctx);
  let sel = config.select && CELLS[config.select] ? { s: config.select, a: -1 } : null;
  const wrap = h('div', { class: 'w-fnd-tablewrap' });
  const info = h('div', { class: 'w-fnd-info', 'aria-live': 'polite' });
  root.append(wrap, info);
  const open = (id, mode) => { try { if (ctx && typeof ctx[mode] === 'function') ctx[mode](id); } catch { /* ignore */ } };
  function render() {
    clear(wrap); clear(info);
    const head = h('tr', {}, h('th', { text: 'artifact ↓  /  structure →' }), STRUCTS.map((s) => h('th', { scope: 'col' },
      h('button', { type: 'button', class: 'w-fnd-cellbtn' + (sel && sel.s === s.id && sel.a < 0 ? ' w-fnd-vsel' : ''), on: { click: () => { sel = { s: s.id, a: -1 }; render(); } } }, s.name))));
    const body = ARTIFACTS.map((art, ai) => h('tr', {}, h('th', { scope: 'row', text: art }), STRUCTS.map((s) => {
      const c = CELLS[s.id][ai];
      if (!c) return h('td', { class: 'w-fnd-empty', text: '—' });
      const on = !!(sel && sel.s === s.id && sel.a === ai);
      return h('td', {}, h('button', { type: 'button', class: 'w-fnd-cellbtn' + (on ? ' w-fnd-vsel' : ''), 'aria-label': `${art} × ${s.name}: ${c.text}`, 'aria-pressed': on ? 'true' : 'false', on: { click: () => { sel = { s: s.id, a: ai }; render(); } } }, '●'));
    })));
    wrap.append(h('table', { class: 'w-fnd-table w-fnd-map' }, h('thead', {}, head), h('tbody', {}, body)));
    if (!sel) { info.append(h('p', { class: 'w-fnd-muted', text: 'Four structures × many artifacts. The criteria are defined once per structure and reused on every artifact that can be modelled that way.' })); return; }
    const s = STRUCTS.find((x) => x.id === sel.s);
    info.append(h('p', { html: `<b>${s.name}</b> — ${s.chapter}` }), h('p', { text: s.idea }), h('p', { class: 'w-fnd-muted', text: 'Criteria: ' + s.criteria }));
    const row = h('div', { class: 'w-fnd-row' });
    if (sel.a >= 0) {
      const c = CELLS[s.id][sel.a];
      info.append(h('p', { html: `<b>Applied to ${ARTIFACTS[sel.a].toLowerCase()}:</b> ${c.text}` }));
      for (const [id, label] of c.links) row.append(btn('Peek: ' + label, () => open(id, 'peek'), 'w-fnd-chip'));
    }
    row.append(btn(`Go to ${s.name} →`, () => open(s.anchor, 'go'), 'w-fnd-primary'));
    info.append(row);
  }
  render();
  return { destroy() { clear(el); } };
}

export default defineWidget({ type: 'fnd-course-map', title: 'The four structures (course map)', demo: {}, mount });
