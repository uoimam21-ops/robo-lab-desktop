// «رحلة روبو» (Robo Journey) desktop: the Robo Egypt journey and all the labs in a window; the labs work without internet.
// Runs on Electron 44 (Windows 10/11) and Electron 22 (the last one for Windows 7), so it only uses APIs both have.
const { app, BrowserWindow, protocol, shell, Menu, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const arduino = require('./arduino');
const linux = require('./linux');
const updates = require('./updates');
const ota = require('./ota');
const serial = require('./serial');   // Robo Controller: the Arduino's COM port (serial.js)
const google = require('./google');   // «الدخول بحساب Google»: the computer's browser + a loopback address (google.js)   // live updates of the journey and the labs (scripts/ota.mjs)
// The app was called «Robo Lab» before (until v1.0.1). Its saved projects, progress and settings live in a folder named after the
// app, so keep that folder when the name changes: nothing a child saved is lost after the update.
app.setPath('userData', path.join(app.getPath('appData'), 'Robo Lab'));

const ROOT = path.join(__dirname, '..', 'www');
const LAUNCHER = path.join(__dirname, '..', 'launcher');
const SCHEME = 'robo', HOST = 'lab', ORIGIN = SCHEME + '://' + HOST;
const SITE = 'https://roboegypt.com';
ota.init(ROOT);

/* Graphics (GPU): old PCs / old drivers can crash Chromium's GPU process, and then the app closes itself.
   - Electron 22 (the Windows 7 build): GPU off by default; «تسريع الرسوميات» in the menu turns it on for PCs that can.
   - Newer builds: GPU on; if it crashes twice, the app restarts once without it and remembers that.
   Saved in <userData>/settings.json. */
const SETTINGS = path.join(app.getPath('userData'), 'settings.json');
const legacy = process.versions.electron.startsWith('22.');
let settings = {};
try { settings = JSON.parse(fs.readFileSync(SETTINGS, 'utf8')); } catch (_) {}
const saveSettings = () => { try { fs.mkdirSync(path.dirname(SETTINGS), { recursive: true }); fs.writeFileSync(SETTINGS, JSON.stringify(settings)); } catch (_) {} };
const gpuOn = settings.gpu != null ? !!settings.gpu : !legacy;
if (!gpuOn) app.disableHardwareAcceleration();
// Electron 22 (the Windows 7 build) is older than Windows 10/11: its GPU process's sandbox can crash there
// ("GPU process isn't usable. Goodbye.") even without hardware acceleration, so run that part without the sandbox
if (legacy && process.platform === 'win32' && /^(10|11)\./.test(require('os').release())) {
  app.commandLine.appendSwitch('disable-gpu-sandbox');
}
let gpuCrashes = 0;
app.on('child-process-gone', (_e, d) => {
  if (d.type !== 'GPU' || !gpuOn || d.reason === 'clean-exit') return;
  if (++gpuCrashes < 2) return;
  settings.gpu = false; saveSettings();
  app.relaunch(); app.exit(0);
});

protocol.registerSchemesAsPrivileged([{
  scheme: SCHEME,
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },
}]);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.wasm': 'application/wasm', '.zip': 'application/zip',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.txt': 'text/plain; charset=utf-8', '.map': 'application/json',
};

