// "Report a problem": anonymous content reports that become GitHub issues.
// The browser posts a small JSON message to the ntfy relay (no sign-in); the scheduled GitHub
// Action in .github/workflows/anon-reports.yml validates it and files the issue with the repo's
// own token. A prefilled GitHub link is offered too for people who prefer it.
import { h, icon, clear } from './dom.js';
import { icons } from './icons.js';
import { app } from './state.js';
import { openModal } from './modal.js';
import { toast } from './toast.js';
import { rawGet, rawSet } from './store.js';
import { resolvedTheme } from './theme.js';
import { KINDS, LIMITS, REPO, REPORT_TOPIC, relayPost, buildReportMessage, githubIssueUrl, blockSnippet } from './relay.js';

const HOUR = 3600 * 1000;
const MAX_PER_HOUR = 5;

const TYPE_LABEL = { p: 'Paragraph', h: 'Heading', list: 'List', callout: 'Callout', definition: 'Definition', code: 'Code', table: 'Table', compare: 'Comparison', steps: 'Steps', predict: 'Think first', quiz: 'Quiz', exercise: 'Exercise', widget: 'Interactive', html: 'Content' };

const partLabel = (c, i) => {
  if (i === 'peek') return 'The refresher card (drawer)';
  const b = c.body[i];
  if (!b) return 'The whole lesson';
  const w = b.t === 'widget' && app.registry ? app.registry[b.type] : null;
  const text = w ? (w.title || b.caption || b.type) : blockSnippet(b, 50);
  return `${i + 1}. ${TYPE_LABEL[b.t] || b.t}${text ? ` — ${String(text).replace(/<[^>]*>/g, '')}` : ''}`;
};

function context() {
  return {
    page: location.hash.slice(0, 120),
    screen: `${window.innerWidth}×${window.innerHeight}`,
    theme: resolvedTheme(),
    browser: navigator.userAgent.slice(0, 160),
  };
}

function recentCount() {
  const log = (rawGet('reportLog') || []).filter((t) => typeof t === 'number' && Date.now() - t < HOUR);
  return log;
}

