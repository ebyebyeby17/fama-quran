package id.fama.quran;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.SystemClock;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Locale;

/** Widget layar utama: sholat berikutnya dengan hitung mundur, jadwal hari ini, dan target hafalan. */
public class FamaWidget extends AppWidgetProvider {
    static final String PREF = "fama_widget";
    static final String[] KEYS = {"fajr", "dhuhr", "asr", "maghrib", "isha"};
    static final String[] NAMES = {"Subuh", "Dzuhur", "Ashar", "Maghrib", "Isya"};
    static final int[] TIME_IDS = {R.id.w_t1, R.id.w_t2, R.id.w_t3, R.id.w_t4, R.id.w_t5};
    static final int[] NAME_IDS = {R.id.w_n1, R.id.w_n2, R.id.w_n3, R.id.w_n4, R.id.w_n5};

    /** Dipanggil dari aplikasi setiap kali data jadwal atau target berubah. */
    public static void save(Context ctx, String json) {
        ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE).edit().putString("data", json).apply();
        refresh(ctx);
    }

    public static void refresh(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        int[] ids = m.getAppWidgetIds(new ComponentName(ctx, FamaWidget.class));
        if (ids.length > 0) render(ctx, m, ids);
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager m, int[] ids) { render(ctx, m, ids); }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        if ("id.fama.quran.WIDGET_TICK".equals(intent.getAction())) refresh(ctx);
    }

    static void render(Context ctx, AppWidgetManager m, int[] ids) {
        SharedPreferences p = ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis(), next = 0;
        String nextName = null;
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_fama);
        SimpleDateFormat hm = new SimpleDateFormat("HH:mm", new Locale("id"));
        try {
            JSONObject d = new JSONObject(p.getString("data", "{}"));
            JSONArray days = d.optJSONArray("days");
            v.setTextViewText(R.id.w_loc, d.optString("loc", "FaMa Qur'an"));
            int done = d.optInt("done", 0), goal = Math.max(1, d.optInt("goal", 5));
            v.setTextViewText(R.id.w_target, "Target hafalan " + done + "/" + goal + " ayat");
            v.setProgressBar(R.id.w_bar, goal, Math.min(done, goal), false);
            if (days != null) {
                for (int i = 0; i < days.length() && next == 0; i++) {
                    JSONObject day = days.getJSONObject(i);
                    if (i == 0 || isToday(day.optLong("fajr"))) {
                        for (int k = 0; k < KEYS.length; k++) {
                            long t = day.optLong(KEYS[k]);
                            v.setTextViewText(TIME_IDS[k], t > 0 ? hm.format(t) : "--:--");
                        }
                    }
                    for (int k = 0; k < KEYS.length; k++) {
                        long t = day.optLong(KEYS[k]);
                        if (t > now) { next = t; nextName = NAMES[k]; break; }
                    }
                }
            }
            for (int k = 0; k < KEYS.length; k++) {
                boolean on = NAMES[k].equals(nextName);
                v.setInt(NAME_IDS[k], "setTextColor", on ? 0xFF54409F : 0xFF6B6480);
                v.setInt(TIME_IDS[k], "setTextColor", on ? 0xFF54409F : 0xFF2A2240);
            }
        } catch (Exception ignored) { }

        if (next > 0) {
            v.setTextViewText(R.id.w_next, "Menuju " + nextName);
            v.setTextViewText(R.id.w_time, hm.format(next));
            v.setChronometer(R.id.w_cd, SystemClock.elapsedRealtime() + (next - now), null, true);
            v.setChronometerCountDown(R.id.w_cd, true);
            v.setViewVisibility(R.id.w_cd, android.view.View.VISIBLE);
            schedule(ctx, next + 1500);
        } else {
            v.setTextViewText(R.id.w_next, "Jadwal sholat");
            v.setTextViewText(R.id.w_time, "--:--");
            v.setViewVisibility(R.id.w_cd, android.view.View.GONE);
            v.setTextViewText(R.id.w_loc, "Buka FaMa lalu atur lokasi di Ibadah");
        }

        Intent open = new Intent(ctx, MainActivity.class).putExtra("route", "#/ibadah").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(ctx, 41, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        Intent home = new Intent(ctx, MainActivity.class).putExtra("route", "#/setor").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        v.setOnClickPendingIntent(R.id.w_setor, PendingIntent.getActivity(ctx, 42, home, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        m.updateAppWidget(ids, v);
    }

    static boolean isToday(long t) {
        if (t <= 0) return false;
        SimpleDateFormat f = new SimpleDateFormat("yyyyMMdd", Locale.US);
        return f.format(t).equals(f.format(System.currentTimeMillis()));
    }

    /** Memperbarui widget tepat setelah waktu sholat lewat, supaya pindah ke sholat berikutnya. */
    static void schedule(Context ctx, long at) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(ctx, FamaWidget.class).setAction("id.fama.quran.WIDGET_TICK");
        PendingIntent pi = PendingIntent.getBroadcast(ctx, 43, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        try { am.setAndAllowWhileIdle(AlarmManager.RTC, at, pi); } catch (Exception e) { am.set(AlarmManager.RTC, at, pi); }
    }
}
