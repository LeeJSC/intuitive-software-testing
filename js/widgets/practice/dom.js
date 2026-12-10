// Tiny DOM helpers for the practice widgets. Only touch `document` inside functions (Node imports this).

export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  applyProps(el, props);
  append(el, kids);
  return el;
}

const SVGNS = 'http://www.w3.org/2000/svg';
export function s(tag, props, ...kids) {
  const el = document.createElementNS(SVGNS, tag);
  applyProps(el, props, true);
  append(el, kids);
  return el;
}

function applyProps(el, props, isSvg) {
  if (!props) return;
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') isSvg ? el.setAttribute('class', v) : (el.className = v);
    else if (k === 'text') el.textContent = v;
    else if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'value' && !isSvg) el.value = v;
    else if (k === 'checked' && !isSvg) el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
}

function append(el, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k === null || k === undefined || k === false) continue;
    el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}

export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }

/** "Try this:" line at the top of every widget. */
export const tryLine = (text) => h('p', { class: 'w-prc-try' }, h('b', { text: 'Try this: ' }), text);

export function errorBox(msg) {
  return h('div', { class: 'w-prc-error', role: 'alert' }, h('b', { text: 'Widget error: ' }), String(msg));
}

/** Button group acting as a radio selector. */
export function segmented(options, current, onPick, label) {
  const wrap = h('div', { class: 'w-prc-seg', role: 'radiogroup', 'aria-label': label || 'options' });
  const render = (cur) => {
    clear(wrap);
    for (const o of options) {
      const val = typeof o === 'string' ? o : o.value;
      const txt = typeof o === 'string' ? o : o.label;
      wrap.append(h('button', { type: 'button', class: 'w-prc-btn' + (val === cur ? ' is-on' : ''), role: 'radio', 'aria-checked': String(val === cur), on: { click: () => { render(val); onPick(val); } } }, txt));
    }
  };
  render(current);
  return wrap;
}

export const pct = (x) => `${Math.round(x * 100)}%`;

/**
 * Wrap a widget implementation so it never throws: bad configs render a visible error.
 * impl(el, config, ctx) may return { destroy() }.
 */
export function defineWidget({ type, title, demo, impl }) {
  return {
    type, title, demo,
    mount(el, config, ctx) {
      let handle = null;
      try {
        clear(el);
        const root = h('div', { class: `w-prc w-prc-${type.replace(/^prc-/, '')}` + (ctx && ctx.inDrawer ? ' is-compact' : '') });
        el.append(root);
        handle = impl(root, config && typeof config === 'object' ? config : {}, ctx || {}) || null;
      } catch (e) {
        try { clear(el); el.append(errorBox(e && e.message ? e.message : e)); } catch { /* ignore */ }
      }
      return {
        destroy() {
          try { if (handle && handle.destroy) handle.destroy(); } catch { /* ignore */ }
          try { clear(el); } catch { /* ignore */ }
        },
      };
    },
  };
}

/** Run fn and show an error inside `box` instead of throwing (for event handlers). */
export function safely(box, fn) {
  try { return fn(); } catch (e) { clear(box); box.append(errorBox(e && e.message ? e.message : e)); return undefined; }
}
