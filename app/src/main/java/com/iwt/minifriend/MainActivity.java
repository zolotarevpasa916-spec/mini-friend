package com.iwt.minifriend;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import java.io.*;
import java.util.Collections;

public class MainActivity extends Activity {
    private WebView web;
    private SpriteBridge bridge;
    private OverlayController companion;
    private LocalFriend localFriend;

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);

        web = new WebView(this);
        setContentView(web);

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);

        bridge = new SpriteBridge(this, web);
        web.addJavascriptInterface(bridge, "NativeArt");
        companion=new OverlayController(this,web);
        web.addJavascriptInterface(companion,"Companion");
        localFriend = new LocalFriend(this, web);
        web.addJavascriptInterface(localFriend,"LocalFriend");
        web.setWebChromeClient(new WebChromeClient());

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(
                    WebView view, WebResourceRequest request) {
                return !"mini-friend.local".equals(
                    request.getUrl().getHost());
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(
                    WebView view, WebResourceRequest request) {

                Uri uri = request.getUrl();

                if (!"mini-friend.local".equals(uri.getHost())) {
                    return missing();
                }

                String path = uri.getPath();
                if (path == null || path.contains("..")) {
                    return missing();
                }

                path = path.replaceFirst("^/", "");

                try {
                    InputStream stream;

                    if (path.startsWith("sprites/")) {
                        File file = new File(
                            getFilesDir(), path);
                        stream = file.exists()
                            ? new FileInputStream(file)
                            : getAssets().open(path);
                    } else {
                        stream = getAssets().open(path);
                    }

                    return new WebResourceResponse(
                        mime(path),
                        path.endsWith(".png") ? null : "UTF-8",
                        200, "OK",
                        Collections.singletonMap(
                            "Cache-Control", "no-store"),
                        stream
                    );

                } catch (Exception e) {
                    return missing();
                }
            }
        });

        web.loadUrl("https://mini-friend.local/index.html");
    }

    private String mime(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".js")) return "application/javascript";
        if (path.endsWith(".png")) return "image/png";
        return "text/plain";
    }

    private WebResourceResponse missing() {
        return new WebResourceResponse(
            "text/plain", "UTF-8", 404, "Not Found",
            Collections.emptyMap(),
            new ByteArrayInputStream(new byte[0])
        );
    }

    @Override
    protected void onActivityResult(
            int request, int result, Intent data) {
        super.onActivityResult(request, result, data);

        if (request == LocalFriend.PICK_MODEL) {
            localFriend.onModelPicked(result, data);
            return;
        }

        if (request == SpriteBridge.PICK
                && result == RESULT_OK
                && data != null
                && data.getData() != null) {
            bridge.importSprite(data.getData());
        }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript(
            "window.goBack ? window.goBack() : false",
            result -> {
                if ("false".equals(result)) finish();
            }
        );
    }

    @Override
    protected void onDestroy() {
        if(localFriend!=null)localFriend.close();
        web.destroy();
        super.onDestroy();
    }
    @Override protected void onResume(){
        super.onResume();
        if(companion!=null)companion.resume();
    }
    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if(localFriend!=null)localFriend.onPermission(request, results);
    }
}
