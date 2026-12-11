// Robo Montage «🖥 سجّل الشاشة» (Youssef, 11 Dec 2026: «عاوز اضيف اوبشن تسجيل الشاشه فى روبو المونتير»): in a browser the page asks
// with navigator.mediaDevices.getDisplayMedia() and Chrome shows its own picker; inside Electron that call fails unless the app
// answers it. Here the app shows its own short list (the screens first, then the open windows) and hands the chosen one over,
// with the computer's sound on Windows (loopback). Cancel = nothing is shared, the page says so.
const { app, session, desktopCapturer, dialog, BrowserWindow } = require('electron');

function setup() {
  session.defaultSession.setDisplayMediaRequestHandler(async (request, callback) => {
    try {
      const list = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 0, height: 0 } });
      const screens = list.filter(s => s.id.startsWith('screen:')), wins = list.filter(s => s.id.startsWith('window:') && s.name && !/Robo Lab|روبو لاب/i.test(s.name));
      const pick = [...screens, ...wins].slice(0, 12);
      if (!pick.length) return callback({});
      const ar = !/^en/i.test(app.getLocale() || '');   // the app speaks Arabic first
      const names = pick.map((s, i) => s.id.startsWith('screen:') ? (screens.length > 1 ? '🖥 ' + (ar ? 'الشاشة ' : 'Screen ') + (i + 1) : '🖥 ' + (ar ? 'الشاشة كلها' : 'Whole screen')) : '🪟 ' + s.name.slice(0, 50));
      const { response } = await dialog.showMessageBox(BrowserWindow.getFocusedWindow() || undefined, {
        type: 'question', title: ar ? 'سجّل الشاشة' : 'Record the screen', message: ar ? 'تسجّل إيه؟' : 'What do you want to record?',
        buttons: [...names, ar ? 'إلغاء' : 'Cancel'], cancelId: names.length, noLink: true });
      if (response >= pick.length) return callback({});
      callback({ video: pick[response], ...(process.platform === 'win32' && request.audioRequested ? { audio: 'loopback' } : {}) });
    } catch (_) { callback({}); }
  });
}
module.exports = { setup };
