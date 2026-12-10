// Fuzzy ranked search over concepts, modules and pages (pure, DOM-free).
import { norm, stripTags } from './util.js';

const initials = (s) => norm(s).split(' ').filter(Boolean).map((w) => w[0]).join('');

export function buildSearchIndex(model, pages = []) {
  const entries = [];
  for (const c of model.concepts) {
    const mod = model.moduleById.get(c.module);
    const nTitle = norm(c.title);
    entries.push({
      type: 'concept', id: c.id, title: c.title, hook: stripTags(c.hook), kind: c.kind,
      moduleTitle: mod ? mod.title : '',
      f: {
        title: nTitle, titleWords: nTitle.split(' '),
        aliases: c.aliases.map(norm).filter(Boolean),
        init: initials(c.title),
        hookWords: norm(c.hook).split(' '),
        modWords: norm(mod ? mod.title : '').split(' '),
        id: c.id.replace(/-/g, ' '),
      },
    });
  }
  for (const m of model.modules) {
    const nTitle = norm(m.title);
    entries.push({
      type: 'module', id: m.id, title: m.title, hook: stripTags(m.blurb), kind: m.part,
      moduleTitle: m.part === 'toolkit' ? 'Toolkit' : 'Learning path',
      f: { title: nTitle, titleWords: nTitle.split(' '), aliases: [], init: initials(m.title), hookWords: norm(m.blurb).split(' '), modWords: [], id: m.id.replace(/-/g, ' ') },
    });
  }
  for (const p of pages) {
    const nTitle = norm(p.title);
    entries.push({
      type: 'page', id: p.id, title: p.title, hook: p.hook || '', kind: 'page', moduleTitle: 'Page', href: p.href,
      f: { title: nTitle, titleWords: nTitle.split(' '), aliases: (p.aliases || []).map(norm), init: initials(p.title), hookWords: [], modWords: [], id: p.id },
    });
  }
  return { entries };
}

/** Subsequence fuzzy score in (0, 1]; 0 when q is not a subsequence of t. */
export function fuzzy(q, t) {
  if (!q || q.length < 3) return 0;
  let ti = 0; let first = -1; let last = -1; let runs = 0; let prev = -2;
  for (const ch of q) {
    const j = t.indexOf(ch, ti);
    if (j < 0) return 0;
    if (first < 0) first = j;
    if (j !== prev + 1) runs++;
    prev = j; last = j; ti = j + 1;
  }
  const span = last - first + 1;
  const density = q.length / span;
  return Math.max(0, density - (runs - 1) * 0.04);
}

function fieldScore(q, toks, t, words) {
  if (!t) return 0;
  if (t === q) return 100;
  if (t.startsWith(q)) return 90 - Math.min(8, (t.length - q.length) / 5);
  if (words.some((w) => w.startsWith(q))) return 76;
  if (t.includes(q)) return 66;
  if (toks.length > 1 && toks.every((tok) => words.some((w) => w.startsWith(tok)))) return 62;
  const f = fuzzy(q.replace(/ /g, ''), t.replace(/ /g, ''));
  return f >= 0.4 ? 18 + 30 * f : 0;
}

export function scoreEntry(e, q, toks) {
  const f = e.f;
  const qc = q.replace(/ /g, '');
  let s = fieldScore(q, toks, f.title, f.titleWords);
  for (const a of f.aliases) s = Math.max(s, fieldScore(q, toks, a, a.split(' ')) * 0.96);
  if (qc.length >= 2 && f.init.length >= 2) {
    if (f.init === qc) s = Math.max(s, 86);
    else if (qc.length >= 3 && f.init.startsWith(qc)) s = Math.max(s, 58);
  }
  if (f.id === q) s = Math.max(s, 95);
  if (s < 40 && toks.length && toks.every((tok) => tok.length >= 2 && f.hookWords.some((w) => w.startsWith(tok)))) s = Math.max(s, 34);
  if (s < 30 && toks.length && toks.every((tok) => tok.length >= 2 && f.modWords.some((w) => w.startsWith(tok)))) s = Math.max(s, 24);
  if (s <= 0) return 0;
  if (e.type === 'concept') s += 1.5;
  if (e.type === 'concept' && e.kind === 'lesson') s += 0.5;
  s -= Math.min(2, e.title.length / 60);
  return s;
}

export function search(index, query, limit = 12) {
  const q = norm(query);
  if (!q) return [];
  const toks = q.split(' ').filter(Boolean);
  const out = [];
  for (const e of index.entries) {
    const score = scoreEntry(e, q, toks);
    if (score > 0) out.push({ ...e, score });
  }
  // Fallback for multi-word queries (e.g. an "Explain" selection): match any word.
  if (!out.length && toks.length > 1) {
    const words = toks.filter((t) => t.length >= 3);
    for (const e of index.entries) {
      let best = 0;
      for (const t of words) best = Math.max(best, scoreEntry(e, t, [t]));
      if (best > 0) out.push({ ...e, score: best * 0.5 });
    }
  }
  out.sort((a, b) => b.score - a.score || a.title.length - b.title.length || a.title.localeCompare(b.title));
  return out.slice(0, limit);
}

/** Exact title/alias match (case-insensitive) → concept id, else null. */
export function exactMatch(index, text) {
  const q = norm(text);
  if (!q) return null;
  for (const e of index.entries) {
    if (e.type !== 'concept') continue;
    if (e.f.title === q || e.f.aliases.includes(q)) return e.id;
  }
  // tolerate a trailing plural
  const sing = q.replace(/(?:es|s)$/, '');
  if (sing !== q && sing.length >= 3) {
    for (const e of index.entries) {
      if (e.type === 'concept' && (e.f.title === sing || e.f.aliases.includes(sing))) return e.id;
    }
  }
  return null;
}
