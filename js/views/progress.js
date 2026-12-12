// #/progress — per-module progress, review list, export/import/reset.
import { h, icon } from '../dom.js';
import { icons } from '../icons.js';
import { app } from '../state.js';
import { href } from '../router.js';
import { getProgress, resetProgress, exportAll, importAll, persistent } from '../store.js';
import { chip, moduleColor } from '../links.js';
import { stats, progressBar, timeOf, sideTripPill, plusOptional } from './common.js';
import { toast } from '../toast.js';
import { openSync } from '../sync.js';

export function progressView(main) {
  const model = app.model;
  document.title = 'Progress · Intuitive Software Testing';
  const p = getProgress();
  const ids = model.concepts.map((c) => c.id);
  const all = stats(ids);
  const pathTime = timeOf(model.pathSeq);
  const quizzes = Object.values(p.quiz);
  const firstTry = quizzes.filter((q) => q.first).length;
  const shaky = ids.filter((id) => p.assess[id] === 'shaky');
  const fresh = ids.filter((id) => p.assess[id] === 'new');
  // Retrieval practice: lessons whose quiz you last got wrong, and lessons opened over a week ago
  // that you never marked "Got it" (spaced re-visit).
  const missed = [...new Set(Object.entries(p.quiz).filter(([, q]) => q && q.last === false).map(([k]) => k.split(':')[0]))]
    .filter((id) => model.concept(id));
  const WEEK = 7 * 24 * 3600 * 1000;
  const stale = ids.filter((id) => p.visited[id] && Date.now() - p.visited[id] > WEEK && !['got', 'shaky', 'new'].includes(p.assess[id]) && !missed.includes(id)).slice(0, 12);
  const stat = (n, label, cls = '') => h('div', { class: `stat ${cls}` }, h('span', { class: 'stat-n' }, String(n)), h('span', { class: 'stat-l' }, label));

  // Main modules in order, each followed by the side trips that hang off it (SPEC v1.2).
  const pathRows = [...model.sideModules.filter((m) => !model.hostOf(m.id)),
    ...model.mainModules.flatMap((m) => [m, ...model.sideTripsOf(m.id)])];
  const moduleRows = (mods) => h('div', { class: 'mod-rows' }, mods.map((m) => {
    const st = stats(m.concepts);
    return h('div', { class: `mod-row${m.optional ? ' mod-row-side' : ''}`, style: { '--mc': moduleColor(m.id) } },
      h('a', { class: 'mod-name', href: href('module', m.id) }, h('span', { class: 'swatch' }), m.optional ? [sideTripPill('Optional'), ' '] : null, m.title),
      progressBar(st),
      h('span', { class: 'small muted mod-nums' }, `${st.visited}/${st.total}`, st.got ? ` · ${st.got} ✓` : '', st.shaky ? ` · ${st.shaky} shaky` : '',
        (() => { const t = timeOf(m.concepts); return t.left > 0 ? ` · ${t.leftText} left` : ''; })()));
  }));

  const fileInput = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  fileInput.addEventListener('change', async () => {
    const f = fileInput.files && fileInput.files[0];
    if (!f) return;
    try {
      importAll(JSON.parse(await f.text()));
      toast('Progress imported.');
      app.rerender();
    } catch (e) { toast(`Import failed: ${e.message}`, 'bad'); }
    fileInput.value = '';
  });

  main.append(h('section', { class: 'progress-page' },
    h('header', { class: 'page-head' },
      h('p', { class: 'eyebrow' }, 'Your progress'),
      h('h1', { tabindex: '-1' }, 'How far you have come'),
      !persistent() ? h('p', { class: 'warn-note' }, icon(icons.pitfall), 'Your browser is not letting this site save data (private mode?). Progress lasts only until you close the tab — use Export to keep it.') : null),
    h('div', { class: 'stats' },
      stat(`${all.visited}/${all.total}`, 'concepts visited'),
      stat(all.got, 'marked “Got it”', 'ok'),
      stat(all.shaky, 'marked “Shaky”', 'warn'),
      stat(quizzes.length ? `${firstTry}/${quizzes.length}` : '—', 'quizzes right first try'),
      pathTime.left > 0 ? stat(pathTime.leftText, `left on the learning path (of ${pathTime.totalText}${plusOptional(model.sideSeq)})`) : stat('✓', 'every path lesson opened')),
    h('section', { class: 'review' },
      h('h2', null, 'Review next'),
      shaky.length || fresh.length || missed.length || stale.length
        ? [missed.length ? h('div', null, h('p', { class: 'label' }, 'Quizzes to retry — your last answer was off'), h('div', { class: 'chips' }, missed.map((id) => chip(id)))) : null,
          stale.length ? h('div', null, h('p', { class: 'label' }, 'Opened over a week ago — a quick refresh makes it stick'), h('div', { class: 'chips' }, stale.map((id) => chip(id)))) : null,
          shaky.length ? h('div', null, h('p', { class: 'label' }, 'Shaky — worth a second pass'), h('div', { class: 'chips' }, shaky.map((id) => chip(id)))) : null,
          fresh.length ? h('div', null, h('p', { class: 'label' }, 'Marked “New to me”'), h('div', { class: 'chips' }, fresh.map((id) => chip(id)))) : null]
        : h('p', { class: 'muted' }, 'Nothing flagged. At the end of each lesson, mark how it feels — shaky concepts and quizzes you missed collect here.')),
    h('section', null, h('h2', null, 'Learning path'), moduleRows(pathRows)),
    model.toolkitModules.length ? h('section', null, h('h2', null, 'Toolkit'), moduleRows(model.toolkitModules)) : null,
    h('section', { class: 'data-actions' },
      h('h2', null, 'Your data'),
      h('div', { class: 'sync-card' },
        h('div', null, h('h3', null, icon(icons.devices), 'Continue on another device'),
          h('p', { class: 'muted small' }, 'Move your progress to another browser, phone or computer — and back — with a link or a short code. Merges both ways; no account.')),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn btn-primary', type: 'button', onclick: () => openSync({ tab: 'send' }) }, 'Send to another device'),
          h('button', { class: 'btn', type: 'button', onclick: () => openSync({ tab: 'receive' }) }, 'I have a code or link'))),
      h('p', { class: 'muted small' }, 'Everything is stored only in this browser (localStorage, keys starting with “ist:”). Nothing leaves it unless you make a sync link or code.'),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn', type: 'button', onclick: () => {
          const blob = new Blob([JSON.stringify(exportAll(), null, 2)], { type: 'application/json' });
          const a = h('a', { href: URL.createObjectURL(blob), download: `testing-progress-${new Date().toISOString().slice(0, 10)}.json` });
          document.body.append(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        } }, icon(icons.download), 'Export JSON'),
        h('button', { class: 'btn', type: 'button', onclick: () => fileInput.click() }, icon(icons.upload), 'Import JSON'),
        h('button', { class: 'btn btn-danger', type: 'button', onclick: () => {
          if (window.confirm('Reset all progress (visited, self-assessments, quiz results, widget state)? Settings are kept. This cannot be undone.')) {
            resetProgress(); toast('Progress reset.'); app.rerender();
          }
        } }, icon(icons.reset), 'Reset progress'),
        fileInput))));
}
