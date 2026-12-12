// Persistent state (progress, settings, widget storage) under the "ist:" prefix.
// Every access is wrapped in try/catch: private mode / disabled storage falls
// back to an in-memory map for the session. No DOM access.

const PREFIX = 'ist:';
const mem = new Map();

function ls() {
  try {
    const s = globalThis.localStorage;
    if (!s) return null;
    const k = PREFIX + '__probe';
    s.setItem(k, '1'); s.removeItem(k);
    return s;
  } catch { return null; }
}
let backend; // resolved lazily
const be = () => (backend === undefined ? (backend = ls()) : backend);

export function rawGet(key) {
  try {
    const s = be();
    const v = s ? s.getItem(PREFIX + key) : mem.get(PREFIX + key);
    return v == null ? null : JSON.parse(v);
  } catch { return null; }
}
export function rawSet(key, value) {
  const str = JSON.stringify(value);
  try {
    const s = be();
    if (s) s.setItem(PREFIX + key, str); else mem.set(PREFIX + key, str);
  } catch { mem.set(PREFIX + key, str); }
}
export function rawRemove(key) {
  try { const s = be(); if (s) s.removeItem(PREFIX + key); } catch { /* ignore */ }
  mem.delete(PREFIX + key);
}
export function allKeys() {
  const keys = new Set();
  try {
    const s = be();
    if (s) for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k && k.startsWith(PREFIX)) keys.add(k.slice(PREFIX.length)); }
  } catch { /* ignore */ }
  for (const k of mem.keys()) keys.add(k.slice(PREFIX.length));
  return [...keys];
}
export const persistent = () => !!be();

// ---------------------------------------------------------------- settings
const SETTINGS_DEFAULT = { theme: 'auto', autolink: true, fontSize: 1, reduceMotion: false, fitsOpen: false };
let settingsCache = null;
export function getSettings() {
  if (!settingsCache) settingsCache = { ...SETTINGS_DEFAULT, ...(rawGet('settings') || {}) };
  return settingsCache;
}
export function setSetting(k, v) {
  const s = { ...getSettings(), [k]: v };
  settingsCache = s;
  rawSet('settings', s);
  return s;
}

// ---------------------------------------------------------------- progress
const emptyProgress = () => ({ v: 1, visited: {}, assess: {}, assessTs: {}, quiz: {}, last: null });
let progressCache = null;
const listeners = new Set();
export function getProgress() {
  if (!progressCache) {
    const p = rawGet('progress');
    progressCache = p && typeof p === 'object' ? { ...emptyProgress(), ...p } : emptyProgress();
  }
  return progressCache;
}
function saveProgress() {
  rawSet('progress', progressCache);
  for (const fn of listeners) { try { fn(progressCache); } catch { /* ignore */ } }
}
export function onProgress(fn) { listeners.add(fn); return () => listeners.delete(fn); }

/** Remember the page for "Continue where you left off" without counting it as visited. */
export function markLast(id) {
  const p = getProgress();
  p.last = { id, ts: Date.now() };
  saveProgress();
}
export function markVisited(id) {
  const p = getProgress();
  const first = !p.visited[id];
  p.visited[id] = Date.now();
  p.last = { id, ts: Date.now() };
  saveProgress();
  return first;
}
export function setAssessment(id, value) {
  const p = getProgress();
  if (value) p.assess[id] = value; else delete p.assess[id];
  // Dated, including clears, so syncing two devices keeps the more recent rating.
  p.assessTs = { ...(p.assessTs || {}), [id]: Date.now() };
  saveProgress();
}
export function recordQuiz(key, correct) {
  const p = getProgress();
  const q = p.quiz[key] || { attempts: 0, correct: 0, first: null };
  q.attempts++;
  if (correct) q.correct++;
  if (q.first === null) q.first = !!correct;
  q.last = !!correct;
  p.quiz[key] = q;
  saveProgress();
}

/** 'got' | 'shaky' | 'new' | 'seen' | 'unseen' */
export function mastery(id) {
  const p = getProgress();
  const a = p.assess[id];
  if (a === 'got' || a === 'shaky' || a === 'new') return a;
  return p.visited[id] ? 'seen' : 'unseen';
}
export const MASTERY_LABEL = { got: 'Got it', shaky: 'Shaky', new: 'New to me', seen: 'Visited', unseen: 'Not started' };

export function resetProgress() {
  progressCache = emptyProgress();
  for (const k of allKeys()) if (k.startsWith('w:')) rawRemove(k);
  saveProgress();
}

export function exportAll() {
  const data = {};
  for (const k of allKeys()) data[k] = rawGet(k);
  return { app: 'intuitive-software-testing', exported: new Date().toISOString(), data };
}
export function importAll(obj) {
  if (!obj || typeof obj !== 'object' || !obj.data || typeof obj.data !== 'object') throw new Error('Not an export file from this site.');
  for (const [k, v] of Object.entries(obj.data)) {
    if (typeof k === 'string' && k && !k.includes('__probe')) rawSet(k, v);
  }
  progressCache = null; settingsCache = null;
  const p = getProgress();
  for (const fn of listeners) { try { fn(p); } catch { /* ignore */ } }
}

// ---------------------------------------------------------------- sync (see synccore.js)
/** All widget state entries ("w:<cid>:<idx>" → object). */
export function widgetEntries() {
  const out = {};
  for (const k of allKeys()) if (k.startsWith('w:')) { const v = rawGet(k); if (v != null) out[k] = v; }
  return out;
}
/** Replace progress wholesale (after a merge or a replace) and notify listeners. */
export function putProgress(p) {
  progressCache = { ...emptyProgress(), ...p };
  saveProgress();
}
export function putWidgets(entries, { replace = false } = {}) {
  if (replace) for (const k of allKeys()) if (k.startsWith('w:')) rawRemove(k);
  for (const [k, v] of Object.entries(entries || {})) if (/^w:/.test(k)) rawSet(k, v);
}

// ---------------------------------------------------------------- widget storage
/** Namespaced storage object for one widget instance (key "ist:w:<cid>:<idx>"). */
export function widgetStorage(conceptId, blockIndex) {
  const key = `w:${conceptId}:${blockIndex}`;
  return {
    get(k) { const o = rawGet(key); return o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined; },
    set(k, v) { const o = rawGet(key) || {}; o[k] = v; rawSet(key, o); },
  };
}
