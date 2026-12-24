// Smoke test of the Android app on an emulator (CI). The debug build lets Playwright reach the app's WebView.
// Usage: node tests/android.mjs   (with the app installed and adb on PATH)
import { _android } from 'playwright';
import { mkdirSync } from 'node:fs';

const shots = 'test-results/android'; mkdirSync(shots, { recursive: true });
const fails = [], ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails.push(m); };
const PKG = 'com.roboegypt.lab', HOME = 'https://localhost';

const [dev] = await _android.devices();
if (!dev) { console.error('no Android device'); process.exit(1); }
console.log('[android] ' + dev.model() + ' · ' + dev.serial());
await dev.shell('am force-stop ' + PKG);
await dev.shell('am start -W -n ' + PKG + '/.MainActivity');
let p; const errs = [];
// the WebView's page can be replaced (a lab page may crash it on a small emulator): reconnect when that happens
const attach = async () => {
  const wv = await dev.webView({ pkg: PKG }, { timeout: 90000 });
  p = await wv.page(); p.on('pageerror', (e) => errs.push(e.message));
};
await attach();
const go = async (path, wait = 2500) => {
  for (let t = 0; t < 2; t++) {
    try { await p.goto(HOME + path).catch(() => {}); await p.waitForTimeout(wait); return; }
    catch (e) {
      console.log('  ! page closed while opening ' + path + ' — ' + e.message.split('\n')[0]);
      const pid = (await dev.shell('pidof ' + PKG)).toString().trim();
      console.log('  ! app ' + (pid ? 'still running (pid ' + pid + ')' : 'is NOT running (crashed)'));
      if (!pid) await dev.shell('am start -W -n ' + PKG + '/.MainActivity');
      await attach();
    }
  }
};
const shot = (n) => dev.screenshot({ path: shots + '/' + n + '.png' }).catch(() => {});

await p.waitForLoadState('load'); await p.waitForTimeout(2000);
ok(await p.evaluate(() => !!document.querySelector('.card.journey') && !!document.querySelector('.card.lab') && !!document.getElementById('tabL')), 'the app opens on its home with the two cards');
// the cards open the journey and the labs inside the home's frame (Youssef's phone: the journey was blocked there)
await p.evaluate(() => document.querySelector('.card.journey').click()); await p.waitForTimeout(6000);
ok(await p.evaluate(() => { try { const f = document.getElementById('view'); return /\/journey\.html$/.test(f.contentWindow.location.pathname) && !!f.contentDocument.getElementById('landing'); } catch (e) { return false; } }), 'the Robo Journey card opens the journey under the bar');
await shot('home-journey');
await p.evaluate(() => { const f = document.getElementById('view'); f.contentWindow.location.href = '/'; }); await p.waitForTimeout(3000);
ok(await p.evaluate(() => !document.getElementById('homeView').hidden && document.getElementById('view').hidden), 'the journey\'s «home» link shows the app home, not a second bar inside it');
// the first-time tours would cover the buttons this test presses
await p.evaluate(() => { for (const k of ['3d', 'junior', 'arduino', 'circuits', 'code', 'python', 'web', 'ai']) localStorage.setItem('robo-tour:lab-' + k, '1'); });
await shot('home');
await go('/lab/index.html');
// as many cards as launcher/labs.js lists (13 with Robo Controller, 6 Dec 2026), so a new lab doesn't break the test
ok((await p.$$('.card')).length === await p.evaluate(() => window.ROBO_LABS.length) && (await p.$$('.card')).length >= 13, 'the labs page («روبو لاب») shows every lab (Robo Montage, Robo Apps and Robo Controller too)');
await shot('labs');
// Robo Sim and Robo Frames are for the computer app only (Youssef, 25 Dec 2026): no card and no page on the phone
ok(await p.evaluate(async () => {
  const cards = window.ROBO_LABS.map((l) => l[0]).join(' ');
  const has = async (u) => { try { const r = await fetch(u); return r.ok && /simBody|Robo Frames|روبو فريمز/.test(await r.text()); } catch (_) { return false; } };
  return !/lab\/(sim|frames)/.test(cards) && !(await has('/lab/sim.html')) && !(await has('/lab/frames.html'));
}), 'Robo Sim and Robo Frames are not in the phone app');

