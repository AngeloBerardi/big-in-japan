package io.github.angeloberardi.biginjapan;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Contenitore a tutto schermo: apre il sito in una WebView, senza barra dell'indirizzo. */
public class MainActivity extends Activity {
    private static final String HOST = "angeloberardi.github.io";
    static final String URL = "https://" + HOST + "/big-in-japan/?app=android";
    static volatile boolean davanti = false;
    private static final int SCEGLI = 11;
    private static final long MASSIMO = 12L * 1024 * 1024;
    private static java.lang.ref.WeakReference<MainActivity> viva = new java.lang.ref.WeakReference<>(null);
    private WebView web;
    private ValueCallback<Uri[]> scelta;
    private File scatto;
    private final List<Uri> arrivati = new ArrayList<>();
    private String testoArrivato = null;

    /** Avvisa il sito con un evento della finestra (es. «bij-condivisi»). */
    static void evento(String nome, String dettaglio) {
        MainActivity a = viva.get();
        if (a == null) return;
        a.runOnUiThread(() -> a.web.evaluateJavascript("window.dispatchEvent(new CustomEvent(" + JSONObject.quote(nome) + ",{detail:" + JSONObject.quote(dettaglio) + "}))", null));
    }

    /** Ponte per il sito: notifiche, permesso, promemoria e impostazioni del controllo ad app chiusa. */
    private class Ponte {
        @JavascriptInterface public void notifica(String t, String b, String go) {
            Notifiche.mostra(MainActivity.this, Notifiche.ATTIVITA, (t + b).hashCode(), t, b, go);
        }
        @JavascriptInterface public String stato() {
            if (Notifiche.permesse(MainActivity.this)) return "granted";
            return Promemoria.pref(MainActivity.this).getBoolean("chiesto", false) ? "denied" : "default";
        }
        @JavascriptInterface public void permesso() {
            Promemoria.pref(MainActivity.this).edit().putBoolean("chiesto", true).apply();
            if (Build.VERSION.SDK_INT >= 33) runOnUiThread(() -> requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 2));
        }
        @JavascriptInterface public void programma(String json) { Promemoria.pianifica(MainActivity.this, json); }
        @JavascriptInterface public void config(String json) {
            Promemoria.pref(MainActivity.this).edit().putString("config", json).apply();
            Controllo.programma(MainActivity.this);
        }
        @JavascriptInterface public void visto(double t) {
            android.content.SharedPreferences p = Promemoria.pref(MainActivity.this);
            if ((long) t > p.getLong("visto", 0)) p.edit().putLong("visto", (long) t).apply();
        }

        /* ---- dalla versione 2: tutto quello che serve al sito, così l'app non va più reinstallata ---- */
        @JavascriptInterface public int versione() {
            try {
                PackageInfo i = getPackageManager().getPackageInfo(getPackageName(), 0);
                return i.versionCode;
            } catch (Exception e) { return 0; }
        }
        /** scarica e installa la versione nuova; l'esito arriva con l'evento «bij-aggiorna» */
        @JavascriptInterface public void aggiornaApp(String url) { Aggiorna.scarica(getApplicationContext(), url, st -> evento("bij-aggiorna", st)); }
        /** apre un file con l'app adatta del telefono; false se non ce n'è una */
        @JavascriptInterface public boolean apriFile(String b64, String nome, String mime) {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(scrivi(b64, nome), mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(i);
                return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public boolean condividiFile(String b64, String nome, String mime) {
            try {
                Uri u = scrivi(b64, nome);
                Intent i = new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                i.setClipData(ClipData.newRawUri(nome, u));
                startActivity(Intent.createChooser(i, null));
                return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public void condividiTesto(String testo) {
            try { startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, testo), null)); } catch (Exception e) { }
        }
        /** ai tornelli: luminosità al massimo e schermo sempre acceso */
        @JavascriptInterface public void luminosita(boolean piena) {
            runOnUiThread(() -> {
                WindowManager.LayoutParams p = getWindow().getAttributes();
                p.screenBrightness = piena ? 1f : WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE;
                getWindow().setAttributes(p);
                if (piena) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
        @JavascriptInterface public void vibra(int ms) {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null) return;
            int m = Math.max(1, Math.min(ms, 500));
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(m, VibrationEffect.DEFAULT_AMPLITUDE)); else v.vibrate(m);
        }
        /** quello che è arrivato con «Condividi» da un'altra app; si legge una volta sola */
        @JavascriptInterface public String condivisi() {
            JSONArray out = new JSONArray();
            List<Uri> l;
            String t;
            synchronized (arrivati) { l = new ArrayList<>(arrivati); arrivati.clear(); t = testoArrivato; testoArrivato = null; }
            try {
                if (t != null) out.put(new JSONObject().put("testo", t));
                for (Uri u : l) {
                    JSONObject o = leggi(u);
                    if (o != null) out.put(o);
                }
            } catch (Exception e) { }
            return out.toString();
        }
        /** piccola memoria dell'app per usi futuri del sito */
        @JavascriptInterface public void ricorda(String k, String v) { Promemoria.pref(MainActivity.this).edit().putString("sito:" + k, v).apply(); }
        @JavascriptInterface public String ricordato(String k) { return Promemoria.pref(MainActivity.this).getString("sito:" + k, ""); }
    }

    private Uri scrivi(String b64, String nome) throws Exception {
        File f = Archivio.file(this, nome);
        try (OutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(b64, Base64.DEFAULT)); }
        return Archivio.uri(this, f);
    }

