// «🖥 شغّل على الجهاز»: the lessons' operating-system examples (fork/exec, pthreads, threading, mmap) need a real Linux.
// Youssef, 28 Nov 2026: run them in the desktop app through WSL2. The app keeps its own small distro «RoboLinux»
// (Ubuntu 24.04 + gcc + python3), separate from any Ubuntu the user already has; ROS 2 (phase 5) can reuse it.
// On macOS/Linux the same examples run natively (bash + gcc + python3 already there).
const { ipcMain, app } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');

const DISTRO = 'RoboLinux';
const ROOTFS = 'https://cloud-images.ubuntu.com/wsl/releases/24.04/current/ubuntu-noble-wsl-amd64-wsl.rootfs.tar.gz';
const SUMS = 'https://cloud-images.ubuntu.com/wsl/releases/24.04/current/SHA256SUMS';
const WIN = process.platform === 'win32';

// run a command, collect output (wsl.exe prints UTF-16LE for its own messages, like `wsl -l`)
function sh(cmd, args, { input, timeout = 60000, utf16 = false } = {}) {
  return new Promise((resolve) => {
    let out = Buffer.alloc(0), err = Buffer.alloc(0), done = false;
    let p; try { p = spawn(cmd, args, { windowsHide: true }); } catch (e) { return resolve({ code: -1, out: '', err: String(e) }); }
    const t = setTimeout(() => { if (!done) { try { p.kill(); } catch (_) {} } }, timeout);
    p.stdout.on('data', (d) => { out = Buffer.concat([out, d]); });
    p.stderr.on('data', (d) => { err = Buffer.concat([err, d]); });
    p.on('error', (e) => { done = true; clearTimeout(t); resolve({ code: -1, out: '', err: String(e) }); });
    p.on('close', (code) => { done = true; clearTimeout(t); const dec = (b) => (utf16 ? b.toString('utf16le') : b.toString('utf8')).replace(/\0/g, ''); resolve({ code, out: dec(out), err: dec(err) }); });
    if (input != null) p.stdin.end(input); else p.stdin.end();
  });
}

// { platform, wsl, distro, tools }: what's missing before «▶ شغّل على الجهاز» works
async function status() {
  if (!WIN) {
    const r = await sh('sh', ['-c', 'command -v gcc && command -v python3']);
    return { platform: process.platform, wsl: true, distro: true, tools: r.code === 0 };
  }
  const st = await sh('wsl.exe', ['--status'], { utf16: true, timeout: 20000 });
  if (st.code !== 0) return { platform: 'win32', wsl: false, distro: false, tools: false };
  const ls = await sh('wsl.exe', ['-l', '-q'], { utf16: true, timeout: 20000 });
  const distro = ls.out.split(/\r?\n/).map((s) => s.trim()).includes(DISTRO);
  if (!distro) return { platform: 'win32', wsl: true, distro: false, tools: false };
  const t = await sh('wsl.exe', ['-d', DISTRO, '--', 'sh', '-c', 'command -v gcc && command -v python3'], { timeout: 60000 });
  return { platform: 'win32', wsl: true, distro: true, tools: t.code === 0 };
}

function download(url, file, onLog) {
  return new Promise((resolve, reject) => {
    const get = (u, hops) => https.get(u, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && hops < 5) { res.resume(); return get(new URL(res.headers.location, u).href, hops + 1); }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      const total = +res.headers['content-length'] || 0; let got = 0, last = 0;
      const f = fs.createWriteStream(file); const h = crypto.createHash('sha256');
      res.on('data', (d) => { got += d.length; h.update(d); const pct = total ? Math.floor((got * 100) / total) : 0; if (pct >= last + 5) { last = pct; onLog('⬇ ' + pct + '%'); } });
      res.pipe(f); f.on('finish', () => f.close(() => resolve(h.digest('hex')))); f.on('error', reject);
    }).on('error', reject);
    get(url, 0);
  });
}
function text(url) { return new Promise((resolve, reject) => https.get(url, (r) => { let s = ''; r.on('data', (d) => { s += d; }); r.on('end', () => resolve(s)); }).on('error', reject)); }