// URL path → file on disk (or null). Pretty paths from the site keep working: /lab/roboblock, /journey, /lab/ …
function fileFor(pathname) {
  let p = decodeURIComponent(pathname);
  if (p === '/' || p === '/home' || p === '/index.html') return path.join(LAUNCHER, 'home.html');   // the app's home: two cards + a bar that stays
  if (p === '/lab' || p === '/lab/' || p === '/lab/index.html') return path.join(LAUNCHER, 'index.html');
  if (p.startsWith('/launcher/')) return safe(LAUNCHER, p.slice('/launcher'.length));
  if (p === '/journey' || p === '/journey.html') p = '/journey.html';
  if (p === '/lab/roboblock') p = '/lab/roboblock.html';
  if (p === '/lab/painter') p = '/lab/painter.html';
  if (p.startsWith('/vendor/fonts/css2')) p = '/vendor/fonts/fonts.css';
  const o = ota.fileFor(p); if (o) return o;   // a newer copy downloaded by the live update
  let f = safe(ROOT, p);
  if (f && !path.extname(f) && fs.existsSync(f + '.html')) f += '.html';
  return f && fs.existsSync(f) && fs.statSync(f).isFile() ? f : null;
}
function safe(base, rel) {
  const f = path.normalize(path.join(base, rel));
  return f.startsWith(base + path.sep) || f === base ? f : null;
}
// the lab pages are cross-origin isolated (Python's Stop button and input() need SharedArrayBuffer);
// Robo Block is not, so its YouTube videos keep working
function headersFor(pathname, mime) {
  const h = { 'Content-Type': mime, 'Cross-Origin-Resource-Policy': 'same-origin', 'Cache-Control': 'no-cache' };
  // pages and their workers both need the headers (a worker without them is blocked inside an isolated page)
  // the home (two cards + bar) is not isolated either: an isolated page can't hold the journey in its frame (16 Nov 2026)
  if (!/^\/(lab\/roboblock|lab\/painter|journey|launcher\/|home$|index\.html$|$)/.test(pathname)) {
    h['Cross-Origin-Opener-Policy'] = 'same-origin';
    h['Cross-Origin-Embedder-Policy'] = 'credentialless';   // same as the website's coi-sw.js
  }
  return h;
}
// Files are read without stopping the app (Youssef, 7 Dec 2026: «ليه تطبيق الكمبيوتر اواقات كتير بيعلق»). Before, every file was
// read with readFileSync on the app's main thread: Python (Pyodide, numpy, scipy: tens of MB), Blockly or a big lab page froze the
// whole window (typing, clicks, even moving it) until the read ended, on a slow hard disk for seconds.
async function serve(url) {
  const u = new URL(url), f = fileFor(u.pathname);
  if (!f) return { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' }, data: Buffer.from('هذه الصفحة غير موجودة في التطبيق') };
  const mime = MIME[path.extname(f).toLowerCase()] || 'application/octet-stream';
  try { return { status: 200, headers: headersFor(u.pathname, mime), data: await fs.promises.readFile(f) }; }
  catch (_) { return { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' }, data: Buffer.from('تعذّرت قراءة الملف') }; }
}

function registerProtocol() {
  if (protocol.handle) {                    // Electron 25+
    protocol.handle(SCHEME, async (req) => {
      // a big file (Python, its libraries, Blockly) streams in pieces, so even its copy into the page doesn't hold the app
      const u = new URL(req.url), f = fileFor(u.pathname);
      if (f) { try { const st = await fs.promises.stat(f); if (st.size > 1 << 20) {
        const mime = MIME[path.extname(f).toLowerCase()] || 'application/octet-stream';
        return new Response(require('stream').Readable.toWeb(fs.createReadStream(f, { highWaterMark: 1 << 20 })), { status: 200, headers: Object.assign(headersFor(u.pathname, mime), { 'Content-Length': String(st.size) }) });
      } } catch (_) { /* read it whole below */ } }
      const r = await serve(req.url);
      return new Response(r.data, { status: r.status, headers: r.headers });
    });
  } else {                                   // Electron 22 (Windows 7)
    protocol.registerBufferProtocol(SCHEME, (req, cb) => {
      serve(req.url).then((r) => cb({ statusCode: r.status, headers: r.headers, mimeType: r.headers['Content-Type'].split(';')[0], charset: 'utf-8', data: r.data }));
    });
  }
}

/* When a page stops answering (a lab stuck in a loop, a slow PC): after 6 s a message offers to wait or reload the page, instead of
   a frozen window the child can only kill. A page that crashed (a white screen) reloads by itself, once a minute at most.
   Each time is written to <userData>/logs/problems.log («سجل المشاكل» in the menu) so we can see which page and when. */
const LOG = path.join(app.getPath('userData'), 'logs', 'problems.log');
function logProblem(kind, extra) {
  const line = new Date().toISOString() + ' ' + kind + ' v' + app.getVersion() + ' ' + (extra || '') + '\n';
  fs.promises.mkdir(path.dirname(LOG), { recursive: true }).then(() => fs.promises.appendFile(LOG, line)).catch(() => {});
}
function pageOf(w) { try { const fr = w.webContents.mainFrame.frames.find((x) => x.parent && !x.parent.parent); return (fr && fr.url && fr.url !== 'about:blank' && fr.url) || w.webContents.getURL(); } catch (_) { return ''; } }
function watch(w) {
  let timer = null, asking = false, lastCrash = 0, manual = false;
  w.on('unresponsive', () => {
    logProblem('unresponsive', pageOf(w));
    clearTimeout(timer);
    timer = setTimeout(async () => {
      if (asking || w.isDestroyed()) return; asking = true;
      const { response } = await dialog.showMessageBox(w, { type: 'warning', buttons: ['استنى شوية', 'أعد تحميل الصفحة'], defaultId: 0, cancelId: 0,
        title: 'رحلة روبو', message: 'الصفحة مش بتستجيب دلوقتي', detail: 'ممكن تكون بتشتغل على حاجة تقيلة. استنى شوية، أو أعد تحميلها (شغلك المحفوظ مش هيضيع).' });
      asking = false;
      if (response === 1 && !w.isDestroyed()) { logProblem('reload-after-hang', pageOf(w)); manual = true; w.webContents.forcefullyCrashRenderer(); }   // the gone handler below reloads it
    }, 6000);
  });
  w.on('responsive', () => { clearTimeout(timer); });
  w.webContents.on('render-process-gone', (_e, d) => {
    logProblem('gone:' + d.reason, pageOf(w));
    if (d.reason === 'clean-exit' || w.isDestroyed() || (!manual && Date.now() - lastCrash < 60000)) return;
    manual = false;
    lastCrash = Date.now(); setTimeout(() => { if (!w.isDestroyed()) w.webContents.reload(); }, 500);
  });
}

// links: inside the app when we have the page, the website for everything else (plans, articles, WhatsApp …)
function route(contents) {
  const outside = (url) => {
    if (!/^(https?:|mailto:|tel:)/.test(url) && !url.startsWith(ORIGIN)) return false;
    if (url.startsWith(ORIGIN)) {
      const u = new URL(url);
      if (fileFor(u.pathname)) return false;
      url = SITE + u.pathname + u.search + u.hash;     // a website page the app doesn't have
    }
    shell.openExternal(url);
    return true;
  };
  contents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(ORIGIN) && fileFor(new URL(url).pathname)) return { action: 'allow' };
    outside(url);
    return { action: 'deny' };
  });
  contents.on('will-navigate', (e, url) => { if (outside(url)) e.preventDefault(); });
  // the journey and the labs live in the home page's frame: a website page opened there (the journey's «الرئيسية», or a sign-in
  // link) loaded roboegypt.com inside the app, and Google refuses to sign in inside an app (403, Youssef 17 Nov 2026). So that
  // frame never leaves the app: anything else opens in the browser. Only that frame: videos deeper inside a lab stay as they are.
  // (will-frame-navigate is Electron 25+; the Windows 7 build relies on the journey's own fix.)
  contents.on('will-frame-navigate', (e) => {
    const f = e.frame;
    if (e.isMainFrame || !f || !f.parent || f.parent.parent) return;
    if (/^(https?:|mailto:|tel:)/.test(e.url) && !e.url.startsWith(ORIGIN)) { e.preventDefault(); shell.openExternal(e.url); }
  });
}

