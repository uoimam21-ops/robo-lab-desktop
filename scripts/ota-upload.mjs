// Uploads a live-update bundle (scripts/ota.mjs pack OUT) to a release of uoimam21-ops/robo-lab-download, one file at a time.
// Why (1 Dec 2026): the bundle is ~900 files, and uploading them all at once (softprops/action-gh-release) hit GitHub's
// «secondary rate limit» after ~400 every night since 23 Nov, so the latest release had an ota.json whose files were partly
// missing and no installed app could update (they stop safely at the first missing file). Here: one by one, a short pause
// between them, waiting and retrying when GitHub says to slow down, files already on the release skipped (a re-run continues),
// and ota.json last, so an app never sees a list before all its files are there.
//
//   GH_TOKEN=… node scripts/ota-upload.mjs OUT_DIR TAG [owner/repo]
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, tag, repo = 'uoimam21-ops/robo-lab-download'] = process.argv.slice(2);
const TOKEN = process.env.GH_TOKEN;
if (!dir || !tag || !TOKEN) { console.error('usage: GH_TOKEN=… node scripts/ota-upload.mjs OUT_DIR TAG [owner/repo]'); process.exit(1); }
const H = { Authorization: 'Bearer ' + TOKEN, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'robo-ota-upload' };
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
const names = readdirSync(dir).filter((n) => n !== 'ota.json').sort();
const todo = names.filter((n) => !have.has(n));
console.log(repo + ' ' + tag + ': ' + names.length + ' files, ' + (names.length - todo.length) + ' already there, ' + todo.length + ' to upload');

const up = async (name, type) => {
  const url = 'https://uploads.github.com/repos/' + repo + '/releases/' + rel.id + '/assets?name=' + encodeURIComponent(name);
  await call(url, { method: 'POST', headers: { 'Content-Type': type }, body: readFileSync(join(dir, name)) }, name);
};
let n = 0;
for (const name of todo) { await up(name, 'application/gzip'); if (++n % 100 === 0) console.log('  ' + n + ' / ' + todo.length); await sleep(PACE); }

// the list last: replace an old one (a re-run, or the release had a broken one)
const old = have.get('ota.json');
if (old) await call('https://api.github.com/repos/' + repo + '/releases/assets/' + old.id, { method: 'DELETE' }, 'delete old ota.json');
await up('ota.json', 'application/json');
console.log('✅ ' + todo.length + ' files and ota.json uploaded to ' + repo + ' ' + tag);
