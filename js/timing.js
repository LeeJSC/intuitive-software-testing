// Time estimates computed from content (SPEC v1.1 §5). Pure; safe to import from Node.
// Estimate = words / 200 (reading) + 1.5 min per widget + 1 min per quiz / exercise / predict.
import { stripTags } from './util.js';

export const WORDS_PER_MIN = 200;
export const MIN_PER_WIDGET = 1.5;
export const MIN_PER_CHECK = 1;

const arr = (v) => (Array.isArray(v) ? v : []);
const words = (s) => {
  const t = stripTags(s == null ? '' : String(s)).trim();
  return t ? t.split(/\s+/).length : 0;
};

/** Reading words and activity counts for a list of blocks. */
export function blockStats(blocks) {
  const out = { words: 0, widgets: 0, checks: 0 };
  for (const b of arr(blocks)) {
    if (!b || typeof b !== 'object') continue;
    switch (b.t) {
      case 'p': case 'html': case 'callout': out.words += words(b.html) + words(b.title); break;
      case 'h': out.words += words(b.text); break;
      case 'list': for (const it of arr(b.items)) out.words += words(it); break;
      case 'definition': out.words += words(b.term) + words(b.html); break;
      case 'code': out.words += words(b.src) + words(b.caption); break;
      case 'table': for (const c of [...arr(b.head), ...arr(b.rows).flat()]) out.words += words(c); out.words += words(b.caption); break;
      case 'compare': case 'steps': for (const it of arr(b.items)) out.words += words(it && it.title) + words(it && it.html); break;
      case 'predict': out.words += words(b.q) + words(b.reveal); out.checks++; break;
      case 'quiz': out.words += words(b.q) + arr(b.choices).reduce((n, c) => n + words(c), 0) + words(b.why); out.checks++; break;
      case 'exercise': out.words += words(b.prompt); out.checks++; break;
      case 'widget': out.words += words(b.caption); out.widgets++; break;
      default: break;
    }
  }
  return out;
}

const cache = new WeakMap();
/** Unrounded minutes for one concept (body + takeaways). */
export function conceptMinutes(c) {
  if (!c || typeof c !== 'object') return 0;
  if (cache.has(c)) return cache.get(c);
  const st = blockStats(c.body);
  const w = st.words + arr(c.takeaways).reduce((n, t) => n + words(t), 0);
  const m = w / WORDS_PER_MIN + st.widgets * MIN_PER_WIDGET + st.checks * MIN_PER_CHECK;
  cache.set(c, m);
  return m;
}

/** Unrounded total for concept ids (unknown ids count 0). */
export function sumMinutes(ids, lookup) {
  let m = 0;
  for (const id of arr(ids)) m += conceptMinutes(lookup(id));
  return m;
}

/** "~4 min", "~45 min", "~1 h 40 min", "~12 h". Rounds lessons to whole minutes, totals to 5 min. */
export function fmtMinutes(m) {
  if (!(m > 0)) return '0 min';
  if (m < 60) return `~${Math.max(1, Math.round(m))} min`;
  const r = Math.round(m / 5) * 5;
  const hrs = Math.floor(r / 60); const mins = r % 60;
  if (hrs >= 10) return `~${Math.round(m / 60)} h`;
  return mins ? `~${hrs} h ${mins} min` : `~${hrs} h`;
}