// one-time setup on Windows. Steps report through onLog. Returns { ok } or { ok: false, why, msg }.
async function setup(onLog) {
  if (!WIN) { const s = await status(); return s.tools ? { ok: true } : { ok: false, why: 'tools', msg: 'ثبّت gcc و python3 من مدير الحزم بتاع جهازك' }; }
  let s = await status();
  if (!s.wsl) {
    // WSL itself: needs administrator + a restart (Windows shows the permission box)
    onLog('1/3 تثبيت WSL (Windows هيطلب إذن المسؤول)…');
    const r = await sh('powershell.exe', ['-NoProfile', '-Command', "Start-Process wsl.exe -ArgumentList '--install','--no-distribution' -Verb RunAs -Wait"], { timeout: 30 * 60000 });
    if (r.code !== 0) return { ok: false, why: 'wsl', msg: 'WSL ماتثبتش. جرّب تاني، أو شغّل «wsl --install» من PowerShell كمسؤول.' };
    return { ok: false, why: 'reboot', msg: 'WSL اتثبت. اعمل Restart للجهاز، وبعدين دوس «جهّز بيئة Linux» تاني.' };
  }
  if (!s.distro) {
    const dir = path.join(app.getPath('userData'), 'wsl'); fs.mkdirSync(dir, { recursive: true });
    const tar = path.join(dir, 'ubuntu-24.04.tar.gz');
    onLog('2/3 تحميل Ubuntu 24.04 (حوالي 340 ميجا، مرة واحدة بس)…');
    const sums = await text(SUMS); const want = (sums.split('\n').find((l) => l.includes(path.basename(ROOTFS))) || '').split(/\s+/)[0];
    const got = await download(ROOTFS, tar, onLog);
    if (!want || got !== want) { try { fs.unlinkSync(tar); } catch (_) {} return { ok: false, why: 'sha', msg: 'الملف اللي اتحمّل مش سليم. جرّب تاني.' }; }
    onLog('تجهيز RoboLinux…');
    const imp = await sh('wsl.exe', ['--import', DISTRO, path.join(dir, DISTRO), tar, '--version', '2'], { utf16: true, timeout: 20 * 60000 });
    try { fs.unlinkSync(tar); } catch (_) {}
    if (imp.code !== 0) return { ok: false, why: 'import', msg: (imp.out + imp.err).trim() || 'wsl --import failed' };
  }
  onLog('3/3 تثبيت gcc و python3…');
  const apt = await sh('wsl.exe', ['-d', DISTRO, '-u', 'root', '--', 'sh', '-c', 'export DEBIAN_FRONTEND=noninteractive; apt-get update -q && apt-get install -y -q gcc libc6-dev python3 python3-scapy git python3-pytest python3-hypothesis python3-coverage python3-pip python3-argon2 python3-bcrypt'], { timeout: 30 * 60000 });
  if (apt.code !== 0) return { ok: false, why: 'apt', msg: (apt.err || apt.out).trim().split('\n').slice(-3).join('\n') };
  s = await status();
  return s.tools ? { ok: true } : { ok: false, why: 'tools', msg: 'gcc أو python3 مش موجودين بعد التثبيت' };
}

