// Syntax package — tiny DOM helpers for the syn-* widgets. Touches `document` only inside
// functions (Node imports this module).

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
      else if (k === 'value') el.value = v;
      else if (k === 'checked') el.checked = !!v;
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  add(el, kids);
  return el;
}
function add(el, kids) {
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) add(el, k);
    else el.appendChild(typeof k === 'object' ? k : document.createTextNode(String(k)));
  }
}
const SVGNS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs, ...kids) {
  const el = document.createElementNS(SVGNS, tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, String(v));
  }
  for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) el.appendChild(typeof k === 'object' ? k : document.createTextNode(String(k)));
  return el;
}
export const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); };
export const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function tryLine(html) { return h('p', { class: 'w-syn-try', html: '<b>Try this:</b> ' + html }); }
export function errorBox(msg) { return h('div', { class: 'w-syn-err', role: 'alert', text: msg }); }
export function btn(label, onClick, cls = '', title) { return h('button', { type: 'button', class: 'w-syn-btn ' + cls, title, on: { click: onClick } }, label); }

/** Run a widget builder; any exception becomes a visible error instead of a throw. */
export function safeMount(el, build) {
  let api = null;
  try {
    el.classList.add('w-syn');
    api = build();
  } catch (e) {
    try { clear(el); el.appendChild(errorBox('This widget could not start: ' + (e && e.message ? e.message : e))); } catch (e2) { /* ignore */ }
  }
  return { destroy() { try { if (api && api.destroy) api.destroy(); clear(el); } catch (e) { /* ignore */ } } };
}
export function store(ctx) {
  const st = ctx && ctx.storage;
  return {
    get(k) { try { return st ? st.get(k) : undefined; } catch (e) { return undefined; } },
    set(k, v) { try { if (st) st.set(k, v); } catch (e) { /* ignore */ } },
  };
}