const info = await p.evaluate(() => ({ ua: navigator.userAgent.replace(/.*(Chrome\/[\d.]+).*/, '$1'), w: innerWidth, h: innerHeight }));
console.log('  webview ' + info.ua + ', ' + info.w + '×' + info.h);

for (const [path, name] of [['/lab/junior.html', 'Robo Junior'], ['/lab/ai.html', 'AI'], ['/lab/circuits.html', 'Robo Circuits'], ['/lab/arduino.html', 'Robo Maker'],
  ['/lab/3d.html', 'Robo CAD'], ['/lab/web.html', 'Robo Web'], ['/lab/code.html', 'Robo Code'], ['/lab/python.html', 'Robo Python']]) {
  await go(path);
  const pg = await p.evaluate(() => ({ iso: self.crossOriginIsolated, title: document.title, main: !!document.querySelector('main, .jr, .ide, .ard, .circ, .d3') }));
  ok(pg.main && /Robo Egypt/.test(pg.title), name + ' opens — ' + pg.title + (pg.iso ? ' (isolated)' : ''));
}
await shot('python');

// Python runs offline; input() needs cross-origin isolation, which only some Android WebViews give
await go('/lab/python.html');
const iso = await p.evaluate(() => self.crossOriginIsolated);
console.log('  cross-origin isolated: ' + iso);
await p.waitForFunction(() => { const b = document.getElementById('runBtn'); return b && !b.disabled; }, null, { timeout: 150000 }).catch(() => {}); await p.evaluate(() => document.getElementById('runBtn').click()).catch(() => {});
let ran = false;
try {
  for (let i = 0; i < 180 && !ran; i++) {
    await p.waitForTimeout(1000);
    ran = await p.evaluate(() => { const f = document.getElementById('inForm'); const out = document.querySelector('#out, .out, .console'); return (!!f && !f.hidden) || (!!out && out.textContent.trim().length > 0); });
  }
} catch (e) {
  console.log('  ! the app closed while Python was loading — ' + e.message.split('\n')[0]);
  await dev.shell('am start -W -n ' + PKG + '/.MainActivity'); await attach();
}
if (!ran) {   // the emulator is sometimes very slow the first time: open the page again once
  console.log('  ! Python didn\'t answer, trying the page once more');
  await go('/lab/python.html', 4000); await p.waitForFunction(() => { const b = document.getElementById('runBtn'); return b && !b.disabled; }, null, { timeout: 150000 }).catch(() => {}); await p.evaluate(() => document.getElementById('runBtn').click()).catch(() => {});
  for (let i = 0; i < 120 && !ran; i++) { await p.waitForTimeout(1000); ran = await p.evaluate(() => { const f = document.getElementById('inForm'); const out = document.querySelector('#out, .out, .console'); return (!!f && !f.hidden) || (!!out && out.textContent.trim().length > 0); }).catch(() => false); }
}
// Python ran but stopped at input() because this WebView isn't cross-origin isolated (coi-sw.js): Python works, input() doesn't
const noInput = !ran && await p.evaluate(() => { const b = document.getElementById('errBox'); return !!b && !b.hidden && /input\(\)/.test(b.textContent); }).catch(() => false);
if (noInput) { ran = true; console.log('  ⚠ Python runs, but input() needs cross-origin isolation and this WebView has none'); }
ok(ran, 'Python runs offline' + (iso ? ' (waits for input())' : ' (input() limited without isolation)'));
// input() answers on Android too (16 Nov 2026: the app holds the worker's request until the page gives the answer, RoboInput.java)
const asked = await p.evaluate(() => { const f = document.getElementById('inForm'); return !!f && !f.hidden; }).catch(() => false);
if (asked) {
  await p.evaluate(() => { document.getElementById('inField').value = 'Robo'; document.getElementById('inForm').requestSubmit(); });
  let said = false; for (let i = 0; i < 30 && !said; i++) { await p.waitForTimeout(1000); said = await p.evaluate(() => /Hello\s+Robo/.test((document.querySelector('#out, .out, .console') || {}).textContent || '')).catch(() => false); }
  ok(said, 'input() works: the answer reaches Python («Hello Robo»)');
} else console.log('  ⚠ the example did not ask (input() not reached), so the answer was not tested');
await shot('python-run');

