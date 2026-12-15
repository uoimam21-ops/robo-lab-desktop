// Copies the labs from a built robo-egypt-site checkout into www/, and points every online library
// (Pyodide, Blockly, Supabase, Google Fonts) at the copies in www/vendor/ so the app works without internet.
// Usage: (in the site repo) npm run build   then   (here) npm run sync -- ../robo-egypt-site
import { pathToFileURL } from 'node:url';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const SITE = resolve(process.argv[2] || '../robo-egypt-site');
const DIST = join(SITE, 'dist');
const WWW = resolve('www');
if (!existsSync(join(DIST, 'lab', 'junior.html'))) {
  console.error('No built site in ' + DIST + ' — run "npm run build" in the site repo first.');
  process.exit(1);
}

// every lab page the website builds (28 Nov 2026 review: a fixed list left Robo Apps out of the app, so the journey's app
// challenges showed «not in the app»). lab/index.html is the app's own labs page (launcher/).
const LABS = readdirSync(join(DIST, 'lab')).filter((f) => f.endsWith('.html') && f !== 'index.html').map((f) => f.slice(0, -5));
for (const d of ['lab', 'assets', 'journey.html']) rmSync(join(WWW, d), { recursive: true, force: true });
mkdirSync(join(WWW, 'lab'), { recursive: true });
for (const l of LABS) cpSync(join(DIST, 'lab', l + '.html'), join(WWW, 'lab', l + '.html'));
if (!existsSync(join(WWW, 'lab', 'roboblock.html'))) cpSync(join(DIST, 'journey.html'), join(WWW, 'lab', 'roboblock.html'));   // fallback only if standalone roboblock.html is absent
if (!existsSync(join(WWW, 'lab', 'painter.html'))) cpSync(join(DIST, 'journey.html'), join(WWW, 'lab', 'painter.html'));   // fallback only if standalone painter.html is absent
cpSync(join(DIST, 'journey.html'), join(WWW, 'journey.html'));   // the Journey (needs internet for accounts); the Android app has no pretty paths
// the service worker that makes the lab pages cross-origin isolated (Python's input() and Stop). The desktop app sends those
// headers itself; the Android app has no headers of its own, so the Python page registers this file there
cpSync(join(DIST, 'coi-sw.js'), join(WWW, 'coi-sw.js'));
for (const d of ['blockly-media', 'parts']) cpSync(join(DIST, 'lab', d), join(WWW, 'lab', d), { recursive: true });
if (existsSync(join(DIST, 'lab', 'apps-shell.apk'))) cpSync(join(DIST, 'lab', 'apps-shell.apk'), join(WWW, 'lab', 'apps-shell.apk'));
// shared images + the labs' JS/CSS chunks; leave out the photo folders only the website uses
cpSync(join(DIST, 'assets'), join(WWW, 'assets'), {
  recursive: true,
  // courses/ (5,000+ pictures of the website's course pages) and og/ (link previews) are the website's only: no app page
  // uses them, and with them the live update grew past the 1,000 files a GitHub release holds (10 Dec 2026)
  filter: (src) => !/[\\/]assets[\\/](academy|articles|projects|courses|og)([\\/]|$)/.test(src) && !/hero-kids/.test(src),
});

