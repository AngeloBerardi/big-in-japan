package io.github.angeloberardi.biginjapan;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.os.Build;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** Scarica la versione nuova dell'app dalla release del progetto e la installa sopra a quella vecchia.
    Android accetta l'aggiornamento solo se la firma è la stessa. */
public class Aggiorna extends BroadcastReceiver {
    private static final String DA = "https://github.com/AngeloBerardi/big-in-japan/releases/download/";

    interface Esito { void dice(String stato); }

    static void scarica(Context c, String url, Esito esito) {
        if (url == null || !url.startsWith(DA)) { esito.dice("errore"); return; }
        new Thread(() -> {
            PackageInstaller pi = c.getPackageManager().getPackageInstaller();
            int id = -1;
            try {
                HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
                h.setConnectTimeout(20000);
                h.setReadTimeout(60000);
                if (h.getResponseCode() != 200) throw new Exception("HTTP " + h.getResponseCode());
                PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                sp.setAppPackageName(c.getPackageName());
                if (Build.VERSION.SDK_INT >= 31) sp.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
                id = pi.createSession(sp);
                try (PackageInstaller.Session s = pi.openSession(id)) {
                    try (InputStream in = h.getInputStream(); OutputStream out = s.openWrite("app", 0, -1)) {
                        byte[] b = new byte[65536];
                        int n;
                        while ((n = in.read(b)) > 0) out.write(b, 0, n);
                        s.fsync(out);
                    }
                    int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                    s.commit(PendingIntent.getBroadcast(c, id, new Intent(c, Aggiorna.class), fl).getIntentSender());
                }
                esito.dice("pronto");
            } catch (Exception e) {
                if (id >= 0) try { pi.abandonSession(id); } catch (Exception x) { }
                esito.dice("errore");
            }
        }).start();
    }

    @Override
    public void onReceive(Context c, Intent i) {
        int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent chiedi = i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (chiedi != null) try { c.startActivity(chiedi.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e) { }
        } else if (st != PackageInstaller.STATUS_SUCCESS) MainActivity.evento("bij-aggiorna", "errore");
    }
}
