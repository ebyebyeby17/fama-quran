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

    static final String CHANNEL = "adzan";
    static final String PREFS = "fama";
    private static final int BASE = 1000, MAX = 64;

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action) || "android.intent.action.MY_PACKAGE_REPLACED".equals(action)) {
            String json = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("adzan", "[]");
            schedule(ctx, json);
            return;
        }
        String name = intent.getStringExtra("name");
        if (name == null) name = "sholat";
        show(ctx, name);
    }

    static void ensureChannel(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Adzan", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("Pengingat waktu sholat");
        Uri sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        int raw = ctx.getResources().getIdentifier("adzan", "raw", ctx.getPackageName());
        if (raw != 0) sound = Uri.parse("android.resource://" + ctx.getPackageName() + "/" + raw);
        ch.setSound(sound, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build());
        ch.enableVibration(true);
        nm.createNotificationChannel(ch);
    }

    static void show(Context ctx, String name) {
        ensureChannel(ctx);
        Intent open = new Intent(ctx, MainActivity.class);
        open.putExtra("route", "#/ibadah");
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(ctx, 7, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(ctx, CHANNEL) : new Notification.Builder(ctx);
        b.setSmallIcon(R.drawable.ic_stat_fama)
                .setContentTitle("Waktunya sholat " + name)
                .setContentText("Allahu Akbar. Yuk ambil wudhu dan sholat tepat waktu.")
                .setAutoCancel(true)
                .setContentIntent(pi)
                .setCategory(Notification.CATEGORY_REMINDER);
        if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        try { nm.notify(name.hashCode(), b.build()); } catch (SecurityException ignored) { }
    }

    /** json: [{"t": waktu dalam milidetik, "name": "Subuh"}, ...] */
    static void schedule(Context ctx, String json) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        for (int i = 0; i < MAX; i++) {
            PendingIntent old = PendingIntent.getBroadcast(ctx, BASE + i, new Intent(ctx, AdzanReceiver.class),
                    PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
            if (old != null) { am.cancel(old); old.cancel(); }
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
                it.putExtra("name", o.optString("name", "sholat"));
                PendingIntent pi = PendingIntent.getBroadcast(ctx, BASE + n, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
                if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi);
                else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi);
                n++;
            }
        } catch (Exception ignored) { }
    }
}
