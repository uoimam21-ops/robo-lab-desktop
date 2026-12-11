// The app's home and its bar (16 Nov 2026 spec, 3 «Windows & Android home»). Youssef: «when the app opens, two cards, Robo Journey and
// Robo Lab, and they always stay on top»; «a disconnection message, with a button to Robo Lab that works offline» (shown 30 s).
// the journey's «🏠 الرئيسية» goes to «/», which is this page: inside the frame that would put a second bar under the first
// (Youssef's phone, 16 Nov 2026, and the journey then failed to open in the inner frame). Hand it to the real home instead.
if (window.top !== window) {
  try { window.top.__roboHome ? window.top.__roboHome() : window.top.location.replace('/'); } catch (_) { window.top.location.replace('/'); }
} else (() => {
const $ = (id) => document.getElementById(id);
const PAGES = { journey: '/journey.html', lab: '/lab/index.html', learn: '/launcher/learn.html' };
// the offline lessons: the computer app only for now (Youssef, 6 Dec 2026), so the card and the tab show where the preload is
const LEARN = !!window.roboDesktop;
if (LEARN) { $('cardS').hidden = false; $('tabS').hidden = false; document.querySelector('.cards').classList.add('three'); } else delete PAGES.learn;
const view = $('view');
let cur = 'home', netT = 0;

function show(where, src) {
  if (where === 'journey' && !navigator.onLine) { netMessage(); return; }   // no half-working journey offline (spec: never open what can't work)
  cur = where;
  $('tabJ').classList.toggle('on', where === 'journey'); $('tabL').classList.toggle('on', where === 'lab'); $('tabS').classList.toggle('on', where === 'learn');
  if (where === 'home') { renderRecents(); view.hidden = true; $('homeView').hidden = false; document.title = (window.roboPrefs && roboPrefs.en() ? 'Robo Journey' : 'رحلة روبو') + ' | Robo Egypt'; if (location.hash) history.replaceState(null, '', location.pathname); return; }
  $('homeView').hidden = true; view.hidden = false;
  const want = src || PAGES[where];
  try { if (view.contentWindow && view.contentWindow.location.pathname === want.split('#')[0]) { view.focus(); return; } } catch (_) {}
  view.src = want; if (location.hash !== '#' + where) history.replaceState(null, '', '#' + where);
}
document.querySelectorAll('[data-go]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); show(el.dataset.go); }));
$('goHome').onclick = () => show('home');
window.__roboHome = () => show('home');
// «⛶ ملء الشاشة» in a lab (lab-tours.js, 16 Nov 2026): the lab is in this page's frame, so this page hides its bar and goes full screen
window.__roboFull = (on) => {
  document.body.classList.toggle('full', !!on);
  try { if (on && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen?.(); } catch (_) {}
};

// the bar follows what the child opens inside (a lab opened from the journey lights «روبو لاب», and the other way round)
view.addEventListener('load', () => {
  try {
    const w = view.contentWindow, p = w.location.pathname;
    if (p === '/' || p === '/index.html' || p === '/home') { view.src = 'about:blank'; show('home'); return; }   // never the home inside itself
    if (window.roboDesktop && !w.roboDesktop) w.roboDesktop = window.roboDesktop;
    if (window.roboPrefs) roboPrefs.paint(w.document);   // night or day, as the app's 🌙 says (21 Nov 2026)   // Arduino upload etc. inside the frame (desktop)
    // Python and Robo Code need cross-origin isolation (input(), Stop), which a page inside this frame can't have: open them full
    // screen (the phone's Back button / the lab's logo come back here)
    // (Android's WebView is never isolated, even full screen, and answers input() itself: stay under the bar there)
    if (window.roboDesktop && /^\/lab\/(python|code)\.html$/.test(p) && !w.crossOriginIsolated) { location.href = p + w.location.search; return; }
    const inLab = p.startsWith('/lab/');   // Robo Block & Robo Painter are standalone labs too
    const inLearn = p === '/launcher/learn.html';
    $('tabL').classList.toggle('on', inLab); $('tabJ').classList.toggle('on', !inLab && !inLearn); $('tabS').classList.toggle('on', inLearn);
    document.title = w.document.title || document.title;
  } catch (_) { /* another site: leave it */ }
});

// offline: a message for 30 s with a button to Robo Lab, then only a small pill in the bar
function netMessage() {
  $('netMsg').hidden = false; clearTimeout(netT); netT = setTimeout(() => { $('netMsg').hidden = true; }, 30000);
}
function net() {
  const off = !navigator.onLine;
  $('offPill').hidden = !off; $('jNeed').hidden = !off; document.querySelector('.card.journey').classList.toggle('dim', off);
  if (off) netMessage(); else { $('netMsg').hidden = true; clearTimeout(netT); }
}
$('netLab').onclick = () => { $('netMsg').hidden = true; show('lab'); };
// 🌐 / 🌙 in the bar (prefs.js): night mode reaches the open page at once; a new language opens it again in that language
document.addEventListener('robo-theme', () => { try { if (!view.hidden && window.roboPrefs) roboPrefs.paint(view.contentWindow.document); } catch (_) {} });
document.addEventListener('robo-lang', () => { try { if (!view.hidden && view.contentWindow) view.contentWindow.location.reload(); } catch (_) {} });
$('netX').onclick = () => { $('netMsg').hidden = true; clearTimeout(netT); };
$('offPill').onclick = netMessage;
addEventListener('online', net); addEventListener('offline', net); net();

// «📂 مشاريعي السابقة» on the home screen: scan saved projects across all labs in localStorage
const REC_LABS = [
  ['robo-free', '/lab/roboblock.html?go=free&p=', '🧱', 'روبو بلوك', 'Robo Block', '#6E33E0'],
  ['robo-painter', '/lab/painter.html?p=', '🎨', 'روبو الرسام', 'Robo Painter', '#D9468F'],
  ['robo-lab-3d', '/lab/3d.html?p=', '🧊', 'روبو كاد', 'Robo CAD', '#1E5BD8'],
  ['robo-lab-ard', '/lab/arduino.html?p=', '🤖', 'روبو ميكر', 'Robo Maker', '#0B8A60'],
  ['robo-lab-circ', '/lab/circuits.html?p=', '⚡', 'روبو سيركتس', 'Robo Circuits', '#C2410C'],
  ['robo-lab-py', '/lab/python.html?p=', '🐍', 'روبو بايثون', 'Robo Python', '#2557C9'],
  ['robo-lab-web', '/lab/web.html?p=', '🌐', 'روبو ويب', 'Robo Web', '#1A8A34'],
  ['robo-code', '/lab/code.html?p=', '💻', 'روبو كود', 'Robo Code', '#0F766E'],
  ['robo-apps-v1', '/lab/apps.html?p=', '📱', 'روبو تطبيقات', 'Robo Apps', '#4C97FF'],
  ['robo-jr-projects', '/lab/junior.html?p=', '🐣', 'روبو جونيور', 'Robo Junior', '#E06A00'],
  ['robo-lab-ai', '/lab/ai.html?p=', '🧠', 'الذكاء الاصطناعي', 'AI Lab', '#7A2FE0'],
];
function escH(t) { return String(t || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function renderRecents() {
  const sec = $('recents'), grid = $('recGrid');
  if (!sec || !grid) return;
  const en = window.roboPrefs && roboPrefs.en();
  const items = [];
  for (const [key, base, ic, ar, enN, col] of REC_LABS) {
    try {
      const raw = localStorage.getItem(key); if (!raw) continue;
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.list) ? parsed.list : []);
      for (const p of list) {
        if (!p || !p.id) continue;
        items.push({ id: p.id, name: p.name || p.title || (en ? 'My project' : 'مشروعي'), t: Number(p.t || p.updated || 0), url: base + encodeURIComponent(p.id), ic, lab: en ? enN : ar, col });
      }
    } catch (_) {}
  }
  items.sort((a, b) => b.t - a.t);
  const top = items.slice(0, 12);
  sec.hidden = !top.length;
  if (!top.length) { grid.innerHTML = ''; return; }
  grid.innerHTML = top.map(it =>
    '<button type="button" class="recCard" data-url="' + escH(it.url) + '" style="--rc:' + it.col + '">' +
    '<span class="recIc">' + it.ic + '</span>' +
    '<span class="recInfo"><b dir="auto">' + escH(it.name) + '</b><small>' + escH(it.lab) + '</small></span>' +
    '</button>'
  ).join('');
  grid.querySelectorAll('.recCard').forEach(b => {
    b.onclick = () => show('lab', b.dataset.url);
  });
}

// open where the address says (#journey / #lab), else the two cards
const h = location.hash.slice(1); if (PAGES[h]) show(h); else show('home');
if (window.roboDesktop) window.roboDesktop.info().then((i) => { $('ver').textContent = 'v' + i.version; }).catch(() => {});
})();

// Native Android Google Sign-In executed on the TOP Capacitor WebView document (home.html)
// so Capacitor's native-bridge callbacks never hang across the <iframe id="view"> boundary,
// and skipAuthOnlyAuthorizationAfterSignIn avoids BridgeActivity AuthorizationClient hangs.
window.__roboGoogle = async function(webClientId, nonce, onStep) {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform() || C.getPlatform() !== 'android') {
    return { ok: false, error: 'not-android-capacitor' };
  }
  const hasPlugin = (C.isPluginAvailable && C.isPluginAvailable('SocialLogin'))
    || (Array.isArray(C.PluginHeaders) && C.PluginHeaders.some(h => h && h.name === 'SocialLogin'));
  const callSL = (method, opts) => {
    if (C.Plugins && C.Plugins.SocialLogin && typeof C.Plugins.SocialLogin[method] === 'function') {
      return C.Plugins.SocialLogin[method](opts);
    }
    if (typeof C.nativePromise === 'function') {
      return C.nativePromise('SocialLogin', method, opts);
    }
    return Promise.reject(new Error('SocialLogin bridge missing'));
  };
  if (!hasPlugin && !(C.Plugins && C.Plugins.SocialLogin)) {
    return { ok: false, error: 'SocialLogin plugin not installed' };
  }
  const tmo = (p, ms, tag) => Promise.race([
    Promise.resolve(p),
    new Promise((_, rej) => setTimeout(() => rej(new Error('timeout:' + tag)), ms))
  ]);
  const pickTok = r => (r && r.result && r.result.idToken) || (r && r.value && r.value.idToken) || (r && r.idToken) || null;
  const en = window.roboPrefs && roboPrefs.en();
  try {
    if (onStep) onStep(en ? '⏳ Initializing Google…' : '⏳ تهيئة جوجل…');
    if (!window.__roboGoogleInit) {
      window.__roboGoogleInit = tmo(callSL('initialize', {
        google: { webClientId, mode: 'online', skipAuthOnlyAuthorizationAfterSignIn: true }
      }), 10000, 'init');
    }
    await window.__roboGoogleInit;
  } catch (e) {
    window.__roboGoogleInit = null;
    return { ok: false, error: 'init: ' + String(e && e.message || e) };
  }

  let lastErr = '';
  // Try bottom sheet (with filterByAuthorizedAccounts: false) first, then standard Google chooser
  const attempts = [
    ['bottom', { style: 'bottom', nonce, filterByAuthorizedAccounts: false, autoSelectEnabled: false }],
    ['standard', { style: 'standard', nonce }],
  ];
  for (const [label, opts] of attempts) {
    if (onStep) onStep(en ? '⏳ Choose your Google account…' : '⏳ اختار حساب جوجل…');
    const t0 = Date.now();
    try {
      const r = await tmo(callSL('login', { provider: 'google', options: opts }), 25000, 'login-' + label);
      const tok = pickTok(r);
      if (tok) return { ok: true, idToken: tok };
      lastErr = label + ':empty-token';
    } catch (e) {
      const em = String(e && e.message || e);
      if (/cancel/i.test(em) && Date.now() - t0 > 600) {
        return { ok: false, cancelled: true, error: em };
      }
      lastErr = label + ':' + em;
    }
  }
  return { ok: false, error: lastErr || 'google-login-failed' };
};
