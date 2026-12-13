package id.fama.quran;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/** Menampilkan notifikasi adzan dan menjadwalkan ulang alarm. */
public class AdzanReceiver extends BroadcastReceiver {

    static final String PREFS = "fama";
    private static final int BASE = 1000, MAX = 128;

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action) || "android.intent.action.MY_PACKAGE_REPLACED".equals(action)) {
            String json = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("adzan", "[]");
            schedule(ctx, json);
            return;
        }
        show(ctx, intent);
    }

    /** Satu kanal notifikasi per suara, karena suara kanal tidak bisa diubah setelah dibuat. */
    static String ensureChannel(Context ctx, String kind, String sound) {
        String id = "adzan".equals(kind) ? "adzan4_" + sound : "pengingat3";
        if (Build.VERSION.SDK_INT < 26) return id;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm.getNotificationChannel(id) != null) return id;
        // bersihkan kanal versi lama yang suaranya sudah tidak dipakai
        for (NotificationChannel old : nm.getNotificationChannels()) { String oid = old.getId(); if (oid.startsWith("adzan2_") || oid.startsWith("adzan3_") || "adzan".equals(oid) || "pengingat".equals(oid) || "pengingat2".equals(oid)) nm.deleteNotificationChannel(oid); }
        String name = "adzan".equals(kind) ? "Adzan (" + sound + ")" : "Pengingat ibadah FaMa";
        NotificationChannel ch = new NotificationChannel(id, name, NotificationManager.IMPORTANCE_HIGH);
        AudioAttributes aa = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
        int raw = ctx.getResources().getIdentifier("adzan_" + sound, "raw", ctx.getPackageName());
        if ("adzan".equals(kind) && raw != 0) ch.setSound(Uri.parse("android.resource://" + ctx.getPackageName() + "/raw/adzan_" + sound), aa);
        else if (ctx.getResources().getIdentifier("notif_fama", "raw", ctx.getPackageName()) != 0) ch.setSound(Uri.parse("android.resource://" + ctx.getPackageName() + "/raw/notif_fama"), aa);
        else ch.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION), aa);
        ch.enableVibration(true);
        nm.createNotificationChannel(ch);
        return id;
    }

    static void show(Context ctx, Intent data) {
        String kind = data.getStringExtra("kind"); if (kind == null) kind = "adzan";
        String sound = data.getStringExtra("sound"); if (sound == null) sound = "notif";
        String title = data.getStringExtra("title"); if (title == null) title = "Waktunya sholat";
        String text = data.getStringExtra("text"); if (text == null) text = "";
        String route = data.getStringExtra("route"); if (route == null) route = "#/";
        /* adzan diputar layanan supaya tidak berhenti saat layar dibuka atau panel notifikasi ditarik */
        if ("adzan".equals(kind) && ctx.getResources().getIdentifier("adzan_" + sound, "raw", ctx.getPackageName()) != 0
                && AdzanService.start(ctx, sound, title, text, route)) {
            logHistory(ctx, kind, title, text, route);
            return;
        }
        String channel = ensureChannel(ctx, kind, sound);
        Intent open = new Intent(ctx, MainActivity.class);
        open.putExtra("route", route);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(ctx, route.hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(ctx, channel) : new Notification.Builder(ctx);
        b.setSmallIcon(R.drawable.ic_stat_fama).setContentTitle(title).setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setAutoCancel(true).setContentIntent(pi).setCategory(Notification.CATEGORY_REMINDER);
        if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        try { nm.notify(title.hashCode(), b.build()); } catch (SecurityException ignored) { }
        logHistory(ctx, kind, title, text, route);
    }

    /** Riwayat notifikasi yang sudah tampil, untuk halaman Notifikasi di aplikasi (maksimal 60). */
    static void logHistory(Context ctx, String kind, String title, String text, String route) {
        try {
            SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            JSONArray old = new JSONArray(sp.getString("history", "[]")), out = new JSONArray();
            JSONObject o = new JSONObject();
            o.put("t", System.currentTimeMillis()); o.put("kind", kind); o.put("title", title); o.put("text", text); o.put("route", route);
            out.put(o);
            for (int i = 0; i < old.length() && out.length() < 60; i++) out.put(old.get(i));
            sp.edit().putString("history", out.toString()).apply();
        } catch (Exception ignored) { }
    }

    /** json: [{"t": waktu dalam milidetik, "name": "Subuh"}, ...] */
    static void schedule(Context ctx, String json) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        for (int i = 0; i < MAX; i++) {
            PendingIntent old = PendingIntent.getBroadcast(ctx, BASE + i, new Intent(ctx, AdzanReceiver.class).setAction("id.fama.quran.ALARM_" + i),
                    PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
            if (old != null) { am.cancel(old); old.cancel(); }
            PendingIntent legacy = PendingIntent.getBroadcast(ctx, BASE + i, new Intent(ctx, AdzanReceiver.class),
                    PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
            if (legacy != null) { am.cancel(legacy); legacy.cancel(); }
        }
        sp.edit().putString("adzan", json).apply();
        try {
            JSONArray arr = new JSONArray(json);
            long now = System.currentTimeMillis();
            int n = 0;
            for (int i = 0; i < arr.length() && n < MAX; i++) {
                JSONObject o = arr.getJSONObject(i);
                long t = o.getLong("t");
                if (t <= now) continue;
                Intent it = new Intent(ctx, AdzanReceiver.class);
                it.setAction("id.fama.quran.ALARM_" + n);
                it.putExtra("kind", o.optString("kind", "adzan"));
                it.putExtra("sound", o.optString("sound", "notif"));
                it.putExtra("title", o.optString("title", o.optString("name", "Waktunya sholat")));
                it.putExtra("text", o.optString("text", ""));
                it.putExtra("route", o.optString("route", "#/"));
                PendingIntent pi = PendingIntent.getBroadcast(ctx, BASE + n, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
                if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi);
                else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi);
                n++;
            }
        } catch (Exception ignored) { }
    }
}