let win = null;
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 900, minHeight: 600,
    title: 'رحلة روبو | Robo Journey',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    backgroundColor: '#F6F8FE',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, nodeIntegrationInSubFrames: true },   // the preload also runs in the frame under the home bar (Arduino upload)
  });
  route(win.webContents); watch(win);
  win.webContents.on('did-create-window', (w) => { route(w.webContents); watch(w); });
  win.loadURL(ORIGIN + '/home');   // the app opens on its home: Robo Journey and Robo Lab (16 Nov 2026), with a bar that stays on top
}

// F11 full screen, Ctrl+R reload, Ctrl +/- zoom: handy on the academy's lab PCs
function menu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'رحلة روبو', submenu: [
      { label: 'الرحلة', accelerator: 'Alt+Home', click: () => win && win.loadURL(ORIGIN + '/home#journey') },
      { label: 'روبو لاب: كل المختبرات', accelerator: 'Alt+L', click: () => win && win.loadURL(ORIGIN + '/home#lab') },
      { role: 'reload', label: 'إعادة تحميل' }, { role: 'togglefullscreen', label: 'ملء الشاشة' },
      { label: 'تسريع الرسوميات (كارت الشاشة)', type: 'checkbox', checked: gpuOn, click: (it) => { settings.gpu = it.checked; saveSettings(); app.relaunch(); app.exit(0); } },
      { role: 'zoomIn', label: 'تكبير' }, { role: 'zoomOut', label: 'تصغير' }, { role: 'resetZoom', label: 'الحجم العادي' },
      { type: 'separator' }, { label: 'سجل المشاكل', click: () => { fs.promises.mkdir(path.dirname(LOG), { recursive: true }).then(() => fs.promises.appendFile(LOG, '')).then(() => shell.openPath(LOG)).catch(() => {}); } },
      { role: 'toggleDevTools', label: 'أدوات المطوّر' }, { role: 'quit', label: 'خروج' },
    ] },
    // macOS: copy / paste / undo in text fields only work when the app has an Edit menu
    ...(process.platform === 'darwin' ? [{ role: 'editMenu', label: 'تعديل' }] : []),
  ]));
}

ipcMain.handle('robo:info', () => ({ version: app.getVersion(), electron: process.versions.electron, platform: process.platform }));

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => { registerProtocol(); require('./screen').setup(); arduino.setup(); linux.setup(); serial.setup(); google.setup(() => win); menu(); createWindow(); updates.checkForUpdates(win); setTimeout(ota.check, 15000); setInterval(ota.check, 6 * 3600 * 1000); });
  app.on('window-all-closed', () => app.quit());
}
