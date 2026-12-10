// Post-processing shared by lesson pages and the peek drawer:
// auto-link prose → decorate concept links → mount queued widgets.
import { app } from './state.js';
import { getSettings } from './store.js';
import { autolinkRoots } from './autolink.js';
import { decorateLinks } from './links.js';

export function finalizeContent(root, { selfId = null, queue = [] } = {}) {
  if (getSettings().autolink && app.matcher) {
    try {
      // Only links authored in the prose count as "already linked" (not chips, mini-map nodes…).
      const authored = [...root.querySelectorAll('a[data-c]')].filter((a) => !a.closest('.chip, .gnode, .minimap, .prereqs, .peek-prereqs, .related, .pager'));
      const linked = new Set(authored.map((a) => a.getAttribute('data-c')));
      if (selfId) linked.add(selfId);
      autolinkRoots([...root.querySelectorAll('[data-al]')], app.matcher, {
        selfId, linked, exists: (id) => app.model.conceptById.has(id),
      });
    } catch (e) { console.warn('[shell] auto-link failed', e); }
  }
  decorateLinks(root);
  for (const fn of queue.splice(0)) fn();
}
