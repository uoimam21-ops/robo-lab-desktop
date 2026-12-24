// Smoke test of an INSTALLED «رحلة روبو» (Robo Journey) app (run in CI on Windows after the silent install).
// Usage: node tests/smoke.mjs "<path to Robo Journey.exe>" <label>
// Checks, with the internet blocked: the app opens on its home (two cards), the labs page, every lab opens, Python runs, Robo Block loads,
// the Arduino toolchain compiles (upload to a missing port must fail at the upload step), and the USB-driver check works.
import { _electron } from 'playwright';
import { existsSync, mkdirSync } from 'node:fs';

const [exe, label = 'app'] = process.argv.slice(2);
const PORT = process.platform === 'win32' ? 'COM99' : '/dev/cu.robo-missing';   // a port that isn't there
const shots = 'test-results/' + label; mkdirSync(shots, { recursive: true });
let last = 'start';
const fails = [], ok = (c, m) => { last = m; console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails.push(m); };
// a test that hangs must fail, not keep the CI machine busy for hours: stop after 20 minutes and say where it was
setTimeout(() => { console.log('  ✗ the test took more than 30 minutes; last step: ' + last); process.exit(1); }, 30 * 60e3).unref();
// one Arduino compile + upload attempt may take a few minutes the first time (Rosetta on Apple Silicon); the app itself stops
// a compile after 6 minutes and an upload after 2, so 7 minutes here means the app didn't answer at all
const within = (p, ms, what) => Promise.race([p, new Promise((r) => setTimeout(() => r({ stage: 'timeout', why: what + ' took more than ' + ms / 60e3 + ' min' }), ms))]);

// no internet: every http(s) request goes to a proxy that isn't there (works on Electron 22 and 44; route() crashes Electron 22)
const extra = (process.env.SMOKE_ARGS || '').split(' ').filter(Boolean);
const app = await _electron.launch({ executablePath: exe, args: ['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=<-loopback>', ...extra], timeout: 90000 });
// the app's own messages, so a crash says why
app.process().stderr.on('data', (d) => { const s = String(d); if (/error|crash|fatal|gpu/i.test(s)) process.stdout.write('  [app] ' + s.slice(0, 400)); });
app.on('close', () => console.log('  [app closed]'));
const w = await app.firstWindow();
// screenshots are only for people reading the test results: on the Windows CI machine the new home (an iframe under a bar) can make
// one hang, which must not fail the app's test
const snap = (n) => w.screenshot({ path: shots + '/' + n + '.png', timeout: 10000 }).catch(() => console.log('  (no ' + n + ' screenshot)'));
const errs = []; w.on('pageerror', (e) => errs.push(e.message));
await w.waitForLoadState('load'); await w.waitForTimeout(1500);

