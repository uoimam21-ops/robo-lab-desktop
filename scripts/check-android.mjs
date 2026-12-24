// Fails the build if a lab the phone app leaves out (scripts/phone-labs.mjs) is inside an Android package.
// Usage: node scripts/check-android.mjs app.apk app.aab …   (reads the list of files inside each one with «unzip»)
import { execFileSync } from 'node:child_process';
import { isTheirs, PHONE_OUT } from './phone-labs.mjs';

const packs = process.argv.slice(2);
if (!packs.length) { console.error('usage: node scripts/check-android.mjs <apk or aab> …'); process.exit(1); }
let bad = 0;
for (const p of packs) {
  // an APK keeps the pages in assets/public/, an AAB in base/assets/public/
  const inside = execFileSync('unzip', ['-Z1', p], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').map((l) => l.match(/^(?:base\/)?assets\/public\/(.+)$/)).filter(Boolean).map((m) => m[1]);
  const theirs = inside.filter(isTheirs);
  if (!inside.includes('journey.html')) { console.error('❌ ' + p + ': no journey.html inside, so this is not the app or its pages are missing'); bad++; }
  else if (theirs.length) { console.error('❌ ' + p + ' still has ' + PHONE_OUT.join(' / ') + ':\n   ' + theirs.join('\n   ')); bad++; }
  else console.log('✅ ' + p + ': ' + inside.length + ' files, nothing of ' + PHONE_OUT.join(' or '));
}
process.exit(bad ? 1 : 0);
