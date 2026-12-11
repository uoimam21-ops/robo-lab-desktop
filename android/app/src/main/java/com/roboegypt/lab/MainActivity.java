package com.roboegypt.lab;

import android.net.Uri;
import android.os.Bundle;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import org.json.JSONObject;
import android.content.Intent;
import java.util.Collections;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginHandle;
import ee.forgr.capacitor.social.login.GoogleProvider;
import ee.forgr.capacitor.social.login.ModifiedMainActivityForSocialLoginPlugin;
import ee.forgr.capacitor.social.login.SocialLoginPlugin;
import android.Manifest;
import android.content.pm.PackageManager;
import android.webkit.PermissionRequest;
import com.getcapacitor.BridgeWebChromeClient;
import com.getcapacitor.BridgeWebViewClient;
import java.util.ArrayList;
import java.util.List;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends BridgeActivity implements ModifiedMainActivityForSocialLoginPlugin {
    private OtaUpdater ota;
    private RoboBT bt;   // Robo Controller: classic Bluetooth to the Arduino (RoboBT.java)
    private static final int REQ_MEDIA = 7305;
    private PermissionRequest pendingMediaReq;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // live updates of the journey and the labs (OtaUpdater): pick the set to use before the first page loads
        ota = new OtaUpdater(this); ota.init();
        super.onCreate(savedInstanceState);

        // Same headers as the desktop app: the labs ask to be cross-origin isolated (Python's Stop button and input()
        // need SharedArrayBuffer). Robo Block and the Journey are not, so their YouTube videos keep working.
        // WebViews that don't support isolation simply ignore them, and the labs fall back on their own.
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse res = super.shouldInterceptRequest(view, request);
                Uri u = request.getUrl();
                // Python's input() (Youssef, 16 Nov 2026): the WebView is never cross-origin isolated, so the Python worker waits for
                // the answer with a synchronous request; this (background) thread holds it until the page hands the answer over
                if ("localhost".equals(u.getHost()) && "/__robo_input__".equals(u.getPath())) return RoboInput.waitFor(u.getQueryParameter("id"));
                if (res == null || !"localhost".equals(u.getHost())) return res;
                String path = u.getPath() == null ? "/" : u.getPath();
                Map<String, String> h = new HashMap<>();
                if (res.getResponseHeaders() != null) h.putAll(res.getResponseHeaders());
                h.put("Cross-Origin-Resource-Policy", "same-origin");
                // the home (two cards + bar) is NOT isolated either: an isolated page can't hold the journey in its frame
                // (net::ERR_BLOCKED_BY_RESPONSE on Youssef's phone, 16 Nov 2026). Python and Robo Code then open full screen.
                boolean home = path.equals("/") || path.equals("/index.html") || path.startsWith("/launcher/");
                if (!home && !path.startsWith("/lab/roboblock") && !path.startsWith("/journey")) {
                    h.put("Cross-Origin-Opener-Policy", "same-origin");
                    h.put("Cross-Origin-Embedder-Policy", "credentialless");
                }
                WebResourceResponse newer = ota.respond(path, h);   // a newer copy downloaded by the live update
                if (newer != null) { try { res.getData().close(); } catch (Exception ignored) {} return newer; }
                res.setResponseHeaders(h);
                return res;
            }

            // a page used too much memory and its renderer was killed: start the app again instead of crashing
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                runOnUiThread(MainActivity.this::recreate);
                return true;
            }
        });

        // Camera & microphone permissions for AI Lab & Robo Block inside WebView (Android 10-15)
        bridge.getWebView().setWebChromeClient(new BridgeWebChromeClient(bridge) {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    String[] resources = request.getResources();
                    List<String> need = new ArrayList<>();
                    for (String r : resources) {
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)
                                && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                            need.add(Manifest.permission.CAMERA);
                        }
                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)
                                && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                            need.add(Manifest.permission.RECORD_AUDIO);
                        }
                    }
                    if (need.isEmpty()) {
                        request.grant(resources);
                    } else {
                        if (pendingMediaReq != null) {
                            try { pendingMediaReq.deny(); } catch (Exception ignored) {}
                        }
                        pendingMediaReq = request;
                        requestPermissions(need.toArray(new String[0]), REQ_MEDIA);
                    }
                });
            }
        });

        ota.checkLater();
        bridge.getWebView().addJavascriptInterface(new RoboInput(), "RoboInput");
        bt = new RoboBT(this, bridge.getWebView());
        bridge.getWebView().addJavascriptInterface(bt, "RoboBT");

        // Saving files (Youssef, 20 Nov 2026): the WebView ignores <a download> links to files the page made, so Robo Montage's
        // video and every lab's «save» did nothing. robo_save.js catches them before each page's own code runs, and RoboSave
        // puts the file in the gallery, Music or Downloads. Older WebViews without document-start scripts use the download
        // listener below instead (the file then gets a dated name).
        WebView wv = bridge.getWebView();
        final String saveJs = RoboSave.script(this);
        wv.addJavascriptInterface(new RoboSave(this), "RoboSave");
        if (!saveJs.isEmpty() && WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT))
            WebViewCompat.addDocumentStartJavaScript(wv, saveJs, Collections.singleton("*"));
        wv.setDownloadListener((url, ua, disposition, mime, length) -> {
            if (url.startsWith("blob:") || url.startsWith("data:"))
                wv.evaluateJavascript(saveJs + ";window.__roboSave&&window.__roboSave(" + JSONObject.quote(url) + ",'')", null);
            else
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) {}
        });

        // Back button: go back a page (lab → home screen); on the home screen, a second press within 2 s leaves the app
        // (28 Nov 2026 review: one press closed the app at once, and children lost where they were)
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            private long lastBack = 0;
            @Override
            public void handleOnBackPressed() {
                WebView w = bridge.getWebView();
                if (w != null && w.canGoBack()) { w.goBack(); return; }
                long now = System.currentTimeMillis();
                if (now - lastBack < 2000) { finish(); return; }
                lastBack = now;
                Toast.makeText(MainActivity.this, "اضغط «رجوع» مرة أخرى للخروج", Toast.LENGTH_SHORT).show();
            }
        });
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        if (code == REQ_MEDIA && pendingMediaReq != null) {
            PermissionRequest req = pendingMediaReq;
            pendingMediaReq = null;
            List<String> granted = new ArrayList<>();
            for (String r : req.getResources()) {
                if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)
                        && checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) granted.add(r);
                else if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)
                        && checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) granted.add(r);
                else if (!PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r) && !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) granted.add(r);
            }
            if (!granted.isEmpty()) req.grant(granted.toArray(new String[0]));
            else req.deny();
            return;
        }
        if (bt != null) bt.onPermission(code, res);
    }

    @Override
    public void onActivityResult(int code, int res, Intent data) {
        super.onActivityResult(code, res, data);
        if (code >= GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MIN && code < GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MAX) {
            PluginHandle pluginHandle = getBridge().getPlugin("SocialLogin");
            if (pluginHandle != null) {
                Plugin plugin = pluginHandle.getInstance();
                if (plugin instanceof SocialLoginPlugin) {
                    ((SocialLoginPlugin) plugin).handleGoogleLoginIntent(code, data);
                }
            }
        }
        if (bt != null) bt.onResult(code, res, data);
    }

    @Override
    public void IHaveModifiedTheMainActivityForTheUseWithSocialLoginPlugin() {}

    @Override
    public void onDestroy() {
        if (bt != null) bt.hangUp();
        super.onDestroy();
    }
}
