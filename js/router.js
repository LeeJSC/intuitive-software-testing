// Hash route parsing (pure, DOM-free).
//   #/                 home
//   #/c/<conceptId>    lesson
//   #/m/<moduleId>     module
//   #/toolkit  #/map  #/index  #/progress
//   #/sync?d=<snapshot> | #/sync?code=<code>   bring in progress from another device
//   optional query: #/map?m=<moduleId>&c=<conceptId>

const SIMPLE = new Set(['toolkit', 'map', 'index', 'progress', 'sync']);

function dec(s) {
  try { return decodeURIComponent(s); } catch { return s; }
}

export function parseRoute(hash) {
  let h = String(hash || '').replace(/^#/, '').trim();
  if (h.startsWith('!')) h = h.slice(1);
  if (!h.startsWith('/')) h = '/' + h;
  const qi = h.indexOf('?');
  const path = qi >= 0 ? h.slice(0, qi) : h;
  const query = qi >= 0 ? h.slice(qi + 1) : '';
  const params = {};
  for (const part of query.split('&')) {
    if (!part) continue;
    const eq = part.indexOf('=');
    const k = dec(eq >= 0 ? part.slice(0, eq) : part);
    params[k] = dec(eq >= 0 ? part.slice(eq + 1).replace(/\+/g, ' ') : '');
  }
  const parts = path.split('/').filter(Boolean).map(dec);
  if (parts.length === 0) return { name: 'home', params };
  const [head, id, ...rest] = parts;
  if ((head === 'c' || head === 'm') && id && rest.length === 0) {
    return { name: head === 'c' ? 'concept' : 'module', id, params };
  }
  if (SIMPLE.has(head) && parts.length === 1) return { name: head, params };
  return { name: 'notfound', path, params };
}

export function href(name, id, params) {
  let base;
  switch (name) {
    case 'home': base = '#/'; break;
    case 'concept': base = `#/c/${encodeURIComponent(id)}`; break;
    case 'module': base = `#/m/${encodeURIComponent(id)}`; break;
    default: base = `#/${name}`;
  }
  const q = params ? Object.entries(params).filter(([, v]) => v != null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&') : '';
  return q ? `${base}?${q}` : base;
}
