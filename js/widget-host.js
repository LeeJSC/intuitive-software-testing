// Mounts registered widgets with the SPEC §7 ctx object.
import { h } from './dom.js';
import { app } from './state.js';
import { widgetStorage } from './store.js';
import { resolvedTheme, onThemeChange } from './theme.js';
import { href } from './router.js';
import { escapeHtml } from './util.js';

function cloneConfig(cfg) {
  if (cfg == null || typeof cfg !== 'object') return {};
  try { return structuredClone(cfg); } catch { try { return JSON.parse(JSON.stringify(cfg)); } catch { return cfg; } }
}

export function makeCtx({ inDrawer, storageKey, conceptId, scope }) {
  return {
    peek: (id) => app.peek(String(id), { push: inDrawer }),
    go: (id) => { app.closePeek({ restoreFocus: false }); app.navigate(href('concept', String(id))); },
    storage: widgetStorage(conceptId || '_', storageKey),
    theme: resolvedTheme,
    onThemeChange: (cb) => {
      const off = onThemeChange(cb);
      scope.add(off);
      return off;
    },
    inDrawer: !!inDrawer,
  };
}

export function errorBox(title, detail) {
  return h('div', { class: 'block-error', role: 'note' },
    h('strong', { text: title }),
    detail ? h('span', { text: ' ' + detail }) : null);
}

/**
 * Create the widget figure now; the actual mount happens in `queue` (run after
 * the element is attached so widgets can measure themselves).
 */
export function widgetBlock(block, { conceptId, storageKey, inDrawer, scope, queue }) {
  const type = String(block.type || '');
  const fig = h('figure', { class: 'widget-block' + (inDrawer ? ' in-drawer' : ''), 'data-widget-type': type });
  const el = h('div', { class: 'widget' });
  fig.append(el);
  if (block.caption) fig.append(h('figcaption', { html: block.caption }));
  const def = app.registry[type];
  if (!def || typeof def.mount !== 'function') {
    el.classList.add('widget-placeholder');
    el.innerHTML = `<div class="ph-icon" aria-hidden="true">◇</div><div><strong>Interactive widget coming soon</strong><br><small>“${escapeHtml(type)}” is not available yet.</small></div>`;
    return fig;
  }
  queue.push(() => {
    try {
      const ctx = makeCtx({ inDrawer, storageKey, conceptId, scope });
      const inst = def.mount(el, cloneConfig(block.config), ctx);
      scope.add(() => { if (inst && typeof inst.destroy === 'function') inst.destroy(); });
    } catch (e) {
      console.warn(`[shell] widget "${type}" failed to mount:`, e);
      el.innerHTML = '';
      el.append(errorBox(`This widget (${type}) could not start.`, e && e.message ? e.message : String(e)));
    }
  });
  return fig;
}
