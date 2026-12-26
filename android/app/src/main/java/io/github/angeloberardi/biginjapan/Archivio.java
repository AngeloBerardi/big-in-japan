package io.github.angeloberardi.biginjapan;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import android.webkit.MimeTypeMap;
import java.io.File;
import java.io.FileNotFoundException;

/** File di passaggio (cache/file): documenti aperti con un'altra app e foto scattate per un modulo. */
public class Archivio extends ContentProvider {
    static File cartella(Context c) {
        File d = new File(c.getCacheDir(), "file");
        d.mkdirs();
        return d;
    }

    static File file(Context c, String nome) {
        String n = nome == null ? "" : nome.replaceAll("[^A-Za-z0-9._ -]", "_").replaceAll("^\\.+", "");
        if (n.isEmpty()) n = "documento";
        return new File(cartella(c), n.length() > 90 ? n.substring(n.length() - 90) : n);
    }

    static Uri uri(Context c, File f) {
        return new Uri.Builder().scheme("content").authority(c.getPackageName() + ".file").appendPath(f.getName()).build();
    }

    private File da(Uri u) throws FileNotFoundException {
        String n = u.getLastPathSegment();
        if (n == null || n.contains("/") || n.contains("..")) throw new FileNotFoundException();
        return new File(cartella(getContext()), n);
    }

    @Override public boolean onCreate() { return true; }

    @Override public ParcelFileDescriptor openFile(Uri u, String modo) throws FileNotFoundException {
        return ParcelFileDescriptor.open(da(u), ParcelFileDescriptor.parseMode(modo));
    }

    @Override public String getType(Uri u) {
        String n = u.getLastPathSegment();
        String e = n == null || n.lastIndexOf('.') < 0 ? "" : n.substring(n.lastIndexOf('.') + 1).toLowerCase();
        String m = MimeTypeMap.getSingleton().getMimeTypeFromExtension(e);
        return m == null ? "application/octet-stream" : m;
    }

    @Override public Cursor query(Uri u, String[] col, String s, String[] a, String o) {
        String[] c = col == null ? new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE} : col;
        MatrixCursor m = new MatrixCursor(c, 1);
        try {
            File f = da(u);
            Object[] r = new Object[c.length];
            for (int i = 0; i < c.length; i++)
                r[i] = OpenableColumns.DISPLAY_NAME.equals(c[i]) ? f.getName() : OpenableColumns.SIZE.equals(c[i]) ? (Object) f.length() : null;
            m.addRow(r);
        } catch (FileNotFoundException e) { }
        return m;
    }

    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
