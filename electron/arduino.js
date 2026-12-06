// Upload to a real Arduino: arduino-cli (bundled in resources/arduino) compiles the sketch and uploads it over USB.
const { app, ipcMain, shell } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

// boards we offer: Uno, Nano (new and old bootloader; most cheap clones need the old one), Mega
const BOARDS = {
  uno: 'arduino:avr:uno',
  nano: 'arduino:avr:nano:cpu=atmega328',
  nanoOld: 'arduino:avr:nano:cpu=atmega328old',
  mega: 'arduino:avr:mega:cpu=atmega2560',
  esp32: 'esp32:esp32:esp32',   // ESP32 DevKit (29 Nov 2026): its tools aren't bundled, they're downloaded the first time (see esp32Ready)
};
const ESP32_URL = 'https://espressif.github.io/arduino-esp32/package_esp32_index.json';

function base() {
  const packed = path.join(process.resourcesPath || '', 'arduino');
  return fs.existsSync(packed) ? packed : path.join(__dirname, '..', 'arduino');   // dev: npm start
}
function cliPath() {
  const plat = process.platform === 'win32' ? 'win-' + (process.arch === 'ia32' ? 'ia32' : 'x64') : process.platform === 'darwin' ? 'mac-' + process.arch : 'linux-x64';
  const f = path.join(base(), 'bin', plat, process.platform === 'win32' ? 'arduino-cli.exe' : 'arduino-cli');
  return fs.existsSync(f) ? f : null;
}
// arduino-cli config with absolute paths, written to the user's app data (the install folder may be read-only)
function configPath() {
  const dir = app.getPath('userData'), f = path.join(dir, 'arduino-cli.yaml');
  const b = base();
  const y = ['directories:', '  data: ' + JSON.stringify(path.join(b, 'data')), '  user: ' + JSON.stringify(path.join(b, 'user')),
    '  downloads: ' + JSON.stringify(path.join(dir, 'arduino-staging')), 'build_cache:', '  path: ' + JSON.stringify(path.join(dir, 'arduino-cache')),
    'metrics:', '  enabled: false', 'updater:', '  enable_notification: false', ''].join('\n');
  fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== y) fs.writeFileSync(f, y);
  return f;
}
// The ESP32 core (~300 MB of compiler and tools) is too big to ship with the app, so it's downloaded once, into the user's
// app data (the install folder may be read-only), with its own arduino-cli config. Uno / Nano / Mega keep the bundled AVR core.
function esp32ConfigPath() {
  const dir = app.getPath('userData'), f = path.join(dir, 'arduino-cli-esp32.yaml'), d = path.join(dir, 'arduino-esp32');
  const y = ['board_manager:', '  additional_urls:', '    - ' + ESP32_URL, 'directories:', '  data: ' + JSON.stringify(path.join(d, 'data')),
    '  user: ' + JSON.stringify(path.join(d, 'user')), '  downloads: ' + JSON.stringify(path.join(d, 'staging')), 'build_cache:',
    '  path: ' + JSON.stringify(path.join(dir, 'arduino-cache-esp32')), 'metrics:', '  enabled: false', 'updater:', '  enable_notification: false', ''].join('\n');
  fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== y) fs.writeFileSync(f, y);
  return f;
}
const cfgFor = (board) => (board === 'esp32' ? esp32ConfigPath() : configPath());
// ms: stop the tool if it hangs (a board that never answers, a stuck compiler…), so «upload» never stays busy for ever
function cli(args, onLine, ms, cfg) {
  return new Promise((resolve) => {
    const exe = cliPath();
    if (!exe) return resolve({ code: -1, out: 'arduino-cli missing' });
    const p = spawn(exe, [...args, '--config-file', cfg || configPath()], { windowsHide: true });
    let out = '', done = false;
    const end = (r) => { if (done) return; done = true; clearTimeout(t); resolve(r); };
    // Windows: kill the whole tree, or the serial-discovery / avrdude child keeps the port and every later try hangs until the app restarts
    const kill = () => { try { if (process.platform === 'win32') spawn('taskkill', ['/pid', String(p.pid), '/T', '/F'], { windowsHide: true }); else p.kill('SIGKILL'); } catch (_) {} };
    const t = ms ? setTimeout(() => { kill(); end({ code: -2, out: out + '\n[timeout]', timeout: true }); }, ms) : null;
    const feed = (d) => { const s = d.toString(); out += s; if (onLine) s.split(/\r?\n/).filter(Boolean).forEach(onLine); };
    p.stdout.on('data', feed); p.stderr.on('data', feed);
    p.on('error', (e) => end({ code: -1, out: String(e) }));
    p.on('close', (code) => end({ code, out }));
  });
}

