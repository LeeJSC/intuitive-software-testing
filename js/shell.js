// Top bar, settings popover, keyboard-shortcut help, reading-progress line.
import { h, s, icon, clear, trapFocus } from './dom.js';
import { icons } from './icons.js';
import { app } from './state.js';
import { getSettings, setSetting, onProgress, getProgress } from './store.js';
import { applySettings, setTheme, toggleTheme, resolvedTheme, onThemeChange } from './theme.js';

const NAV = [
  { name: 'home', href: '#/', label: 'Path', icon: icons.path },
  { name: 'toolkit', href: '#/toolkit', label: 'Toolkit', icon: icons.toolkit },
  { name: 'map', href: '#/map', label: 'Map', icon: icons.map },
  { name: 'index', href: '#/index', label: 'Index', icon: icons.list },
];

let navLinks = [];
let ring = null;
let readBar = null;
let themeBtn = null;

export function buildTopbar(container) {
  navLinks = NAV.map((n) => h('a', { class: 'nav-link', href: n.href, 'data-route': n.name }, icon(n.icon), h('span', { class: 'nav-label' }, n.label)));
  const searchBtn = h('button', { class: 'search-btn', type: 'button', 'aria-label': 'Search (/ or Ctrl+K)', onclick: () => app.openPalette('') },
    icon(icons.search), h('span', { class: 'search-label' }, 'Search'), h('kbd', null, '/'));
  ring = h('a', { class: 'ring-link', href: '#/progress', 'data-route': 'progress', 'aria-label': 'Your progress' });
  themeBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Toggle light/dark theme', title: 'Toggle theme', onclick: () => { toggleTheme(); drawThemeBtn(); } });
  const settingsBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Settings', title: 'Settings', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, icon(icons.settings));
  settingsBtn.addEventListener('click', () => toggleSettings(settingsBtn));
  const helpBtn = h('button', { class: 'icon-btn hide-sm', type: 'button', 'aria-label': 'Keyboard shortcuts (?)', title: 'Keyboard shortcuts (?)', onclick: () => openHelp() }, icon(icons.keyboard));
  readBar = h('div', { class: 'readbar', 'aria-hidden': 'true' }, h('span'));
  const bar = h('header', { class: 'topbar' },
    h('div', { class: 'topbar-inner' },
      h('a', { class: 'brand', href: '#/', 'aria-label': 'Intuitive Software Testing — home' },
        h('span', { class: 'brand-logo', html: icons.logo }), h('span', { class: 'brand-name' }, 'Intuitive', h('b', null, ' Testing'))),
      h('nav', { class: 'topnav', 'aria-label': 'Main' }, navLinks),
      h('div', { class: 'topbar-actions' }, searchBtn, ring, helpBtn, themeBtn, settingsBtn)),
    readBar);
  container.append(bar);
  drawRing();
  drawThemeBtn();
  onProgress(drawRing);
  onThemeChange(drawThemeBtn);
  window.addEventListener('scroll', drawReadBar, { passive: true });
  return bar;
}

function drawThemeBtn() {
  if (!themeBtn) return;
  clear(themeBtn);
  themeBtn.append(icon(resolvedTheme() === 'dark' ? icons.sun : icons.moon));
}

export function drawRing() {
  if (!ring || !app.model) return;
  const p = getProgress();
  const ids = app.model.concepts.map((c) => c.id);
  const visited = ids.filter((id) => p.visited[id]).length;
  const got = ids.filter((id) => p.assess[id] === 'got').length;
  const total = ids.length || 1;
  const R = 9; const C = 2 * Math.PI * R;
  clear(ring);
  ring.append(s('svg', { viewBox: '0 0 24 24', width: '24', height: '24', class: 'ring', 'aria-hidden': 'true' },
    s('circle', { cx: 12, cy: 12, r: R, class: 'ring-bg' }),
    s('circle', { cx: 12, cy: 12, r: R, class: 'ring-seen', 'stroke-dasharray': `${(C * visited / total).toFixed(2)} ${C.toFixed(2)}` }),
    s('circle', { cx: 12, cy: 12, r: R, class: 'ring-got', 'stroke-dasharray': `${(C * got / total).toFixed(2)} ${C.toFixed(2)}` })),
  h('span', { class: 'ring-num' }, `${Math.round((100 * visited) / total)}%`));
  ring.title = `${visited} of ${ids.length} concepts visited · ${got} “got it”`;
  ring.setAttribute('aria-label', `Progress: ${ring.title}`);
}

export function drawReadBar() {
  if (!readBar) return;
  const on = app.route && app.route.name === 'concept';
  readBar.classList.toggle('on', !!on);
  if (!on) return;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const f = max > 0 ? Math.min(1, window.scrollY / max) : 1;
  readBar.firstChild.style.transform = `scaleX(${f.toFixed(4)})`;
}

