// Uploads a live-update bundle (scripts/ota.mjs pack OUT) to a release of uoimam21-ops/robo-lab-download, one file at a time.
// Why (1 Dec 2026): the bundle is ~900 files, and uploading them all at once (softprops/action-gh-release) hit GitHub's
// «secondary rate limit» after ~400 every night since 23 Nov, so the latest release had an ota.json whose files were partly
// missing and no installed app could update (they stop safely at the first missing file). Here: one by one, a short pause
// between them, waiting and retrying when GitHub says to slow down, files already on the release skipped (a re-run continues),
// and ota.json last, so an app never sees a list before all its files are there.
//
//   GH_TOKEN=… node scripts/ota-upload.mjs OUT_DIR TAG [owner/repo]      (OTA_DRY=1: count, upload nothing; OTA_MAX: the cap)
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, tag, repo = 'uoimam21-ops/robo-lab-download'] = process.argv.slice(2);
const TOKEN = process.env.GH_TOKEN;
if (!dir || !tag || (!TOKEN && !process.env.OTA_DRY)) { console.error('usage: GH_TOKEN=… node scripts/ota-upload.mjs OUT_DIR TAG [owner/repo]'); process.exit(1); }
const H = { ...(TOKEN ? { Authorization: 'Bearer ' + TOKEN } : {}), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'robo-ota-upload' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PACE = +(process.env.OTA_PACE_MS || 1100);   // ~55 a minute, under GitHub's 80 content-creating requests a minute

// a request, waiting when GitHub asks for it (403/429 with retry-after or a rate-limit reset) and on passing network errors
async function call(url, opt = {}, what = url) {
  for (let i = 1; ; i++) {
    let r = null, err = null;
    try { r = await fetch(url, { ...opt, headers: { ...H, ...(opt.headers || {}) } }); } catch (e) { err = e; }
    if (r && r.ok) return r;
    const limited = r && (r.status === 429 || (r.status === 403 && /rate limit/i.test(await r.clone().text())));
    if (r && !limited && r.status < 500) throw new Error(what + ': HTTP ' + r.status + ' ' + (await r.text()).slice(0, 300));
    if (i >= 12 && !limited) throw new Error(what + ': gave up after ' + i + ' tries (' + (err ? err.message : 'HTTP ' + r.status) + ')');
    let wait = Math.min(60000 * i, 600000);   // a rate limit is waited out as long as it takes (the step's timeout is the bound)
    const ra = r && r.headers.get('retry-after'), reset = r && r.headers.get('x-ratelimit-reset');
    if (ra) wait = (+ra + 1) * 1000; else if (r && r.headers.get('x-ratelimit-remaining') === '0' && reset) wait = Math.max(1000, reset * 1000 - Date.now() + 2000);
    console.log('  ' + what + ': ' + (err ? err.message : 'HTTP ' + r.status) + ', waiting ' + Math.round(wait / 1000) + ' s (try ' + i + ')');
    await sleep(wait);
  }
}

const rel = await (await call('https://api.github.com/repos/' + repo + '/releases/tags/' + encodeURIComponent(tag), {}, 'release ' + tag)).json();
const have = new Map();
for (let page = 1; ; page++) {
  const list = await (await call('https://api.github.com/repos/' + repo + '/releases/' + rel.id + '/assets?per_page=100&page=' + page, {}, 'assets page ' + page)).json();
  list.forEach((a) => have.set(a.name, a));
  if (list.length < 100) break;
}
// Which files the release needs (10 Dec 2026). A GitHub release holds at most 1,000 files, and from v1.1.35 the bundle had
// more (6,422 with the website's course pictures), so every upload stopped at 1,000 with ota.json never sent: no installed app
// got a live update from 2 Dec. But an app only downloads the files that differ from its own build (electron/ota.js and
// OtaUpdater.java skip a path whose hash is the app's own), so the release only needs the files that changed since the
// versions people have. Each earlier release's ota.json lists every file of that version: going back from the newest one,
// the files that differ from it are added while they fit (MAX); apps from the oldest version reached get everything they
// need. An older app finds a file missing and keeps what it has (it stops safely and tries again later).
const MAX = +(process.env.OTA_MAX || 950);
const cur = JSON.parse(readFileSync(join(dir, 'ota.json'), 'utf8'));
const refs = [];
// The earlier versions by their tags: /releases carries every file of every release (up to 1,000 each), and 40 of them
// were too much for GitHub, which answered 504 and cut the connection (v1.1.52 to v1.1.55, Dec 2026). The tags are only names.
const vnum = (t) => String(t).replace(/^v/, '').split('.').map(Number);
const older = (a, b) => { const x = vnum(a), y = vnum(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); return false; };
let tags = [];
try { tags = (await (await call('https://api.github.com/repos/' + repo + '/tags?per_page=60', {}, 'tags')).json()).map((t) => t.name); }
catch (e) { console.log('  tags: ' + e.message + ' (comparing with nothing)'); }
tags = tags.filter((t) => /^v\d+\.\d+\.\d+$/.test(t) && t !== tag && older(t, tag)).sort((a, b) => (older(a, b) ? 1 : -1)).slice(0, 40);   // newest first
for (const t of tags) {
  // the list straight from the public download link (no API call; 404 on the releases whose upload broke)
  try {
    const res = await fetch('https://github.com/' + repo + '/releases/download/' + encodeURIComponent(t) + '/ota.json', { headers: { 'User-Agent': H['User-Agent'] }, signal: AbortSignal.timeout(30000) });
    if (res.ok) { const j = await res.json(); if (j && j.files) refs.push(j); }
  } catch (e) { console.log('  ' + t + ': ota.json unreadable (' + e.message + ')'); }
}
const need = new Set();
let oldest = null;
if (!refs.length) {
  Object.values(cur.files).forEach((h) => need.add(h + '.gz'));   // nothing to compare with: every file
  if (need.size > MAX) { console.error('❌ ' + need.size + ' files and no earlier list to compare with: more than ' + MAX + ' (GitHub keeps 1,000 a release)'); process.exit(1); }
} else {
  for (const ref of refs) {   // newest first
    const add = new Set(need);
    for (const [p, h] of Object.entries(cur.files)) if (ref.files[p] !== h) add.add(h + '.gz');
    if (add.size > MAX) break;
    add.forEach((n) => need.add(n)); oldest = ref.v;
  }
  if (!oldest) { console.error('❌ even the newest earlier version (v' + refs[0].v + ') needs more than ' + MAX + ' changed files: the release would be cut at 1,000'); process.exit(1); }
}
const names = readdirSync(dir).filter((n) => n !== 'ota.json' && need.has(n)).sort();
const todo = names.filter((n) => !have.has(n));
if (have.size + todo.length + 1 > 1000) { console.error('❌ the release has ' + have.size + ' files: ' + todo.length + ' more and ota.json would pass GitHub\'s 1,000'); process.exit(1); }
console.log(repo + ' ' + tag + ': ' + Object.keys(cur.files).length + ' files in the app, ' + names.length + ' needed by apps from ' +
  (oldest ? 'v' + oldest : 'any version') + ' on (' + refs.length + ' earlier lists), ' + (names.length - todo.length) + ' already there, ' + todo.length + ' to upload');

const up = async (name, type) => {
  const url = 'https://uploads.github.com/repos/' + repo + '/releases/' + rel.id + '/assets?name=' + encodeURIComponent(name);
  await call(url, { method: 'POST', headers: { 'Content-Type': type }, body: readFileSync(join(dir, name)) }, name);
};
if (process.env.OTA_DRY) { console.log('(OTA_DRY: nothing uploaded)'); process.exit(0); }
let n = 0;
for (const name of todo) { await up(name, 'application/gzip'); if (++n % 100 === 0) console.log('  ' + n + ' / ' + todo.length); await sleep(PACE); }

// the list last: replace an old one (a re-run, or the release had a broken one)
const old = have.get('ota.json');
if (old) await call('https://api.github.com/repos/' + repo + '/releases/assets/' + old.id, { method: 'DELETE' }, 'delete old ota.json');
await up('ota.json', 'application/json');
console.log('✅ ' + todo.length + ' files and ota.json uploaded to ' + repo + ' ' + tag);
