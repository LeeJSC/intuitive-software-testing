// Relay configuration + report message format (DOM-free; shared by the site and
// tools/relay-reports.mjs, the GitHub Action that files anonymous reports as issues).
//
// The relay is ntfy (https://ntfy.sh, open source, Apache-2.0/GPLv2): no account, CORS-enabled,
// caches messages for 12 hours. To self-host, run your own ntfy server and change RELAY.

import { stripTags } from './util.js';

export const RELAY = 'https://ntfy.sh';
export const REPO = 'LeeJSC/intuitive-software-testing';
export const SITE = 'https://leejsc.github.io/intuitive-software-testing/';
/** Public drop box for anonymous reports. Anyone can read it — reports become public issues anyway. */
export const REPORT_TOPIC = 'ist-reports-3xjhy-zloj9k';
export const REPORT_PREFIX = 'ISTR1 ';
export const MAX_BODY_BYTES = 3900; // stay under ntfy's 4096-byte message limit
export const LIMITS = { details: 1500, quote: 300, min: 8 };

export const KINDS = {
  wrong: 'Wrong or misleading',
  confusing: 'Confusing — hard to follow',
  typo: 'Typo or wording',
  broken: 'Widget or exercise not working',
  other: 'Something else',
};

export async function relayPost(topic, text, fetchFn = fetch) {
  // A plain text/plain POST is a CORS "simple request" (no preflight).
  const r = await fetchFn(`${RELAY}/${encodeURIComponent(topic)}`, { method: 'POST', body: text });
  if (!r.ok) throw new Error(r.status === 429 ? 'The relay is busy (rate limit). Try again in a minute.' : `The relay answered ${r.status}.`);
  return r.json().catch(() => ({}));
}

/** All cached messages on a topic (ntfy keeps them 12 h). `since` = 'all' | duration like '13h' | message id. */
export async function relayPoll(topic, since = 'all', fetchFn = fetch) {
  const r = await fetchFn(`${RELAY}/${encodeURIComponent(topic)}/json?poll=1&since=${encodeURIComponent(since)}`);
  if (!r.ok) throw new Error(`The relay answered ${r.status}.`);
  const text = await r.text();
  const out = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    try { const m = JSON.parse(line); if (m && m.event === 'message') out.push(m); } catch { /* skip */ }
  }
  return out;
}

const bytes = (s) => new TextEncoder().encode(s).length;
const clip = (s, n) => String(s || '').replace(/\r\n?/g, '\n').trim().slice(0, n);

/**
 * Build the report payload. r = { concept, block (index | 'peek' | null), blockType, kind, quote, details, ctx }.
 * Returns { text } ready to post, or { error }.
 */
export function buildReportMessage(r) {
  const details = clip(r.details, LIMITS.details);
  if (details.length < LIMITS.min) return { error: `Please describe the problem in a few words (at least ${LIMITS.min} characters).` };
  if (!r.concept || typeof r.concept !== 'string') return { error: 'Missing lesson.' };
  const kind = Object.prototype.hasOwnProperty.call(KINDS, r.kind) ? r.kind : 'other';
  const msg = {
    v: 1, c: r.concept, k: kind,
    b: Number.isInteger(r.block) || r.block === 'peek' ? r.block : null,
    q: clip(r.quote, LIMITS.quote) || undefined,
    d: details,
    x: r.ctx && typeof r.ctx === 'object' ? r.ctx : undefined,
    n: Math.random().toString(36).slice(2, 10),
  };
  let text = REPORT_PREFIX + JSON.stringify(msg);
  while (bytes(text) > MAX_BODY_BYTES && msg.d.length > LIMITS.min) {
    msg.d = msg.d.slice(0, Math.floor(msg.d.length * 0.9));
    if (msg.q) msg.q = msg.q.slice(0, 120);
    text = REPORT_PREFIX + JSON.stringify(msg);
  }
  return { text, msg };
}

/** Parse + validate one relay message. Returns the report or null. */
export function parseReportMessage(message) {
  const s = String(message || '');
  if (!s.startsWith(REPORT_PREFIX)) return null;
  let m;
  try { m = JSON.parse(s.slice(REPORT_PREFIX.length)); } catch { return null; }
  if (!m || m.v !== 1 || typeof m.c !== 'string' || !/^[a-z0-9-]{1,80}$/.test(m.c)) return null;
  if (typeof m.d !== 'string' || m.d.trim().length < LIMITS.min || m.d.length > LIMITS.details) return null;
  if (!Object.prototype.hasOwnProperty.call(KINDS, m.k)) return null;
  if (m.q != null && (typeof m.q !== 'string' || m.q.length > LIMITS.quote)) return null;
  if (m.b != null && !(Number.isInteger(m.b) && m.b >= 0 && m.b < 500) && m.b !== 'peek') return null;
  return { concept: m.c, kind: m.k, block: m.b == null ? null : m.b, quote: m.q || '', details: m.d.trim(), ctx: m.x && typeof m.x === 'object' ? m.x : {} };
}

/** Prefilled "new issue" URL using .github/ISSUE_TEMPLATE/content-report.yml (needs a GitHub sign-in). */
export function githubIssueUrl({ conceptId, title, part, kind, quote, details, ctx }) {
  const q = new URLSearchParams();
  q.set('template', 'content-report.yml');
  q.set('title', `${KINDS[kind] ? KINDS[kind].split(' — ')[0] : 'Report'}: ${title || conceptId}`.slice(0, 120));
  q.set('lesson', `${title || conceptId} (${SITE}#/c/${conceptId})${part ? ` — ${part}` : ''}`);
  q.set('kind', KINDS[kind] || KINDS.other);
  q.set('details', `${quote ? `> ${clip(quote, LIMITS.quote).replace(/\n/g, '\n> ')}\n\n` : ''}${clip(details, LIMITS.details)}`);
  if (ctx) q.set('context', Object.entries(ctx).map(([k, v]) => `${k}: ${v}`).join('\n'));
  return `https://github.com/${REPO}/issues/new?${q.toString()}`;
}

/** One-line text preview of a content block (for report part pickers and issue bodies). */
export function blockSnippet(b, n = 60) {
  if (!b || typeof b !== 'object') return '';
  const raw = b.html || b.text || b.q || b.title || b.term || b.prompt || b.caption || (b.t === 'widget' && b.type ? `interactive: ${b.type}` : '') || (Array.isArray(b.items) ? b.items.map((x) => (typeof x === 'string' ? x : x && (x.title || x.html))).join(' ') : '') || b.code || '';
  const t = stripTags(String(raw)).replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}
