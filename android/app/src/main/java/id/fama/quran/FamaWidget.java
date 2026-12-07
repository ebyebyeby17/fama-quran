package id.fama.quran;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** Widget layar utama ukuran 4x2 (bisa dikecilkan ke 2x2): sholat berikutnya, hitung mundur, tanggal Hijriah, dan jadwal hari ini. */
public class FamaWidget extends AppWidgetProvider {
    static final String PREF = "fama_widget";
    static final String[] KEYS = {"fajr", "dhuhr", "asr", "maghrib", "isha"};
    static final String[] NAMES = {"Subuh", "Dzuhur", "Ashar", "Maghrib", "Isya"};
    static final int[] TIME_IDS = {R.id.w_t1, R.id.w_t2, R.id.w_t3, R.id.w_t4, R.id.w_t5};
    static final int[] NAME_IDS = {R.id.w_n1, R.id.w_n2, R.id.w_n3, R.id.w_n4, R.id.w_n5};
    static final String[] HMONTH = {"Muharram", "Safar", "Rabiul Awal", "Rabiul Akhir", "Jumadil Awal", "Jumadil Akhir", "Rajab", "Sya'ban", "Ramadhan", "Syawal", "Dzulqa'dah", "Dzulhijjah"};

    public static void save(Context ctx, String json) {
        ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE).edit().putString("data", json).apply();
        refresh(ctx);
    }

    public static void refresh(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        int[] ids = m.getAppWidgetIds(new ComponentName(ctx, FamaWidget.class));
        for (int id : ids) render(ctx, m, id);
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager m, int[] ids) { for (int id : ids) render(ctx, m, id); }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager m, int id, Bundle o) { render(ctx, m, id); }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        if ("id.fama.quran.WIDGET_TICK".equals(intent.getAction())) refresh(ctx);
    }

    static String hijri() {
        try {
            android.icu.util.IslamicCalendar c = new android.icu.util.IslamicCalendar();
            c.setCalculationType(android.icu.util.IslamicCalendar.CalculationType.ISLAMIC_UMALQURA);
            c.setTimeInMillis(System.currentTimeMillis());
            return c.get(android.icu.util.Calendar.DAY_OF_MONTH) + " " + HMONTH[c.get(android.icu.util.Calendar.MONTH)] + " " + c.get(android.icu.util.Calendar.YEAR) + " H";
        } catch (Throwable e) { return ""; }
    }

    static void render(Context ctx, AppWidgetManager m, int id) {
        RemoteViews wide = build(ctx, R.layout.widget_fama, true), small = build(ctx, R.layout.widget_fama_small, false);
        if (Build.VERSION.SDK_INT >= 31) {
            Map<SizeF, RemoteViews> map = new HashMap<>();
            map.put(new SizeF(110f, 100f), small);
            map.put(new SizeF(230f, 100f), wide);
            m.updateAppWidget(id, new RemoteViews(map));
        } else {
            int w = m.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250);
            m.updateAppWidget(id, w >= 230 ? wide : small);
        }
    }

    static RemoteViews build(Context ctx, int layout, boolean isWide) {
        SharedPreferences p = ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis(), next = 0;
        String nextName = null, loc = "";
        RemoteViews v = new RemoteViews(ctx.getPackageName(), layout);
        SimpleDateFormat hm = new SimpleDateFormat("HH:mm", new Locale("id"));
        try {
            JSONObject d = new JSONObject(p.getString("data", "{}"));
            JSONArray days = d.optJSONArray("days");
            loc = d.optString("city", d.optString("loc", ""));
            if (days != null) {
                boolean shown = false;
                for (int i = 0; i < days.length(); i++) {
                    JSONObject day = days.getJSONObject(i);
                    if (isWide && !shown && isToday(day.optLong("fajr"))) {
                        for (int k = 0; k < KEYS.length; k++) { long t = day.optLong(KEYS[k]); v.setTextViewText(TIME_IDS[k], t > 0 ? hm.format(t) : "--:--"); }
                        shown = true;
                    }
                    if (next == 0) for (int k = 0; k < KEYS.length; k++) { long t = day.optLong(KEYS[k]); if (t > now) { next = t; nextName = NAMES[k]; break; } }
                }
            }
            if (isWide) for (int k = 0; k < KEYS.length; k++) {
                boolean on = NAMES[k].equals(nextName);
                v.setTextColor(NAME_IDS[k], on ? 0xFFCFAE62 : 0xFFB9A8E3);
                v.setTextColor(TIME_IDS[k], on ? 0xFFCFAE62 : 0xFFEEE8FA);
            }
        } catch (Exception ignored) { }

        v.setTextViewText(R.id.w_loc, loc.isEmpty() ? "FaMa Qur'an" : loc);
        if (next > 0) {
            v.setTextViewText(R.id.w_next, nextName);
            v.setTextViewText(R.id.w_time, isWide ? nextName + " " + hm.format(next) : hm.format(next));
            v.setChronometer(R.id.w_cd, SystemClock.elapsedRealtime() + (next - now), null, true);
            v.setChronometerCountDown(R.id.w_cd, true);
            v.setViewVisibility(R.id.w_cd, View.VISIBLE);
            schedule(ctx, next + 1500);
        } else {
            v.setTextViewText(R.id.w_next, "Jadwal sholat");
            v.setTextViewText(R.id.w_time, isWide ? "Buka FaMa, atur lokasi" : "--:--");
            v.setViewVisibility(R.id.w_cd, View.GONE);
        }
        if (isWide) v.setTextViewText(R.id.w_hijri, hijri());
        Intent open = new Intent(ctx, MainActivity.class).putExtra("route", "#/ibadah").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(ctx, 41, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        return v;
    }

    static boolean isToday(long t) {
        if (t <= 0) return false;
        SimpleDateFormat f = new SimpleDateFormat("yyyyMMdd", Locale.US);
        return f.format(t).equals(f.format(System.currentTimeMillis()));
    }

    static void schedule(Context ctx, long at) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(ctx, FamaWidget.class).setAction("id.fama.quran.WIDGET_TICK");
        PendingIntent pi = PendingIntent.getBroadcast(ctx, 43, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        try { am.setAndAllowWhileIdle(AlarmManager.RTC, at, pi); } catch (Exception e) { am.set(AlarmManager.RTC, at, pi); }
    }
}
