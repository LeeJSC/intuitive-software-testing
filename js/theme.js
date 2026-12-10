// Theme + display settings applied to <html>. Functions only.
import { getSettings, setSetting } from './store.js';

const themeListeners = new Set();
let mq = null;
let lastTheme = null;

export function resolvedTheme() {
  const t = getSettings().theme;
  if (t === 'light' || t === 'dark') return t;
  try { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch { return 'light'; }
}

export function onThemeChange(cb) {
  themeListeners.add(cb);
  return () => themeListeners.delete(cb);
}

export function applySettings() {
  const s = getSettings();
  const root = document.documentElement;
  const theme = resolvedTheme();
  root.dataset.theme = theme;
  root.dataset.font = String([0, 1, 2].includes(s.fontSize) ? s.fontSize : 1);
  let reduce = !!s.reduceMotion;
  try { reduce = reduce || window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* ignore */ }
  root.dataset.motion = reduce ? 'reduce' : 'full';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#15171a' : '#f6f3ec');
  if (theme !== lastTheme) {
    const prev = lastTheme;
    lastTheme = theme;
    if (prev) for (const cb of [...themeListeners]) { try { cb(theme); } catch (e) { console.warn('[shell] theme listener failed', e); } }
  }
}

export function initTheme() {
  applySettings();
  try {
    mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => { if (getSettings().theme === 'auto') applySettings(); };
    if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
  } catch { /* ignore */ }
}

export function setTheme(t) { setSetting('theme', t); applySettings(); }
export function toggleTheme() { setTheme(resolvedTheme() === 'dark' ? 'light' : 'dark'); }
