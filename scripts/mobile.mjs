// Builds mobile/www for the Android app (Capacitor): the same labs as the desktop app (www/, with the vendored
// libraries — run "npm run vendor" first). The app opens on its home (index.html = launcher/home.html: two cards + a bar), and the labs page («روبو لاب»)
// is lab/index.html, opened from the journey's menu. Then: npx cap sync android
import { appendFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { SCIPY } from './scipy.mjs';

// labs the phone app leaves out (Youssef, 25 Dec 2026: too heavy for a phone). The computer apps (Windows, Microsoft Store, Mac)
// are packed straight from www/ and launcher/, not from here, so they and the website keep every lab.
const PHONE_OUT = ['sim', 'frames'];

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

// take the PHONE_OUT labs out: their card, their page, and their own files (sim-<hash>.js, labs/v2/sim.webp …). A file another page
// still names stays, and a page that still links to one of these labs is reported, so no button is left leading nowhere.
appendFileSync(OUT + '/launcher/labs.js', '\n// the phone app leaves these out (scripts/mobile.mjs)\nwindow.ROBO_LABS = window.ROBO_LABS.filter((l) => !' + JSON.stringify(PHONE_OUT) + ".some((k) => l[0].startsWith('/lab/' + k + '.html')));\n");
PHONE_OUT.forEach((k) => rmSync(OUT + '/lab/' + k + '.html', { force: true }));
const all = readdirSync(OUT, { recursive: true }).map((f) => f.split('\\').join('/')).filter((f) => !/^(vendor|launcher)\//.test(f) && statSync(OUT + '/' + f).isFile());
const own = all.filter((f) => f.startsWith('assets/') && PHONE_OUT.some((k) => new RegExp('/(lab-)?' + k + '(-logo|-[\\w-]{8})?\\.\\w+$').test(f)));
const texts = all.filter((f) => /\.(html|js|css)$/.test(f) && !own.includes(f)).map((f) => [f, readFileSync(OUT + '/' + f, 'utf8')]);
let gone = 0;
for (const f of own) {
  const name = f.split('/').pop(), by = texts.find(([, t]) => t.includes(name));
  if (by) { console.warn('kept ' + f + ': ' + by[0] + ' uses it'); continue; }
  rmSync(OUT + '/' + f); gone++;
}
for (const [f, t] of texts) for (const k of PHONE_OUT) if (new RegExp('/lab/' + k + '(?![\\w-])').test(t)) console.warn('⚠ ' + f + ' links to /lab/' + k + ', which the phone app does not have');
console.log('mobile/www ready, without ' + PHONE_OUT.join(' and ') + ' (' + gone + ' files of theirs)');
