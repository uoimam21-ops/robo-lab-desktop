// Builds mobile/www for the Android app (Capacitor): the same labs as the desktop app (www/, with the vendored
// libraries — run "npm run vendor" first). The app opens on its home (index.html = launcher/home.html: two cards + a bar), and the labs page («روبو لاب»)
// is lab/index.html, opened from the journey's menu. Then: npx cap sync android
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { PHONE_OUT, theirFiles } from './phone-labs.mjs';
import { SCIPY } from './scipy.mjs';

if (!existsSync('www/vendor/pyodide')) { console.error('www/vendor is missing — run "npm run vendor" first.'); process.exit(1); }
const OUT = 'mobile/www';
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
// scipy (47 MB) stays out of the phone app to keep it small: on the phone it comes from jsDelivr when a program needs it
// the offline lessons (www/learn-data, launcher/learn.*) are for the computer app only for now (Youssef, 6 Dec 2026: Windows and Mac)
// and with them their pictures (assets/learn): nothing else in the app shows them
// www/site-vendor is only where the website's libraries wait until vendor.mjs copies them to www/vendor, the copy the pages use:
// the phone app carried both, about 40 MB of the 115 MB APK (25 Dec 2026)
cpSync('www', OUT, { recursive: true, filter: (src) => !src.endsWith(SCIPY) && !/^www[\\/](learn-data|site-vendor|assets[\\/]learn)([\\/]|$)/.test(src) });
cpSync('launcher', OUT + '/launcher', { recursive: true });
writeFileSync(OUT + '/lab/index.html', readFileSync('launcher/index.html', 'utf8'));
writeFileSync(OUT + '/index.html', readFileSync('launcher/home.html', 'utf8'));   // the app opens on its home: two cards + a bar that stays (16 Nov 2026)
// the app serves plain files (no address rewriting like the desktop app does): point the fonts at the one CSS file
const walk = (d) => readdirSync(d, { withFileTypes: true }).forEach((e) => {
  const p = d + '/' + e.name;
  if (e.isDirectory()) { if (!p.endsWith('/vendor/pyodide')) walk(p); return; }
  if (!/\.(html|js|css)$/.test(e.name)) return;
  const s = readFileSync(p, 'utf8'), o = s.split('/vendor/fonts/css2?').join('/vendor/fonts/fonts.css?');
  if (o !== s) writeFileSync(p, o);
});
walk(OUT);

// take the PHONE_OUT labs out (scripts/phone-labs.mjs): their files, their lines in the labs page's list, and their entries in the
// list of the app's own files. Stop the build if another page needs one of their files; say so if a page links to one of the labs (a dead button).
const { out, kept, links } = theirFiles(OUT);
links.forEach(([f, k]) => console.warn('⚠ ' + f + ' links to /lab/' + k + ', which the phone app does not have'));
if (kept.length) {
  kept.forEach(([f, by]) => console.error('❌ ' + by + ' uses ' + f));
  console.error('The phone app leaves out ' + PHONE_OUT.join(' and ') + ' (scripts/phone-labs.mjs), but another page needs them.'); process.exit(1);
}
out.forEach((f) => rmSync(OUT + '/' + f));
const list = OUT + '/launcher/labs.js';
writeFileSync(list, readFileSync(list, 'utf8').split('\n').filter((l) => !PHONE_OUT.some((k) => l.includes("['/lab/" + k + ".html"))).join('\n'));
const baseF = OUT + '/ota-base.json';
if (existsSync(baseF)) { const b = JSON.parse(readFileSync(baseF, 'utf8')); out.forEach((f) => { delete b.files[f]; }); writeFileSync(baseF, JSON.stringify(b)); }
console.log('mobile/www ready, without ' + PHONE_OUT.join(' and ') + ' (' + out.length + ' files of theirs)');
