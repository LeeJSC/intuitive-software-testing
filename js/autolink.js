// Auto-linking of concept titles/aliases in lesson prose.
// compileMatcher/findMatches are pure; autolinkRoots touches the DOM only
// when called (never at module top level), so Node can import this file.
import { isAcronym } from './util.js';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const keyOf = (s) => String(s).toLowerCase().replace(/[\s -]+/g, ' ').trim();

/**
 * Build one regex for every concept title + alias.
 * Terms shorter than 3 letters are ignored unless they are ALL-CAPS acronyms.
 * Longest terms come first so "prime path coverage" beats "prime path".
 */
export function compileMatcher(concepts) {
  const terms = new Map(); // key -> { id, acronym, term }
  const add = (term, id) => {
    const t = String(term || '').trim();
    if (!t) return;
    const acronym = isAcronym(t);
    if (!acronym && t.replace(/[^A-Za-z0-9]/g, '').length < 3) return;
    const key = keyOf(t);
    if (!key || terms.has(key)) return;
    terms.set(key, { id, acronym, term: t });
  };
  for (const c of concepts) add(c.title, c.id);
  for (const c of concepts) for (const a of c.aliases || []) add(a, c.id);
  const list = [...terms.values()].sort((a, b) => b.term.length - a.term.length);
  if (!list.length) return { regex: null, terms, lookup: () => null };
  const alts = list.map(({ term }) => term.split(/[\s -]+/).map(esc).join('[\\s\\u00a0-]+') + '(?:e?s)?');
  const regex = new RegExp(`(^|[^A-Za-z0-9_-])(${alts.join('|')})(?![A-Za-z0-9_-])`, 'gi');
  const lookup = (matched) => {
    const k = keyOf(matched);
    return terms.get(k) || terms.get(k.replace(/es$/, '')) || terms.get(k.replace(/s$/, '')) || null;
  };
  return { regex, terms, lookup };
}

/**
 * Find linkable term occurrences in a text string.
 * `linked` (Set) holds ids already linked on the page; it is updated so each
 * concept is linked at most once. `selfId` is never linked.
 */
export function findMatches(text, matcher, { linked = new Set(), selfId = null } = {}) {
  const out = [];
  if (!matcher.regex || !text) return out;
  const re = matcher.regex;
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(text))) {
    const word = m[2];
    const start = m.index + m[1].length;
    const entry = matcher.lookup(word);
    if (entry && entry.id !== selfId && !linked.has(entry.id)) {
      const base = word.replace(/e?s$/i, '');
      const acronymOk = !entry.acronym || word === entry.term || base === entry.term || word.toUpperCase() === word;
      if (acronymOk) {
        out.push({ start, end: start + word.length, id: entry.id, text: word });
        linked.add(entry.id);
      }
    }
    if (re.lastIndex === m.index) re.lastIndex++;
  }
  return out;
}

const SKIP_SEL = 'a,code,pre,h1,h2,h3,h4,h5,h6,kbd,button,svg,textarea,input,select,label,.widget,.widget-block,[data-noal]';

/** Walk the given root elements (in order) and wrap first occurrences. */
export function autolinkRoots(roots, matcher, { selfId = null, linked = new Set(), exists = () => true } = {}) {
  if (!matcher || !matcher.regex) return 0;
  let count = 0;
  for (const root of roots) {
    const nodes = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (!n.nodeValue || n.nodeValue.length < 2) return NodeFilter.FILTER_REJECT;
        const p = n.parentElement;
        const c = p && p.closest(SKIP_SEL);
        if (c && (c === root || root.contains(c))) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const text = node.nodeValue;
      const matches = findMatches(text, matcher, { linked, selfId }).filter((mm) => exists(mm.id));
      if (!matches.length) continue;
      const frag = document.createDocumentFragment();
      let pos = 0;
      for (const mm of matches) {
        if (mm.start > pos) frag.appendChild(document.createTextNode(text.slice(pos, mm.start)));
        const a = document.createElement('a');
        a.className = 'clink autolink';
        a.dataset.c = mm.id;
        a.href = `#/c/${encodeURIComponent(mm.id)}`;
        a.textContent = text.slice(mm.start, mm.end);
        frag.appendChild(a);
        pos = mm.end;
        count++;
      }
      if (pos < text.length) frag.appendChild(document.createTextNode(text.slice(pos)));
      node.parentNode.replaceChild(frag, node);
    }
  }
  return count;
}
