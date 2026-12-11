// Logic package — tiny DOM helpers shared by the lg-* widgets. Touches `document`
// only inside functions (Node imports this module).

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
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
    else el.appendChild(typeof k === 'object' ? k : document.createTextNode(String(k)));
  }
}

const SVGNS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs, ...kids) {
  const el = document.createElementNS(SVGNS, tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, String(v));
    }
  }
  for (const k of kids.flat()) if (k) el.appendChild(typeof k === 'object' ? k : document.createTextNode(String(k)));
  return el;
}

export const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); };

export function tryLine(html) {
  return h('p', { class: 'w-lg-try', html: '<b>Try this:</b> ' + html });
}

export function errorBox(msg) {
  return h('div', { class: 'w-lg-err', role: 'alert', text: msg });
}

/** Wrap a widget mount so a bad config renders an error instead of throwing. */
export function safeMount(el, build) {
  try {
    el.classList.add('w-lg');
    const r = build();
    return r && typeof r.destroy === 'function' ? r : { destroy() { clear(el); } };
  } catch (e) {
    clear(el);
    el.appendChild(errorBox('This widget could not start: ' + (e && e.message ? e.message : String(e))));
    return { destroy() { clear(el); } };
  }
}

/** Segmented button group. options: [{ value, label, title? }] */
export function seg(options, current, onPick, label) {
  const wrap = h('div', { class: 'w-lg-seg', role: 'group', 'aria-label': label || null });
  const btns = options.map((o) => h('button', {
    type: 'button', class: 'w-lg-btn', title: o.title || null, 'aria-pressed': String(o.value === current),
    on: { click: () => { btns.forEach((b) => b.setAttribute('aria-pressed', 'false')); btns[options.indexOf(o)].setAttribute('aria-pressed', 'true'); onPick(o.value); } },
  }, o.label));
  btns.forEach((b) => wrap.appendChild(b));
  return wrap;
}

export function btn(label, onClick, extra = {}) {
  return h('button', { type: 'button', class: 'w-lg-btn' + (extra.primary ? ' w-lg-btn-primary' : ''), title: extra.title || null, on: { click: onClick } }, label);
}

/** T/F cell text with colour class. */
export function tf(v, small) {
  return h('span', { class: (v ? 'w-lg-T' : 'w-lg-F') + (small ? ' w-lg-small' : '') }, v ? 'T' : 'F');
}

/** Render a list of DNF literals [{ j, pos }] in book style: adjacency + overline for negation. */
export function litsNode(lits, vars) {
  const span = h('span', { class: 'w-lg-dnf' });
  if (!lits.length) { span.textContent = 'true'; return span; }
  for (const { j, pos } of lits) span.appendChild(h('span', { class: pos ? null : 'w-lg-bar' }, vars[j]));
  return span;
}

/** Render a DNF [[lits]] (or a fault form) in book style. */
export function dnfNode(terms, vars, opts = {}) {
  const span = h('span', { class: 'w-lg-dnf' });
  if (!terms.length) { span.textContent = 'false'; }
  terms.forEach((t, i) => {
    if (i) span.appendChild(document.createTextNode(' + '));
    const node = litsNode(t, vars);
    if (opts.negTerm === i) { const w = h('span', { class: 'w-lg-bar' }, node); span.appendChild(w); } else span.appendChild(node);
  });
  if (opts.negAll) return h('span', { class: 'w-lg-dnf' }, h('span', { class: 'w-lg-bar' }, span));
  return span;
}

let uidN = 0;
export const uid = (p = 'lg') => `${p}-${++uidN}`;

export function safeStore(ctx) {
  const st = ctx && ctx.storage;
  return {
    get(k) { try { return st && typeof st.get === 'function' ? st.get(k) : undefined; } catch { return undefined; } },
    set(k, v) { try { if (st && typeof st.set === 'function') st.set(k, v); } catch { /* ignore */ } },
  };
}

export function peekLink(ctx, id, text) {
  if (!ctx || typeof ctx.peek !== 'function') return h('span', null, text);
  return h('button', { type: 'button', class: 'w-lg-link', on: { click: () => ctx.peek(id) } }, text);
}

/** Numbered "Challenge" strip: a short goal list shown under the try line (config key `challenge`). */
export function challenge(items) {
  if (!Array.isArray(items) || !items.length) return null;
  return h('div', { class: 'w-lg-challenge', role: 'note' },
    h('span', { class: 'w-lg-chtitle' }, 'Challenge'),
    h('ol', null, items.map((x) => h('li', { html: String(x) }))));
}
