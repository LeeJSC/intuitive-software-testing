// "Continue on another device": sync link + short code (UI). Logic lives in synccore.js.
import { h, icon, clear } from './dom.js';
import { icons } from './icons.js';
import { app } from './state.js';
import { openModal } from './modal.js';
import { toast } from './toast.js';
import { getProgress, putProgress, widgetEntries, putWidgets } from './store.js';
import { RELAY, relayPost, relayPoll } from './relay.js';
import {
  packJSON, unpackJSON, makeSnapshot, readSnapshot, summarize, mergeProgress, mergeWidgets,
  newCode, formatCode, topicFor, sealForCode, openWithCode, chunkMessages, joinMessages, parseSyncInput,
} from './synccore.js';

const siteBase = () => `${location.origin}${location.pathname}`;
const relayHost = () => RELAY.replace(/^https?:\/\//, '');

async function copyText(text, okMsg) {
  try { await navigator.clipboard.writeText(text); toast(okMsg); return true; }
  catch { toast('Could not copy automatically — select the text and copy it.', 'bad'); return false; }
}

function currentSnapshot() { return makeSnapshot(getProgress(), widgetEntries()); }

export async function makeSyncLink() {
  const { snap, dropped } = currentSnapshot();
  return { url: `${siteBase()}#/sync?d=${await packJSON(snap)}`, dropped };
}

export async function makeSyncCode() {
  const { snap, dropped } = currentSnapshot();
  const code = newCode();
  const sealed = await sealForCode(code, snap);
  const topic = await topicFor(code);
  const group = Math.random().toString(36).slice(2, 8);
  for (const m of chunkMessages(sealed, group)) await relayPost(topic, m);
  return { code, dropped };
}

export async function fetchByCode(code) {
  const msgs = await relayPoll(await topicFor(code));
  const sealed = joinMessages(msgs);
  if (!sealed) throw new Error('Nothing found for that code. Codes last 12 hours — make a new one on the other device.');
  return readSnapshot(await openWithCode(code, sealed));
}
export async function fetchByLink(data) { return readSnapshot(await unpackJSON(data)); }

const known = () => new Set(app.model ? app.model.concepts.map((c) => c.id) : []);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
function describe(sum) {
  return `${plural(sum.visited, 'lesson')} visited, ${sum.got} marked “Got it”, ${plural(sum.quizzes, 'quiz', 'quizzes')} answered`;
}
const when = (ts) => { try { return new Date(ts).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); } catch { return ''; } };

/** Preview of an incoming snapshot with Merge / Replace. onDone() after applying. */
export function previewPanel(snap, { onDone, onCancel } = {}) {
  const ids = known();
  const theirs = summarize(snap.p, ids);
  const mine = summarize(getProgress(), ids);
  const { progress, changes } = mergeProgress(getProgress(), snap.p, ids);
  const addW = mergeWidgets(widgetEntries(), snap.w);
  const nothing = !changes.visited && !changes.rated && !changes.quizzes && !Object.keys(addW).length;
  const note = h('p', { class: 'muted small', 'aria-live': 'polite' });
  const merge = h('button', { class: 'btn btn-primary', type: 'button', autofocus: true, onclick: () => {
    putProgress(progress); putWidgets(addW);
    toast('Progress merged.'); onDone && onDone();
  } }, icon(icons.check), 'Merge into this device');
  const replace = h('button', { class: 'btn btn-danger', type: 'button', onclick: () => {
    if (!window.confirm('Replace everything on this device with the snapshot? Progress that exists only on this device will be lost.')) return;
    putProgress(snap.p); putWidgets(snap.w, { replace: true });
    toast('Progress replaced.'); onDone && onDone();
  } }, 'Replace this device’s progress');
  return h('div', { class: 'sync-preview' },
    h('p', null, h('strong', null, 'Incoming snapshot'), snap.at ? ` (made ${when(snap.at)})` : '', ': ', describe(theirs), '.'),
    h('p', { class: 'muted small' }, `This device now: ${describe(mine)}.`),
    h('p', { class: 'sync-delta' }, nothing ? 'Merging changes nothing — this device already has all of it.'
      : `Merging adds or updates ${[changes.visited && plural(changes.visited, 'visited lesson'), changes.rated && plural(changes.rated, 'self-rating'), changes.quizzes && plural(changes.quizzes, 'quiz result'), Object.keys(addW).length && plural(Object.keys(addW).length, 'saved widget')].filter(Boolean).join(', ')}. Nothing on this device is lost.`),
    h('div', { class: 'btn-row' }, merge, replace, onCancel ? h('button', { class: 'btn btn-ghost', type: 'button', onclick: onCancel }, 'Cancel') : null),
    note);
}

