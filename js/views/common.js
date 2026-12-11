// Small view helpers shared by home, module, toolkit and progress pages.
import { h } from '../dom.js';
import { app } from '../state.js';
import { mastery } from '../store.js';
import { sumMinutes, fmtMinutes } from '../timing.js';

/** Counts for a list of concept ids. */
export function stats(ids) {
  const out = { total: ids.length, visited: 0, got: 0, shaky: 0, fresh: 0 };
  for (const id of ids) {
    const m = mastery(id);
    if (m !== 'unseen') out.visited++;
    if (m === 'got') out.got++;
    else if (m === 'shaky') out.shaky++;
    else if (m === 'new') out.fresh++;
  }
  return out;
}

/** Stacked progress bar: got / shaky / other visited. */
export function progressBar(st, { label } = {}) {
  const pct = (n) => (st.total ? (100 * n) / st.total : 0);
  const other = st.visited - st.got - st.shaky;
  return h('div', {
    class: 'pbar', role: 'img',
    'aria-label': label || `${st.visited} of ${st.total} visited, ${st.got} got it, ${st.shaky} shaky`,
  },
  h('span', { class: 'seg seg-got', style: { width: `${pct(st.got)}%` } }),
  h('span', { class: 'seg seg-shaky', style: { width: `${pct(st.shaky)}%` } }),
  h('span', { class: 'seg seg-seen', style: { width: `${pct(other)}%` } }));
}

export function firstUnfinished(ids) {
  return ids.find((id) => mastery(id) === 'unseen') || ids.find((id) => !['got'].includes(mastery(id))) || ids[0];
}

export function allConceptIds() { return app.model.concepts.map((c) => c.id); }

/** Estimated minutes for concept ids: total and not yet visited. */
export function timeOf(ids) {
  const look = (id) => app.model.concept(id);
  const total = sumMinutes(ids, look);
  const left = sumMinutes(ids.filter((id) => mastery(id) === 'unseen'), look);
  return { total, left, totalText: fmtMinutes(total), leftText: fmtMinutes(left) };
}

/** The "Optional side trip" label for optional modules (SPEC v1.2). */
export function sideTripPill(text = 'Optional side trip') {
  return h('span', { class: 'pill-side' }, text);
}

/** " · +45 min optional" for side-trip concept ids (empty when there are none). */
export function plusOptional(ids) {
  if (!ids.length) return '';
  return ` · +${timeOf(ids).totalText.replace(/^~/, '')} optional`;
}