export function markActiveNav(route) {
  for (const a of [...navLinks, ring]) {
    if (!a) continue;
    const r = a.getAttribute('data-route');
    const active = r === route.name || (r === 'home' && (route.name === 'module' || route.name === 'concept'));
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
}

// ---------------------------------------------------------------- settings popover
let pop = null; let popBtn = null; let popUntrap = null;

function toggleSettings(btn) { if (pop && !pop.hidden) closeSettings(); else openSettings(btn); }

export function isSettingsOpen() { return !!pop && !pop.hidden; }

function seg(name, options, current, onPick) {
  return h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': name },
    options.map(([val, label]) => h('button', {
      type: 'button', role: 'radio', 'aria-checked': String(current === val), class: current === val ? 'on' : '',
      onclick: () => onPick(val),
    }, label)));
}
function toggle(label, desc, checked, onChange) {
  const input = h('input', { type: 'checkbox', class: 'switch-input', checked: !!checked });
  input.addEventListener('change', () => onChange(input.checked));
  return h('label', { class: 'switch-row' }, h('span', null, h('span', { class: 'switch-label' }, label), h('span', { class: 'switch-desc' }, desc)), input, h('span', { class: 'switch', 'aria-hidden': 'true' }));
}

function drawSettings() {
  const st = getSettings();
  clear(pop);
  pop.append(
    h('h2', { class: 'pop-title', id: 'settings-title' }, 'Settings'),
    h('div', { class: 'pop-field' }, h('span', { class: 'pop-label' }, 'Theme'),
      seg('Theme', [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], st.theme, (v) => { setTheme(v); drawThemeBtn(); drawSettings(); })),
    h('div', { class: 'pop-field' }, h('span', { class: 'pop-label' }, 'Text size'),
      seg('Text size', [[0, 'A−'], [1, 'A'], [2, 'A+']], st.fontSize, (v) => { setSetting('fontSize', v); applySettings(); drawSettings(); })),
    toggle('Auto-link terms', 'Underline known concepts in lessons for one-click refreshers.', st.autolink, (v) => { setSetting('autolink', v); app.rerender({ keepScroll: true }); }),
    toggle('Reduce motion', 'Turn off animations and transitions.', st.reduceMotion, (v) => { setSetting('reduceMotion', v); applySettings(); }),
    h('button', { class: 'btn btn-sm pop-sync', type: 'button', onclick: () => { closeSettings(false); import('./sync.js').then((m) => m.openSync()); } }, icon(icons.devices), 'Continue on another device…'),
    app.fixtures ? h('p', { class: 'pop-note' }, 'Fixture mode — showing development data. ', h('a', { href: location.pathname }, 'Load real content')) : null);
  pop.querySelector(`.segmented button.on`)?.setAttribute('tabindex', '0');
}

function openSettings(btn) {
  popBtn = btn;
  if (!pop) {
    pop = h('div', { class: 'popover', role: 'dialog', 'aria-labelledby': 'settings-title', hidden: true });
    document.body.append(pop);
    document.addEventListener('pointerdown', (e) => { if (isSettingsOpen() && !pop.contains(e.target) && !popBtn.contains(e.target)) closeSettings(false); });
    pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSettings(); } });
  }
  drawSettings();
  pop.hidden = false;
  const r = btn.getBoundingClientRect();
  pop.style.top = `${r.bottom + 8}px`;
  pop.style.right = `${Math.max(8, window.innerWidth - r.right)}px`;
  btn.setAttribute('aria-expanded', 'true');
  popUntrap = trapFocus(pop);
  pop.querySelector('button, input')?.focus();
}

export function closeSettings(restore = true) {
  if (!isSettingsOpen()) return;
  pop.hidden = true;
  if (popUntrap) { popUntrap(); popUntrap = null; }
  popBtn?.setAttribute('aria-expanded', 'false');
  if (restore) popBtn?.focus();
}

// ---------------------------------------------------------------- shortcuts help
let help = null; let helpUntrap = null; let helpRestore = null;
export const isHelpOpen = () => !!help && !help.hidden;

export function openHelp() {
  if (!help) {
    const rows = [
      [['/'], 'Search'], [['Ctrl', 'K'], 'Search (also ⌘K)'], [['↑', '↓', 'Enter'], 'Pick a result and peek at it'],
      [['Shift', 'Enter'], 'Open the full lesson from search'], [['Esc'], 'Close drawer, search or dialog'],
      [['Alt', '⌫'], 'Back inside the refresher drawer'], [['['], 'Previous lesson'], [[']'], 'Next lesson'],
      [['t'], 'Toggle light / dark'], [['?'], 'This help'],
    ];
    const close = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close', onclick: () => closeHelp() }, icon(icons.close));
    const panel = h('div', { class: 'help-panel', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'help-title' },
      h('div', { class: 'help-head' }, h('h2', { id: 'help-title' }, 'Keyboard shortcuts'), close),
      h('dl', { class: 'help-list' }, rows.flatMap(([keys, what]) => [h('dt', null, keys.map((k) => h('kbd', null, k))), h('dd', null, what)])),
      h('p', { class: 'muted small' }, 'Tip: select a word, phrase or sentence in a lesson and press “Look up” to open its refresher. Hover an underlined term to preview it.'));
    help = h('div', { class: 'help-root', hidden: true }, h('div', { class: 'help-scrim', onclick: () => closeHelp() }), panel);
    help.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === '?') { e.preventDefault(); e.stopPropagation(); closeHelp(); } });
    help._panel = panel;
    document.body.append(help);
  }
  helpRestore = document.activeElement;
  help.hidden = false;
  helpUntrap = trapFocus(help._panel);
  help._panel.querySelector('button').focus();
}

export function closeHelp() {
  if (!isHelpOpen()) return;
  help.hidden = true;
  if (helpUntrap) { helpUntrap(); helpUntrap = null; }
  if (helpRestore && document.contains(helpRestore)) helpRestore.focus();
}
