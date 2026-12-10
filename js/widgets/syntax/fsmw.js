// syn-fsm-mutator — the book's SMV machine (§5.4.2): see its state graph, flip a constant
// (Constant Replacement), and let a tiny "model checker" (exhaustive search) find the state
// sequence that kills the mutant — or prove it equivalent.
import { h, s, clear, tryLine, btn, safeMount } from './dom.js';
import * as M from './smv.js';

export const fsmMutator = {
  type: 'syn-fsm-mutator',
  title: 'FSM (SMV) mutation & model checking',
  demo: { site: 8 },
  mount(el, config, ctx) { return safeMount(el, () => build(el, config || {}, ctx || {})); },
};

const POS = { FF: [70, 50], TT: [290, 50], TF: [70, 170], FT: [290, 170] };

function build(el, cfg) {
  const orig = M.BOOK_MACHINE;
  const sites = M.constantSites(orig);
  const state = { site: sites.some((x) => x.id === cfg.site) ? cfg.site : null, all: !!cfg.showAll };

  function graph(mut, seq) {
    const to = M.transitions(orig); const tm = mut ? M.transitions(mut) : to;
    const reach = M.reachable(orig);
    const svg = s('svg', { viewBox: '0 0 360 220', class: 'w-syn-fsm', role: 'img', 'aria-label': 'state machine' });
    svg.appendChild(s('defs', null,
      s('marker', { id: 'synArr', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L10,5 L0,10 z', fill: 'currentColor' }))));
    const edge = (from, toK, cls) => {
      if (!toK) return;
      const [x1, y1] = POS[from]; const [x2, y2] = POS[toK];
      if (from === toK) {
        svg.appendChild(s('path', { d: `M${x1 - 12},${y1 + 22} C${x1 - 50},${y1 + 70} ${x1 + 50},${y1 + 70} ${x1 + 12},${y1 + 22}`, class: 'w-syn-edge ' + cls, fill: 'none', 'marker-end': 'url(#synArr)' }));
        return;
      }
      const dx = x2 - x1; const dy = y2 - y1; const L = Math.hypot(dx, dy);
      const ox = (-dy / L) * 8; const oy = (dx / L) * 8;
      const sx = x1 + (dx / L) * 26 + ox; const sy = y1 + (dy / L) * 26 + oy;
      const ex = x2 - (dx / L) * 28 + ox; const ey = y2 - (dy / L) * 28 + oy;
      svg.appendChild(s('line', { x1: sx, y1: sy, x2: ex, y2: ey, class: 'w-syn-edge ' + cls, 'marker-end': 'url(#synArr)' }));
    };
    for (const t of to) {
      const m = tm.find((x) => x.from === t.from);
      edge(t.from, t.to, m && m.to !== t.to ? 'is-removed' : '');
      if (m && m.to !== t.to) edge(t.from, m.to, 'is-added');
    }
    for (const [k, [x, y]] of Object.entries(POS)) {
      const onSeq = seq && seq.includes(k);
      const g = s('g', { class: 'w-syn-state' + (reach.has(k) ? '' : ' is-unreach') + (onSeq ? ' is-seq' : '') });
      g.appendChild(s('circle', { cx: x, cy: y, r: 24 }));
      g.appendChild(s('text', { x, y: y + 5, 'text-anchor': 'middle' }, k));
      if (k === M.stateKey(orig.vars, orig.init)) g.appendChild(s('text', { x: x - 44, y: y - 22, class: 'w-syn-small' }, 'start'));
      svg.appendChild(g);
    }
    return svg;
  }

  function render() {
    clear(el);
    el.appendChild(tryLine('click a constant in the specification to flip it. The checker searches every reachable state for a sequence the original allows but the mutant does not.'));
    const mut = state.site ? M.applySite(orig, sites.find((x) => x.id === state.site)) : null;
    const res = mut ? M.killingSequence(orig, mut) : null;
    const grid = h('div', { class: 'w-syn-grid2' });
    // spec with clickable constants
    const pre = h('pre', { class: 'w-syn-code w-syn-smv' });
    const line = (...parts) => pre.appendChild(h('span', { class: 'w-syn-ln' }, ...parts));
    const cbtn = (site, text) => h('button', { type: 'button', class: 'w-syn-const' + (state.site === site.id ? ' is-on' : ''), title: 'mutate: ' + site.from + ' → ' + site.to, on: { click: () => { state.site = state.site === site.id ? null : site.id; render(); } } }, state.site === site.id ? site.to : text);
    line('MODULE main'); line('VAR'); line(`  ${orig.vars.join(', ')} : boolean;`); line('ASSIGN');
    for (const v of orig.vars) { const site = sites.find((x) => x.where === 'init' && x.v === v); line(`  init (${v}) := `, cbtn(site, String(orig.init[v])), ';'); }
    for (const v of orig.vars) {
      line(`  next (${v}) := case`);
      orig.next[v].forEach((c, i) => {
        const gs = sites.find((x) => x.where === 'guard' && x.v === v && x.i === i);
        const vs = sites.find((x) => x.where === 'value' && x.v === v && x.i === i);
        line('    ', gs ? cbtn(gs, c.guard) : c.guard, ' : ', vs ? cbtn(vs, c.value) : c.value, ';');
      });
      line('  esac;');
    }
    grid.appendChild(h('div', null, h('div', { class: 'w-syn-label' }, 'Specification (SMV) — constants are clickable'), pre));
    grid.appendChild(h('div', null, h('div', { class: 'w-syn-label' }, mut ? 'Original (solid) vs mutant (thick = new transition, dashed = lost transition)' : 'State graph (state = values of x y)'), graph(mut, res && res.seq)));
    el.appendChild(grid);
    if (res) {
      const card = h('div', { class: 'w-syn-card' });
      if (res.killed) {
        card.appendChild(h('p', null, h('b', { class: 'w-syn-ok' }, 'Killed. '), 'Test (state sequence allowed by the original, not by the mutant): ', h('code', null, res.seq.join(' → '))));
        card.appendChild(h('p', { class: 'w-syn-note' }, res.why));
      } else card.appendChild(h('p', null, h('b', { class: 'w-syn-warn' }, 'Equivalent. '), res.why + ' — and because the state space is finite, this is a proof, not a guess.'));
      el.appendChild(card);
    }
    el.appendChild(h('div', { class: 'w-syn-toolbar' }, btn(state.all ? 'Hide the table of all mutants' : 'Check all constant-replacement mutants', () => { state.all = !state.all; render(); }, 'w-syn-btn-ghost')));
    if (state.all) {
      const tbl = h('table', { class: 'w-syn-table' });
      tbl.appendChild(h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, 'constant flipped'), h('th', null, 'verdict'), h('th', null, 'killing sequence'))));
      const tb = h('tbody');
      for (const site of sites) {
        const r = M.killingSequence(orig, M.applySite(orig, site));
        tb.appendChild(h('tr', { class: r.killed ? 'is-killed' : 'is-eq' }, h('td', null, String(site.id)), h('td', { class: 'w-syn-mono' }, site.label), h('td', null, r.killed ? 'killed' : 'equivalent'), h('td', { class: 'w-syn-mono' }, r.seq ? r.seq.join(' → ') : '—')));
      }
      tbl.appendChild(tb);
      el.appendChild(h('div', { class: 'w-syn-scroll' }, tbl));
    }
  }
  render();
  return { destroy() { clear(el); } };
}
