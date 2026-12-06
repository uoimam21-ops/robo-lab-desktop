// Web Serial in the app (Youssef, 5 Dec 2026: «ينفع ابعت إشارات من اللابتوب للأردوينو؟»): Robo Controller opens the Arduino's
// USB cable, or an HC-05 paired with Windows (a COM port), with navigator.serial.requestPort(). Chrome shows its own list of
// ports; Electron shows nothing unless the app answers «select-serial-port», so the child gets a small list here.
const { session, dialog, BrowserWindow } = require('electron');

const VID = { '2341': 'أردوينو', '2a03': 'أردوينو', '1a86': 'CH340 (أردوينو صيني)', '0403': 'FTDI', '10c4': 'CP210x (ESP32)', '303a': 'ESP32' };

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
    // which one is the Arduino? (Youssef, 6 Dec 2026): the USB cable ones first, with the chip behind them; Bluetooth after
    const list = ports.map((p) => {
      const vid = (p.vendorId || '').toLowerCase().replace(/^0x/, ''), nm = (p.displayName || '') + ' ' + (p.portName || '');
      const usb = !!vid, bt = !usb && /bluetooth|rfcomm/i.test(nm), chip = VID[vid] || '';
      const name = (usb ? '🔌 USB' + (chip ? ' · ' + chip : '') : bt ? '📶 بلوتوث' : 'مش USB') + ' — ' + (p.portName || p.displayName || 'COM');
      return { p, rank: usb ? (chip ? 0 : 1) : bt ? 2 : 3, name };
    }).sort((a, b) => a.rank - b.rank);
    const names = list.map((x) => x.name);
    dialog.showMessageBox(win, { type: 'question', title: 'روبو كنترولر', message: 'اختار الأردوينو', detail: '🔌 = كابل USB (غالبًا الأردوينو). والـ HC-05 بيظهر 📶 بلوتوث.',
      buttons: [...names, 'إلغاء'], cancelId: names.length, defaultId: 0, noLink: true })
      .then((r) => callback(r.response < list.length ? list[r.response].p.portId : ''))
      .catch(() => callback(''));
  });
  s.setDevicePermissionHandler((d) => d.deviceType === 'serial');
}

module.exports = { setup };
