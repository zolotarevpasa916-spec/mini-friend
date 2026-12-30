package com.iwt.minifriend;

import android.app.Activity;
import android.content.Intent;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.io.*;
import java.util.Arrays;
import org.json.JSONObject;

public class SpriteBridge {
    public static final int PICK = 501;

    private final Activity activity;
    private final WebView web;
    private String pending;

    public SpriteBridge(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
    }

    @JavascriptInterface
    public void pick(String id) {
        if (!Arrays.asList(
            "kuroko","kagami","aomine","akashi",
            "kaneki","splash","logo").contains(id)) return;

        activity.runOnUiThread(() -> {
            pending = id;

            Intent intent = new Intent(
                Intent.ACTION_OPEN_DOCUMENT);
            intent.setType("image/png");
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            activity.startActivityForResult(intent, PICK);
        });
    }

    public void importSprite(Uri uri) {
        String id = pending;
        if (id == null) return;

        pending = null;

        new Thread(() -> {
            boolean success = false;

            File directory = new File(
                activity.getFilesDir(), "sprites");
            directory.mkdirs();

            File temp = new File(directory, id + ".tmp");
            File output = new File(directory, id + ".png");

            try (
                InputStream in = activity.getContentResolver()
                    .openInputStream(uri);
                FileOutputStream out = new FileOutputStream(temp)
            ) {
                byte[] buffer = new byte[8192];
                long total = 0;
                int read;

                while ((read = in.read(buffer)) != -1) {
                    total += read;
                    if (total > 25000000L)
                        throw new IOException("Image too large");
                    out.write(buffer, 0, read);
                }

                out.flush();

                BitmapFactory.Options options =
                    new BitmapFactory.Options();
                options.inJustDecodeBounds = true;

                BitmapFactory.decodeFile(
                    temp.getAbsolutePath(), options);

                if (options.outWidth < 1 ||
                    options.outHeight < 1) {
                    throw new IOException("Invalid image");
                }

                if (output.exists() && !output.delete())
                    throw new IOException("Cannot replace image");

                success = temp.renameTo(output);

            } catch (Exception ignored) {
                temp.delete();
            }

            final boolean ok = success;

            activity.runOnUiThread(() ->
                web.evaluateJavascript(
                    "window.assetImported(" +
                    JSONObject.quote(id) + "," + ok + ")",
                    null
                )
            );
        }).start();
    }
}
