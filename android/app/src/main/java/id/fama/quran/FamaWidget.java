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

    boolean light() { return false; }

    public static void refresh(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        for (int id : m.getAppWidgetIds(new ComponentName(ctx, FamaWidget.class))) render(ctx, m, id, false);
        for (int id : m.getAppWidgetIds(new ComponentName(ctx, FamaWidgetLight.class))) render(ctx, m, id, true);
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager m, int[] ids) { for (int id : ids) render(ctx, m, id, light()); }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager m, int id, Bundle o) { render(ctx, m, id, light()); }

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

    static void render(Context ctx, AppWidgetManager m, int id, boolean lt) {
        RemoteViews wide = build(ctx, lt ? R.layout.widget_fama_light : R.layout.widget_fama, true, lt),
                small = build(ctx, lt ? R.layout.widget_fama_light_small : R.layout.widget_fama_small, false, lt);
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

    static final int[] ROW_IDS = {R.id.w_r1, R.id.w_r2, R.id.w_r3, R.id.w_r4, R.id.w_r5};
    static final int[] ICON_IDS = {R.id.w_i1, R.id.w_i2, R.id.w_i3, R.id.w_i4, R.id.w_i5};
    static final String[] DAYS = {"Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"};

    static RemoteViews build(Context ctx, int layout, boolean isWide, boolean lt) {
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
                v.setInt(ROW_IDS[k], "setBackgroundResource", on ? (lt ? R.drawable.widget_row_light : R.drawable.widget_row_dark) : R.drawable.widget_row_none);
                if (lt) {
                    v.setTextColor(NAME_IDS[k], on ? 0xFFFFFFFF : 0xFF54409F);
                    v.setTextColor(TIME_IDS[k], on ? 0xFFFFFFFF : 0xFF2A2240);
                    v.setInt(ICON_IDS[k], "setColorFilter", on ? 0xFFFFFFFF : 0xFF8A7BB8);
                } else {
                    v.setTextColor(NAME_IDS[k], on ? 0xFFE8C77E : 0xFFEEE8FA);
                    v.setTextColor(TIME_IDS[k], on ? 0xFFE8C77E : 0xFFEEE8FA);
                }
            }
        } catch (Exception ignored) { }

        v.setTextViewText(R.id.w_loc, loc);
        if (next > 0) {
            if (!(isWide && lt)) v.setTextViewText(R.id.w_next, nextName);
            if (!isWide) v.setTextViewText(R.id.w_time, hm.format(next));
            else if (lt) v.setTextViewText(R.id.w_time, "Menuju " + nextName + " · " + hm.format(next));
            v.setChronometer(R.id.w_cd, SystemClock.elapsedRealtime() + (next - now), null, true);
            v.setChronometerCountDown(R.id.w_cd, true);
            v.setViewVisibility(R.id.w_cd, View.VISIBLE);
            schedule(ctx, next + 1500);
        } else {
            if (!(isWide && lt)) v.setTextViewText(R.id.w_next, "Jadwal sholat");
            if (isWide && lt) v.setTextViewText(R.id.w_time, "Buka FaMa, atur lokasi di Ibadah");
            else if (!isWide) v.setTextViewText(R.id.w_time, "--:--");
            else v.setTextViewText(R.id.w_hijri, "Buka FaMa, atur lokasi");
            v.setViewVisibility(R.id.w_cd, View.GONE);
        }
        if (isWide && (next > 0 || lt)) {
            String h = hijri();
            if (lt) h = DAYS[java.util.Calendar.getInstance().get(java.util.Calendar.DAY_OF_WEEK) - 1] + ", " + h;
            v.setTextViewText(R.id.w_hijri, h);
        }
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
