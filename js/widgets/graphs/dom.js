// Tiny DOM helpers for the graphs widgets. Only called inside mount() (never at module top level).
const SVGNS = 'http://www.w3.org/2000/svg';
let counter = 0;
export const uid = (p = 'g') => `wgr-${p}-${++counter}-${Math.random().toString(36).slice(2, 6)}`;

function apply(el, attrs, svg) {
  if (!attrs) return;
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.setAttribute('class', v);
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (!svg && k in el && typeof v !== 'string' && k !== 'list') el[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
}
function append(el, kids) {
  for (const c of kids.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.appendChild(typeof c === 'object' && c.nodeType ? c : document.createTextNode(String(c)));
  }
}
/** h('div', {class:'x', onclick: fn}, child, ...) */
export function h(tag, attrs, ...kids) { const el = document.createElement(tag); apply(el, attrs, false); append(el, kids); return el; }
/** s('circle', {...}) — SVG element */
export function s(tag, attrs, ...kids) { const el = document.createElementNS(SVGNS, tag); apply(el, attrs, true); append(el, kids); return el; }

export function esc(x) { return String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

export function showError(el, err) {
  el.innerHTML = '';
  el.appendChild(h('div', { class: 'w-graphs-error', role: 'alert' }, h('b', null, 'This widget could not start: '), String(err && err.message ? err.message : err)));
  return { destroy() {} };
}

/** Wrap a widget mount so that bad configs render an error instead of throwing. */
export function safeMount(fn) {
  return function mount(el, config, ctx) {
    let inst = null;
    try {
      el.classList.add('w-graphs');
      const c = ctx || {};
      if (c.inDrawer) el.classList.add('w-graphs-compact');
      inst = fn(el, config || {}, c) || {};
    } catch (e) {
      // eslint-disable-next-line no-console
      if (typeof console !== 'undefined') console.error(e);
      return showError(el, e);
    }
    return { destroy() { try { inst.destroy && inst.destroy(); } catch { /* ignore */ } el.innerHTML = ''; } };
  };
}

export function tryLine(text) { return h('p', { class: 'w-graphs-try', html: `<b>Try this:</b> ${text}` }); }

/** Link that opens a concept refresher via ctx.peek (falls back to plain text). */
export function peekLink(ctx, id, text) {
  if (!ctx || typeof ctx.peek !== 'function') return h('span', { class: 'w-graphs-term' }, text);
  return h('button', { type: 'button', class: 'w-graphs-link', onclick: () => ctx.peek(id) }, text);
}

export function button(label, onclick, extra = {}) { return h('button', { type: 'button', class: `w-graphs-btn ${extra.class || ''}`, onclick, title: extra.title, disabled: extra.disabled }, label); }

export function select(options, value, onchange, label) {
  const sel = h('select', { class: 'w-graphs-select', 'aria-label': label || 'choose', onchange: (e) => onchange(e.target.value) },
    options.map((o) => h('option', { value: o.value, selected: o.value === value ? 'selected' : null }, o.label)));
  return sel;
}

export const fmt = (labelOf, p) => `[${p.map(labelOf).join(', ')}]`;
