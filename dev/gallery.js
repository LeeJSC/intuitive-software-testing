// Dev gallery: mounts every registered widget with its demo config.
const PKGS = ['foundations', 'isp', 'graphs', 'logic', 'syntax', 'practice'];
const params = new URLSearchParams(location.search);
const root = document.getElementById('gal');
const themeListeners = new Set();
let theme = 'light';
try { theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch { /* ignore */ }
document.documentElement.dataset.theme = theme;

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null)); return e; };

async function loadWidgets() {
  const list = [];
  const problems = [];
  for (const pkg of PKGS) {
    try {
      const mod = await import(`../js/widgets/${pkg}/index.js`);
      const arr = mod.default;
      if (!Array.isArray(arr)) { problems.push(`${pkg}: default export is not an array`); continue; }
      for (const w of arr) list.push({ pkg, w });
    } catch (e) { problems.push(`${pkg}: ${e.message}`); }
  }
  if (params.has('fixtures')) {
    const fx = (await import('./fixtures.js')).default;
    for (const w of fx.widgets || []) list.push({ pkg: 'fixtures', w });
  }
  return { list, problems };
}

function makeCtx(log, inDrawer) {
  const mem = new Map();
  return {
    peek: (id) => log(`ctx.peek("${id}")`),
    go: (id) => log(`ctx.go("${id}")`),
    storage: { get: (k) => mem.get(k), set: (k, v) => { JSON.stringify(v); mem.set(k, v); } },
    theme: () => theme,
    onThemeChange: (cb) => { themeListeners.add(cb); return () => themeListeners.delete(cb); },
    inDrawer,
  };
}

const instances = [];
function mountOne(host, w, inDrawer, statusEl, logEl) {
  const fig = el('figure', { className: 'widget-block' + (inDrawer ? ' in-drawer' : '') });
  const box = el('div', { className: 'widget' });
  fig.append(box);
  host.append(fig);
  const log = (msg) => { logEl.textContent += msg + '\n'; };
  try {
    const cfg = w.demo && typeof w.demo === 'object' ? structuredClone(w.demo) : {};
    const inst = w.mount(box, cfg, makeCtx(log, inDrawer));
    instances.push({ inst, box });
    if (!inst || typeof inst.destroy !== 'function') { statusEl.className = 'gal-status bad'; statusEl.textContent = 'no destroy()'; }
  } catch (e) {
    statusEl.className = 'gal-status bad';
    statusEl.textContent = 'mount threw';
    box.append(el('div', { className: 'block-error', textContent: `mount() threw: ${e && e.message}` }));
    console.warn(`[gallery] ${w.type} threw`, e);
  }
}

function destroyAll() {
  for (const { inst, box } of instances.splice(0)) {
    try { inst && inst.destroy && inst.destroy(); } catch (e) { console.warn('[gallery] destroy threw', e); }
    box.innerHTML = '';
  }
}

async function main() {
  const { list, problems } = await loadWidgets();
  const only = params.get('only');
  const shown = only ? list.filter(({ w }) => String(w.type).startsWith(only)) : list;
  const twice = el('input', { type: 'checkbox', checked: params.has('twice') });
  const drawer = el('input', { type: 'checkbox', checked: params.has('drawer') });
  const themeBtn = el('button', { className: 'btn btn-sm', type: 'button', textContent: 'Toggle theme' });
  const remount = el('button', { className: 'btn btn-sm', type: 'button', textContent: 'Remount all' });
  const destroy = el('button', { className: 'btn btn-sm', type: 'button', textContent: 'Destroy all' });
  const summary = el('p', { className: 'gal-summary muted small' });
  root.append(el('div', { className: 'gal-bar' }, themeBtn, remount, destroy,
    el('label', {}, twice, 'mount twice'), el('label', {}, drawer, 'inDrawer (narrow)')), summary);
  if (problems.length) root.append(el('div', { className: 'block-error', textContent: 'Load problems: ' + problems.join(' | ') }));
  const items = el('div');
  root.append(items);

  const draw = () => {
    destroyAll();
    items.innerHTML = '';
    let failed = 0;
    for (const { pkg, w } of shown) {
      const status = el('span', { className: 'gal-status ok', textContent: 'mounted' });
      const logEl = el('pre', { className: 'gal-log' });
      const row = el('div', { className: 'gal-row' + (twice.checked ? ' two' : '') + (drawer.checked ? ' drawer-w' : '') });
      items.append(el('section', { className: 'gal-item' },
        el('h2', {}, el('span', { textContent: w.title || '(untitled)' }), el('code', { textContent: w.type }), el('span', { className: 'pill', textContent: pkg }), status),
        row, logEl));
      if (typeof w.mount !== 'function') { status.className = 'gal-status bad'; status.textContent = 'no mount()'; failed++; continue; }
      mountOne(row, w, drawer.checked, status, logEl);
      if (twice.checked) mountOne(row, w, drawer.checked, status, logEl);
      if (status.classList.contains('bad')) failed++;
    }
    summary.textContent = `${shown.length} widget(s) from ${PKGS.length} packages${params.has('fixtures') ? ' + fixtures' : ''} · ${failed} with problems`;
    document.title = `Widget gallery (${shown.length}) · dev`;
  };
  themeBtn.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    for (const cb of [...themeListeners]) { try { cb(theme); } catch (e) { console.warn(e); } }
  });
  remount.addEventListener('click', draw);
  destroy.addEventListener('click', destroyAll);
  twice.addEventListener('change', draw);
  drawer.addEventListener('change', draw);
  if (!shown.length) items.append(el('p', { className: 'muted', textContent: 'No widgets registered yet.' }));
  draw();
}

main().catch((e) => { root.append(el('div', { className: 'block-error', textContent: `Gallery failed: ${e.message}` })); console.warn(e); });
