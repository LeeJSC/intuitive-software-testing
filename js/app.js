// Application entry: load content + widgets once, wire routing and global UI.
import { h, Scope, clear, isTypingTarget, icon } from './dom.js';
import { icons } from './icons.js';
import { app } from './state.js';
import { parseRoute } from './router.js';
import { buildModel } from './model.js';
import { buildSearchIndex } from './search.js';
import { compileMatcher } from './autolink.js';
import { initTheme, toggleTheme } from './theme.js';
import { initHoverCards, hideCard } from './links.js';
import { openPeek, closePeek, isPeekOpen, refreshPeek } from './peek.js';
import { openPalette, closePalette, isPaletteOpen, initExplain, hideExplain, PAGES } from './palette.js';
import { buildTopbar, markActiveNav, drawReadBar, drawRing, openHelp, closeHelp, isHelpOpen, isSettingsOpen, closeSettings } from './shell.js';
import { errorBox } from './widget-host.js';
import { toast } from './toast.js';
import { homeView } from './views/home.js';
import { lessonView } from './views/lesson.js';
import { moduleView } from './views/module.js';
import { toolkitView } from './views/toolkit.js';
import { mapView } from './views/map.js';
import { indexView } from './views/azindex.js';
import { progressView } from './views/progress.js';
import { notFoundView } from './views/notfound.js';
import { syncView } from './sync.js';
import { isModalOpen } from './modal.js';

const PKGS = ['foundations', 'isp', 'graphs', 'logic', 'syntax', 'practice'];
const VIEWS = { home: homeView, concept: lessonView, module: moduleView, toolkit: toolkitView, map: mapView, index: indexView, progress: progressView, sync: syncView, notfound: notFoundView };

// ---------------------------------------------------------------- loading
async function loadContent(fixtures) {
  if (fixtures) {
    const m = await import('../dev/fixtures.js');
    return m.default;
  }
  try {
    const m = await import('../content/index.js');
    return { modules: m.modules, concepts: m.concepts };
  } catch (e) {
    console.warn('[shell] content/index.js failed; loading packages one by one', e);
    const out = { modules: [], concepts: [] };
    for (const pkg of PKGS) {
      try {
        const p = (await import(`../content/${pkg}.js`)).default || {};
        out.modules.push(...(p.modules || []));
        out.concepts.push(...(p.concepts || []));
      } catch (err) {
        app.loadProblems.push(`Content package “${pkg}” could not be loaded (${err.message}).`);
        console.warn(`[shell] content/${pkg}.js failed`, err);
      }
    }
    return out;
  }
}

async function loadWidgets() {
  const reg = {};
  const add = (list, pkg) => {
    if (!Array.isArray(list)) return;
    for (const w of list) if (w && typeof w.type === 'string' && typeof w.mount === 'function' && !reg[w.type]) reg[w.type] = w;
    void pkg;
  };
  try {
    const m = await import('./widgets/index.js');
    const r = m.registry || m.default || {};
    for (const [t, w] of Object.entries(r)) if (w && typeof w.mount === 'function') reg[t] = w;
  } catch (e) {
    console.warn('[shell] js/widgets/index.js failed; loading widget packages one by one', e);
    for (const pkg of PKGS) {
      try { add((await import(`./widgets/${pkg}/index.js`)).default, pkg); }
      catch (err) {
        app.loadProblems.push(`Widget package “${pkg}” could not be loaded (${err.message}).`);
        console.warn(`[shell] widgets/${pkg} failed`, err);
      }
    }
  }
  return reg;
}

