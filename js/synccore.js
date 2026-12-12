// Cross-device sync core (DOM-free, unit-tested in dev/_tests.mjs).
//
// Two ways to move progress between browsers, neither needing an account:
//   1. Sync link: the snapshot is compressed into the URL *fragment* (#/sync?d=…). Fragments are
//      never sent to any server, so the link works with no third party at all.
//   2. Short code (e.g. K7QM-4XPA-9B): the snapshot is encrypted with a key derived from the code
//      and parked for 12 hours on a public ntfy relay (open source, Apache-2.0/GPLv2) under a topic
//      that is a hash of the code. The relay only ever sees ciphertext.
// Bringing a snapshot in MERGES by default, so doing it in both directions keeps devices in step.

export const SNAP_VERSION = 1;
const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford base32: no I, L, O, U
export const CODE_LEN = 10;
export const CHUNK = 3000; // chars per relay message; ntfy turns bodies > 4096 bytes into short-lived attachments
const MSG_PREFIX = 'ISTS1';
const WIDGET_BUDGET = 24000; // max JSON chars of widget state carried in a snapshot

// ---------------------------------------------------------------- bytes <-> base64url
export function bytesToB64u(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function b64uToBytes(str) {
  const s = String(str).replace(/-/g, '+').replace(/_/g, '/').replace(/[^A-Za-z0-9+/]/g, '');
  const bin = atob(s + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function pipe(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}
const canZip = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

/** JSON → 'z' + base64url(deflate-raw) (or 'j' + base64url(utf8) where compression is unavailable). */
export async function packJSON(obj) {
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  if (canZip()) return 'z' + bytesToB64u(await pipe(raw, new CompressionStream('deflate-raw')));
  return 'j' + bytesToB64u(raw);
}
export async function unpackJSON(str) {
  const s = String(str || '').trim();
  const kind = s[0];
  if (kind !== 'z' && kind !== 'j') throw new Error('This does not look like a sync code from this site.');
  let bytes;
  try { bytes = b64uToBytes(s.slice(1)); } catch { throw new Error('The sync data is damaged (was the link cut short?).'); }
  if (kind === 'z') {
    if (!canZip()) throw new Error('This browser cannot unpack sync links. Try a newer browser, or use a short code.');
    try { bytes = await pipe(bytes, new DecompressionStream('deflate-raw')); } catch { throw new Error('The sync data is damaged (was the link cut short?).'); }
  }
  try { return JSON.parse(new TextDecoder().decode(bytes)); } catch { throw new Error('The sync data is damaged.'); }
}

// ---------------------------------------------------------------- snapshots
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** Normalise a progress object coming from storage or from another device. */
export function cleanProgress(p) {
  const src = isObj(p) ? p : {};
  const out = { v: 1, visited: {}, assess: {}, assessTs: {}, quiz: {}, last: null };
  if (isObj(src.visited)) for (const [k, v] of Object.entries(src.visited)) if (num(v) > 0) out.visited[k] = v;
  if (isObj(src.assess)) for (const [k, v] of Object.entries(src.assess)) if (v === 'got' || v === 'shaky' || v === 'new') out.assess[k] = v;
  if (isObj(src.assessTs)) for (const [k, v] of Object.entries(src.assessTs)) if (num(v) > 0) out.assessTs[k] = v;
  if (isObj(src.quiz)) {
    for (const [k, q] of Object.entries(src.quiz)) {
      if (!isObj(q)) continue;
      out.quiz[k] = { attempts: Math.max(0, num(q.attempts)), correct: Math.max(0, num(q.correct)), first: typeof q.first === 'boolean' ? q.first : null, last: typeof q.last === 'boolean' ? q.last : undefined };
      if (out.quiz[k].last === undefined) delete out.quiz[k].last;
    }
  }
  if (isObj(src.last) && typeof src.last.id === 'string' && num(src.last.ts) > 0) out.last = { id: src.last.id, ts: src.last.ts };
  return out;
}

/** Keep widget state under a size budget, dropping the bulkiest entries first. */
export function trimWidgets(widgets, budget = WIDGET_BUDGET) {
  const entries = Object.entries(isObj(widgets) ? widgets : {}).map(([k, v]) => [k, v, JSON.stringify(v) || '']);
  let total = entries.reduce((n, e) => n + e[0].length + e[2].length + 4, 0);
  entries.sort((a, b) => b[2].length - a[2].length);
  let dropped = 0;
  while (total > budget && entries.length) { const e = entries.shift(); total -= e[0].length + e[2].length + 4; dropped++; }
  return { widgets: Object.fromEntries(entries.map(([k, v]) => [k, v])), dropped };
}

export function makeSnapshot(progress, widgets, now = Date.now()) {
  const { widgets: w, dropped } = trimWidgets(widgets);
  return { snap: { s: SNAP_VERSION, app: 'ist', at: now, p: cleanProgress(progress), w }, dropped };
}

export function readSnapshot(obj) {
  if (!isObj(obj) || obj.app !== 'ist' || typeof obj.s !== 'number') throw new Error('This is not a progress snapshot from this site.');
  if (obj.s > SNAP_VERSION) throw new Error('This snapshot comes from a newer version of the site. Reload this page and try again.');
  const w = {};
  if (isObj(obj.w)) for (const [k, v] of Object.entries(obj.w)) if (/^w:[^:]+:[^:]+$/.test(k)) w[k] = v;
  return { at: num(obj.at), p: cleanProgress(obj.p), w };
}

/** Counts for the preview line ("34 lessons visited, 12 got it, 20 quizzes"). */
export function summarize(p, knownIds) {
  const ok = knownIds ? (id) => knownIds.has(id) : () => true;
  return {
    visited: Object.keys(p.visited).filter(ok).length,
    got: Object.entries(p.assess).filter(([id, v]) => v === 'got' && ok(id)).length,
    rated: Object.keys(p.assess).filter(ok).length,
    quizzes: Object.keys(p.quiz).filter((k) => ok(k.split(':')[0])).length,
  };
}

/**
 * Merge an incoming progress object into the local one. Nothing done on either side is lost:
 *  - visited: union, keeping the later timestamp;
 *  - self-ratings: the more recent rating wins (assessTs; clearing a rating is a dated change too);
 *  - quizzes: the record with more attempts wins (counters only ever grow);
 *  - "continue where you left off": the more recent page.
 * Returns { progress, changes: { visited, rated, quizzes } } — what the merge adds or updates locally
 * (counted only for ids in knownIds, when given; everything is still merged).
 */
export function mergeProgress(localIn, incomingIn, knownIds = null) {
  const counts = (id) => !knownIds || knownIds.has(id);
  const L = cleanProgress(localIn); const R = cleanProgress(incomingIn);
  const out = cleanProgress(L);
  const changes = { visited: 0, rated: 0, quizzes: 0 };
  for (const [id, ts] of Object.entries(R.visited)) {
    if (!out.visited[id] && counts(id)) changes.visited++;
    if (!out.visited[id] || ts > out.visited[id]) out.visited[id] = ts;
  }
  const ids = new Set([...Object.keys(R.assess), ...Object.keys(R.assessTs)]);
  for (const id of ids) {
    const lt = L.assessTs[id] || 0; const rt = R.assessTs[id] || 0;
    const lv = L.assess[id]; const rv = R.assess[id];
    const takeRemote = rt > lt || (rt === lt && lv === undefined && rv !== undefined);
    if (!takeRemote) continue;
    if (lv !== rv && counts(id)) changes.rated++;
    if (rv) out.assess[id] = rv; else delete out.assess[id];
    if (rt) out.assessTs[id] = rt;
  }
  for (const [k, q] of Object.entries(R.quiz)) {
    const mine = out.quiz[k];
    if (!mine || q.attempts > mine.attempts) { out.quiz[k] = { ...q }; if (counts(k.split(':')[0])) changes.quizzes++; }
  }
  if (R.last && (!out.last || R.last.ts > out.last.ts)) out.last = { ...R.last };
  return { progress: out, changes };
}

/** Widget state: bring in entries this device does not have yet; never overwrite local work. */
export function mergeWidgets(localW, incomingW) {
  const add = {};
  for (const [k, v] of Object.entries(incomingW || {})) if (!Object.prototype.hasOwnProperty.call(localW || {}, k)) add[k] = v;
  return add;
}

// ---------------------------------------------------------------- short codes
export function newCode(rand = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  const bytes = rand(CODE_LEN);
  let s = '';
  for (let i = 0; i < CODE_LEN; i++) s += CODE_ALPHABET[bytes[i] % 32];
  return s;
}
/** Uppercase, drop separators, read look-alikes (O→0, I/L→1, U→V). Returns '' if it is not a valid code. */
export function normalizeCode(input) {
  const s = String(input || '').toUpperCase().replace(/[\s\-_.]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V');
  if (s.length !== CODE_LEN) return '';
  for (const ch of s) if (!CODE_ALPHABET.includes(ch)) return '';
  return s;
}
export const formatCode = (c) => `${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8)}`;

/** What the user pasted into "Code or link": { kind:'link', data } | { kind:'code', code } | null. */
export function parseSyncInput(input) {
  const s = String(input || '').trim();
  const m = s.match(/[#?&]d=([A-Za-z0-9_-]+)/);
  if (m) return { kind: 'link', data: m[1] };
  const c = s.match(/[#?&]code=([A-Za-z0-9-]+)/);
  const code = normalizeCode(c ? c[1] : s);
  return code ? { kind: 'code', code } : null;
}

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export async function topicFor(code) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`ist-sync-topic:${code}`));
  return `ists-${hex(d).slice(0, 32)}`;
}
async function keyFor(code) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: new TextEncoder().encode('ist-sync-v1'), iterations: 150000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function sealForCode(code, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const packed = new TextEncoder().encode(await packJSON(obj));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFor(code), packed));
  const all = new Uint8Array(iv.length + ct.length); all.set(iv); all.set(ct, iv.length);
  return bytesToB64u(all);
}
export async function openWithCode(code, sealed) {
  const all = b64uToBytes(sealed);
  let plain;
  try { plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.subarray(0, 12) }, await keyFor(code), all.subarray(12)); }
  catch { throw new Error('That code does not match the data on the relay.'); }
  return unpackJSON(new TextDecoder().decode(plain));
}

/** Split sealed text into relay messages "ISTS1 <group> <i> <n> <piece>". */
export function chunkMessages(sealed, group) {
  const n = Math.max(1, Math.ceil(sealed.length / CHUNK));
  const out = [];
  for (let i = 0; i < n; i++) out.push(`${MSG_PREFIX} ${group} ${i} ${n} ${sealed.slice(i * CHUNK, (i + 1) * CHUNK)}`);
  return out;
}
/** Reassemble the newest complete group from relay messages [{ message, time }]. Returns sealed text or null. */
export function joinMessages(msgs) {
  const groups = new Map();
  for (const m of msgs || []) {
    const parts = String((m && m.message) || '').split(' ');
    if (parts.length !== 5 || parts[0] !== MSG_PREFIX) continue;
    const [, g, is, ns, piece] = parts;
    const i = Number(is); const n = Number(ns);
    if (!Number.isInteger(i) || !Number.isInteger(n) || n < 1 || n > 64 || i < 0 || i >= n) continue;
    const e = groups.get(g) || { n, pieces: new Map(), time: 0 };
    if (e.n !== n) continue;
    e.pieces.set(i, piece);
    e.time = Math.max(e.time, num(m.time));
    groups.set(g, e);
  }
  const done = [...groups.values()].filter((e) => e.pieces.size === e.n).sort((a, b) => b.time - a.time);
  if (!done.length) return null;
  const e = done[0];
  return Array.from({ length: e.n }, (_, i) => e.pieces.get(i)).join('');
}
