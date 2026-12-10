// isp-partition-builder: define blocks for one characteristic and get live feedback on
// gaps (not complete) and overlaps (not disjoint).
import { h, clear, safeMount, tryLine, colorClass } from './ui.js';
import { NUM_OPS, numBlockHas, numBlockLabel, numericSamples, classify, compilePredicate } from './partition.js';

const OP_TEXT = { '<': '<', '<=': '≤', '==': '=', '>=': '≥', '>': '>', '!=': '≠', 'in': 'between' };

export const partitionBuilderDemo = {
  mode: 'numeric',
  characteristic: 'Length of a side',
  variable: 'side',
  min: -3, max: 4,
  allowReal: true,
  blocks: [{ op: '>', a: 1 }, { op: '==', a: 1 }, { op: '<', a: 0 }],
};

function mountPartition(el, config, ctx) {
  const mode = config.mode === 'set' ? 'set' : 'numeric';
  el.classList.add('w-isp', 'w-isp-pb');
  return mode === 'set' ? mountSet(el, config, ctx) : mountNumeric(el, config, ctx);
}

function verdictBox(result, describeGap, describeOverlap) {
  const ok = result.complete && result.disjoint;
  return h('div.w-isp-verdict', { class: ok ? 'is-ok' : 'is-bad', 'aria-live': 'polite' },
    h('div', null, result.complete ? '✓ Complete — every value lands in some block.' : `✗ Not complete — gap at ${describeGap(result.gaps)}.`),
    h('div', null, result.disjoint ? '✓ Disjoint — no value lands in two blocks.' : `✗ Not disjoint — ${describeOverlap(result.overlaps)}.`),
    ok ? h('div.w-isp-verdict-yes', null, 'This is a valid partition.') : null,
  );
}

// ---------------------------------------------------------------- numeric
function mountNumeric(el, config, ctx) {
  const v = String(config.variable || 'x');
  const min = Number.isFinite(Number(config.min)) ? Number(config.min) : -3;
  const max = Number.isFinite(Number(config.max)) ? Number(config.max) : 5;
  const editable = config.editable !== false;
  let real = !!config.real;
  let blocks = (Array.isArray(config.blocks) ? config.blocks : []).filter((b) => b && NUM_OPS.includes(b.op))
    .map((b) => ({ op: b.op, a: Number(b.a) || 0, b: Number(b.b ?? b.a) || 0 }));
  if (!blocks.length) blocks = [{ op: '<', a: 0 }, { op: '>=', a: 0 }];
  const initial = JSON.stringify(blocks);

  const root = h('div');
  el.appendChild(root);

  function render() {
    clear(root);
    root.appendChild(tryLine(config.try || (editable
      ? 'Change the operators and numbers until the verdict turns green. Then flip the domain to "reals" — does your partition survive?'
      : 'Look at each value on the line: which block is it in? Flip the domain to "reals".')));
    root.appendChild(h('div.w-isp-title', null, 'Characteristic: ', h('b', null, config.characteristic || `Value of ${v}`)));

    // blocks editor
    const list = h('div.w-isp-blocks');
    blocks.forEach((b, i) => {
      const row = h('div.w-isp-blockrow');
      row.appendChild(h('span.w-isp-chip', { class: colorClass(i) }, `b${i + 1}`));
      if (editable) {
        row.appendChild(h('span.w-isp-mono', null, v));
        const sel = h('select', { 'aria-label': `operator of block ${i + 1}`, onchange: (e) => { b.op = e.target.value; render(); } },
          NUM_OPS.map((op) => h('option', { value: op, selected: op === b.op ? 'selected' : null }, OP_TEXT[op])));
        sel.value = b.op;
        row.appendChild(sel);
        const num = (key) => h('input.w-isp-num', { type: 'number', step: real ? '0.5' : '1', value: String(b[key]), 'aria-label': `number of block ${i + 1}`,
          onchange: (e) => { const n = Number(e.target.value); if (Number.isFinite(n)) { b[key] = n; render(); } } });
        row.appendChild(num('a'));
        if (b.op === 'in') { row.appendChild(h('span', null, 'and')); row.appendChild(num('b')); }
        row.appendChild(h('button.w-isp-btn.w-isp-btn-ghost', { type: 'button', title: 'remove block', 'aria-label': `remove block ${i + 1}`, onclick: () => { blocks.splice(i, 1); render(); } }, '✕'));
      } else {
        row.appendChild(h('span.w-isp-mono', null, numBlockLabel(b, v)));
      }
      list.appendChild(row);
    });
    root.appendChild(list);

    const tools = h('div.w-isp-toolbar');
    if (editable) {
      tools.appendChild(h('button.w-isp-btn', { type: 'button', disabled: blocks.length >= 6 ? 'disabled' : null, onclick: () => { blocks.push({ op: '==', a: 0, b: 0 }); render(); } }, '+ block'));
      tools.appendChild(h('button.w-isp-btn.w-isp-btn-ghost', { type: 'button', onclick: () => { blocks = JSON.parse(initial); render(); } }, 'reset'));
    }
    if (config.allowReal !== false) {
      const seg = h('div.w-isp-seg', { role: 'group', 'aria-label': 'domain' },
        h('button', { type: 'button', class: real ? '' : 'is-on', 'aria-pressed': String(!real), onclick: () => { real = false; render(); } }, 'integers'),
        h('button', { type: 'button', class: real ? 'is-on' : '', 'aria-pressed': String(real), onclick: () => { real = true; render(); } }, 'reals'));
      tools.appendChild(h('span.w-isp-muted', null, 'Domain:'));
      tools.appendChild(seg);
    }
    root.appendChild(tools);

    // number line
    const pts = numericSamples(min, max, real);
    const res = classify(pts, blocks.length, (i, p) => numBlockHas(blocks[i], p.x));
    const line = h('div.w-isp-line', { role: 'list', 'aria-label': 'sample values and their blocks' });
    res.rows.forEach((r) => {
      const p = r.point;
      const lab = p.far === 'low' ? `≪ ${min}` : p.far === 'high' ? `≫ ${max}` : p.half ? `${p.x}` : String(p.x);
      const markText = r.status === 'gap' ? '?' : r.status === 'overlap' ? r.in.map((i) => i + 1).join('+') : String(r.in[0] + 1);
      const cls = r.status === 'ok' ? colorClass(r.in[0]) : r.status === 'gap' ? 'is-gap' : 'is-overlap';
      const desc = r.status === 'gap' ? 'in no block' : r.status === 'overlap' ? `in blocks ${r.in.map((i) => `b${i + 1}`).join(' and ')}` : `in b${r.in[0] + 1}`;
      line.appendChild(h('div.w-isp-pt', { role: 'listitem', class: (p.half ? 'is-half ' : '') + (p.far ? 'is-far' : ''), title: `${v} = ${p.far ? (p.far === 'low' ? 'far below' : 'far above') : p.x}: ${desc}` },
        h('span.w-isp-mark', { class: cls }, markText),
        h('span.w-isp-ptlab', null, lab)));
    });
    root.appendChild(line);
    root.appendChild(h('div.w-isp-legend', null, 'Number = block the value falls in · ', h('span.w-isp-mark.is-gap', null, '?'), ' = in no block (gap) · ', h('span.w-isp-mark.is-overlap', null, '1+2'), ' = in several blocks (overlap) · ≪/≫ = everything beyond the window'));

    const fmtPt = (r) => (r.point.far === 'low' ? `values far below ${min}` : r.point.far === 'high' ? `values far above ${max}` : `${v} = ${r.point.x}`);
    root.appendChild(verdictBox(res,
      (g) => g.slice(0, 4).map(fmtPt).join(', ') + (g.length > 4 ? ', …' : ''),
      (o) => o.slice(0, 3).map((r) => `${fmtPt(r)} is in ${r.in.map((i) => `b${i + 1}`).join(' and ')}`).join('; ') + (o.length > 3 ? '; …' : '')));
    root.appendChild(h('p.w-isp-note', null, 'The checker tries sample values only. It can show a gap or an overlap, but a green verdict is evidence, not proof — the proof is your reasoning about the boundaries.'));
  }
  render();
  return { destroy() { clear(el); } };
}

