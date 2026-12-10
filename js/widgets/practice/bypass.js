import { h, clear, tryLine, segmented, defineWidget, safely } from './dom.js';
import { FORM, defaultRequest, clientValidate, serverHandle, bypassTests } from './logic/bypass.js';

const toRaw = (req) => Object.entries(req).map(([k, v]) => `${k}=${v}`).join('\n');
function fromRaw(text) {
  const req = {};
  for (const line of String(text).split(/\r?\n/)) {
    if (!line.trim()) continue;
    const i = line.indexOf('=');
    if (i < 0) req[line.trim()] = '';
    else req[line.slice(0, i).trim()] = line.slice(i + 1);
  }
  return req;
}

function impl(root, config) {
  let mode = config.mode === 'bypass' ? 'bypass' : 'browser';
  let req = defaultRequest();

  root.append(tryLine('First try to break the order form through the page: the browser stops you. Then switch to "Bypass" and send the raw request straight to the server. Finally run the systematic bypass tests.'));
  root.append(h('div', { class: 'w-prc-row' }, h('span', { class: 'w-prc-label', text: 'Send via:' }), segmented([{ value: 'browser', label: 'The web page (client checks on)' }, { value: 'bypass', label: 'Bypass: raw HTTP request' }], mode, (v) => { mode = v; draw(); }, 'submission mode')));
  const formBox = h('div', { class: 'w-prc-box' });
  const result = h('div', { class: 'w-prc-detail', 'aria-live': 'polite' });
  const suite = h('div', { class: 'w-prc-scroll' });
  root.append(h('div', { class: 'w-prc-split' }, formBox, h('div', null, h('p', { class: 'w-prc-label', text: `Server: ${FORM.action}` }), result)),
    h('div', { class: 'w-prc-row' }, h('button', { type: 'button', class: 'w-prc-btn', on: { click: runSuite } }, 'Run systematic bypass tests'), h('button', { type: 'button', class: 'w-prc-btn', on: { click: () => { req = defaultRequest(); clear(result); clear(suite); draw(); } } }, 'Reset')),
    suite);

  function draw() {
    safely(formBox, () => {
      clear(formBox);
      if (mode === 'browser') {
        formBox.append(h('p', { class: 'w-prc-label', text: 'Order a T-shirt' }));
        for (const f of FORM.fields) {
          if (f.kind === 'hidden') { req[f.name] = f.value; formBox.append(h('p', { class: 'w-prc-note' }, h('code', { text: f.html }), ' (invisible on the page)')); continue; }
          let ctl;
          if (f.kind === 'select') {
            ctl = h('select', { 'aria-label': f.label, on: { change: () => { req[f.name] = ctl.value; } } }, f.options.map((o) => h('option', { value: o, text: o })));
            ctl.value = f.options.includes(req[f.name]) ? req[f.name] : f.options[0]; req[f.name] = ctl.value;
          } else {
            ctl = h('input', { type: 'text', value: String(req[f.name] ?? '').slice(0, f.name === 'name' ? 20 : 200), maxlength: f.name === 'name' ? 20 : undefined, 'aria-label': f.label, on: { input: () => { req[f.name] = ctl.value; } } });
            req[f.name] = ctl.value;
          }
          formBox.append(h('label', { class: 'w-prc-field' }, h('span', { text: f.label }), ctl, h('code', { class: 'w-prc-fieldhtml', text: f.html })));
        }
        formBox.append(h('button', { type: 'button', class: 'w-prc-btn is-primary', on: { click: submitBrowser } }, 'Place order'));
      } else {
        const ta = h('textarea', { class: 'w-prc-raw', rows: 7, spellcheck: 'false', 'aria-label': 'raw request parameters', value: toRaw(req), on: { input: () => { req = fromRaw(ta.value); } } });
        formBox.append(h('p', { class: 'w-prc-label', text: 'Raw request body (one name=value per line; delete a line to drop a parameter)' }), ta,
          h('button', { type: 'button', class: 'w-prc-btn is-primary', on: { click: () => show(serverHandle(req), null) } }, 'Send to server'));
      }
    });
  }
  function submitBrowser() {
    const errs = clientValidate(req);
    if (errs.length) show(null, errs); else show(serverHandle(req), null);
  }
  function show(resp, errs) {
    clear(result);
    if (errs) { result.append(h('p', { class: 'w-prc-verdict is-warn', text: 'Blocked in the browser — the request never reached the server:' }), h('ul', null, errs.map((e) => h('li', { text: e })))); return; }
    result.append(h('p', { class: 'w-prc-verdict ' + (resp.kind === 'failure' ? 'is-bad' : 'is-good') }, `HTTP ${resp.status} — ${resp.kind === 'failure' ? 'SERVER FAILURE' : resp.kind === 'rejected' ? 'politely rejected (correct!)' : 'accepted'}`), h('p', { class: 'w-prc-mono', text: resp.message }));
  }
  function runSuite() {
    safely(suite, () => {
      clear(suite);
      const ts = bypassTests();
      const fails = ts.filter((t) => t.response.kind === 'failure').length;
      suite.append(h('p', { class: 'w-prc-verdict is-bad', text: `${ts.length} bypass tests, all impossible through the page; ${fails} expose a server failure.` }),
        h('table', { class: 'w-prc-table' },
          h('thead', null, h('tr', null, h('th', { text: 'Bypass test' }), h('th', { text: 'Level' }), h('th', { text: 'Server response' }))),
          h('tbody', null, ts.map((t) => h('tr', { class: t.response.kind === 'failure' ? 'is-bad' : 'is-good' }, h('td', { text: t.label }), h('td', { text: t.level }), h('td', null, h('b', { text: `${t.response.status} ` }), t.response.message))))));
    });
  }
  draw();
}

export default defineWidget({
  type: 'prc-bypass',
  title: 'Bypass testing a web form',
  demo: {},
  impl,
});