export function openSync({ tab = 'send' } = {}) {
  openModal({ title: 'Continue on another device', cls: 'sync-modal', build: (body, close) => {
    const out = h('div', { class: 'sync-out' });
    const recvOut = h('div', { class: 'sync-out' });
    const busy = (btn, on, label) => { btn.disabled = on; if (label) btn.lastChild.textContent = label; };

    const linkBtn = h('button', { class: 'btn btn-primary', type: 'button' }, icon(icons.copy), h('span', null, 'Copy sync link'));
    linkBtn.addEventListener('click', async () => {
      busy(linkBtn, true);
      try {
        const { url, dropped } = await makeSyncLink();
        clear(out).append(
          h('label', { class: 'label', for: 'sync-link' }, 'Your sync link'),
          h('textarea', { id: 'sync-link', class: 'sync-field', readonly: true, rows: 3, onfocus: (e) => e.target.select() }, url),
          h('p', { class: 'muted small' }, `${url.length.toLocaleString()} characters. Open it on the other device — email or message it to yourself, or keep it in a note.`,
            dropped ? ` (${plural(dropped, 'large saved widget')} left out to keep the link short.)` : ''));
        await copyText(url, 'Sync link copied.');
      } catch (e) { clear(out).append(h('p', { class: 'warn-note' }, e.message)); }
      busy(linkBtn, false);
    });

    const codeBtn = h('button', { class: 'btn', type: 'button' }, icon(icons.key), h('span', null, 'Get a short code'));
    codeBtn.addEventListener('click', async () => {
      busy(codeBtn, true, 'Making a code…');
      try {
        const { code, dropped } = await makeSyncCode();
        const pretty = formatCode(code);
        clear(out).append(
          h('p', { class: 'label' }, 'Your code'),
          h('p', { class: 'sync-code', 'aria-label': `Code ${pretty.split('').join(' ')}` }, pretty),
          h('p', { class: 'muted small' }, 'On the other device: open this site → Progress → “Continue on another device” → type the code. It works for 12 hours. ',
            dropped ? `(${plural(dropped, 'large saved widget')} left out.) ` : ''),
          h('div', { class: 'btn-row' },
            h('button', { class: 'btn btn-sm', type: 'button', onclick: () => copyText(pretty, 'Code copied.') }, icon(icons.copy), 'Copy code'),
            h('button', { class: 'btn btn-sm', type: 'button', onclick: () => copyText(`${siteBase()}#/sync?code=${code}`, 'Link with code copied.') }, icon(icons.copy), 'Copy as a link')));
      } catch (e) {
        clear(out).append(h('p', { class: 'warn-note' }, icon(icons.pitfall), `Could not reach the relay (${e.message}) — use the sync link instead; it needs no server.`));
      }
      busy(codeBtn, false, 'Get a new code');
    });

    const input = h('input', { id: 'sync-in', class: 'sync-field', type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: 'K7QM-4XPA-9B, or paste a sync link' });
    const go = h('button', { class: 'btn btn-primary', type: 'submit' }, h('span', null, 'Bring it in'));
    const form = h('form', { class: 'sync-recv-form' }, input, go);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const parsed = parseSyncInput(input.value);
      if (!parsed) { clear(recvOut).append(h('p', { class: 'warn-note' }, 'That is neither a 10-character code nor a sync link from this site.')); return; }
      busy(go, true, parsed.kind === 'code' ? 'Fetching…' : 'Reading…');
      try {
        const snap = parsed.kind === 'code' ? await fetchByCode(parsed.code) : await fetchByLink(parsed.data);
        clear(recvOut).append(previewPanel(snap, { onDone: () => { close(); app.rerender({ keepScroll: true }); } }));
      } catch (err) { clear(recvOut).append(h('p', { class: 'warn-note' }, icon(icons.pitfall), err.message)); }
      busy(go, false, 'Bring it in');
    });

    const send = h('section', { class: 'sync-sec' },
      h('h3', null, 'Send from this device'),
      h('div', { class: 'btn-row' }, linkBtn, codeBtn), out,
      h('details', { class: 'sync-how' }, h('summary', null, 'How is this private and free?'),
        h('p', { class: 'small muted' }, 'The ', h('b', null, 'sync link'), ' carries your progress inside the link itself, after the “#”. Browsers never send that part to any server, so nothing is uploaded at all.'),
        h('p', { class: 'small muted' }, 'A ', h('b', null, 'short code'), ` parks an encrypted copy on ${relayHost()} (ntfy: free, open-source software, no account) for 12 hours. It is locked with the code itself, so the relay only ever sees scrambled data.`)));
    const recv = h('section', { class: 'sync-sec' },
      h('h3', null, 'Bring progress into this device'),
      h('label', { class: 'small muted', for: 'sync-in' }, 'Type the code from your other device, or paste its sync link. Your progress here is merged, not overwritten.'),
      form, recvOut);
    body.append(
      h('p', { class: 'muted' }, 'Your progress is saved only in this browser. Move it to another browser or device — and back again — with a link or a short code. No account needed.'),
      ...(tab === 'receive' ? [recv, send] : [send, recv]));
    if (tab === 'receive') input.setAttribute('autofocus', '');
  } });
}

/** #/sync?d=… or #/sync?code=… — someone opened a sync link. */
export function syncView(main, route) {
  document.title = 'Bring in progress · Intuitive Software Testing';
  const box = h('div', { class: 'sync-landing' }, h('p', { class: 'muted' }, 'Reading the snapshot…'));
  main.append(h('section', { class: 'progress-page' },
    h('header', { class: 'page-head' }, h('p', { class: 'eyebrow' }, 'Continue on this device'), h('h1', { tabindex: '-1' }, 'Bring in your progress')), box));
  const done = () => app.navigate('#/progress', { replace: true });
  const { d, code } = route.params || {};
  const parsed = d ? { kind: 'link', data: d } : parseSyncInput(code ? `code=${code}` : '');
  const fail = (msg) => clear(box).append(h('p', { class: 'warn-note' }, icon(icons.pitfall), msg),
    h('p', null, h('button', { class: 'btn', type: 'button', onclick: () => openSync({ tab: 'receive' }) }, 'Enter a code instead')));
  if (!parsed) { fail('This sync link is incomplete.'); return; }
  (parsed.kind === 'code' ? fetchByCode(parsed.code) : fetchByLink(parsed.data))
    .then((snap) => { if (box.isConnected) clear(box).append(previewPanel(snap, { onDone: done, onCancel: done })); })
    .catch((e) => { if (box.isConnected) fail(e.message); });
}