// libraries the website keeps in its own /vendor (Robo Montage's speech to text: Transformers.js). www/vendor is rebuilt by
// scripts/vendor.mjs, so they wait in www/site-vendor and vendor.mjs puts them in www/vendor/ next to the others
// the lessons, offline (Youssef, 6 Dec 2026): the two journeys' JSON as the website builds its lesson pages from them, plus an
// index of the journeys and their parts (from lib/learn.ts) for launcher/learn.js. The pictures are already in assets/learn.
rmSync(join(WWW, 'learn-data'), { recursive: true, force: true });
{
  const src = readFileSync(join(SITE, 'lib', 'learn.ts'), 'utf8');
  // the six layers every lesson page shows (why, under the hood, the example, what if, mistakes + debugging lab, terms): the
  // website works them out in lib/lessonEnrichment.ts, so the same file gives them here (Node reads TypeScript as it is)
  let enrich = null;
  try { enrich = (await import(pathToFileURL(join(SITE, 'lib', 'lessonEnrichment.ts')).href)).getLessonEnrichment; } catch (e) { console.warn('lessons: no six layers (' + e.message + ')'); }
  const books = [];
  const re = /\{\s*slug:\s*'([\w-]+)',\s*title:\s*'([^']+)',\s*emoji:\s*'([^']+)',\s*blurb:\s*'([^']+)'/g;
  for (let m; (m = re.exec(src));) books.push({ slug: m[1], title: m[2], emoji: m[3], blurb: m[4], at: m.index });
  books.forEach((b, i) => {
    const body = src.slice(b.at, i + 1 < books.length ? books[i + 1].at : src.length); delete b.at;
    const dir = join(SITE, 'content', 'learn', b.slug); mkdirSync(join(WWW, 'learn-data', b.slug), { recursive: true });
    b.parts = [];
    for (const m of body.matchAll(/\{\s*n:\s*(\d+),\s*title:\s*'([^']+)',\s*ready:\s*true\s*\}/g)) {
      const f = String(m[1]).padStart(2, '0') + '.json';
      if (!existsSync(join(dir, f))) continue;
      const part = JSON.parse(readFileSync(join(dir, f), 'utf8'));
      if (enrich) part.lessons.forEach((l) => { try { l.six = enrich(b.slug, l.short || l.title, `${b.slug}/${m[1]}/${l.slug}`, l.layers); } catch (_) {} });
      writeFileSync(join(WWW, 'learn-data', b.slug, f), JSON.stringify(part));
      b.parts.push({ n: +m[1], title: m[2], level: part.meta.level || '', lessons: part.lessons.length });
    }
  });
  writeFileSync(join(WWW, 'learn-data', 'index.json'), JSON.stringify({ books }));
  console.log('lessons: ' + books.map((b) => b.slug + ' ' + b.parts.length + ' parts / ' + b.parts.reduce((s, p) => s + p.lessons, 0) + ' lessons').join(', '));
}

rmSync(join(WWW, 'site-vendor'), { recursive: true, force: true });
if (existsSync(join(DIST, 'vendor'))) cpSync(join(DIST, 'vendor'), join(WWW, 'site-vendor'), { recursive: true });

// online → offline
const SWAPS = [
  ['https://cdn.jsdelivr.net/pyodide/v0.26.4/full/', '/vendor/pyodide/'],
  ['https://cdn.jsdelivr.net/npm/blockly@10.4.3/', '/vendor/blockly/'],
  ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js', '/vendor/supabase.js'],
  ['https://fonts.googleapis.com/css2?', '/vendor/fonts/css2?'],
  ['<link rel="preconnect" href="https://fonts.googleapis.com">', ''],
  ['<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>', ''],
];
let n = 0;
const walk = (d) => readdirSync(d).forEach((f) => {
  const p = join(d, f);
  if (statSync(p).isDirectory()) return walk(p);
  if (!/\.(html|js|css)$/.test(f)) return;
  let s = readFileSync(p, 'utf8'), o = s;
  for (const [a, b] of SWAPS) s = s.split(a).join(b);
  if (s !== o) { writeFileSync(p, s); n++; }
});
walk(WWW);
const left = [];
const scan = (d) => readdirSync(d).forEach((f) => {
  const p = join(d, f);
  if (statSync(p).isDirectory()) return scan(p);
  if (!p.includes(join('www', 'vendor')) && !p.includes(join('www', 'site-vendor')) && /\.(html|js)$/.test(f) && /cdn\.jsdelivr\.net|fonts\.googleapis\.com/.test(readFileSync(p, 'utf8'))) left.push(p);
});
scan(WWW);
// a lab the app has no card for yet (launcher/labs.js): it still opens from the journey, but say so
const cards = readFileSync(resolve('launcher', 'labs.js'), 'utf8');
const noCard = LABS.filter((l) => !['roboblock', 'run'].includes(l) && !cards.includes("'/lab/" + l + ".html"));
if (noCard.length) console.warn('labs without a card in launcher/labs.js: ' + noCard.join(', '));
console.log('labs: ' + LABS.join(', '));
console.log('synced labs from ' + SITE + ' — rewrote ' + n + ' files' + (left.length ? '; still online: ' + left.join(', ') : ''));
