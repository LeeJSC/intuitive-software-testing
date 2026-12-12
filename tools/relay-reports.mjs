#!/usr/bin/env node
// File anonymous content reports from the ntfy relay as GitHub issues.
// Run by .github/workflows/anon-reports.yml every 30 minutes. Locally:
//   node tools/relay-reports.mjs --dry-run            (prints what it would file)
//   GITHUB_TOKEN=… GITHUB_REPOSITORY=owner/repo node tools/relay-reports.mjs
//
// Guards against junk: every report must parse and validate, name a real lesson, and not be a
// duplicate (same relay message id, or the same lesson + text within a day). At most
// MAX_PER_RUN issues are opened per run.
import { createHash } from 'node:crypto';
import { concepts, modules } from '../content/index.js';
import { REPORT_TOPIC, REPO, SITE, KINDS, relayPoll, parseReportMessage, blockSnippet } from '../js/relay.js';

const DRY = process.argv.includes('--dry-run') || !!process.env.DRY_RUN;
const TOKEN = process.env.GITHUB_TOKEN || '';
const REPOSITORY = process.env.GITHUB_REPOSITORY || REPO;
const SINCE = process.env.SINCE || '13h';
const MAX_PER_RUN = 10;
const LABELS = [
  { name: 'content-report', color: 'd93f0b', description: 'Problem reported from inside a lesson' },
  { name: 'anonymous', color: 'c5def5', description: 'Sent without a GitHub account via the site' },
];

const byId = new Map(concepts.map((c) => [c.id, c]));
const modById = new Map(modules.map((m) => [m.id, m]));

async function gh(path, init = {}) {
  const r = await fetch(`https://api.github.com/repos/${REPOSITORY}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  if (!r.ok && r.status !== 422) throw new Error(`GitHub ${init.method || 'GET'} ${path} → ${r.status} ${await r.text()}`);
  return r.status === 204 ? null : r.json();
}

/** Neutralise @mentions, #refs and raw HTML in reporter text; quote every line. */
export function safeQuote(text) {
  return String(text).replace(/\r\n?/g, '\n').replace(/[<>]/g, (ch) => (ch === '<' ? '&lt;' : '&gt;'))
    .replace(/@(?=\w)/g, '@​').replace(/#(?=\d)/g, '#​')
    .split('\n').map((l) => `> ${l}`).join('\n');
}
const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);

export function issueFor(msgId, r) {
  const c = byId.get(r.concept);
  const m = c && modById.get(c.module);
  const kindLabel = KINDS[r.kind];
  const part = r.block === 'peek' ? 'The refresher card (drawer)'
    : Number.isInteger(r.block) && c.body[r.block] ? `Block ${r.block + 1} (${c.body[r.block].t}) — “${blockSnippet(c.body[r.block], 120)}”` : 'The whole lesson';
  const hash = sha(`${r.concept}\n${r.details.toLowerCase().replace(/\s+/g, ' ')}`);
  const ctx = Object.entries(r.ctx || {}).filter(([k, v]) => /^[a-z]{1,12}$/.test(k) && typeof v === 'string').map(([k, v]) => `${k}: ${v.replace(/[\r\n`]/g, ' ').slice(0, 200)}`);
  const title = `${kindLabel.split(' — ')[0]}: ${c.title}`.slice(0, 120);
  const body = [
    `**Lesson:** [${c.title}](${SITE}#/c/${c.id}) · \`${c.id}\`${m ? ` · ${m.title}` : ''}${c.bookRef ? ` · Book ${c.bookRef}` : ''}`,
    `**Part:** ${part}`,
    `**Kind:** ${kindLabel}`,
    '',
    r.quote ? `**Text the reader selected**\n${safeQuote(r.quote)}\n` : null,
    `**Report**\n${safeQuote(r.details)}`,
    '',
    ctx.length ? `<details><summary>Technical details</summary>\n\n\`\`\`text\n${ctx.join('\n')}\n\`\`\`\n</details>\n` : null,
    '_Sent anonymously from the course site through the ntfy relay and filed by the `anon-reports` workflow._',
    `<!-- ist-report id:${msgId} hash:${hash} -->`,
  ].filter((x) => x !== null).join('\n');
  return { title, body, hash };
}

async function main() {
  const msgs = await relayPoll(REPORT_TOPIC, SINCE);
  const reports = [];
  let rejected = 0;
  for (const m of msgs) {
    const r = parseReportMessage(m.message);
    if (!r || !byId.has(r.concept) || !/^[A-Za-z0-9]{6,20}$/.test(String(m.id))) { rejected++; continue; }
    reports.push({ id: m.id, time: m.time, r });
  }
  console.log(`relay: ${msgs.length} message(s) in the last ${SINCE}; ${reports.length} valid, ${rejected} rejected`);
  if (!reports.length) return;

  let existing = '';
  if (TOKEN) {
    const since = new Date(Date.now() - 36 * 3600 * 1000).toISOString();
    const list = await gh(`/issues?labels=content-report&state=all&per_page=100&since=${since}`);
    existing = (Array.isArray(list) ? list : []).map((i) => i.body || '').join('\n');
  } else if (!DRY) throw new Error('GITHUB_TOKEN is not set (use --dry-run to preview).');

  if (!DRY) for (const l of LABELS) await gh('/labels', { method: 'POST', body: JSON.stringify(l) }); // 422 = exists

  let filed = 0;
  const seenHash = new Set();
  for (const { id, r } of reports.sort((a, b) => a.time - b.time)) {
    const issue = issueFor(id, r);
    if (existing.includes(`id:${id} `) || existing.includes(`hash:${issue.hash} `) || seenHash.has(issue.hash)) continue;
    seenHash.add(issue.hash);
    if (filed >= MAX_PER_RUN) { console.log(`cap of ${MAX_PER_RUN} reached; the rest wait for the next run`); break; }
    if (DRY) { console.log(`\n--- would file: ${issue.title}\n${issue.body}`); filed++; continue; }
    const made = await gh('/issues', { method: 'POST', body: JSON.stringify({ title: issue.title, body: issue.body, labels: LABELS.map((l) => l.name) }) });
    console.log(`filed #${made && made.number}: ${issue.title}`);
    filed++;
  }
  console.log(`${DRY ? 'would file' : 'filed'} ${filed} issue(s)`);
}

if ((process.argv[1] || '').replace(/\\/g, '/').endsWith('tools/relay-reports.mjs')) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
