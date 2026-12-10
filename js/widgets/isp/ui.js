// Tiny DOM helpers shared by the isp widgets. Only touch `document` inside functions.

/** h('div.w-isp-x', {onclick, title, ...}, child, child...) */
export function h(tag, attrs, ...kids) {
  const [name, ...classes] = String(tag).split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'value') el.value = v;
      else if (k === 'checked') el.checked = !!v;
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  append(el, kids);
  return el;
}
function append(el, kids) {
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) append(el, k);
    else el.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}

export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }

export function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Render a visible error inside the widget instead of throwing. */
export function renderError(el, title, err) {
  try {
    clear(el);
    el.appendChild(h('div.w-isp-error', { role: 'alert' }, h('b', null, `${title}: `), String(err && err.message ? err.message : err)));
  } catch { /* nothing else we can do */ }
  return { destroy() {} };
}

/** Wrap a mount function so a bad config never throws out of the widget. */
export function safeMount(title, fn) {
  return function mount(el, config, ctx) {
    try {
      const r = fn(el, config || {}, ctx || {});
      return r && typeof r.destroy === 'function' ? r : { destroy() {} };
    } catch (e) {
      return renderError(el, title, e);
    }
  };
}

export function tryLine(text) { return h('p.w-isp-try', null, h('b', null, 'Try this: '), text); }

export function storageGet(ctx, key, fallback) {
  try { const v = ctx && ctx.storage && ctx.storage.get(key); return v === undefined || v === null ? fallback : v; } catch { return fallback; }
}
export function storageSet(ctx, key, value) {
  try { if (ctx && ctx.storage) ctx.storage.set(key, value); } catch { /* ignore */ }
}

/** Number of block colours available in CSS (w-isp-c0 … w-isp-c5). */
export const NCOLORS = 6;
export const colorClass = (i) => `w-isp-c${((i % NCOLORS) + NCOLORS) % NCOLORS}`;
