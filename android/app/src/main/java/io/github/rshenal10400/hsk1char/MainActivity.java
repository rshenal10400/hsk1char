package io.github.rshenal10400.hsk1char;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.pm.PackageManager;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.IOException;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

/** Shows the pages bundled in assets/www. Nothing is loaded from the network. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final Map<String, String> TYPES = new HashMap<>();   // Map.of needs Android 11
    static {
        TYPES.put("html", "text/html");
        TYPES.put("css", "text/css");
        TYPES.put("js", "text/javascript");
        TYPES.put("png", "image/png");
        TYPES.put("mp3", "audio/mpeg");
    }

    private WebView web;
    private MediaPlayer player;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.paper));
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new Client());
        web.addJavascriptInterface(new Bridge(), "Native");
        web.loadUrl("https://" + HOST + "/index.html");
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            String path = u.getPath() == null ? "" : u.getPath();
            if (HOST.equals(u.getHost()) && !path.contains("..")) {
                try {
                    String type = TYPES.get(path.substring(path.lastIndexOf('.') + 1));
                    return new WebResourceResponse(type, "utf-8", getAssets().open("www" + path));
                } catch (IOException e) { /* fall through to an empty 404 */ }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", Collections.emptyMap(), null);
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !HOST.equals(r.getUrl().getHost());
        }
    }

    /** Called from app.js as window.Native. */
    private class Bridge {
        @JavascriptInterface
        public void play(String id, float rate) {
            if (id.matches("[a-z0-9]+")) runOnUiThread(() -> playClip(id, rate));
        }

        /** The page plays half-understood lines itself, through a filter, so it needs to be able to stop this player. */
        @JavascriptInterface
        public void hush() {
            runOnUiThread(MainActivity.this::stop);
        }

        @JavascriptInterface
        public void copy(String text) {
            runOnUiThread(() -> getSystemService(ClipboardManager.class)
                    .setPrimaryClip(ClipData.newPlainText("HSK 1 progress", text)));
        }

        @JavascriptInterface
        public void reminder(boolean on, int hour, int minute) {
            runOnUiThread(() -> {
                ReminderReceiver.set(MainActivity.this, on, hour, minute);
                if (on && Build.VERSION.SDK_INT >= 33
                        && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
            });
        }
    }

    private void playClip(String id, float rate) {
        stop();
        try (AssetFileDescriptor f = getAssets().openFd("www/audio/" + id + ".mp3")) {
            MediaPlayer p = new MediaPlayer();
            player = p;
            p.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            p.setDataSource(f.getFileDescriptor(), f.getStartOffset(), f.getLength());
            p.setOnPreparedListener(m -> {
                if (m != player) return;
                m.start();
                if (rate != 1f) try { m.setPlaybackParams(m.getPlaybackParams().setSpeed(rate)); } catch (RuntimeException e) { /* plays at normal speed */ }
            });
            p.prepareAsync();
        } catch (IOException e) {
            stop();
        }
    }

    private void stop() {
        if (player != null) player.release();
        player = null;
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        if (results.length > 0 && results[0] != PackageManager.PERMISSION_GRANTED) {
            ReminderReceiver.set(this, false, 0, 0);
            web.evaluateJavascript("reminderDenied()", null);
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.appBack ? appBack() : false", r -> { if (!"true".equals(r)) finish(); });
    }

    @Override
    protected void onPause() { super.onPause(); stop(); web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    protected void onDestroy() { stop(); web.destroy(); super.onDestroy(); }
}
