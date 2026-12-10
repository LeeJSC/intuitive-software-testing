// isp-idm-compare: the same function modelled two ways (interface-based vs functionality-based IDM).
// The learner plants a bug and runs both test sets to see which model catches it.
import { h, clear, safeMount, tryLine } from './ui.js';
import { IDM_EXAMPLES, runIdm, bugMatrix } from './idmExamples.js';

export const idmCompareDemo = { example: 'indexOf' };

function mountCompare(el, config, ctx) {
  el.classList.add('w-isp', 'w-isp-cmp');
  const ids = Array.isArray(config.examples) ? config.examples.filter((x) => IDM_EXAMPLES[x]) : [];
  let exId = IDM_EXAMPLES[config.example] ? config.example : ids[0] || 'indexOf';
  let bugId = '';
  let revealed = false;
  const root = h('div');
  el.appendChild(root);

  function render() {
    clear(root);
    const ex = IDM_EXAMPLES[exId];
    root.appendChild(tryLine(config.try || 'Plant a bug, then predict which model\'s tests will notice it before you look at the results. Try every bug.'));
    if (ids.length > 1) {
      root.appendChild(h('div.w-isp-seg', { role: 'group', 'aria-label': 'example' }, ids.map((id) => h('button', { type: 'button', class: id === exId ? 'is-on' : '', 'aria-pressed': String(id === exId), onclick: () => { exId = id; bugId = ''; revealed = false; render(); } }, IDM_EXAMPLES[id].title))));
    }
    root.appendChild(h('div.w-isp-code', null, h('b', null, ex.signature)));
    root.appendChild(h('p.w-isp-story', null, ex.spec));

    // bug picker
    const bugs = h('div.w-isp-pool', { role: 'radiogroup', 'aria-label': 'planted bug' });
    const opt = (id, label) => h('button.w-isp-toggle', { type: 'button', role: 'radio', 'aria-checked': String(bugId === id), class: bugId === id ? 'is-on' : '', onclick: () => { bugId = id; render(); } }, label);
    bugs.appendChild(opt('', 'no bug (correct code)'));
    ex.bugs.forEach((b) => bugs.appendChild(opt(b.id, b.label)));
    root.appendChild(h('div.w-isp-muted', null, 'Plant a bug:'));
    root.appendChild(bugs);
    const bug = ex.bugs.find((b) => b.id === bugId);
    if (bug) root.appendChild(h('div.w-isp-code.is-bug', null, h('span.w-isp-muted', null, 'buggy line: '), bug.code));

    const cols = h('div.w-isp-cols');
    for (const which of ['interface', 'functionality']) {
      const idm = ex[which];
      const rows = runIdm(ex, which, bugId);
      const failed = rows.filter((r) => r.fails).length;
      const col = h('div.w-isp-col');
      col.appendChild(h('div.w-isp-coltitle', null, idm.label));
      col.appendChild(h('p.w-isp-note', null, idm.explain));
      col.appendChild(h('ul.w-isp-charlist', null, idm.chars.map((c) => h('li', null, h('b', null, c.name), ': ', c.blocks.join(' | ')))));
      const table = h('table.w-isp-table');
      table.appendChild(h('thead', null, h('tr', null, h('th', null, 'test input'), h('th', null, 'expected'), h('th', null, 'actual'))));
      const tb = h('tbody');
      rows.forEach((r) => tb.appendChild(h('tr', { class: r.fails ? 'is-missed' : '' , title: r.covers },
        h('td.w-isp-mono', null, r.input), h('td.w-isp-mono', null, r.expected), h('td.w-isp-mono', null, r.fails ? `✗ ${r.actual}` : r.actual))));
      table.appendChild(tb);
      col.appendChild(h('div.w-isp-scroll', null, table));
      col.appendChild(h('div.w-isp-verdict', { class: !bug ? '' : failed ? 'is-ok' : 'is-bad' },
        !bug ? `${rows.length} tests, all pass on the correct code.` : failed ? `Bug caught by ${failed} test${failed === 1 ? '' : 's'}.` : 'Bug slips through — every test passes.'));
      cols.appendChild(col);
    }
    root.appendChild(cols);

    // summary matrix
    root.appendChild(h('button.w-isp-btn', { type: 'button', 'aria-expanded': String(revealed), onclick: () => { revealed = !revealed; render(); } }, revealed ? 'Hide the scoreboard' : 'Show the scoreboard for all bugs'));
    if (revealed) {
      const m = bugMatrix(ex);
      const t = h('table.w-isp-table');
      t.appendChild(h('thead', null, h('tr', null, h('th', null, 'bug'), h('th', null, 'interface-based'), h('th', null, 'functionality-based'))));
      t.appendChild(h('tbody', null, m.map((r) => h('tr', null, h('td', null, r.label), h('td', { class: r.interface ? 'is-ok' : 'is-bad' }, r.interface ? '✓ caught' : '✗ missed'), h('td', { class: r.functionality ? 'is-ok' : 'is-bad' }, r.functionality ? '✓ caught' : '✗ missed')))));
      root.appendChild(h('div.w-isp-scroll', null, t));
      root.appendChild(h('p.w-isp-note', null, 'Neither model wins outright. And one bug escapes both — a hint that some piece of information (a position? a boundary?) is in neither model.'));
    }
  }
  render();
  return { destroy() { clear(el); } };
}

export const idmCompare = {
  type: 'isp-idm-compare',
  title: 'Interface vs functionality IDM: bug hunt',
  demo: idmCompareDemo,
  mount: safeMount('IDM compare', mountCompare),
};
