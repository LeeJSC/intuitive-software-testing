// isp-boundary-line: place a few test values on a number line and see which classic
// off-by-one faults (wrong relational operator, constant off by one) each value catches.
import { h, clear, safeMount, tryLine } from './ui.js';
import { normalizeSpec, buildFaults, killers, evalSpec, specText, boundaryPoints } from './boundary.js';

export const boundaryLineDemo = {
  variable: 'total',
  spec: [{ op: '>=', k: 50 }],
  min: 40, max: 60,
  story: 'Free shipping when the order total is at least 50.',
  budget: 3,
};

function mountBoundary(el, config, ctx) {
  el.classList.add('w-isp', 'w-isp-bl');
  const v = String(config.variable || 'x');
  const spec = normalizeSpec(config.spec || { op: '>=', k: 0 });
  let min = Number.isFinite(Number(config.min)) ? Math.round(Number(config.min)) : Math.min(...spec.map((c) => c.k)) - 10;
  let max = Number.isFinite(Number(config.max)) ? Math.round(Number(config.max)) : Math.max(...spec.map((c) => c.k)) + 10;
  if (max < min) [min, max] = [max, min];
  if (max - min > 60) max = min + 60;
  const budget = Number(config.budget) > 0 ? Math.round(Number(config.budget)) : 0;
  const { faults, equivalent } = buildFaults(spec, min, max, v);
  let chosen = (Array.isArray(config.start) ? config.start : []).map(Number).filter((x) => x >= min && x <= max);

  const root = h('div');
  el.appendChild(root);

  function toggle(x) {
    if (chosen.includes(x)) chosen = chosen.filter((y) => y !== x);
    else { if (budget && chosen.length >= budget) chosen = chosen.slice(1); chosen = [...chosen, x].sort((a, b) => a - b); }
    render();
  }

  function render() {
    clear(root);
    root.appendChild(tryLine(config.try || `Pick ${budget ? `up to ${budget}` : 'a few'} test values by clicking the number line. Can you catch every faulty version${budget ? ` with only ${budget} values` : ''}? Try values far from the boundary first.`));
    if (config.story) root.appendChild(h('p.w-isp-story', null, config.story));
    root.appendChild(h('div.w-isp-code', null, 'if (', h('b', null, specText(spec, v)), ') … // the correct condition'));

    const line = h('div.w-isp-nline', { role: 'group', 'aria-label': `test values for ${v}` });
    const bset = new Set(spec.map((c) => c.k));
    for (let x = min; x <= max; x++) {
      const truth = evalSpec(spec, x);
      const on = chosen.includes(x);
      line.appendChild(h('button.w-isp-nbtn', { type: 'button', class: `${truth ? 'is-true' : 'is-false'} ${on ? 'is-on' : ''} ${bset.has(x) ? 'is-k' : ''}`, 'aria-pressed': String(on), title: `${v} = ${x}: condition is ${truth}`, onclick: () => toggle(x) },
        h('span.w-isp-nval', null, String(x)), h('span.w-isp-ntruth', null, truth ? 'T' : 'F')));
    }
    root.appendChild(h('div.w-isp-scroll', null, line));
    root.appendChild(h('div.w-isp-legend', null, 'Shaded = the correct condition is true there · outlined = a constant in the condition · T/F = correct outcome'));

    const caught = faults.filter((f) => killers(spec, f, chosen).length > 0).length;
    const tools = h('div.w-isp-toolbar', null,
      h('span.w-isp-big', null, h('b', null, `${caught} / ${faults.length}`), ' faulty versions caught'),
      h('button.w-isp-btn.w-isp-btn-ghost', { type: 'button', onclick: () => { chosen = []; render(); } }, 'clear'),
      h('button.w-isp-btn', { type: 'button', onclick: () => { chosen = boundaryPoints(spec).filter((x) => x >= min && x <= max); render(); } }, 'use boundary values'));
    root.appendChild(tools);
    root.appendChild(h('div.w-isp-muted', null, chosen.length ? `Your tests: ${v} ∈ {${chosen.join(', ')}}` : 'No test values chosen yet.'));

    const table = h('table.w-isp-table');
    table.appendChild(h('thead', null, h('tr', null, h('th', null, 'faulty version'), h('th', null, 'kind'), h('th', null, 'caught by'))));
    const tb = h('tbody');
    faults.forEach((f) => {
      const ks = killers(spec, f, chosen);
      tb.appendChild(h('tr', { class: ks.length ? 'is-caught' : 'is-missed' },
        h('td.w-isp-mono', null, f.text, f.aliases.length ? h('span.w-isp-muted', null, `  (same behaviour as ${f.aliases.join(', ')})`) : null),
        h('td.w-isp-muted', null, f.changed === 'op' ? 'operator' : 'constant ±1'),
        h('td', null, ks.length ? `✓ ${v} = ${ks.join(', ')}` : '✗ not caught')));
    });
    table.appendChild(tb);
    root.appendChild(h('div.w-isp-scroll', null, table));
    if (equivalent.length) root.appendChild(h('p.w-isp-note', null, `Not listed: ${equivalent.map((f) => f.text).join(', ')} — on integers ${equivalent.length === 1 ? 'it behaves' : 'they behave'} exactly like the correct condition, so no test can tell them apart.`));
    if (caught === faults.length && faults.length) root.appendChild(h('div.w-isp-verdict.is-ok', null, `All caught with ${chosen.length} value${chosen.length === 1 ? '' : 's'}. Notice where they sit.`));
  }
  render();
  return { destroy() { clear(el); } };
}

export const boundaryLine = {
  type: 'isp-boundary-line',
  title: 'Boundary value hunter',
  demo: boundaryLineDemo,
  mount: safeMount('Boundary values', mountBoundary),
};
