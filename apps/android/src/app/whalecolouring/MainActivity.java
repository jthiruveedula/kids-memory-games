package app.whalecolouring;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/** One screen: the colouring pages that ship inside the app, shown in a web view. */
public class MainActivity extends Activity {
    // A made-up https address that only this app answers. Keep it: saved pictures belong to it.
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/coloring/index.html";
    private static final int CHOOSE = 1;

    private WebView web;
    private ValueCallback<Uri[]> chosen;
    private boolean printing;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);      // settings
        s.setDatabaseEnabled(true);        // pictures and painters, in IndexedDB
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setUseWideViewPort(true);        // lets the page's own viewport line decide the width
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new Chooser());
        // A long press is a child resting a finger, not a request to copy something.
        web.setLongClickable(false);
        web.setOnLongClickListener(v -> true);
        web.setHapticFeedbackEnabled(false);
        setContentView(web);
        if (state == null || web.restoreState(state) == null) web.loadUrl(START);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onResume() {
        super.onResume();
        printing = false;
        web.onResume();
        web.evaluateJavascript("window.__app && window.__app.resume()", null);
    }

    @Override
    protected void onPause() {
        web.evaluateJavascript("window.__app && window.__app.pause()", null);
        super.onPause();
    }

    @Override
    protected void onStop() {
        // The print window draws from the page, so the page has to stay awake while it is open.
        if (!printing) web.onPause();
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (request != CHOOSE || chosen == null) return;
        chosen.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        chosen = null;
    }

    /** Answers every request from the files in the app. Anything else gets nothing. */
    private class Pages extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if ("data".equals(url.getScheme()) || "blob".equals(url.getScheme())) return null;
            if (!"https".equals(url.getScheme()) || !HOST.equals(url.getHost())) return missing();
            String path = url.getPath() == null ? "" : url.getPath();
            if (path.equals("/") || path.equals("/index.html")) {
                return reply("text/html", new ByteArrayInputStream(
                        "<!doctype html><meta http-equiv=\"refresh\" content=\"0;url=/coloring/index.html\">".getBytes()));
            }
            if (path.endsWith("/")) path += "index.html";
            if (path.contains("..")) return missing();
            try {
                return reply(type(path), getAssets().open("www" + path));
            } catch (IOException e) {
                return missing();
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            return !("https".equals(url.getScheme()) && HOST.equals(url.getHost()));
        }

        @Override
        public void doUpdateVisitedHistory(WebView view, String url, boolean reload) {
            // The screen stays on while a picture is in front of someone.
            String at = Uri.parse(url).getFragment();
            if (at != null && (at.startsWith("page/") || at.startsWith("turn/"))) {
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } else {
                getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            }
        }
    }

    private static String type(String path) {
        String end = path.substring(path.lastIndexOf('.') + 1);
        switch (end) {
            case "html": return "text/html";
            case "js": case "mjs": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "webmanifest": return "application/manifest+json";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "jpg": case "jpeg": return "image/jpeg";
            case "webp": return "image/webp";
            default: return "application/octet-stream";
        }
    }

    private static WebResourceResponse reply(String type, InputStream body) {
        boolean text = !type.startsWith("image/") || type.endsWith("xml");
        return new WebResourceResponse(type, text ? "utf-8" : null, body);
    }

    private static WebResourceResponse missing() {
        WebResourceResponse r = reply("text/plain", new ByteArrayInputStream(new byte[0]));
        r.setStatusCodeAndReasonPhrase(404, "Not found");
        return r;
    }

    /** For a photo from the device. The system's own picker hands over the one chosen, so no permission. */
    private class Chooser extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> answer, FileChooserParams params) {
            if (chosen != null) chosen.onReceiveValue(null);
            chosen = answer;
            try {
                startActivityForResult(params.createIntent(), CHOOSE);
            } catch (RuntimeException e) {
                Log.w("Colouring", e);
                chosen = null;
                return false;
            }
            return true;
        }
    }

    /** What web/bridge.js can ask for. Only the app's own pages are ever loaded. */
    private class Bridge {
        /** Writes a PNG into Pictures/Colouring and says whether it is really there. */
        @JavascriptInterface
        public boolean save(String name, String base64) {
            ContentResolver files = getContentResolver();
            Uri at = null;
            boolean ok = false;
            try {
                byte[] png = Base64.decode(base64, Base64.DEFAULT);
                ContentValues v = new ContentValues();
                v.put(MediaStore.Images.Media.DISPLAY_NAME, name.replaceAll("[^A-Za-z0-9._-]", "-"));
                v.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Colouring");
                v.put(MediaStore.Images.Media.IS_PENDING, 1);
                at = files.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                try (OutputStream out = files.openOutputStream(at)) {
                    out.write(png);
                }
                v.clear();
                v.put(MediaStore.Images.Media.IS_PENDING, 0);
                ok = files.update(at, v, null, null) == 1;
            } catch (IOException | RuntimeException e) {
                Log.w("Colouring", e);
            }
            if (!ok && at != null) files.delete(at, null, null);
            final int said = ok ? R.string.saved : R.string.not_saved;
            runOnUiThread(() -> Toast.makeText(MainActivity.this, said, Toast.LENGTH_SHORT).show());
            return ok;
        }

        @JavascriptInterface
        public void print() {
            runOnUiThread(() -> {
                try {
                    PrintManager printers = (PrintManager) getSystemService(PRINT_SERVICE);
                    printing = true;
                    printers.print("Colouring page", web.createPrintDocumentAdapter("Colouring page"),
                            new PrintAttributes.Builder().build());
                } catch (RuntimeException e) {
                    printing = false;
                    Log.w("Colouring", e);
                }
            });
        }
    }
}