// ---------------------------------------------------------------- routing + scroll memory
let main; let viewScope = new Scope();
let currentKey = null;
let renderedHash = null;
const scrollMemo = new Map();
const newKey = () => `k${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function saveScroll() { if (currentKey) scrollMemo.set(currentKey, window.scrollY); }

function navigate(hash, { replace = false } = {}) {
  hideExplain(); hideCard();
  if (isPaletteOpen()) closePalette({ restoreFocus: false });
  if (isPeekOpen()) closePeek({ restoreFocus: false });
  if (!hash.startsWith('#')) hash = '#' + hash;
  if (hash === location.hash && !replace) { render(); window.scrollTo(0, 0); return; }
  saveScroll();
  currentKey = newKey();
  try {
    if (replace) history.replaceState({ key: currentKey }, '', hash);
    else history.pushState({ key: currentKey }, '', hash);
  } catch { location.hash = hash; return; }
  render({ focus: true });
  window.scrollTo(0, 0);
}

function onLocationChange(e) {
  if (location.hash === renderedHash) return;
  saveScroll();
  const st = e && e.state;
  if (st && st.key) currentKey = st.key;
  else { currentKey = newKey(); try { history.replaceState({ key: currentKey }, '', location.hash || '#/'); } catch { /* ignore */ } }
  if (isPeekOpen()) closePeek({ restoreFocus: false });
  if (isPaletteOpen()) closePalette({ restoreFocus: false });
  render({ focus: true });
  const y = scrollMemo.get(currentKey) || 0;
  requestAnimationFrame(() => window.scrollTo(0, y));
}

function render({ focus = false, keepScroll = false } = {}) {
  const y = window.scrollY;
  const route = parseRoute(location.hash);
  app.route = route;
  renderedHash = location.hash;
  viewScope.dispose();
  viewScope = new Scope();
  clear(main);
  main.dataset.view = route.name;
  if (app.loadProblems.length) {
    main.append(h('div', { class: 'load-warning', role: 'status' }, icon(icons.pitfall),
      h('div', null, h('strong', null, 'Some material could not be loaded. '), app.loadProblems.join(' '))));
  }
  try {
    (VIEWS[route.name] || notFoundView)(main, route, viewScope);
  } catch (err) {
    console.warn('[shell] view failed', err);
    main.append(errorBox('This page failed to render.', err && err.message));
  }
  markActiveNav(route);
  drawReadBar();
  if (keepScroll) window.scrollTo(0, y);
  if (focus) {
    const h1 = main.querySelector('h1');
    if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  }
}

// ---------------------------------------------------------------- global events
function onClick(e) {
  if (e.defaultPrevented || e.button !== 0) return;
  const a = e.target.closest && e.target.closest('a');
  if (!a) return;
  const mod = e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
  if (a.hasAttribute('data-c')) {
    if (mod && a.getAttribute('href')) return; // let the browser open the lesson in a new tab
    e.preventDefault();
    if (a.classList.contains('clink-missing')) { toast('That refresher is coming soon.'); return; }
    const inDrawer = !!a.closest('.drawer');
    openPeek(a.getAttribute('data-c'), { push: inDrawer, from: inDrawer ? null : a });
    return;
  }
  const hrefAttr = a.getAttribute('href') || '';
  if (hrefAttr.startsWith('#/') && !mod && !a.target && !a.hasAttribute('download')) {
    e.preventDefault();
    navigate(hrefAttr);
  }
}

function onKey(e) {
  const typing = isTypingTarget(e.target);
  const inWidget = e.target.closest && e.target.closest('.widget');
  if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K') && !isModalOpen()) {
    e.preventDefault();
    if (isPaletteOpen()) closePalette(); else openPalette('');
    return;
  }
  if (e.key === 'Escape') {
    if (isPaletteOpen()) closePalette();
    else if (isHelpOpen()) closeHelp();
    else if (isSettingsOpen()) closeSettings();
    else if (isPeekOpen()) closePeek();
    else { hideExplain(); return; }
    e.preventDefault();
    return;
  }
  if (typing || inWidget || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
  if (isPaletteOpen() || isHelpOpen() || isModalOpen()) return;
  if (e.key === '/') { e.preventDefault(); openPalette(''); }
  else if (e.key === '?') { e.preventDefault(); openHelp(); }
  else if ((e.key === 't' || e.key === 'T') && !isPeekOpen()) { toggleTheme(); }
}

// ---------------------------------------------------------------- boot
async function boot() {
  initTheme();
  const params = new URLSearchParams(location.search);
  app.fixtures = params.has('fixtures');
  const shell = document.getElementById('shell');
  main = document.getElementById('main');
  buildTopbar(document.getElementById('topbar-slot') || shell);
  try { history.scrollRestoration = 'manual'; } catch { /* ignore */ }

  let raw; let registry;
  try {
    [raw, registry] = await Promise.all([loadContent(app.fixtures), loadWidgets()]);
  } catch (e) {
    console.warn('[shell] failed to load content', e);
    raw = { modules: [], concepts: [] }; registry = {};
    app.loadProblems.push(`Content could not be loaded (${e.message}).`);
  }
  if (app.fixtures && raw && Array.isArray(raw.widgets)) for (const w of raw.widgets) if (w && w.type) registry[w.type] = w;
  app.registry = registry;
  app.model = buildModel(raw);
  if (app.model.problems.length) console.warn('[shell] content problems:', app.model.problems);
  app.searchIndex = buildSearchIndex(app.model, PAGES);
  app.matcher = compileMatcher(app.model.concepts);

  app.navigate = navigate;
  app.peek = (id, opts) => openPeek(id, opts);
  app.closePeek = (opts) => closePeek(opts);
  app.openPalette = (q) => openPalette(q);
  app.rerender = (opts = {}) => { render({ keepScroll: !!opts.keepScroll }); refreshPeek(); drawRing(); };

  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  window.addEventListener('popstate', onLocationChange);
  window.addEventListener('hashchange', onLocationChange);
  initHoverCards();
  initExplain();

  currentKey = (history.state && history.state.key) || newKey();
  try { history.replaceState({ key: currentKey }, '', location.hash || '#/'); } catch { /* ignore */ }
  document.documentElement.classList.remove('booting');
  render();
  drawRing();
}

boot().catch((e) => {
  console.warn('[shell] boot failed', e);
  const m = document.getElementById('main');
  if (m) m.innerHTML = '<div class="block-error"><strong>The app failed to start.</strong> Try reloading the page.</div>';
});
