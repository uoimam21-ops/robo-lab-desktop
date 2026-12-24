// The labs the phone app leaves out (Youssef, 25 Dec 2026: too heavy for a phone, and not inside the AAB). The computer apps
// (Windows, Microsoft Store, Mac) and the website keep every lab. Used by mobile.mjs (what goes into the app), ota.mjs (what a
// phone's live update skips) and check-android.mjs (the build fails if one of their files is in the APK or the AAB).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';

export const PHONE_OUT = ['sim', 'frames'];

// is this one of their files? lab/sim.html, assets/sim-<8 letter hash>.js, assets/labs/sim-logo.svg, assets/labs/v2/sim.webp …
export const isTheirs = (f) => PHONE_OUT.some((k) => f === 'lab/' + k + '.html' || new RegExp('^assets/(.*/)?(lab-)?' + k + '(-logo|-[\\w-]{8})?\\.\\w+$').test(f));

// in a copy of the website part (www/ or mobile/www): their files, and the ones of them another page also names (those must stay)
export function theirFiles(root) {
  const all = readdirSync(root, { recursive: true }).map((f) => f.split('\\').join('/')).filter((f) => /^(lab|assets)\/|^journey\.html$/.test(f) && existsSync(root + '/' + f) && statSync(root + '/' + f).isFile());
  const theirs = all.filter(isTheirs), kept = [], links = [];
  const texts = all.filter((f) => /\.(html|js|css)$/.test(f) && f !== 'lab/index.html' && !theirs.includes(f)).map((f) => [f, readFileSync(root + '/' + f, 'utf8')]);
  for (const f of theirs) { const by = f.startsWith('assets/') && texts.find(([, t]) => t.includes(f.split('/').pop())); if (by) kept.push([f, by[0]]); }
  for (const [f, t] of texts) for (const k of PHONE_OUT) if (new RegExp('/lab/' + k + '(?![\\w-])').test(t)) links.push([f, k]);
  return { out: theirs.filter((f) => !kept.some(([x]) => x === f)), kept, links };
}
