// Fuzzy ranked search over concepts, modules and pages (pure, DOM-free).
import { norm, stripTags } from './util.js';

const initials = (s) => norm(s).split(' ').filter(Boolean).map((w) => w[0]).join('');

/** Sub-label for a concept's module in search results; side trips are marked optional (SPEC v1.2). */
export function moduleSub(mod) {
  if (!mod) return '';
  return mod.optional ? `${mod.title} · optional side trip` : mod.title;
}

export function buildSearchIndex(model, pages = []) {
  const entries = [];
  for (const c of model.concepts) {
    const mod = model.moduleById.get(c.module);
    const nTitle = norm(c.title);
    entries.push({
      type: 'concept', id: c.id, title: c.title, hook: stripTags(c.hook), kind: c.kind,
      moduleTitle: moduleSub(mod),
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
      moduleTitle: m.part === 'toolkit' ? 'Toolkit' : m.optional ? 'Optional side trip' : 'Learning path',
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
  // Fallback for multi-word queries (e.g. a "Look up" selection with no concept match): match any word.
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

// ---------------------------------------------------------------- "Look up" a selection
const STOP = new Set('a an the of and or to in on for with by is are be as at it its this that these those from into than then their there which what when how why can not no we you your our if so do does more most each any all one two'.split(' '));
/** Crude singular form of one normalised word (prime paths → prime path, queries → query). */
export function stem(w) {
  if (w.length <= 3 || /(ss|us|is)$/.test(w)) return w;
  if (/ies$/.test(w)) return w.slice(0, -3) + 'y';
  if (/(sses|xes|ches|shes|zes)$/.test(w)) return w.slice(0, -2);
  if (/s$/.test(w)) return w.slice(0, -1);
  return w;
}
const stemPhrase = (s) => norm(s).split(' ').filter(Boolean).map(stem).join(' ');

/** Phrase table for lookUp(), built once from the model. */
export function buildLookup(model) {
  const phrases = [];
  for (const c of model.concepts) {
    const add = (raw, kind) => {
      const p = stemPhrase(raw);
      if (!p) return;
      // Short aliases (<= 3 chars, e.g. "PPC") only match as written (acronyms), never inside ordinary words.
      const short = p.replace(/ /g, '').length <= 3;
      phrases.push({ id: c.id, p, kind, short, raw: String(raw).trim(), words: p.split(' ').length });
    };
    add(c.title, 'title');
    for (const a of c.aliases) add(a, 'alias');
    add(c.id.replace(/-/g, ' '), 'id');
  }
  const hooks = model.concepts.map((c) => ({ id: c.id, words: new Set(stemPhrase(c.hook).split(' ')) }));
  return { phrases, hooks, titleOf: (id) => model.concept(id)?.title || id };
}

/**
 * Best concepts for a selected piece of text, best first: [{ id, score, why }].
 * Exact title/alias (plural- and case-insensitive) > a title/alias inside the selection (longest first)
 * > the selection inside a title/alias > all content words found in a concept's hook. [] when nothing fits.
 */
export function lookUp(table, text, limit = 6) {
  const raw = String(text || '').replace(/\s+/g, ' ').trim();
  const q = stemPhrase(raw);
  if (!q) return [];
  const qPad = ` ${q} `;
  const best = new Map();
  const put = (id, score, why) => { const o = best.get(id); if (!o || o.score < score) best.set(id, { id, score, why }); };
  const acronymIn = (alias) => new RegExp(`(^|[^A-Za-z0-9])${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?([^A-Za-z0-9]|$)`).test(raw);
  for (const ph of table.phrases) {
    if (ph.short) {
      if (q === ph.p ? acronymIn(ph.raw) || raw.length <= 4 : acronymIn(ph.raw) && /[A-Z]/.test(ph.raw)) put(ph.id, q === ph.p ? 100 : 66 + ph.words, 'acronym');
      continue;
    }
    if (q === ph.p) put(ph.id, ph.kind === 'title' ? 100 : 97, ph.kind);
    else if (qPad.includes(` ${ph.p} `)) put(ph.id, 70 + Math.min(20, ph.p.length / 2) + 10 * (ph.p.length / q.length), 'inside');
    else if (q.length >= 4 && ` ${ph.p} `.includes(qPad)) put(ph.id, 60 + 10 * (q.length / ph.p.length), 'part');
  }
  if (!best.size) {
    const words = q.split(' ').filter((w) => w.length >= 3 && !STOP.has(w));
    if (words.length && words.length <= 6) {
      for (const hk of table.hooks) if (words.every((w) => hk.words.has(w))) put(hk.id, 30 + words.length, 'hook');
    }
  }
  return [...best.values()]
    .sort((a, b) => b.score - a.score || table.titleOf(a.id).length - table.titleOf(b.id).length)
    .slice(0, limit);
}
