package id.fama.quran;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Setelah FaMa diperbarui: tampilkan notifikasi untuk membuka kembali, dan jadwalkan ulang adzan serta widget. */
public class UpdatedReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (!Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) return;
        try {
            String json = ctx.getSharedPreferences(AdzanReceiver.PREFS, Context.MODE_PRIVATE).getString("adzan", "[]");
            AdzanReceiver.schedule(ctx, json);
        } catch (Exception ignored) { }
        FamaWidget.refresh(ctx);
        String v = "";
        try { v = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0).versionName; } catch (Exception ignored) { }
        Intent i = new Intent(ctx, AdzanReceiver.class);
        i.putExtra("kind", "pengingat").putExtra("title", "FaMa sudah diperbarui").putExtra("text", "Versi " + v + " siap dipakai. Ketuk untuk membuka FaMa.").putExtra("route", "#/");
        AdzanReceiver.show(ctx, i);
    }
}