async function ports() {
  // a Bluetooth COM port (a paired phone or HC-05) can keep «board list» waiting for ever: give up after 15 s (Youssef, 6 Dec 2026)
  const r = await cli(['board', 'list', '--discovery-timeout', '2s', '--format', 'json'], null, 15e3);
  if (r.timeout) return { ok: false, stuck: true, ports: [] };
  let list = [];
  try { const j = JSON.parse(r.out); list = Array.isArray(j) ? j : j.detected_ports || []; } catch (_) { return { ok: false, ports: [] }; }
  return {
    ok: true,
    ports: list.filter((x) => x.port && x.port.protocol === 'serial').map((x) => ({
      address: x.port.address,
      label: x.port.label || x.port.address,
      board: (x.matching_boards && x.matching_boards[0] && x.matching_boards[0].name) || '',
      usb: (x.port.properties && (x.port.properties.vid || '') + ':' + (x.port.properties.pid || '')) || '',
      kind: x.port.protocol_label || '',   // «Serial Port (USB)» for a cable
    })),
  };
}

// the most common problems, in words a kid (or a parent) understands
function explain(out, stage) {
  if (stage === 'compile') {
    const m = out.match(/sketch\.ino:(\d+):\d+: error: ([^\n]+)/);
    return { why: 'compile', line: m ? +m[1] : null, msg: m ? m[2] : (out.match(/error: ([^\n]+)/) || [, ''])[1] };
  }
  // Apple Silicon Mac without Rosetta: Arduino's compiler for Mac is an Intel program
  if (/bad cpu type|incompatible architecture/i.test(out)) return { why: 'rosetta' };
  if (/not in sync|stk500_recv|programmer is not responding|resp=0x/i.test(out)) return { why: 'sync' };
  // ESP32 that didn't go into download mode by itself: hold BOOT while it starts uploading
  if (/wrong boot mode|failed to connect to esp32|timed out waiting for packet header/i.test(out)) return { why: 'boot' };
  // the board was unplugged / wrong port (Linux: No such file; Windows: cannot find the file)
  if (/no such file or directory|cannot find the file|port not found|no such device/i.test(out)) return { why: 'noport' };
  if (/access is denied|permission denied|resource busy|could not open port/i.test(out)) return { why: 'busy' };
  return { why: 'other' };
}

// the ESP32 tools: installed already? if not, download them once (several minutes on a slow connection), with progress in the log
let esp32Installing = null;
async function esp32Ready(send) {
  const cfg = esp32ConfigPath();
  const has = async () => { const r = await cli(['core', 'list', '--format', 'json'], null, 60e3, cfg); return /"esp32:esp32"/.test(r.out); };
  if (await has()) return { ok: true };
  if (!esp32Installing) {
    esp32Installing = (async () => {
      send && send('⏳ أول مرة: بننزّل أدوات الـ ESP32 (حوالي 300 MB). ده بيحصل مرة واحدة بس.');
      const u = await cli(['core', 'update-index'], send, 10 * 60e3, cfg);
      if (u.code !== 0) return { ok: false, why: 'core', out: u.out.slice(-4000) };
      const i = await cli(['core', 'install', 'esp32:esp32'], send, 60 * 60e3, cfg);
      if (i.code !== 0 || !(await has())) return { ok: false, why: 'core', out: i.out.slice(-4000) };
      return { ok: true };
    })().finally(() => { esp32Installing = null; });
  }
  return esp32Installing;
}

let busy = false;
async function upload(e, { code, board, port }) {
  const send = (line) => { try { e.sender.send('robo:ard-log', line); } catch (_) {} };
  if (busy) return { ok: false, why: 'running' };
  if (!BOARDS[board]) return { ok: false, why: 'board' };
  if (!port || !/^[\w./\\-]+$/.test(port)) return { ok: false, why: 'noport' };
  if (typeof code !== 'string' || code.length > 200000) return { ok: false, why: 'code' };
  busy = true;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'robo-')), sk = path.join(dir, 'sketch'), cfg = cfgFor(board);
  try {
    if (board === 'esp32') { const r = await esp32Ready(send); if (!r.ok) return Object.assign({ stage: 'compile' }, r); }
    fs.mkdirSync(sk); fs.writeFileSync(path.join(sk, 'sketch.ino'), code);
    send('⚙️ compile');
    const c = await cli(['compile', '--fqbn', BOARDS[board], sk], send, (board === 'esp32' ? 10 : 6) * 60e3, cfg);   // the ESP32 compile is slower   // the first compile on an old PC can take a couple of minutes
    if (c.timeout) return { ok: false, stage: 'compile', why: 'timeout', out: c.out.slice(-4000) };
    if (c.code !== 0) return Object.assign({ ok: false, stage: 'compile', out: c.out.slice(-4000) }, /bad cpu type|incompatible architecture/i.test(c.out) ? { why: 'rosetta' } : explain(c.out, 'compile'));
    const size = (c.out.match(/Sketch uses (\d+) bytes \((\d+)%\)/) || []).slice(1).map(Number);
    send('⬆️ upload');
    // Mac/Linux: a port that isn't there (the board was unplugged) — say so now instead of waiting for the uploader
    if (process.platform !== 'win32' && /^\//.test(port) && !fs.existsSync(port)) return { ok: false, stage: 'upload', why: 'noport' };
    const u = await cli(['upload', '--fqbn', BOARDS[board], '-p', port, sk], send, 2 * 60e3, cfg);
    if (u.timeout) return { ok: false, stage: 'upload', why: 'timeout', out: u.out.slice(-4000) };
    if (u.code !== 0) return Object.assign({ ok: false, stage: 'upload', out: u.out.slice(-4000) }, explain(u.out, 'upload'));
    return { ok: true, bytes: size[0] || null, percent: size[1] || null };
  } finally {
    busy = false;
    fs.rm(dir, { recursive: true, force: true }, () => {});
  }
}

