package id.fama.quran;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.Context;
import android.content.pm.PackageManager;
import android.app.PendingIntent;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.Handler;
import android.os.Looper;
import android.net.Uri;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.util.ArrayList;

/**
 * Membuka aplikasi web FaMa (folder assets/www) di layar penuh,
 * dan menyediakan pengenal suara Android untuk layar setor.
 */
public class MainActivity extends Activity {

    private static final String HOST = "appassets.androidplatform.net";
    private static final int REQ_MIC = 7, REQ_LOC = 8, REQ_NOTIF = 9;
    private SensorManager sensors;
    private SensorEventListener compass;
    private long lastHeadingAt = 0;
    private float smooth = -1;
    private Location lastLoc;
    private MediaPlayer preview;
    private String previewId;
    private long lastRmsAt = 0;
    private final Handler ui = new Handler(Looper.getMainLooper());

    private WebView web;
    private SpeechRecognizer recognizer;
    private String pendingLang;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(android.graphics.Color.parseColor("#CBBDEB"));
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(), "FaMaNative");
        String route = getIntent() != null ? getIntent().getStringExtra("route") : null;
        pendingRoute = route;
        if (getIntent() != null && ACTION_INSTALL.equals(getIntent().getAction())) { handleInstallStatus(getIntent()); route = null; }
        web.loadUrl("https://" + HOST + "/assets/www/index.html" + (route != null ? route : ""));
    }

    /** Dipanggil dari JavaScript: window.FaMaNative.start('ar-SA') dan stop(). */
    private class Bridge {
        @JavascriptInterface
        public void start(final String lang) {
            runOnUiThread(() -> startListening(lang));
        }

        @JavascriptInterface
        public void stop() {
            runOnUiThread(MainActivity.this::stopListening);
        }

        @JavascriptInterface
        public void getLocation() { runOnUiThread(() -> { autoLoc = false; findLocation(); }); }

        /** Perbarui lokasi diam-diam saat aplikasi dibuka; tidak meminta izin bila belum diberikan. */
        @JavascriptInterface
        public void refreshLocation() {
            runOnUiThread(() -> {
                if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED
                        && checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) return;
                autoLoc = true; findLocation();
            });
        }

        /** Warna bilah status dan navigasi mengikuti tema terang atau gelap. */
        @JavascriptInterface
        public void setTheme(final String t) {
            runOnUiThread(() -> {
                boolean dark = "dark".equals(t);
                int bar = android.graphics.Color.parseColor(dark ? "#15111D" : "#CBBDEB"), nav = android.graphics.Color.parseColor(dark ? "#15111D" : "#F7F2EC");
                android.view.Window w = getWindow();
                w.setStatusBarColor(bar); w.setNavigationBarColor(nav);
                web.setBackgroundColor(android.graphics.Color.parseColor(dark ? "#15111D" : "#F7F2EC"));
                if (Build.VERSION.SDK_INT >= 30) {
                    android.view.WindowInsetsController c = w.getInsetsController();
                    if (c != null) { int m = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS; c.setSystemBarsAppearance(dark ? 0 : m, m); }
                } else {
                    int f = w.getDecorView().getSystemUiVisibility();
                    f = dark ? (f & ~android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR) : (f | android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
                    if (Build.VERSION.SDK_INT >= 26) f = dark ? (f & ~android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR) : (f | android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
                    w.getDecorView().setSystemUiVisibility(f);
                }
            });
        }

        @JavascriptInterface
        public void startCompass() { runOnUiThread(MainActivity.this::compassOn); }

        @JavascriptInterface
        public void stopCompass() { runOnUiThread(MainActivity.this::compassOff); }

        @JavascriptInterface
        public void scheduleAdzan(final String json) {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIF);
                }
                AdzanReceiver.schedule(MainActivity.this, json);
            });
        }

        @JavascriptInterface
        public void previewAdzan(final String id) { runOnUiThread(() -> playPreview(id)); }

        @JavascriptInterface
        public void stopPreview() { runOnUiThread(MainActivity.this::endPreview); }

        @JavascriptInterface
        public void openReader(final String url, final String title) {
            runOnUiThread(() -> {
                Intent it = new Intent(MainActivity.this, ReaderActivity.class);
                it.putExtra("url", url); it.putExtra("title", title);
                startActivity(it);
            });
        }

        /** Membacakan teks (terjemahan) dengan suara HP bahasa Indonesia. Selesai: acara "tts" berisi "done" atau "na". */
        @JavascriptInterface
        public void speak(final String text) { runOnUiThread(() -> ttsSpeak(text)); }

        @JavascriptInterface
        public void stopSpeak() { runOnUiThread(() -> { if (tts != null) tts.stop(); }); }

        /** Menampilkan satu notifikasi contoh sekarang juga, untuk mencoba suara dan tampilan. */
        @JavascriptInterface
        public void testNotif(final String title, final String text) {
            Intent i = new Intent(MainActivity.this, AdzanReceiver.class);
            i.putExtra("kind", "pengingat").putExtra("title", title).putExtra("text", text).putExtra("route", "#/atur");
            AdzanReceiver.show(getApplicationContext(), i);
        }

        @JavascriptInterface
        public String takeRoute() { String r = pendingRoute; pendingRoute = null; return r == null ? "" : r; }

        /** Riwayat notifikasi yang sudah tampil (JSON, terbaru di depan). */
        @JavascriptInterface
        public String notifHistory() { return getSharedPreferences(AdzanReceiver.PREFS, MODE_PRIVATE).getString("history", "[]"); }

        @JavascriptInterface
        public void clearNotifHistory() { getSharedPreferences(AdzanReceiver.PREFS, MODE_PRIVATE).edit().putString("history", "[]").apply(); }

        /** Versi terpasang untuk pengecekan pembaruan. */
        @JavascriptInterface
        public String appInfo() {
            try {
                android.content.pm.PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
                JSONObject o = new JSONObject();
                o.put("name", pi.versionName);
                o.put("code", Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode);
                return o.toString();
            } catch (Exception e) { return "{}"; }
        }

        /** Mengunduh APK pembaruan ke cache, lalu membuka pemasang Android. Kemajuan dikirim lewat acara "update". */
        @JavascriptInterface
        public void downloadUpdate(final String url, final String name) {
            new Thread(() -> {
                java.io.File dir = new java.io.File(getCacheDir(), "update");
                try {
                    dir.mkdirs();
                    java.io.File[] old = dir.listFiles();
                    if (old != null) for (java.io.File x : old) x.delete();
                    java.io.File f = new java.io.File(dir, name.replaceAll("[^A-Za-z0-9._-]", "") );
                    java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
                    c.setInstanceFollowRedirects(true);
                    c.setConnectTimeout(20000); c.setReadTimeout(30000);
                    int code = c.getResponseCode();
                    for (int hop = 0; hop < 5 && code >= 300 && code < 400; hop++) {
                        String loc = c.getHeaderField("Location"); c.disconnect();
                        c = (java.net.HttpURLConnection) new java.net.URL(loc).openConnection();
                        c.setConnectTimeout(20000); c.setReadTimeout(30000); code = c.getResponseCode();
                    }
                    if (code != 200) throw new java.io.IOException("http " + code);
                    long total = c.getContentLengthLong(), got = 0; int last = -1;
                    java.io.InputStream in = c.getInputStream();
                    java.io.FileOutputStream out = new java.io.FileOutputStream(f);
                    byte[] buf = new byte[65536]; int n;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n); got += n;
                        int pct = total > 0 ? (int) (got * 100 / total) : -1;
                        if (pct != last) { last = pct; final String pl = "{\"state\":\"progress\",\"pct\":" + pct + ",\"got\":" + got + "}"; runOnUiThread(() -> sendEvent("update", pl)); }
                    }
                    out.close(); in.close(); c.disconnect();
                    runOnUiThread(() -> { sendEvent("update", "{\"state\":\"done\"}"); installUpdate(f.getName()); });
                } catch (Exception e) {
                    runOnUiThread(() -> sendEvent("update", "{\"state\":\"error\"}"));
                }
            }).start();
        }

        @JavascriptInterface
        public void installDownloaded(final String name) { runOnUiThread(() -> installUpdate(name)); }

        /** Keluar dari aplikasi (dipanggil setelah anak menekan kembali dua kali di beranda). */
        @JavascriptInterface
        public void exitApp() { runOnUiThread(MainActivity.this::finish); }

        /** Data jadwal sholat dan target untuk widget layar utama. */
        @JavascriptInterface
        public void updateWidget(final String json) { FamaWidget.save(getApplicationContext(), json); }

        /** Membagikan gambar PNG (base64) ke WhatsApp; bila WhatsApp tidak ada, ke pilihan aplikasi lain. */
        @JavascriptInterface
        public void shareImage(final String b64, final String text) {
            runOnUiThread(() -> {
                try {
                    byte[] data = android.util.Base64.decode(b64.substring(b64.indexOf(',') + 1), android.util.Base64.DEFAULT);
                    java.io.File dir = new java.io.File(getCacheDir(), "share");
                    dir.mkdirs();
                    java.io.File f = new java.io.File(dir, "fama-ayat.png");
                    java.io.FileOutputStream o = new java.io.FileOutputStream(f);
                    o.write(data); o.close();
                    Uri uri = Uri.parse("content://" + ShareProvider.AUTH + "/share/" + f.getName() + "?t=" + System.currentTimeMillis());
                    Intent send = new Intent(Intent.ACTION_SEND).setType("image/png")
                            .putExtra(Intent.EXTRA_STREAM, uri).putExtra(Intent.EXTRA_TEXT, text)
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    send.setClipData(android.content.ClipData.newRawUri("fama", uri));
                    String[] pk = {"com.whatsapp", "com.whatsapp.w4b"};
                    for (String k : pk) {
                        try { getPackageManager().getPackageInfo(k, 0); startActivity(new Intent(send).setPackage(k)); return; } catch (Exception ignored) { }
                    }
                    startActivity(Intent.createChooser(send, "Bagikan ayat"));
                } catch (Exception e) {
                    android.widget.Toast.makeText(MainActivity.this, "Gagal membagikan gambar", android.widget.Toast.LENGTH_SHORT).show();
                }
            });
        }

        /** Getar singkat untuk umpan balik game. pola: "20" atau "30,40,30" (ms getar, jeda, getar). */
        @JavascriptInterface
        public void haptic(final String pattern) {
            try {
                Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (v == null || !v.hasVibrator()) return;
                String[] parts = pattern.split(",");
                long[] t = new long[parts.length + 1];
                t[0] = 0;
                for (int i = 0; i < parts.length; i++) t[i + 1] = Math.max(1, Math.min(400, Long.parseLong(parts[i].trim())));
                if (Build.VERSION.SDK_INT >= 26) {
                    if (t.length == 2) v.vibrate(VibrationEffect.createOneShot(t[1], VibrationEffect.DEFAULT_AMPLITUDE));
                    else v.vibrate(VibrationEffect.createWaveform(t, -1));
                } else {
                    v.vibrate(t, -1);
                }
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public boolean available() {
            return SpeechRecognizer.isRecognitionAvailable(MainActivity.this);
        }
    }

    private void startListening(String lang) {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            pendingLang = lang;
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
            return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            send("error", "12");
            return;
        }
        if (recognizer == null) {
            recognizer = SpeechRecognizer.createSpeechRecognizer(this);
            recognizer.setRecognitionListener(listener);
        }
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2500L);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 2500L);
        i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        try {
            recognizer.cancel();
            recognizer.startListening(i);
        } catch (Exception e) {
            send("error", "5");
        }
    }

    /* ---------- lokasi ---------- */
    private void findLocation() {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED
                && checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOC);
            return;
        }
        final LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        Location best = null;
        try {
            for (String pr : lm.getProviders(true)) {
                Location l = lm.getLastKnownLocation(pr);
                if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
            }
        } catch (SecurityException ignored) { }
        // pakai lokasi terakhir hanya kalau masih baru dan cukup akurat
        if (best != null && System.currentTimeMillis() - best.getTime() < 5 * 60 * 1000L && best.hasAccuracy() && best.getAccuracy() <= 150) { sendLocation(best); return; }
        final Location[] keep = {best};
        final boolean[] done = {false};
        final LocationListener ll = new LocationListener() {
            @Override public void onLocationChanged(Location l) {
                if (done[0]) return;
                if (keep[0] == null || !keep[0].hasAccuracy() || (l.hasAccuracy() && l.getAccuracy() < keep[0].getAccuracy()) || l.getTime() - keep[0].getTime() > 60000) keep[0] = l;
                if (l.hasAccuracy() && l.getAccuracy() <= 60) { done[0] = true; lm.removeUpdates(this); sendLocation(l); }
            }
            @Override public void onStatusChanged(String p, int s, Bundle b) { }
            @Override public void onProviderEnabled(String p) { }
            @Override public void onProviderDisabled(String p) { }
        };
        try {
            if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 0, 0, ll, Looper.getMainLooper());
            if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 0, 0, ll, Looper.getMainLooper());
        } catch (Exception e) { done[0] = true; }
        ui.postDelayed(() -> {
            if (done[0]) return;
            done[0] = true; lm.removeUpdates(ll);
            if (keep[0] != null) sendLocation(keep[0]); else if (autoLoc) autoLoc = false; else sendEvent("location-error", "gps");
        }, 15000);
    }

    /** Kirim koordinat, lalu nama kelurahan/kecamatan dari Geocoder bawaan Android. */
    private void sendLocation(final Location l) {
        lastLoc = l;
        new Thread(() -> {
            org.json.JSONObject o = new org.json.JSONObject();
            try {
                o.put("lat", l.getLatitude()); o.put("lng", l.getLongitude());
                if (l.hasAccuracy()) o.put("acc", Math.round(l.getAccuracy()));
                if (android.location.Geocoder.isPresent()) {
                    java.util.List<android.location.Address> as = new android.location.Geocoder(this, new java.util.Locale("id", "ID")).getFromLocation(l.getLatitude(), l.getLongitude(), 1);
                    if (as != null && !as.isEmpty()) {
                        android.location.Address ad = as.get(0);
                        o.put("kel", ad.getSubLocality() == null ? "" : ad.getSubLocality());
                        o.put("kec", ad.getLocality() == null ? "" : ad.getLocality());
                        o.put("kota", ad.getSubAdminArea() == null ? "" : ad.getSubAdminArea());
                        o.put("prov", ad.getAdminArea() == null ? "" : ad.getAdminArea());
                    }
                }
            } catch (Exception ignored) { }
            final String js = o.toString();
            final boolean auto = autoLoc; autoLoc = false;
            ui.post(() -> sendEvent(auto ? "location-auto" : "location", js));
        }).start();
    }

    private void compassOn() {
        if (sensors == null) sensors = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        Sensor rv = sensors.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (rv == null) { sendEvent("heading-error", "none"); return; }
        final float decl = lastLoc != null ? new GeomagneticField((float) lastLoc.getLatitude(), (float) lastLoc.getLongitude(), (float) lastLoc.getAltitude(), System.currentTimeMillis()).getDeclination() : 0f;
        compassOff();
        compass = new SensorEventListener() {
            final float[] m = new float[9], o = new float[3];
            @Override public void onSensorChanged(SensorEvent e) {
                SensorManager.getRotationMatrixFromVector(m, e.values);
                SensorManager.getOrientation(m, o);
                float h = (float) Math.toDegrees(o[0]) + decl;
                h = (h + 360f) % 360f;
                if (smooth < 0) smooth = h;
                float d = ((h - smooth + 540f) % 360f) - 180f;
                smooth = (smooth + d * 0.25f + 360f) % 360f;
                long now = System.currentTimeMillis();
                if (now - lastHeadingAt > 100) { lastHeadingAt = now; sendEvent("heading", String.valueOf(Math.round(smooth))); }
            }
            @Override public void onAccuracyChanged(Sensor s, int a) { }
        };
        sensors.registerListener(compass, rv, SensorManager.SENSOR_DELAY_UI);
    }

    private void compassOff() {
        if (sensors != null && compass != null) sensors.unregisterListener(compass);
        compass = null; smooth = -1;
    }

    private void playPreview(String id) {
        boolean same = id.equals(previewId) && preview != null;
        endPreview();
        if (same) return;
        int raw = getResources().getIdentifier("adzan_" + id, "raw", getPackageName());
        try {
            if (raw != 0) preview = MediaPlayer.create(this, raw);
            else if ("notif".equals(id)) preview = MediaPlayer.create(this, android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_NOTIFICATION));
            if (preview != null) { previewId = id; preview.setOnCompletionListener(mp -> endPreview()); preview.start(); sendEvent("preview", id); }
        } catch (Exception ignored) { endPreview(); }
    }

    private void endPreview() {
        if (preview != null) { try { preview.stop(); } catch (Exception ignored) { } preview.release(); }
        boolean was = preview != null;
        preview = null; previewId = null;
        if (was) sendEvent("preview", "end");
    }

    private android.speech.tts.TextToSpeech tts;
    private int ttsState = 0; // 0 belum, 1 siap, -1 tidak tersedia
    private String ttsPending;

    private void ttsSpeak(String text) {
        if (ttsState == -1) { sendEvent("tts", "na"); return; }
        if (tts == null) {
            ttsPending = text;
            tts = new android.speech.tts.TextToSpeech(this, status -> {
                if (status == android.speech.tts.TextToSpeech.SUCCESS) {
                    int r = tts.setLanguage(new java.util.Locale("id", "ID"));
                    ttsState = r >= 0 ? 1 : -1;
                    tts.setOnUtteranceProgressListener(new android.speech.tts.UtteranceProgressListener() {
                        @Override public void onStart(String id) { }
                        @Override public void onDone(String id) { runOnUiThread(() -> sendEvent("tts", "done")); }
                        @Override public void onError(String id) { runOnUiThread(() -> sendEvent("tts", "done")); }
                    });
                } else ttsState = -1;
                runOnUiThread(() -> { String t = ttsPending; ttsPending = null; if (t != null) ttsSpeak(t); });
            });
            return;
        }
        if (ttsState == 0) { ttsPending = text; return; }
        tts.speak(text, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "fama" + System.currentTimeMillis());
    }

    private void installUpdate(final String name) {
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            sendEvent("update", "{\"state\":\"perm\",\"name\":" + JSONObject.quote(name) + "}");
            startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
            return;
        }
        sendEvent("update", "{\"state\":\"installing\"}");
        new Thread(() -> {
            try {
                java.io.File f = new java.io.File(new java.io.File(getCacheDir(), "update"), name);
                android.content.pm.PackageInstaller pi = getPackageManager().getPackageInstaller();
                android.content.pm.PackageInstaller.SessionParams sp = new android.content.pm.PackageInstaller.SessionParams(android.content.pm.PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                sp.setAppPackageName(getPackageName());
                sp.setSize(f.length());
                if (Build.VERSION.SDK_INT >= 31) sp.setRequireUserAction(android.content.pm.PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
                if (Build.VERSION.SDK_INT >= 26) sp.setInstallReason(PackageManager.INSTALL_REASON_USER);
                int sid = pi.createSession(sp);
                android.content.pm.PackageInstaller.Session s = pi.openSession(sid);
                try (java.io.OutputStream o = s.openWrite("fama.apk", 0, f.length()); java.io.InputStream in = new java.io.FileInputStream(f)) {
                    byte[] buf = new byte[65536]; int n;
                    while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
                    s.fsync(o);
                }
                Intent cb = new Intent(this, MainActivity.class).setAction(ACTION_INSTALL).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
                int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                s.commit(PendingIntent.getActivity(this, 77, cb, fl).getIntentSender());
                s.close();
            } catch (Exception e) {
                runOnUiThread(() -> sendEvent("update", "{\"state\":\"error\"}"));
            }
        }).start();
    }

    /** Tujuan dari notifikasi yang diketuk; diambil JavaScript lewat takeRoute() agar tidak hilang saat halaman masih memuat. */
    private volatile String pendingRoute;
    private volatile boolean autoLoc;

    static final String ACTION_INSTALL = "id.fama.quran.INSTALL_STATUS";

    /** Hasil dari PackageInstaller: minta konfirmasi bila sistem mewajibkan, atau beri tahu bila gagal. */
    private boolean handleInstallStatus(Intent it) {
        if (it == null || !ACTION_INSTALL.equals(it.getAction())) return false;
        int status = it.getIntExtra(android.content.pm.PackageInstaller.EXTRA_STATUS, -999);
        if (status == android.content.pm.PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = it.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirm != null) { confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); try { startActivity(confirm); } catch (Exception ignored) { } }
        } else if (status == android.content.pm.PackageInstaller.STATUS_SUCCESS) {
            android.widget.Toast.makeText(this, "FaMa sudah diperbarui", android.widget.Toast.LENGTH_SHORT).show();
        } else if (status != -999) {
            final String msg = it.getStringExtra(android.content.pm.PackageInstaller.EXTRA_STATUS_MESSAGE);
            sendEvent("update", "{\"state\":\"error\",\"msg\":" + JSONObject.quote(msg == null ? "" : msg) + "}");
        }
        return true;
    }

    private void sendEvent(String type, String payload) {
        if (web == null) return;
        web.evaluateJavascript("window.FaMaBridge&&FaMaBridge.event(" + JSONObject.quote(type) + "," + JSONObject.quote(payload) + ")", null);
    }

    private void stopListening() {
        if (recognizer != null) {
            try { recognizer.cancel(); } catch (Exception ignored) { }
        }
    }

    private final RecognitionListener listener = new RecognitionListener() {
        @Override public void onReadyForSpeech(Bundle params) { send("ready", ""); }
        @Override public void onBeginningOfSpeech() { }
        @Override public void onRmsChanged(float rmsdB) { long n = System.currentTimeMillis(); if (n - lastRmsAt > 90) { lastRmsAt = n; send("rms", String.valueOf(Math.round(rmsdB))); } }
        @Override public void onBufferReceived(byte[] buffer) { }
        @Override public void onEndOfSpeech() { }
        @Override public void onError(int error) { send("error", String.valueOf(error)); }
        @Override public void onResults(Bundle results) { send("final", all(results)); }
        @Override public void onPartialResults(Bundle partialResults) { send("partial", all(partialResults)); }
        @Override public void onEvent(int eventType, Bundle params) { }
    };

    private static String all(Bundle b) {
        org.json.JSONArray arr = new org.json.JSONArray();
        if (b != null) {
            ArrayList<String> list = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (list != null) for (String x : list) arr.put(x);
        }
        return arr.toString();
    }

    private static String first(Bundle b) {
        if (b == null) return "";
        ArrayList<String> list = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return (list == null || list.isEmpty()) ? "" : list.get(0);
    }

    private void send(String type, String payload) {
        if (web == null) return;
        String js = "window.FaMaSpeech&&FaMaSpeech._native(" + JSONObject.quote(type) + "," + JSONObject.quote(payload == null ? "" : payload) + ")";
        web.evaluateJavascript(js, null);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_LOC) {
            boolean ok = false;
            for (int g : grantResults) if (g == PackageManager.PERMISSION_GRANTED) ok = true;
            if (ok) findLocation(); else sendEvent("location-error", "izin");
            return;
        }
        if (requestCode != REQ_MIC) return;
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED && pendingLang != null) {
            startListening(pendingLang);
        } else {
            send("error", "9");
        }
        pendingLang = null;
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (pendingLang != null) return; // jendela izin mikrofon sedang tampil
        stopListening();
        compassOff();
        endPreview();
        send("paused", "");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (handleInstallStatus(intent)) return;
        String route = intent.getStringExtra("route");
        if (route == null) return;
        pendingRoute = route;
        if (web != null) web.evaluateJavascript("window.FaMaGo&&FaMaGo(FaMaNative.takeRoute())", null);
    }

    @Override
    public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("(window.FaMaBack && window.FaMaBack()) ? 1 : 0", v -> {
            if ("1".equals(v)) return;
            if (web.canGoBack()) web.goBack();
            else web.evaluateJavascript("(function(){var h=location.hash;if(h===''||h==='#/'||h==='#'){return 0}location.hash='#/';return 1})()", r -> { if (!"1".equals(r)) finish(); });
        });
    }

    @Override
    protected void onDestroy() {
        if (tts != null) { tts.shutdown(); tts = null; }
        if (recognizer != null) recognizer.destroy();
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