    private JSONObject leggi(Uri u) throws Exception {
        String nome = "documento", mime = getContentResolver().getType(u);
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) nome = c.getString(0);
        } catch (Exception e) { }
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        try (InputStream in = getContentResolver().openInputStream(u)) {
            if (in == null) return null;
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) > 0) {
                b.write(buf, 0, n);
                if (b.size() > MASSIMO) return new JSONObject().put("nome", nome).put("troppo", true);
            }
        } catch (Exception e) { return null; }
        return new JSONObject().put("nome", nome).put("mime", mime == null ? "application/octet-stream" : mime).put("b64", Base64.encodeToString(b.toByteArray(), Base64.NO_WRAP));
    }

    /** Smista l'intent: «Condividi», link del gruppo, link al sito. Restituisce l'indirizzo da aprire, o null. */
    @SuppressWarnings("deprecation")
    private String smista(Intent i) {
        if (i == null) return null;
        String az = i.getAction();
        if (Intent.ACTION_SEND.equals(az) || Intent.ACTION_SEND_MULTIPLE.equals(az)) {
            synchronized (arrivati) {
                if (Intent.ACTION_SEND.equals(az)) {
                    Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
                    if (u != null) arrivati.add(u); else testoArrivato = i.getStringExtra(Intent.EXTRA_TEXT);
                } else {
                    ArrayList<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                    if (l != null) arrivati.addAll(l);
                }
            }
            return null;
        }
        Uri u = i.getData();
        if (u == null) return null;
        if ("biginjapan".equals(u.getScheme()) && u.getLastPathSegment() != null) return URL + "#gruppo=" + Uri.encode(u.getLastPathSegment());
        return HOST.equals(u.getHost()) && "https".equals(u.getScheme()) ? u.toString() : null;
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        viva = new java.lang.ref.WeakReference<>(this);
        Window w = getWindow();
        w.setStatusBarColor(Color.parseColor("#E2412B"));
        w.setNavigationBarColor(Color.parseColor("#E2412B"));
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setGeolocationEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        Notifiche.canali(this);
        web.addJavascriptInterface(new Ponte(), "BIJAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }
            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (!r.isForMainFrame()) return;
                v.loadDataWithBaseURL(null, "<!doctype html><meta name=viewport content='width=device-width'><body style='font:16px sans-serif;margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;padding:24px;background:#fcfbf8;color:#1f1b16'>"
                        + "<h2 style='margin:0 0 8px'>Serve la rete</h2><p style='margin:0 0 20px'>La prima apertura scarica il viaggio sul telefono.<br>Poi l'app funziona anche senza rete.</p>"
                        + "<a href='" + URL + "' style='background:#1f1b16;color:#fff;padding:14px 22px;border-radius:12px;text-decoration:none'>Riprova</a>", "text/html", "UTF-8", null);
            }
            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                cb.invoke(origin, true, false);
            }
            /** caricamento di file dal sito: galleria e documenti, più la fotocamera */
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (scelta != null) scelta.onReceiveValue(null);
                scelta = cb;
                scatto = null;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                List<String> tipi = new ArrayList<>();
                boolean foto = false;
                for (String t : p.getAcceptTypes()) if (t != null && t.contains("/")) { tipi.add(t); foto |= t.startsWith("image/"); }
                if (tipi.size() == 1) i.setType(tipi.get(0));
                else if (tipi.size() > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, tipi.toArray(new String[0]));
                Intent menu = Intent.createChooser(i, null);
                if (foto) {
                    scatto = Archivio.file(MainActivity.this, "foto-" + System.currentTimeMillis() + ".jpg");
                    Uri u = Archivio.uri(MainActivity.this, scatto);
                    Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, u)
                            .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    cam.setClipData(ClipData.newRawUri("foto", u));
                    menu.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{cam});
                }
                try { startActivityForResult(menu, SCEGLI); } catch (Exception e) { scelta = null; return false; }
                return true;
            }
        });
        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, 1);
        String dove = b == null ? smista(getIntent()) : null; // ricreata: l'intent è già stato usato
        web.loadUrl(dove != null ? dove : URL);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent d) {
        super.onActivityResult(req, res, d);
        if (req != SCEGLI || scelta == null) return;
        List<Uri> l = new ArrayList<>();
        if (res == RESULT_OK) {
            if (d != null && d.getClipData() != null) for (int k = 0; k < d.getClipData().getItemCount(); k++) l.add(d.getClipData().getItemAt(k).getUri());
            else if (d != null && d.getData() != null) l.add(d.getData());
            if (l.isEmpty() && scatto != null && scatto.length() > 0) l.add(Archivio.uri(this, scatto));
        }
        scelta.onReceiveValue(l.isEmpty() ? null : l.toArray(new Uri[0]));
        scelta = null;
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String dove = smista(i);
        if (dove != null) web.loadUrl(dove); else evento("bij-condivisi", "");
    }

    @Override
    protected void onResume() { super.onResume(); davanti = true; Promemoria.pref(this).edit().putLong("visto", System.currentTimeMillis()).apply(); }

    @Override
    protected void onPause() { super.onPause(); davanti = false; Promemoria.pref(this).edit().putLong("visto", System.currentTimeMillis()).apply(); }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
