// gr-prime-paths: step through the book's prime-path algorithm, then build test paths from the primes.
import * as C from './core.js';
import { createGraphView } from './render.js';
import { h, safeMount, tryLine, button, peekLink } from './dom.js';

function mountPrime(el, config, ctx) {
  const g = C.makeGraph(config);
  const L = (id) => C.label(g, id);
  const fp = (p) => `[${p.map(L).join(', ')}]`;
  const run = C.enumerateSimplePaths(g, { maxPaths: 1500 });
  if (run.truncated) throw new Error('graph has too many simple paths for this demo (keep it under ~12 nodes)');
  const trs = C.requirements(g, 'PPC');
  const sug = C.suggestTests(g, trs);

  // steps: one per length, then "screen", then each constructed test path, then "optimise"
  const steps = [];
  run.levels.forEach((lv, i) => steps.push({ kind: 'level', upto: i }));
  steps.push({ kind: 'screen' });
  sug.unextended.forEach((t, i) => steps.push({ kind: 'test', upto: i }));
  steps.push({ kind: 'optimise' });
  let k = 0;
  let hover = null;
  // optional predict mode: before a level's marks (or the screening) are shown, the learner commits a guess
  const predict = !!config.predict;
  const guesses = new Map(); // step index -> array of guesses
  const checked = new Set(); // step indices whose guesses were checked

  el.appendChild(tryLine(config.try || 'press <b>Next</b> to grow simple paths one edge at a time. Hover any path to see it on the graph. <b>!</b> = cannot be extended, <b>*</b> = a cycle.'));
  const main = h('div', { class: 'w-graphs-main' });
  const view = createGraphView({ nodes: g.nodes, edges: g.edges }, { height: config.height || 280, compact: ctx.inDrawer });
  const side = h('div', { class: 'w-graphs-side' });
  main.append(view.el, side);
  el.appendChild(main);
  const head = h('div', { class: 'w-graphs-h', 'aria-live': 'polite' });
  const explain = h('p', { class: 'w-graphs-explain' });
  const nav = h('div', { class: 'w-graphs-toolbar' });
  const back = button('◀ Back', () => { if (k > 0) { k--; update(); } });
  const next = button('Next ▶', () => { if (k < steps.length - 1) { k++; update(); } });
  const reset = button('Restart', () => { k = 0; update(); }, { class: 'is-ghost' });
  const counter = h('span', { class: 'w-graphs-muted' });
  nav.append(back, next, reset, counter);
  const listBox = h('div', { class: 'w-graphs-plist' });
  side.append(head, explain, nav);
  el.appendChild(listBox);

  const pathChip = (path, extra = '', cls = '') => {
    const c = h('span', { class: `w-graphs-pchip ${cls}`, tabindex: '0' }, fp(path), extra ? h('b', { class: 'w-graphs-pmark' }, ` ${extra}`) : null);
    const on = () => { hover = path; paint(); }; const off = () => { hover = null; paint(); };
    c.addEventListener('mouseenter', on); c.addEventListener('mouseleave', off); c.addEventListener('focus', on); c.addEventListener('blur', off);
    return c;
  };
  function paint() { view.clear(); if (hover) view.highlightPath(hover, 'hl'); }

  function update() {
    const st = steps[k];
    back.disabled = k === 0; next.disabled = k === steps.length - 1;
    counter.textContent = ` step ${k + 1} of ${steps.length}`;
    listBox.innerHTML = '';
    hover = null; paint();
    if (st.kind === 'level') {
      const lv = run.levels[st.upto];
      head.textContent = `Simple paths of length ${lv.length} (${lv.paths.length})`;
      explain.innerHTML = lv.length === 0 ? 'Start with every node on its own: the paths of length 0.'
        : lv.length === 1 ? 'Extend each unmarked path by every successor of its last node. Length-1 paths are just the edges.'
          : 'Extend every unmarked path of the previous length by each successor that keeps it simple (a node already in the path is only allowed if it closes a cycle back to the first node).';
      const guessing = predict && st.upto > 0 && !checked.has(k);
      for (let i = 0; i <= st.upto; i++) {
        const l = run.levels[i];
        const row = h('div', { class: `w-graphs-plevel ${i === st.upto ? 'is-new' : 'is-old'}` }, h('span', { class: 'w-graphs-plen' }, `length ${l.length}:`));
        if (i === st.upto && predict && st.upto > 0) {
          const gs = guesses.get(k) || l.paths.map(() => '');
          guesses.set(k, gs);
          const grade = checked.has(k) ? C.gradePrediction(l.paths.map((e) => e.mark || ''), gs) : null;
          l.paths.forEach((e, j) => {
            if (!guessing) { row.appendChild(pathChip(e.path, e.mark, grade && grade.wrong.includes(j) ? 'is-dropped' : 'is-prime')); return; }
            const b = h('button', { type: 'button', class: 'w-graphs-pchip', title: 'click to cycle your guess: no mark, !, *' }, fp(e.path), h('b', { class: 'w-graphs-pmark' }, ` ${gs[j] || '·'}`));
            b.addEventListener('click', () => { gs[j] = gs[j] === '' ? '!' : gs[j] === '!' ? '*' : ''; update(); });
            b.addEventListener('mouseenter', () => { hover = e.path; paint(); }); b.addEventListener('mouseleave', () => { hover = null; paint(); });
            row.appendChild(b);
          });
          listBox.appendChild(row);
          if (guessing) listBox.appendChild(h('div', { class: 'w-graphs-toolbar' }, h('span', { class: 'w-graphs-muted' }, 'Predict first: click each new path to mark it ! (stuck at the end), * (a cycle) or leave it unmarked. '), button('Check my marks', () => { checked.add(k); update(); })));
          else if (grade) listBox.appendChild(h('div', { class: `w-graphs-msg ${grade.wrong.length ? 'is-warn' : 'is-ok'}` }, grade.wrong.length ? `${grade.right} of ${grade.total} marks right; the red chips show the correct mark.` : `All ${grade.total} marks right!`));
          continue;
        }
        l.paths.forEach((e) => row.appendChild(pathChip(e.path, e.mark)));
        listBox.appendChild(row);
      }
      if (guessing) { explain.innerHTML += ' Make your guesses below, then check them.'; return; }
      const stopped = lv.paths.filter((e) => e.mark).length;
      if (stopped) explain.innerHTML += ` Marked paths stop growing: <b>!</b> means no successor can be added (${lv.paths.filter((e) => e.mark === '!').length} here), <b>*</b> means the path is already a cycle (${lv.paths.filter((e) => e.mark === '*').length}).`;
      if (st.upto === run.levels.length - 1) explain.innerHTML += ' Nothing can grow any further — the enumeration has ended.';
    } else if (st.kind === 'screen') {
      head.textContent = `Screen: ${run.primes.length} prime paths out of ${run.simple.length} simple paths`;
      explain.innerHTML = 'Throw away every simple path that is a proper subpath of another simple path. Unmarked paths always go (they could still grow). Marked ones go too if they can be extended <i>at the front</i>. What survives are the ';
      explain.append(peekLink(ctx, 'prime-paths', 'prime paths'), ': the test requirements for PPC.');
      const kept = h('div', { class: 'w-graphs-plevel is-new' }, h('span', { class: 'w-graphs-plen' }, 'prime:'));
      run.primes.forEach((p) => kept.appendChild(pathChip(p, '', 'is-prime')));
      const dropped = h('div', { class: 'w-graphs-plevel is-old' }, h('span', { class: 'w-graphs-plen' }, 'dropped:'));
      run.levels.forEach((l) => l.paths.filter((e) => !e.prime).forEach((e) => dropped.appendChild(pathChip(e.path, e.mark, 'is-dropped'))));
      listBox.append(kept, dropped);
    } else if (st.kind === 'test' || st.kind === 'optimise') {
      const made = st.kind === 'test' ? sug.unextended.slice(0, st.upto + 1) : sug.tests;
      head.textContent = st.kind === 'test' ? `Test path ${st.upto + 1}: extend a long prime path to a test path` : `Optimise: ${sug.tests.length} test paths are enough`;
      explain.innerHTML = st.kind === 'test'
        ? 'Take the longest prime path not yet toured (ties: work backwards), and extend it with the shortest way in from an initial node and the shortest way out to a final node.'
        : `Drop any test path whose prime paths are all toured by the others (${sug.unextended.length - sug.tests.length} dropped). Hover a test path to see it.`;
      const tl = h('div', { class: 'w-graphs-plevel is-new' }, h('span', { class: 'w-graphs-plen' }, 'tests:'));
      made.forEach((t) => tl.appendChild(pathChip(t, '', 'is-test')));
      listBox.appendChild(tl);
      const cov = C.coverage(g, trs, made, 'direct');
      const pl = h('div', { class: 'w-graphs-plevel' }, h('span', { class: 'w-graphs-plen' }, `primes toured ${cov.met}/${cov.total}:`));
      cov.results.forEach((r) => pl.appendChild(pathChip(r.tr.alts[0], r.hit ? '✓' : '', r.hit ? 'is-prime' : 'is-dropped')));
      listBox.appendChild(pl);
      if (st.kind === 'test') { hover = made[made.length - 1]; paint(); }
    }
  }
  update();
  return {};
}

export default {
  type: 'gr-prime-paths',
  title: 'Prime path algorithm, step by step',
  demo: {
    nodes: [{ id: '0', initial: true }, { id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }, { id: '5' }, { id: '6', final: true }],
    edges: [['0', '1'], ['0', '4'], ['1', '2'], ['1', '5'], ['2', '3'], ['3', '1'], ['4', '4'], ['4', '6'], ['5', '6']].map(([from, to]) => ({ from, to })),
  },
  mount: safeMount(mountPrime),
};