/** openReport({ conceptId, block: index | 'peek' | null, quote }) */
export function openReport({ conceptId, block = null, quote = '' } = {}) {
  const c = app.model && app.model.concept(conceptId);
  if (!c) return;
  openModal({ title: 'Report a problem', cls: 'report-modal', build: (body, close) => {
    const kinds = h('div', { class: 'report-kinds', role: 'radiogroup', 'aria-label': 'What kind of problem?' });
    let kind = 'wrong';
    const drawKinds = () => {
      clear(kinds);
      for (const [k, label] of Object.entries(KINDS)) {
        kinds.append(h('button', { type: 'button', role: 'radio', 'aria-checked': String(kind === k), class: `chip-btn${kind === k ? ' on' : ''}`, onclick: () => { kind = k; drawKinds(); } }, label));
      }
    };
    drawKinds();
    const part = h('select', { id: 'rp-part', class: 'sync-field' },
      h('option', { value: '' }, 'The whole lesson'),
      block === 'peek' ? h('option', { value: 'peek' }, partLabel(c, 'peek')) : null,
      c.body.map((b, i) => h('option', { value: String(i) }, partLabel(c, i))));
    part.value = block == null ? '' : String(block);
    const quoteBox = quote ? h('textarea', { id: 'rp-quote', class: 'sync-field report-quote', rows: 2, maxlength: LIMITS.quote }, quote.slice(0, LIMITS.quote)) : null;
    const details = h('textarea', { id: 'rp-details', class: 'sync-field', rows: 5, maxlength: LIMITS.details, autofocus: true,
      placeholder: 'What is wrong, and what did you expect? E.g. “The quiz says B is right, but the path 1→2→4 never visits node 3.”' });
    const msg = h('div', { class: 'report-msg', 'aria-live': 'polite' });
    const send = h('button', { class: 'btn btn-primary', type: 'submit' }, icon(icons.check), h('span', null, 'Send report'));
    const fields = () => {
      const b = part.value === '' ? null : part.value === 'peek' ? 'peek' : Number(part.value);
      return { b, quote: quoteBox ? quoteBox.value : '', details: details.value };
    };
    const ghUrl = () => {
      const f = fields();
      return githubIssueUrl({ conceptId: c.id, title: c.title, part: f.b == null ? '' : partLabel(c, f.b), kind, quote: f.quote, details: f.details, ctx: context() });
    };
    const ghLink = h('a', { href: '#', target: '_blank', rel: 'noopener', onclick: (e) => { e.currentTarget.href = ghUrl(); } }, 'open it on GitHub instead');

    const form = h('form', { class: 'report-form' },
      h('p', { class: 'muted small' }, 'In ', h('b', null, c.title), '. Spotted something wrong, unclear or broken? Tell us — it goes straight to the course’s issue list.'),
      h('p', { class: 'label' }, 'What kind of problem?'), kinds,
      h('label', { class: 'label', for: 'rp-part' }, 'Which part?'), part,
      quoteBox ? [h('label', { class: 'label', for: 'rp-quote' }, 'The text you selected'), quoteBox] : null,
      h('label', { class: 'label', for: 'rp-details' }, 'What is the problem?'), details,
      h('p', { class: 'muted small' }, icon(icons.aside), ' No sign-in needed. Reports are posted ', h('b', null, 'publicly'), ' as GitHub issues, so please leave out personal details. Your browser type and screen size are attached to help reproduce problems.'),
      h('div', { class: 'btn-row' }, send, h('span', { class: 'small muted report-alt' }, 'Have a GitHub account? You can also ', ghLink, '.')),
      msg);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = fields();
      const built = buildReportMessage({ concept: c.id, block: f.b, kind, quote: f.quote, details: f.details, ctx: context() });
      if (built.error) { clear(msg).append(h('p', { class: 'warn-note' }, built.error)); details.focus(); return; }
      const log = recentCount();
      if (log.length >= MAX_PER_HOUR) { clear(msg).append(h('p', { class: 'warn-note' }, 'You have sent several reports in the last hour — thank you! Please wait a little, or ', h('a', { href: ghUrl(), target: '_blank', rel: 'noopener' }, 'open this one on GitHub'), '.')); return; }
      send.disabled = true; send.lastChild.textContent = 'Sending…';
      try {
        await relayPost(REPORT_TOPIC, built.text);
        rawSet('reportLog', [...log, Date.now()]);
        clear(body).append(h('div', { class: 'report-done' },
          h('p', { class: 'report-ok' }, icon(icons.check), ' Thanks — your report was sent.'),
          h('p', { class: 'muted' }, 'It is filed as an issue automatically, usually within the hour (the filing job runs every 30 minutes). ',
            h('a', { href: `https://github.com/${REPO}/issues?q=label%3Acontent-report`, target: '_blank', rel: 'noopener' }, 'See reported issues'), '.'),
          h('div', { class: 'btn-row' }, h('button', { class: 'btn', type: 'button', autofocus: true, onclick: () => close() }, 'Close'))));
        body.querySelector('button').focus();
      } catch (err) {
        send.disabled = false; send.lastChild.textContent = 'Try again';
        clear(msg).append(h('p', { class: 'warn-note' }, icon(icons.pitfall), ` Could not send (${err.message}). `,
          h('a', { href: ghUrl(), target: '_blank', rel: 'noopener' }, 'Open it on GitHub instead'), ' — your text is carried over.'));
      }
    });
    body.append(form);
  } });
}

/** A small "report this part" flag that follows the hovered block in a lesson body (pointer devices). */
export function attachBlockFlags(bodyEl, conceptId, scope) {
  const flag = h('button', { class: 'block-flag', type: 'button', tabindex: '-1', 'aria-label': 'Report a problem with this part', title: 'Report a problem with this part' }, icon(icons.flag));
  bodyEl.append(flag);
  let target = null;
  const place = (el) => {
    target = el;
    flag.style.top = `${el.offsetTop + 4}px`;
    flag.classList.add('on');
  };
  scope.on(bodyEl, 'pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    if (e.target === flag || flag.contains(e.target)) return;
    const el = e.target.closest && e.target.closest('[data-bi]');
    if (el && el.parentElement === bodyEl) place(el);
  });
  scope.on(bodyEl, 'pointerleave', () => flag.classList.remove('on'));
  flag.addEventListener('click', () => {
    if (!target) return;
    const sel = window.getSelection && window.getSelection();
    const q = sel && !sel.isCollapsed && target.contains(sel.anchorNode) ? sel.toString().trim() : '';
    openReport({ conceptId, block: Number(target.dataset.bi), quote: q });
  });
}
