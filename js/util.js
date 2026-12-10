// Pure helpers (no DOM access). Safe to import from Node.

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Strip tags and decode the handful of entities content uses. */
export function stripTags(html) {
  return String(html ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

/** Lower-case, accent-free, punctuation collapsed to single spaces. */
export function norm(s) {
  return stripTags(s)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9+#]+/g, ' ')
    .trim();
}

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function isAcronym(term) {
  return /^[A-Z0-9][A-Z0-9+#]{1,7}$/.test(term) && /[A-Z]/.test(term);
}

export function plural(n, one, many = one + 's') {
  return `${n} ${n === 1 ? one : many}`;
}