console.log('[' + label + '] ' + JSON.stringify(await w.evaluate(() => window.roboDesktop.info())));
ok(await w.evaluate(() => fetch('https://roboegypt.com/', { mode: 'no-cors' }).then(() => false, () => true)), 'internet is blocked for this test');
// the app opens on its home: two cards (Robo Journey, Robo Lab) under a bar that always stays on top (spec 16 Nov 2026)
ok(await w.evaluate(() => location.pathname === '/home' && !!document.querySelector('.card.journey') && !!document.querySelector('.card.lab') && !!document.getElementById('tabL')), 'the app opens on its home with the two cards');
// the first-time tours would cover the buttons this test presses
await w.evaluate(() => { for (const k of ['3d', 'junior', 'arduino', 'circuits', 'code', 'python', 'web', 'ai', 'apps', 'montage']) localStorage.setItem('robo-tour:lab-' + k, '1'); });
await snap('home');
await w.evaluate(() => document.querySelector('.card.lab').click());
await w.waitForTimeout(2500);
ok(await w.evaluate(() => { const f = document.getElementById('view'); return !!f && /\/lab\//.test(f.contentWindow.location.pathname) && f.contentDocument.querySelectorAll('.card').length === f.contentWindow.ROBO_LABS.length && f.contentWindow.ROBO_LABS.length >= 13 && !f.contentDocument.querySelector('.top').offsetParent; }), 'the Robo Lab card opens the labs page (every lab) under the bar, without a second header');
await snap('labs');
// the phone app leaves Robo Sim and Robo Frames out (scripts/mobile.mjs); the computer apps keep every lab (Youssef, 25 Dec 2026)
ok(await w.evaluate(async () => { const f = document.getElementById('view').contentWindow, has = (k) => f.ROBO_LABS.some((l) => l[0] === '/lab/' + k + '.html') && fetch('/lab/' + k + '.html').then((r) => r.ok, () => false); return (await has('sim')) && (await has('frames')); }), 'Robo Sim and Robo Frames are in the computer app');
// the lessons, offline (6 Dec 2026): the third card opens the reader under the bar, and a lesson draws with its code and lab buttons
if (existsSync('www/learn-data/index.json')) {
  await w.evaluate(() => window.__roboHome());
  await w.evaluate(() => document.querySelector('.card.learn').click());
  await w.waitForTimeout(1500);
  await w.evaluate(() => { document.getElementById('view').contentWindow.location.hash = '#/robotics/7/7-1'; });
  await w.waitForTimeout(1500);
  ok(await w.evaluate(() => { const d = document.getElementById('view').contentDocument; return !!d.querySelector('.les h1') && d.querySelectorAll('.code').length >= 2 && !!d.querySelector('a[href^="/lab/arduino.html#lesson="]'); }), 'the Lessons card opens the offline lessons, and a lesson shows its code and its Robo Maker button');
  await snap('lesson');
} else console.log('  (www/learn-data not synced yet: the next site update brings the lessons)');

const drv = await w.evaluate(() => window.roboDesktop.arduino.driver());
if (process.platform === 'win32') ok(drv.needed === true && drv.available === true, 'CH340 driver bundled (installed on this machine: ' + drv.installed + ')');
else ok(drv.needed === false, 'no driver needed on ' + process.platform);

for (const [path, name] of [['/lab/junior.html', 'Robo Junior'], ['/lab/ai.html', 'AI'], ['/lab/circuits.html', 'Robo Circuits'], ['/lab/arduino.html', 'Robo Maker'],
  ['/lab/3d.html', 'Robo CAD'], ['/lab/web.html', 'Robo Web'], ['/lab/code.html', 'Robo Code'], ['/lab/apps.html', 'Robo Apps'], ['/lab/montage.html', 'Robo Montage']]
  .filter(([path]) => existsSync('www' + path) || (console.log('  (' + path + ' not synced into www/ yet: the next site update brings it)'), false))) {
  // custom-protocol pages give Playwright no response object: check the page itself
  await w.goto('robo://lab' + path).catch(() => {}); await w.waitForTimeout(1500);
  const pg = await w.evaluate(() => ({ iso: crossOriginIsolated, title: document.title, main: !!document.querySelector('main, .jr, .ide, .ard, .circ, .d3') }));
  ok(pg.iso && pg.main && /Robo Egypt/.test(pg.title), name + ' opens (isolated) — ' + pg.title);
}
await w.goto('robo://lab/lab/roboblock?go=free'); await w.waitForTimeout(4000);
ok(await w.evaluate(() => typeof Blockly !== 'undefined' && !!document.querySelector('.blocklySvg')), 'Robo Block loads Blockly offline');
await snap('roboblock');

// the Journey opens on its start screen; without internet its accounts can't load, the page must still work
await w.goto('robo://lab/journey.html').catch(() => {}); await w.waitForTimeout(3000);
ok(await w.evaluate(() => !!document.getElementById('landing') && !location.pathname.startsWith('/lab/roboblock')), 'the Journey opens');
ok(await w.evaluate(() => { const b = document.getElementById('labBtn'); return !!b && !b.hidden && /روبو لاب/.test(b.textContent); }), 'the journey menu has «روبو لاب»');
await w.goto('robo://lab/journey.html?go=login').catch(() => {}); await w.waitForTimeout(1500);
ok(await w.evaluate(() => !!document.getElementById('aForm')), 'Journey sign-in: e-mail form');
// «الدخول بحساب Google» listens on the loopback address Supabase sends the browser back to (electron/google.js)
const g = await w.evaluate(async () => { const r = await window.roboDesktop.google.start(); await window.roboDesktop.google.cancel(); return r; });
ok(g.redirect === 'http://127.0.0.1:47613/auth', 'Google sign-in: loopback address ready (' + JSON.stringify(g) + ')');

await w.goto('robo://lab/lab/python.html'); await w.waitForTimeout(1500);
await w.click('#runBtn');
let py = false; for (let i = 0; i < 60 && !py; i++) { await w.waitForTimeout(1000); py = await w.evaluate(() => { const f = document.getElementById('inForm'); return !!f && !f.hidden; }); }
ok(py, 'Python runs offline (waits for input())');
await snap('python');

await w.goto('robo://lab/lab/arduino.html'); await w.waitForTimeout(2000);
ok(await w.isVisible('#upBtn'), 'Robo Maker shows «upload to Arduino»');
for (const board of ['uno', 'nanoOld', 'mega']) {
  const r = await within(w.evaluate(([board, PORT]) => { window.__ardLog = []; return window.roboDesktop.arduino.upload({ board, port: PORT,
    code: '#include <Servo.h>\nServo s;\nvoid setup(){pinMode(13,OUTPUT);s.attach(9);}\nvoid loop(){digitalWrite(13,HIGH);delay(300);digitalWrite(13,LOW);delay(300);}\n' }, (l) => window.__ardLog.push(l)); }, [board, PORT]), 7 * 60e3, board);
  if (!(r.stage === 'upload' && r.why === 'noport')) console.log('    last lines: ' + JSON.stringify(await w.evaluate(() => (window.__ardLog || []).slice(-6)).catch(() => [])));
  ok(r.stage === 'upload' && r.why === 'noport', board + ': compiles, upload to a missing port says «board not found» (' + r.stage + '/' + r.why + ')');
}
const bad = await within(w.evaluate((PORT) => window.roboDesktop.arduino.upload({ board: 'uno', port: PORT, code: 'void setup(){\n  pinMode(13,OUTPUT)\n}\nvoid loop(){}\n' }, () => {}), PORT), 5 * 60e3, 'compile error check');
ok(bad.why === 'compile' && bad.line === 3, 'a code mistake is reported with its line (' + bad.line + ')');
const ports = await w.evaluate(() => window.roboDesktop.arduino.ports());
ok(ports.ok, 'port scan works (' + ports.ports.length + ' ports)');

ok(errs.filter((e) => !/WebGL/.test(e)).length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await app.close().catch(() => {});
console.log('[' + label + '] ' + (fails.length ? fails.length + ' FAILED' : 'all passed'));
process.exit(fails.length ? 1 : 0);