// run the lesson's C, Python or Java in a fresh temp folder; output streams through onOut(text, isErr)
// Java: the file is named after its public class (javac needs that), and we run the class that has main()
// (the book often puts main in the last class). The JDK is installed the first time Java is used (~200 MB).
function javaNames(code) {
  const pub = /public\s+(?:final\s+|abstract\s+)*(?:class|record|interface|enum)\s+(\w+)/.exec(code);
  let main = null; const re = /(?:class|record|enum)\s+(\w+)[^{]*\{/g; let m;
  const at = code.search(/static\s+void\s+main\s*\(/);
  while ((m = re.exec(code)) && at >= 0) { if (m.index < at) main = m[1]; }
  return { file: (pub ? pub[1] : main || 'Main') + '.java', main: main || (pub && pub[1]) || 'Main' };
}
// Python libraries the lessons import that RoboLinux doesn't ship: installed with pip the first time a program imports
// them, before the run starts (so the 30-second run limit doesn't count the download). Part 13: z3; Part 18: numpy,
// scikit-learn, PyTorch (the CPU build, ~200 MB).
const PY_LIBS = [
  { mod: 'z3', pip: 'z3-solver', label: 'Z3' },
  { mod: 'numpy', pip: 'numpy', label: 'NumPy' },
  { mod: 'sklearn', pip: 'scikit-learn', label: 'scikit-learn' },
  { mod: 'torch', pip: 'torch --index-url https://download.pytorch.org/whl/cpu', label: 'PyTorch (حوالي 200 ميجا)' },
];
async function pyNeeds(code, onOut) {
  const want = PY_LIBS.filter((l) => new RegExp('^\\s*(?:from|import)\\s+(?:[\\w.]+(?:\\s+as\\s+\\w+)?\\s*,\\s*)*' + l.mod + '\\b', 'm').test(String(code)));
  for (const l of want) {
    const cmd = 'python3 -c "import ' + l.mod + '" 2>/dev/null || pip3 install -q --user --break-system-packages ' + l.pip;
    const has = await (WIN ? sh('wsl.exe', ['-d', DISTRO, '--', 'python3', '-c', 'import ' + l.mod]) : sh('python3', ['-c', 'import ' + l.mod]));
    if (has.code === 0) continue;
    onOut('⏳ أول مرة: بنثبّت ' + l.label + '…\n', true);
    const r = await (WIN ? sh('wsl.exe', ['-d', DISTRO, '--', 'bash', '-c', cmd], { timeout: 30 * 60000 }) : sh('bash', ['-c', cmd], { timeout: 30 * 60000 }));
    if (r.code !== 0) return 'مقدرناش نثبّت ' + l.label + ': ' + (r.err || r.out).trim().split('\n').pop();
  }
  return null;
}

// ROS 2 Jazzy (robotics book Part 10, 4 Dec 2026): installed into RoboLinux the first time a «🤖 ROS 2 الحقيقي» example runs
// (~700 MB from packages.ros.org), then every run sources /opt/ros/jazzy. turtlesim opens a window when Windows has WSLg.
const ROS_SETUP = '/opt/ros/jazzy/setup.bash';
const ROS_INSTALL = [
  'export DEBIAN_FRONTEND=noninteractive',
  'apt-get update -q && apt-get install -y -q curl gnupg lsb-release software-properties-common',
  'add-apt-repository -y universe',
  'curl -sSL https://raw.githubusercontent.com/ros/rosdistro/master/ros.key -o /usr/share/keyrings/ros-archive-keyring.gpg',
  'echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/ros-archive-keyring.gpg] http://packages.ros.org/ros2/ubuntu noble main" > /etc/apt/sources.list.d/ros2.list',
  'apt-get update -q && apt-get install -y -q ros-jazzy-ros-base ros-jazzy-turtlesim ros-jazzy-rosbag2-storage-mcap python3-numpy',
].join(' && ');
async function rosReady(onOut) {
  const has = await (WIN ? sh('wsl.exe', ['-d', DISTRO, '--', 'test', '-f', ROS_SETUP]) : sh('test', ['-f', ROS_SETUP]));
  if (has.code === 0) return null;
  if (!WIN) return 'ROS 2 Jazzy مش متثبّت على الجهاز ده: ثبّته من docs.ros.org (Ubuntu 24.04)، وبعدين جرّب تاني.';
  onOut('⏳ أول مرة: بنثبّت ROS 2 Jazzy في RoboLinux (حوالي 700 ميجا، مرة واحدة بس، ممكن ياخد 10–20 دقيقة)…\n', true);
  const r = await sh('wsl.exe', ['-d', DISTRO, '-u', 'root', '--', 'bash', '-c', ROS_INSTALL], { timeout: 60 * 60000 });
  if (r.code !== 0) return 'مقدرناش نثبّت ROS 2: ' + (r.err || r.out).trim().split('\n').slice(-2).join(' ');
  onOut('✓ ROS 2 اتثبّت\n', true);
  return null;
}

let RUNNING = null;
async function run({ lang, code }, onOut) {
  if (lang === 'ros') { const bad = await rosReady(onOut); if (bad) return { ok: false, msg: bad }; }
  else if (lang !== 'c' && lang !== 'java' && lang !== 'bash') { const bad = await pyNeeds(code, onOut); if (bad) return { ok: false, msg: bad }; }
  return new Promise((resolve) => {
    const b64 = Buffer.from(String(code || ''), 'utf8').toString('base64');
    let file, build;
    if (lang === 'c') { file = 'main.c'; build = 'gcc -O1 -pthread -o main main.c 2>&1 >/dev/null | sed "s/^/[gcc] /" >&2; [ -x main ] && ./main'; }
    else if (lang === 'java') {
      const j = javaNames(String(code || '')); file = j.file;
      const need = WIN ? 'command -v javac >/dev/null || { echo "⏳ أول مرة: بنثبّت Java (حوالي 200 ميجا)…" >&2; exit 97; }; ' : '';
      build = need + 'javac -encoding UTF-8 -d out ' + file + ' 2>&1 | sed "s/^/[javac] /" >&2; [ -d out ] && [ -n "$(ls out)" ] && java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -cp out ' + j.main;   // UTF-8: Arabic in println
    } else if (lang === 'bash') {
      // Part 10 (git, pytest, ruff…): same fixed author and date as the book, so git's hashes match the book's
      file = 'main.sh';
      const tools = /\b(ruff|radon|mypy)\b/.test(String(code)) ? 'export PATH="$HOME/.local/bin:$PATH"; command -v ruff >/dev/null && command -v radon >/dev/null && command -v mypy >/dev/null || pip3 install -q --user --break-system-packages ruff radon mypy >&2; ' : '';
      build = tools + 'export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1 GIT_AUTHOR_NAME=Sara GIT_AUTHOR_EMAIL=sara@academy.test GIT_COMMITTER_NAME=Sara GIT_COMMITTER_EMAIL=sara@academy.test GIT_AUTHOR_DATE="1794470400 +0200" GIT_COMMITTER_DATE="1794470400 +0200"; bash main.sh';
    } else if (lang === 'ros') {
      // a real ROS 2 run: no screen (WSL without WSLg) → turtlesim draws off-screen; leftovers are stopped at the end
      file = 'main.py'; build = 'source ' + ROS_SETUP + '; python3 -u main.py; rc2=$?; pkill -f turtlesim_node 2>/dev/null; (exit $rc2)';
    } else {
      file = 'main.py'; build = 'python3 -u main.py';   // libraries a lesson imports are installed before (pyNeeds)
    }
    const script = `d=$(mktemp -d); cd "$d"; echo '${b64}' | base64 -d > ${file}; ${build}; rc=$?; cd /; rm -rf "$d"; exit $rc\n`;
    const [cmd, args] = WIN ? ['wsl.exe', ['-d', DISTRO, '--', 'bash', '-s']] : ['bash', ['-s']];
    let p; try { p = spawn(cmd, args, { windowsHide: true, env: (() => { const e = Object.assign({}, process.env); delete e.JAVA_TOOL_OPTIONS; return e; })() }); } catch (e) { return resolve({ ok: false, msg: String(e) }); }
    RUNNING = p;
    const LIMIT = lang === 'ros' ? 240 : 30;   // the ROS experiments drive turtlesim for a minute or two
    const t = setTimeout(() => { try { p.kill(); } catch (_) {} onOut('\n⏹ وقّفناه بعد ' + LIMIT + ' ثانية\n', true); }, LIMIT * 1000);
    p.stdout.on('data', (d) => onOut(d.toString('utf8'), false));
    p.stderr.on('data', (d) => onOut(d.toString('utf8'), true));
    p.on('close', async (code2) => {
      clearTimeout(t); RUNNING = null;
      if (code2 === 97 && lang === 'java') {   // install the JDK once, then run again
        const r = await sh('wsl.exe', ['-d', DISTRO, '-u', 'root', '--', 'sh', '-c', 'export DEBIAN_FRONTEND=noninteractive; apt-get install -y -q default-jdk-headless'], { timeout: 30 * 60000 });
        if (r.code !== 0) return resolve({ ok: false, msg: 'مقدرناش نثبّت Java: ' + (r.err || r.out).trim().split('\n').pop() });
        return resolve(await run({ lang, code }, onOut));
      }
      resolve({ ok: true, code: code2 });
    });
    p.on('error', (e) => { clearTimeout(t); RUNNING = null; resolve({ ok: false, msg: String(e) }); });
    p.stdin.end(script);
  });
}

function setupIpc() {
  ipcMain.handle('robo:linux-status', () => status());
  ipcMain.handle('robo:linux-setup', (e) => setup((s) => { try { e.sender.send('robo:linux-log', s); } catch (_) {} }));
  ipcMain.handle('robo:linux-run', (e, opts) => run({ lang: opts && ['c', 'java', 'bash', 'ros'].includes(opts.lang) ? opts.lang : 'python', code: opts && opts.code }, (s, err) => { try { e.sender.send('robo:linux-out', { s, err }); } catch (_) {} }));
  ipcMain.handle('robo:linux-stop', () => { if (RUNNING) { try { RUNNING.kill(); } catch (_) {} } return true; });
}

module.exports = { setup: setupIpc, status, run };