// Robo Maker's «🔬 real chip» mode (27 Nov 2026): compile only, and hand the .hex to the page, which runs it on a simulated
// ATmega328P (avr8js). Same compiler and libraries as the upload, so what runs on screen is what would run on the board.
let compiling = false;
async function compileHex(e, { code, board }) {
  if (compiling) return { ok: false, why: 'running' };
  if (typeof code !== 'string' || code.length > 200000) return { ok: false, why: 'code' };
  if (board === 'esp32') return { ok: false, why: 'board' };   // the «real chip» mode simulates AVR chips only
  const fqbn = BOARDS[board] || BOARDS.uno;
  compiling = true;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'robo-')), sk = path.join(dir, 'sketch'), out = path.join(dir, 'out');
  try {
    fs.mkdirSync(sk); fs.writeFileSync(path.join(sk, 'sketch.ino'), code);
    const c = await cli(['compile', '--fqbn', fqbn, '--output-dir', out, sk], null, 6 * 60e3);
    if (c.timeout) return { ok: false, why: 'timeout', out: c.out.slice(-4000) };
    if (c.code !== 0) return Object.assign({ ok: false, out: c.out.slice(-4000) }, /bad cpu type|incompatible architecture/i.test(c.out) ? { why: 'rosetta' } : explain(c.out, 'compile'));
    const hex = path.join(out, 'sketch.ino.hex');
    if (!fs.existsSync(hex)) return { ok: false, why: 'other', out: c.out.slice(-4000) };
    const size = (c.out.match(/Sketch uses (\d+) bytes \((\d+)%\)/) || []).slice(1).map(Number);
    return { ok: true, hex: fs.readFileSync(hex, 'utf8'), bytes: size[0] || null, percent: size[1] || null };
  } finally {
    compiling = false;
    fs.rm(dir, { recursive: true, force: true }, () => {});
  }
}

// CH340/CH341 USB driver (most cheap Uno/Nano clones). Installed = its .sys file is in the Windows driver folder.
function driverInfo() {
  // tests on Linux: ROBO_TEST_DRIVER=<file> pretends to be Windows without the driver (installed once <file>.done exists)
  const t = process.env.ROBO_TEST_DRIVER;
  if (t) return { needed: true, installed: fs.existsSync(t + '.done'), available: fs.existsSync(t), exe: t };
  if (process.platform !== 'win32') return { needed: false, installed: true, available: false };
  const sys = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'drivers');
  const installed = ['CH341S64.SYS', 'CH341SER.SYS'].some((f) => fs.existsSync(path.join(sys, f)));
  const exe = path.join(base(), 'drivers', 'CH341SER.EXE');
  return { needed: true, installed, available: fs.existsSync(exe), exe };
}
// opens WCH's installer (Windows asks for permission, then the kid/teacher presses INSTALL)
async function installDriver() {
  const d = driverInfo();
  if (!d.available) return { ok: false, why: 'missing' };
  const err = await shell.openPath(d.exe);
  return err ? { ok: false, why: 'open', err } : { ok: true };
}

function setup() {
  ipcMain.handle('robo:drv-info', () => { const d = driverInfo(); return { needed: d.needed, installed: d.installed, available: d.available }; });
  ipcMain.handle('robo:drv-install', () => installDriver());
  ipcMain.handle('robo:ard-ready', () => !!cliPath());
  ipcMain.handle('robo:ard-ports', () => ports());
  ipcMain.handle('robo:ard-upload', upload);
  ipcMain.handle('robo:ard-compile', compileHex);
}
module.exports = { setup, BOARDS };
