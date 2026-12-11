package com.roboegypt.lab;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothSocket;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.speech.RecognizerIntent;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;
import org.json.JSONObject;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/**
 * Classic Bluetooth for Robo Controller (Youssef, 5 Dec 2026: «عاوز اردوينو بلوتوث controller فى نسخة التليفون الاندرويد»).
 * An HC-05 / HC-06 speaks the old serial profile (SPP), which a web page can't reach, so the page calls window.RoboBT:
 * connect() shows the paired modules, send(text) writes, close() hangs up, listen(lang) is the phone's speech recognition.
 * Answers come back as window.__btState(on, name), window.__btRecv(line) and window.__heard(text).
 * The same code runs in Robo Apps' Android shell (robo-apps-android), where it drives Robo Maker's car.
 */
public class RoboBT {
    static final int REQ_BT = 7301, REQ_SPEAK = 7302;
    private static final UUID SPP = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
    private final Activity act;
    private final WebView web;
    private volatile BluetoothSocket sock;
    private volatile OutputStream out;
    private volatile String devName = "";

    public RoboBT(Activity act, WebView web) { this.act = act; this.web = web; }

    private void js(final String code) { act.runOnUiThread(() -> web.evaluateJavascript(code, null)); }
    private void dispatch(String fn, String args) {
        String qfn = JSONObject.quote(fn);
        js("(function(){try{var f=document.getElementById('view');var w=f&&f.contentWindow;if(w&&typeof w[" + qfn + "]==='function')w[" + qfn + "](" + args + ");}catch(e){}try{if(typeof window[" + qfn + "]==='function')window[" + qfn + "](" + args + ");}catch(e){}})()");
    }
    private void state(boolean on, String name) { devName = on && name != null ? name : ""; dispatch("__btState", on + "," + JSONObject.quote(name == null ? "" : name)); }
    private void toast(final String t) { act.runOnUiThread(() -> Toast.makeText(act, t, Toast.LENGTH_LONG).show()); }

    private BluetoothAdapter adapter() {
        BluetoothManager m = (BluetoothManager) act.getSystemService(Context.BLUETOOTH_SERVICE);
        return m == null ? null : m.getAdapter();
    }

    /** Android 12+: «nearby devices» is asked for the first time */
    private boolean allowed() {
        if (Build.VERSION.SDK_INT >= 31 && act.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) {
            act.requestPermissions(new String[]{Manifest.permission.BLUETOOTH_CONNECT}, REQ_BT);
            return false;
        }
        return true;
    }

    /** MainActivity hands the answer to the permission question over */
    void onPermission(int code, int[] r) {
        if (code != REQ_BT) return;
        if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) pick();
        else { toast("اسمح للتطبيق باستخدام البلوتوث (الأجهزة القريبة)"); state(false, ""); }
    }

    /** MainActivity hands what the phone heard over */
    void onResult(int code, int res, Intent data) {
        if (code != REQ_SPEAK) return;
        String t = "";
        if (res == Activity.RESULT_OK && data != null) {
            ArrayList<String> l = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (l != null && !l.isEmpty()) t = l.get(0);
        }
        dispatch("__heard", JSONObject.quote(t));
    }

    @SuppressWarnings("MissingPermission")
    private void pick() {
        BluetoothAdapter a = adapter();
        if (a == null) { toast("الموبايل ده مفيهوش بلوتوث"); state(false, ""); return; }
        if (!a.isEnabled()) { toast("شغّل البلوتوث من إعدادات الموبايل، وجرّب تاني"); state(false, ""); return; }
        Set<BluetoothDevice> paired = a.getBondedDevices();
        if (paired == null || paired.isEmpty()) { toast("اقرن الموديول (HC-05) من إعدادات البلوتوث الأول. الرقم السري غالبًا 1234"); state(false, ""); return; }
        final List<BluetoothDevice> list = new ArrayList<>(paired);
        String[] names = new String[list.size()];
        for (int i = 0; i < names.length; i++) {
            String n = list.get(i).getName();
            names[i] = (n == null ? "?" : n) + "  (" + list.get(i).getAddress() + ")";
        }
        new AlertDialog.Builder(act)
                .setTitle("اختار موديول البلوتوث")
                .setItems(names, (d, i) -> connectTo(list.get(i)))
                .setOnCancelListener(d -> state(false, ""))
                .show();
    }

    @SuppressWarnings("MissingPermission")
    private void connectTo(final BluetoothDevice dev) {
        new Thread(() -> {
            hangUp();
            String name = dev.getName() == null ? "" : dev.getName();
            try {
                BluetoothAdapter a = adapter();
                if (a != null) a.cancelDiscovery();
                BluetoothSocket sk;
                try { sk = dev.createRfcommSocketToServiceRecord(SPP); sk.connect(); }
                catch (Exception first) {
                    // some clones only answer on channel 1
                    sk = (BluetoothSocket) dev.getClass().getMethod("createRfcommSocket", int.class).invoke(dev, 1);
                    sk.connect();
                }
                sock = sk;
                out = sk.getOutputStream();
                state(true, name);
                toast("اتوصّل ✅");
                read(sk, sk.getInputStream());
            } catch (Exception e) {
                toast("موصلناش: اتأكد إن الأردوينو شغّال وقريب");
                hangUp();
                state(false, "");
            }
        }).start();
    }

    private void read(BluetoothSocket sk, InputStream in) {
        byte[] buf = new byte[256];
        StringBuilder line = new StringBuilder();
        try {
            while (true) {
                int n = in.read(buf);
                if (n < 0) break;
                for (char c : new String(buf, 0, n, StandardCharsets.UTF_8).toCharArray()) {
                    if (c == '\n' || c == '\r') { if (line.length() > 0) { recv(line.toString()); line.setLength(0); } }
                    else line.append(c);
                }
                if (line.length() > 60) { recv(line.toString()); line.setLength(0); }
            }
        } catch (Exception ignored) { }
        if (sock == sk) { hangUp(); state(false, ""); }
    }

    private void recv(String t) { dispatch("__btRecv", JSONObject.quote(t)); }

    void hangUp() {
        try { if (sock != null) sock.close(); } catch (Exception ignored) { }
        sock = null;
        out = null;
        devName = "";
    }

    @JavascriptInterface
    public void connect() { act.runOnUiThread(() -> { if (allowed()) pick(); }); }

    @JavascriptInterface
    public void close() { hangUp(); state(false, ""); }

    @JavascriptInterface
    public boolean connected() { return sock != null; }

    @JavascriptInterface
    public String deviceName() { return devName == null ? "" : devName; }

    @JavascriptInterface
    public void send(final String text) {
        final OutputStream o = out;
        if (o == null || text == null) return;
        new Thread(() -> {
            try { synchronized (RoboBT.this) { o.write(text.getBytes(StandardCharsets.UTF_8)); o.flush(); } }
            catch (Exception e) { hangUp(); state(false, ""); }
        }).start();
    }

    @JavascriptInterface
    public void listen(final String lang) {
        act.runOnUiThread(() -> {
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang == null || lang.isEmpty() ? "ar-EG" : lang);
            i.putExtra(RecognizerIntent.EXTRA_PROMPT, lang != null && lang.toLowerCase(Locale.ROOT).startsWith("en") ? "Speak now…" : "اتكلم دلوقتي…");
            try { act.startActivityForResult(i, REQ_SPEAK); }
            catch (Exception e) { toast("الموبايل ده مفيهوش تحويل الكلام لكلام مكتوب"); dispatch("__heard", JSONObject.quote("")); }
        });
    }
}