// ---------------------------------------------------------------- set (arbitrary values)
function mountSet(el, config) {
  const values = (Array.isArray(config.values) ? config.values : []).map((x) => (x && typeof x === 'object' && 'v' in x ? x : { label: JSON.stringify(x), v: x }));
  if (!values.length) throw new Error('set mode needs "values": [{label, v}]');
  const pool = (Array.isArray(config.pool) ? config.pool : []).map((b) => ({ label: String(b.label), pred: compilePredicate(String(b.expr || 'false')), on: !!b.on }));
  if (!pool.length) throw new Error('set mode needs a "pool" of candidate blocks [{label, expr, on}]');
  const root = h('div');
  el.appendChild(root);

  function render() {
    clear(root);
    root.appendChild(tryLine(config.try || 'Switch candidate blocks on and off. Find a set of blocks where every row shows exactly one ✓.'));
    root.appendChild(h('div.w-isp-title', null, 'Characteristic: ', h('b', null, config.characteristic || 'characteristic')));
    const chips = h('div.w-isp-pool', { role: 'group', 'aria-label': 'candidate blocks' });
    pool.forEach((b) => {
      chips.appendChild(h('button.w-isp-toggle', { type: 'button', class: b.on ? 'is-on' : '', 'aria-pressed': String(b.on), onclick: () => { b.on = !b.on; render(); } }, b.on ? '✓ ' : '+ ', b.label));
    });
    root.appendChild(chips);
    const active = pool.filter((b) => b.on);
    const res = classify(values, active.length, (i, p) => active[i].pred(p.v));
    const table = h('table.w-isp-table');
    table.appendChild(h('thead', null, h('tr', null, h('th', null, 'value'), active.map((b, i) => h('th', null, h('span.w-isp-chip', { class: colorClass(i) }, `b${i + 1}`), ' ', b.label)), h('th', null, 'verdict'))));
    const tb = h('tbody');
    res.rows.forEach((r) => {
      tb.appendChild(h('tr', { class: r.status === 'ok' ? '' : r.status === 'gap' ? 'is-gap' : 'is-overlap' },
        h('td.w-isp-mono', null, r.point.label),
        active.map((_, i) => h('td.w-isp-center', null, r.in.includes(i) ? '✓' : '')),
        h('td', null, r.status === 'ok' ? 'one block' : r.status === 'gap' ? 'no block (gap)' : `${r.in.length} blocks (overlap)`)));
    });
    table.appendChild(tb);
    root.appendChild(h('div.w-isp-scroll', null, table));
    if (!active.length) root.appendChild(h('p.w-isp-note', null, 'No blocks chosen yet.'));
    else root.appendChild(verdictBox(res, (g) => g.map((r) => r.point.label).join(', '), (o) => o.map((r) => `${r.point.label} is in ${r.in.map((i) => `b${i + 1}`).join(' and ')}`).join('; ')));
  }
  render();
  return { destroy() { clear(el); } };
}

export const partitionBuilder = {
  type: 'isp-partition-builder',
  title: 'Partition builder (gaps & overlaps)',
  demo: partitionBuilderDemo,
  mount: safeMount('Partition builder', mountPartition),
};