await go('/lab/roboblock.html?go=free', 5000);
ok(await p.evaluate(() => typeof Blockly !== 'undefined' && !!document.querySelector('.blocklySvg')), 'Robo Block loads Blockly offline');
await shot('roboblock');

await go('/journey.html', 3000);
ok(await p.evaluate(() => { const b = document.getElementById('labBtn'); return !!b && !b.hidden; }), 'the journey menu has «روبو لاب»');
await go('/journey.html?go=login', 3000);
// since 18 Nov 2026 the Android app signs in with Google natively (Capacitor SocialLogin), so the Google button stays
ok(await p.evaluate(() => !!document.getElementById('aForm') && !!document.getElementById('gBtn')), 'Journey sign-in: e-mail form and the native Google button');
await shot('journey');

await go('/lab/arduino.html');
ok(await p.evaluate(() => { const b = document.getElementById('upBtn'); return !b || b.hidden || !b.offsetParent; }), 'Robo Maker: no «upload to Arduino» on Android');

ok(errs.filter((e) => !/WebGL/.test(e)).length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
// saving a file a page made (RoboSave, 20 Nov 2026): a video goes to the gallery, a text file to Downloads, both in «Robo Egypt»
try {
  await go('/lab/python.html', 3000);
  await p.evaluate(() => {
    const save = (bytes, type, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(a.href); };
    const v = new Uint8Array(2500000); v.set([0, 0, 0, 24, 102, 116, 121, 112]); save(v, 'video/mp4', 'robo-test-video.mp4');
    setTimeout(() => save('print("hi")', 'text/x-python', 'robo-test.py'), 300);
  });
  // the message shows for 4 s: catch it while it is there
  const toasts = await p.waitForFunction(() => [...document.querySelectorAll('.robo-save-toast')].map((d) => d.textContent).filter((t) => t.includes('المعرض')).join(' ') || null, null, { timeout: 8000 })
    .then(async (h) => [await h.jsonValue()]).catch(() => []);
  await p.waitForTimeout(2000);
  const movies = (await dev.shell('ls "/sdcard/Movies/Robo Egypt/"')).toString(), dl = (await dev.shell('ls "/sdcard/Download/Robo Egypt/"')).toString();
  const size = (await dev.shell('stat -c %s "/sdcard/Movies/Robo Egypt/robo-test-video.mp4"')).toString().trim();
  console.log('  · toasts: ' + JSON.stringify(toasts) + ' · Movies: ' + movies.trim() + ' · Download: ' + dl.trim() + ' · size ' + size);
  ok(movies.includes('robo-test-video.mp4') && size === '2500000', 'a video saved from a page lands in the gallery (Movies/Robo Egypt), whole');
  ok(dl.includes('robo-test.py'), 'another file lands in Downloads/Robo Egypt');
  ok(toasts.some((t) => t.includes('المعرض')), 'the child sees «اتحفظ في المعرض»');
  await p.screenshot({ path: shots + '/save.png' }).catch(() => {});
} catch (e) { ok(false, 'saving files: ' + e.message.split('\n')[0]); }

await dev.close();
console.log('[android] ' + (fails.length ? fails.length + ' FAILED' : 'all passed'));
process.exit(fails.length ? 1 : 0);
