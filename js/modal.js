// One generic modal dialog (sync, report). Esc / scrim close it; focus is trapped and restored.
import { h, icon, trapFocus } from './dom.js';
import { icons } from './icons.js';

let current = null;
export const isModalOpen = () => !!current;

/** openModal({ title, cls, build(body, close) }) → close function. */
export function openModal({ title, cls = '', build }) {
  if (current) current.close({ restore: false });
  const restore = document.activeElement;
  const id = `modal-${Date.now().toString(36)}`;
  const body = h('div', { class: 'modal-body' });
  const closeBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close' }, icon(icons.close));
  const panel = h('div', { class: `help-panel modal ${cls}`.trim(), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id, tabindex: '-1' },
    h('div', { class: 'help-head' }, h('h2', { id }, title), closeBtn), body);
  const root = h('div', { class: 'help-root modal-root' }, h('div', { class: 'help-scrim' }), panel);
  let untrap = null;
  const close = ({ restore: back = true } = {}) => {
    if (!root.isConnected) return;
    root.remove();
    if (untrap) untrap();
    document.documentElement.classList.remove('modal-open');
    if (current && current.root === root) current = null;
    if (back && restore && document.contains(restore)) restore.focus();
  };
  closeBtn.addEventListener('click', () => close());
  root.firstChild.addEventListener('click', () => close());
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } });
  build(body, close);
  document.body.append(root);
  document.documentElement.classList.add('modal-open');
  untrap = trapFocus(panel);
  current = { root, close };
  requestAnimationFrame(() => (panel.querySelector('[autofocus]') || panel).focus());
  return close;
}
