package id.fama.quran;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

/**
 * Memutar adzan sampai selesai.
 * Notifikasi sistem biasa berhenti berbunyi begitu layar dibuka atau panel notifikasi ditarik,
 * jadi adzan diputar oleh layanan ini. Adzan hanya berhenti bila notifikasinya digeser/dihapus,
 * tombol "Hentikan adzan" diketuk, ada panggilan telepon, atau adzannya selesai.
 */
public class AdzanService extends Service {

    static final String ACTION_STOP = "id.fama.quran.ADZAN_STOP";
    static final String CHANNEL = "adzan_live1";
    private static final int NID = 7301;

    private MediaPlayer player;
    private final Handler ramp = new Handler(Looper.getMainLooper());
    /* suara adzan naik bertahap 60, 70, 80, 90, lalu 100 persen, tiap 4 detik, supaya tidak mengagetkan */
    private static final int[] STEPS = {60, 70, 80, 90, 100};
    private int step = 0;
    private AudioManager am;
    private AudioFocusRequest focusReq;
    private String title = "Waktunya sholat", text = "", route = "#/";

    /** Mulai adzan. Mengembalikan false bila sistem tidak mengizinkan, supaya pemanggil memakai notifikasi biasa. */
    static boolean start(Context ctx, String sound, String title, String text, String route) {
        Intent it = new Intent(ctx, AdzanService.class)
                .putExtra("sound", sound).putExtra("title", title).putExtra("text", text).putExtra("route", route);
        try {
            if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(it); else ctx.startService(it);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || ACTION_STOP.equals(intent.getAction())) { finish(true); return START_NOT_STICKY; }
        String sound = intent.getStringExtra("sound"); if (sound == null) sound = "fama";
        if (intent.getStringExtra("title") != null) title = intent.getStringExtra("title");
        if (intent.getStringExtra("text") != null) text = intent.getStringExtra("text");
        if (intent.getStringExtra("route") != null) route = intent.getStringExtra("route");

        Notification n = build(true);
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(NID, n);
        } catch (Exception e) {
            stopSelf();
            return START_NOT_STICKY;
        }
        play(sound);
        return START_NOT_STICKY;
    }

    private void play(String sound) {
        releasePlayer();
        am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        // mode senyap atau getar: tidak bersuara, notifikasinya saja yang tampil
        if (am != null && am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL) { finish(false); return; }
        int raw = getResources().getIdentifier("adzan_" + sound, "raw", getPackageName());
        if (raw == 0) raw = getResources().getIdentifier("adzan_fama", "raw", getPackageName());
        if (raw == 0) { finish(false); return; }
        AudioAttributes aa = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build();
        try {
            player = new MediaPlayer();
            player.setAudioAttributes(aa);
            player.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            player.setDataSource(this, Uri.parse("android.resource://" + getPackageName() + "/" + raw));
            player.setOnCompletionListener(mp -> finish(false));
            player.setOnErrorListener((mp, w, x) -> { finish(false); return true; });
            player.prepare();
        } catch (Exception e) { finish(false); return; }
        // berhenti sendiri bila ada telepon masuk atau aplikasi lain mengambil suara
        AudioManager.OnAudioFocusChangeListener fl = change -> {
            if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) finish(false);
        };
        if (Build.VERSION.SDK_INT >= 26) {
            focusReq = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(aa).setOnAudioFocusChangeListener(fl).build();
            am.requestAudioFocus(focusReq);
        } else {
            am.requestAudioFocus(fl, AudioManager.STREAM_ALARM, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
        }
        step = 0; setLevel(STEPS[0]);
        player.start();
        ramp.postDelayed(rampTick, 4000);
    }

    private final Runnable rampTick = new Runnable() {
        @Override public void run() {
            if (player == null || step >= STEPS.length - 1) return;
            step++; setLevel(STEPS[step]);
            if (step < STEPS.length - 1) ramp.postDelayed(this, 4000);
        }
    };

    /** persen dari volume alarm HP; dikuadratkan agar langkahnya terdengar merata di telinga */
    private void setLevel(int pct) {
        if (player == null) return;
        float g = (pct / 100f) * (pct / 100f);
        try { player.setVolume(g, g); } catch (Exception ignored) { }
    }

    private Notification build(boolean playing) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Adzan (diputar sampai selesai)", NotificationManager.IMPORTANCE_HIGH);
            ch.setSound(null, null);
            ch.enableVibration(true);
            ch.setVibrationPattern(new long[]{0, 400, 250, 400});
            nm.createNotificationChannel(ch);
        }
        Intent open = new Intent(this, MainActivity.class).putExtra("route", route)
                .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 7302, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent stop = PendingIntent.getService(this, 7303, new Intent(this, AdzanService.class).setAction(ACTION_STOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_stat_fama).setContentTitle(title).setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setContentIntent(pi).setCategory(Notification.CATEGORY_ALARM).setAutoCancel(!playing)
                .setVisibility(Notification.VISIBILITY_PUBLIC).setShowWhen(true);
        if (playing) { b.setDeleteIntent(stop); b.addAction(new Notification.Action.Builder(null, "Hentikan adzan", stop).build()); }
        if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_VIBRATE);
        return b.build();
    }

    /** Hentikan suara. Bila adzan selesai sendiri, notifikasinya tetap ada (bisa diketuk atau digeser). */
    private void finish(boolean removeNotification) {
        releasePlayer();
        if (am != null) {
            if (Build.VERSION.SDK_INT >= 26 && focusReq != null) am.abandonAudioFocusRequest(focusReq);
        }
        if (removeNotification) {
            if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE); else stopForeground(true);
        } else {
            if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_DETACH); else stopForeground(false);
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            try { nm.notify(NID, build(false)); } catch (Exception ignored) { }
        }
        stopSelf();
    }

    private void releasePlayer() {
        ramp.removeCallbacks(rampTick);
        if (player != null) {
            try { player.stop(); } catch (Exception ignored) { }
            player.release();
            player = null;
        }
    }

    @Override public void onDestroy() { releasePlayer(); super.onDestroy(); }
    @Override public IBinder onBind(Intent intent) { return null; }
}
