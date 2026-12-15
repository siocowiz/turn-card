package app.turncard.aid;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.*;
import java.util.Collections;
import java.util.HashMap;
import java.util.regex.Pattern;

/** The WebView can only see explicitly named files inside this APK or verified updates. */
final class LocalAssets extends WebViewClient {

  static final String ORIGIN = "https://turncard.app.invalid";
  private static final Pattern IMAGE = Pattern.compile("/(covers|media)/[a-z0-9-]+[.]webp");
  private static final Pattern RULES = Pattern.compile("/rules/[a-z0-9-]{1,100}[.]json");
  private final AssetManager assets;
  private final GuideStore guides;

  LocalAssets(AssetManager assets, GuideStore guides) {
    this.assets = assets;
    this.guides = guides;
  }

  private WebResourceResponse empty() {
    return new WebResourceResponse(
      "text/plain",
      "UTF-8",
      404,
      "Not Found",
      Collections.emptyMap(),
      new ByteArrayInputStream(new byte[0])
    );
  }

  @Override
  public boolean shouldOverrideUrlLoading(WebView web, WebResourceRequest r) {
    Uri u = r.getUrl();
    return !(
      r.isForMainFrame() &&
      ORIGIN.equals(u.getScheme() + "://" + u.getEncodedAuthority()) &&
      "/".equals(u.getPath())
    );
  }

  @Override
  public WebResourceResponse shouldInterceptRequest(WebView web, WebResourceRequest r) {
    Uri u = r.getUrl();
    if (
      !"GET".equals(r.getMethod()) || !ORIGIN.equals(u.getScheme() + "://" + u.getEncodedAuthority())
    ) return empty();
    String p = u.getEncodedPath(), f, m;
    if (p == null) return empty();

    if (p.startsWith("/guide-photo/")) {
      byte[] image = guides.image(p);
      if (image == null) return empty();
      return new WebResourceResponse(
        "image/webp",
        null,
        200,
        "OK",
        Collections.singletonMap("Cache-Control", "no-store"),
        new ByteArrayInputStream(image)
      );
    }
    if (p.startsWith("/covers/") || p.startsWith("/media/")) {
      if (p.length() > 120 || !IMAGE.matcher(p).matches()) return empty();
      try {
        return new WebResourceResponse("image/webp", null, assets.open(p.substring(1)));
      } catch (IOException e) {
        return empty();
      }
    }
    if (RULES.matcher(p).matches()) {
      f = p.substring(1);
      m = "application/json";
    } else switch (p) {
      case "/":
        f = "index.html";
        m = "text/html";
        break;
      case "/body.ttf":
      case "/bold.ttf":
      case "/manrope.ttf":
      case "/plex.ttf":
        f = p.substring(1);
        m = "font/ttf";
        break;
      case "/app.js":
      case "/pdf.js":
      case "/export-worker.js":
      case "/my-games.js":
      case "/plays.js":
      case "/fontkit.umd.min.js":
      case "/pdf-lib.min.js":
      case "/qrcode.js":
        f = p.substring(1);
        m = "application/javascript";
        break;
      case "/styles.css":
        f = "styles.css";
        m = "text/css";
        break;
      case "/guides.json":
        f = null;
        m = "application/json";
        break;
      case "/guide-text.json":
        f = "guide-text.json";
        m = "application/json";
        break;
      default:
        return empty();
    }
    HashMap<String, String> h = new HashMap<>();
    h.put(
      "Content-Security-Policy",
      "default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; connect-src 'self'; form-action 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; frame-ancestors 'none'"
    );
    h.put("X-Content-Type-Options", "nosniff");
    h.put("Cache-Control", "no-store");
    try {
      InputStream in = f == null ? guides.catalog() : assets.open(f);
      return new WebResourceResponse(m, m.equals("font/ttf") ? null : "UTF-8", 200, "OK", h, in);
    } catch (Exception e) {
      return empty();
    }
  }
}
