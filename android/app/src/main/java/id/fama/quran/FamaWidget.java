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
    /* urutan baris: Subuh, Syuruk, Dhuha, Dzuhur, Ashar, Maghrib, Isya. PRAY = baris yang dihitung mundur */
    static final String[] KEYS = {"fajr", "sunrise", "dhuha", "dhuhr", "asr", "maghrib", "isha"};
    static final String[] NAMES = {"Subuh", "Syuruk", "Dhuha", "Dzuhur", "Ashar", "Maghrib", "Isya"};
    static final boolean[] PRAY = {true, false, false, true, true, true, true};
    static final int[] TIME_IDS = {R.id.w_t1, R.id.w_t2, R.id.w_t3, R.id.w_t4, R.id.w_t5, R.id.w_t6, R.id.w_t7};
    static final int[] NAME_IDS = {R.id.w_n1, R.id.w_n2, R.id.w_n3, R.id.w_n4, R.id.w_n5, R.id.w_n6, R.id.w_n7};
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
        RemoteViews full = build(ctx, lt ? R.layout.widget_fama_light : R.layout.widget_fama, true, lt),
                mid = build(ctx, lt ? R.layout.widget_fama_light_mid : R.layout.widget_fama_mid, true, lt),
                small = build(ctx, lt ? R.layout.widget_fama_light_small : R.layout.widget_fama_small, false, lt);
        if (Build.VERSION.SDK_INT >= 31) {
            Map<SizeF, RemoteViews> map = new HashMap<>();
            map.put(new SizeF(110f, 100f), small);
            map.put(new SizeF(230f, 100f), mid);
            map.put(new SizeF(230f, 205f), full);
            m.updateAppWidget(id, new RemoteViews(map));
        } else {
            Bundle o = m.getAppWidgetOptions(id);
            int w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250), h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 220);
            m.updateAppWidget(id, w < 230 ? small : h >= 205 ? full : mid);
        }
    }

    static final int[] ROW_IDS = {R.id.w_r1, R.id.w_r2, R.id.w_r3, R.id.w_r4, R.id.w_r5, R.id.w_r6, R.id.w_r7};
    static final String[] DAYS = {"Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"};
    static final String[] MONTHS = {"Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"};
    /* warna dasar tiap baris (nama dan jam): Syuruk dan Dhuha diberi warna khusus seperti contoh */
    static final int[] ROW_DARK = {0xFFF2F4F8, 0xFFF5A33B, 0xFF4FB3E8, 0xFFF2F4F8, 0xFFF2F4F8, 0xFFF2F4F8, 0xFFF2F4F8};
    static final int[] ROW_LIGHT = {0xFF2A2240, 0xFFB86E14, 0xFF2A78AD, 0xFF2A2240, 0xFF2A2240, 0xFF2A2240, 0xFF2A2240};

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
                    if (next == 0) for (int k = 0; k < KEYS.length; k++) { if (!PRAY[k]) continue; long t = day.optLong(KEYS[k]); if (t > now) { next = t; nextName = NAMES[k]; break; } }
                }
            }
        } catch (Exception ignored) { }

        if (isWide) for (int k = 0; k < KEYS.length; k++) {
            boolean on = NAMES[k].equals(nextName);
            v.setInt(ROW_IDS[k], "setBackgroundResource", on ? (lt ? R.drawable.widget_row_light : R.drawable.widget_row_dark) : R.drawable.widget_row_none);
            int c = on ? (lt ? 0xFF54409F : 0xFFFFFFFF) : (lt ? ROW_LIGHT[k] : ROW_DARK[k]);
            v.setTextColor(NAME_IDS[k], c);
            v.setTextColor(TIME_IDS[k], c);
        }
        v.setTextViewText(R.id.w_loc, loc);
        if (next > 0) {
            v.setTextViewText(R.id.w_next, nextName.toUpperCase(new Locale("id")));
            if (isWide) v.setTextViewText(R.id.w_sub, "Menuju " + nextName + " · " + hm.format(next));
            else v.setTextViewText(R.id.w_time, "Menuju " + nextName + " " + hm.format(next));
            v.setChronometer(R.id.w_cd, SystemClock.elapsedRealtime() + (next - now), null, true);
            v.setChronometerCountDown(R.id.w_cd, true);
            v.setViewVisibility(R.id.w_cd, View.VISIBLE);
            schedule(ctx, next + 1500);
        } else {
            v.setTextViewText(R.id.w_next, "JADWAL");
            if (isWide) v.setTextViewText(R.id.w_sub, "Buka FaMa, atur lokasi di Ibadah");
            else v.setTextViewText(R.id.w_time, "Buka FaMa");
            v.setViewVisibility(R.id.w_cd, View.GONE);
        }
        if (isWide) {
            java.util.Calendar c = java.util.Calendar.getInstance();
            String masehi = DAYS[c.get(java.util.Calendar.DAY_OF_WEEK) - 1] + ", " + c.get(java.util.Calendar.DAY_OF_MONTH) + " " + MONTHS[c.get(java.util.Calendar.MONTH)] + " " + c.get(java.util.Calendar.YEAR) + " M";
            String h = hijri();
            v.setTextViewText(R.id.w_hijri, h.isEmpty() ? masehi : masehi + " •\n" + h);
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
