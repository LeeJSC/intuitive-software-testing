// lg-xor-determiner — step-by-step derivation of p_c = p_{c=true} ⊕ p_{c=false}.
import { h, clear, tryLine, challenge, errorBox, safeMount, seg, btn, tf } from './dom.js';
import { makeModel, determination } from './criteria.js';
import { show } from './expr.js';
import { dnfWords } from './boolfn.js';

function mountXor(el, cfg, ctx) {
  const compact = !!ctx.inDrawer;
  const st = { src: cfg.predicate || 'a && (b || c)', j: 0, shown: compact ? 99 : 1 };
  clear(el);
  el.appendChild(tryLine(cfg.try || 'choose the clause you want in charge, then step through the derivation. Predict each line before you reveal it.'));
  if (cfg.challenge) { const ch = challenge(cfg.challenge); if (ch) el.appendChild(ch); }
  if (cfg.editable && !compact) {
    const input = h('input', { class: 'w-lg-input', type: 'text', value: st.src, 'aria-label': 'Predicate', spellcheck: 'false' });
    const apply = () => { st.src = input.value; st.j = 0; st.shown = 1; render(); };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') apply(); });
    el.appendChild(h('div', { class: 'w-lg-editor' }, h('label', { class: 'w-lg-lbl' }, 'p = ', input), btn('Apply', apply, { primary: true })));
  }
  const body = h('div', { class: 'w-lg-body' });
  el.appendChild(body);

  function render() {
    clear(body);
    let m;
    try { m = makeModel(st.src, { names: cfg.names }); } catch (e) { body.appendChild(errorBox(e.message)); return; }
    if (typeof cfg.clause === 'string' && st.j === 0 && !st.init) { const i = m.names.indexOf(cfg.clause); if (i >= 0) st.j = i; }
    st.init = true;
    if (st.j >= m.n) st.j = 0;
    const c = m.names[st.j];
    const d = determination(m, st.j);
    body.appendChild(h('div', { class: 'w-lg-pred' }, h('span', { class: 'w-lg-muted' }, 'p = '), h('code', null, show(m.ast, m.names))));
    if (m.names.some((nm, i) => nm !== m.clauses[i])) body.appendChild(h('div', { class: 'w-lg-legend' }, m.names.map((nm, i) => h('span', { class: 'w-lg-chip' }, h('b', null, nm), ' : ', h('code', null, m.clauses[i])))));
    body.appendChild(h('div', { class: 'w-lg-ctl' }, h('span', { class: 'w-lg-lbl' }, 'Major clause'),
      seg(m.names.map((nm, i) => ({ value: i, label: nm })), st.j, (v) => { st.j = v; st.shown = compact ? 99 : 1; render(); }, 'Major clause')));

    const steps = [
      { k: `p${'_'}{${c}=true}`, label: `Replace every ${c} by true`, a: d.steps.pTrue, b: d.steps.pTrueFolded },
      { k: `p_{${c}=false}`, label: `Replace every ${c} by false`, a: d.steps.pFalse, b: d.steps.pFalseFolded },
      { k: `p_${c}`, label: 'Join the two with exclusive or (they must differ)', a: d.steps.xor, b: null },
      { k: `p_${c}`, label: 'Simplify (computed by enumeration, shown as a minimal DNF over the minor clauses)', a: d.text, b: null, final: true },
    ];
    const ol = h('ol', { class: 'w-lg-steps' });
    steps.slice(0, st.shown).forEach((s) => {
      ol.appendChild(h('li', { class: s.final ? 'w-lg-final' : null },
        h('div', { class: 'w-lg-muted w-lg-small' }, s.label),
        h('code', null, `${s.k} = ${s.a}`), s.b && s.b !== s.a ? h('code', { class: 'w-lg-arrow' }, ` = ${s.b}`) : null));
    });
    body.appendChild(ol);
    if (st.shown < steps.length) {
      body.appendChild(h('div', { class: 'w-lg-tools' }, btn('Next step', () => { st.shown++; render(); }, { primary: true }), btn('Show all', () => { st.shown = 99; render(); })));
      return;
    }
    // plain language + table
    let words;
    if (d.always) words = `${c} determines p ${dnfWords(d.terms, d.minorNames, d.minors.length)} — so the inactive clause criteria (GICC/RICC) are infeasible for ${c}.`;
    else if (d.never) words = `${c} never determines p: it is redundant. Active clause coverage for ${c} is infeasible — and a redundant clause is a strong hint the predicate is wrong.`;
    else words = `${c} determines p ${dnfWords(d.terms, d.minorNames, d.minors.length)}.`;
    body.appendChild(h('div', { class: 'w-lg-verdict w-lg-good' }, h('b', null, 'In words: '), words));
    if (!compact && d.minors.length && d.minors.length <= 4) {
      const t = h('table', { class: 'w-lg-table' });
      t.appendChild(h('thead', null, h('tr', null, d.minorNames.map((nm) => h('th', null, nm)), h('th', null, `p (${c}=T)`), h('th', null, `p (${c}=F)`), h('th', null, `${c} determines p?`))));
      const tb = h('tbody');
      const n = d.minors.length;
      for (let x = 0; x < 1 << n; x++) {
        const vals = Array.from({ length: n }, (_, q) => ((x >> (n - 1 - q)) & 1) === 0);
        const full = (cv) => { const v = Array(m.n).fill(false); v[st.j] = cv; d.minors.forEach((k, q) => { v[k] = vals[q]; }); return v; };
        const rowNum = (cv) => full(cv).reduce((acc, b) => (acc << 1) | (b ? 0 : 1), 0) + 1;
        const pT = m.p(rowNum(true)); const pF = m.p(rowNum(false));
        tb.appendChild(h('tr', { class: pT !== pF ? 'w-lg-detrow' : null }, vals.map((v) => h('td', null, tf(v))), h('td', null, tf(pT)), h('td', null, tf(pF)), h('td', null, pT !== pF ? h('span', { class: 'w-lg-ok' }, '✓ yes') : h('span', { class: 'w-lg-muted' }, 'no'))));
      }
      t.appendChild(tb);
      body.appendChild(h('div', { class: 'w-lg-scroll' }, t));
      body.appendChild(h('p', { class: 'w-lg-muted w-lg-small' }, 'Each row fixes the minor clauses; the predicate is evaluated twice, once per value of the major clause. Where the two answers differ, the major clause is in charge — exactly the rows where the xor is true.'));
    }
  }
  render();
  return { destroy() { clear(el); } };
}

export default {
  type: 'lg-xor-determiner',
  title: 'xor determiner: deriving p_c step by step',
  demo: { predicate: 'a && (b || c)', clause: 'b', editable: true },
  mount(el, config, ctx) { return safeMount(el, () => mountXor(el, config || {}, ctx || {})); },
};
