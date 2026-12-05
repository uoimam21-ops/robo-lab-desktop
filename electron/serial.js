// Web Serial in the app (Youssef, 5 Dec 2026: «ينفع ابعت إشارات من اللابتوب للأردوينو؟»): Robo Controller opens the Arduino's
// USB cable, or an HC-05 paired with Windows (a COM port), with navigator.serial.requestPort(). Chrome shows its own list of
// ports; Electron shows nothing unless the app answers «select-serial-port», so the child gets a small list here.
const { session, dialog, BrowserWindow } = require('electron');

function setup() {
  const s = session.defaultSession;
  s.on('select-serial-port', (event, ports, wc, callback) => {
    event.preventDefault();
    const win = BrowserWindow.fromWebContents(wc) || undefined;
    if (!ports.length) {
      dialog.showMessageBox(win, { type: 'info', title: 'روبو كنترولر', message: 'مفيش أردوينو متوصّل',
        detail: 'وصّل الأردوينو بكابل USB، أو اقرن الـ HC-05 من إعدادات البلوتوث في الويندوز (الرقم السري غالبًا 1234)، وجرّب تاني.', buttons: ['تمام'] })
        .finally(() => callback(''));
      return;
    }
    const names = ports.map((p) => (p.displayName || p.portName || 'COM') + (p.portName && p.displayName ? '  (' + p.portName + ')' : ''));
    dialog.showMessageBox(win, { type: 'question', title: 'روبو كنترولر', message: 'اختار الأردوينو', detail: 'الـ HC-05 بيظهر باسم «Standard Serial over Bluetooth link».',
      buttons: [...names, 'إلغاء'], cancelId: names.length, noLink: true })
      .then((r) => callback(r.response < ports.length ? ports[r.response].portId : ''))
      .catch(() => callback(''));
  });
  s.setDevicePermissionHandler((d) => d.deviceType === 'serial');
}

module.exports = { setup };
