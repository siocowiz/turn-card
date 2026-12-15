package app.turncard.aid;

import android.content.Context;
import android.content.res.AssetManager;
import android.net.Uri;
import android.util.AtomicFile;
import android.util.Base64;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.*;
import org.json.JSONArray;
import org.json.JSONObject;

/** Bundled files are verified at build time and sealed by the APK signature.
 * Imported updates are still independently verified before installation and on reload.
 * All entry points run on background threads, never in Activity.onCreate. */
final class GuideStore {

  private static final int LIMIT = 38 * 1024 * 1024;
  private final Context context;
  private final AssetManager assets;
  private AtomicFile saved;
  private volatile Guide active;

  GuideStore(Context context) {
    this.context = context.getApplicationContext();
    assets = context.getAssets();
  }

  private synchronized Guide current() throws Exception {
    if (active != null) return active;
    saved = new AtomicFile(new File(context.getFilesDir(), "content.turncard"));
    JSONObject manifest = new JSONObject(
      new String(read(assets.open("edition.json"), 512 * 1024), StandardCharsets.UTF_8)
    );
    Set<String> sources = new HashSet<>();
    JSONArray links = manifest.getJSONArray("sources");
    for (int i = 0; i < links.length(); i++) {
      String safe = officialBase(links.getString(i));
      if (safe != null) sources.add(safe);
    }
    Guide selected = new Guide(manifest.getLong("version"), null, Collections.emptyMap(), sources);
    try {
      Guide update = decode(read(saved.openRead(), LIMIT));
      if (update.version > selected.version) selected = update;
    } catch (FileNotFoundException noUpdate) {
      // Normal first launch.
    } catch (Exception invalid) {
      android.util.Log.w("TurnCard", "Ignoring invalid saved guide update");
    }
    active = selected;
    return selected;
  }

  InputStream catalog() throws Exception {
    Guide g = current();
    return g.data == null ? assets.open("guides.json") : new ByteArrayInputStream(g.data);
  }

  byte[] image(String path) {
    Guide g = active;
    return g == null ? null : g.images.get(path);
  }

  boolean isOfficial(String url) {
    Guide g = active;
    String safe = officialBase(url);
    return g != null && safe != null && g.sources.contains(safe);
  }

  synchronized int install(InputStream input) throws Exception {
    byte[] bytes = read(input, LIMIT);
    Guide update = decode(bytes);
    int result = Long.compare(update.version, current().version);
    if (result <= 0) return result;
    FileOutputStream f = saved.startWrite();
    try {
      f.write(bytes);
      saved.finishWrite(f);
    } catch (Exception e) {
      saved.failWrite(f);
      throw e;
    }
    active = update;
    return result;
  }

  static final class Guide {

    final long version;
    final byte[] data;
    final Map<String, byte[]> images;
    final Set<String> sources;

    Guide(long v, byte[] p, Map<String, byte[]> i, Set<String> s) {
      version = v;
      data = p;
      images = Collections.unmodifiableMap(i);
      sources = Collections.unmodifiableSet(s);
    }
  }

  static byte[] read(InputStream in, int limit) throws IOException {
    try (InputStream i = in; ByteArrayOutputStream b = new ByteArrayOutputStream()) {
      byte[] buf = new byte[8192];
      int n;
      while ((n = i.read(buf)) != -1) {
        if (b.size() + n > limit) throw new IOException("File too large");
        b.write(buf, 0, n);
      }
      return b.toByteArray();
    }
  }

  private static String officialBase(String raw) {
    if (raw == null || raw.length() > 800) return null;
    Uri u = Uri.parse(raw);
    String h = u.getHost();
    if (
      !"https".equals(u.getScheme()) ||
      h == null ||
      h.isEmpty() ||
      u.getPort() != -1 ||
      u.getEncodedUserInfo() != null
    ) return null;
    return u.buildUpon().fragment(null).build().toString();
  }

  private Guide decode(byte[] bytes) throws Exception {
    JSONObject e = new JSONObject(new String(bytes, StandardCharsets.UTF_8));
    if (!"turncard-v1".equals(e.optString("format"))) throw new IOException("Wrong format");
    byte[] payload = Base64.decode(e.getString("payload"), Base64.NO_WRAP);
    byte[] sig = Base64.decode(e.getString("signature"), Base64.NO_WRAP);
    if (payload.length > 28 * 1024 * 1024 || sig.length != 256) throw new IOException(
      "Invalid package size"
    );
    PublicKey key = KeyFactory.getInstance("RSA").generatePublic(
      new X509EncodedKeySpec(read(assets.open("content-key.der"), 2048))
    );
    Signature check = Signature.getInstance("SHA256withRSA");
    check.initVerify(key);
    check.update(payload);
    if (!check.verify(sig)) throw new IOException("Signature mismatch");
    String p = new String(payload, StandardCharsets.UTF_8);
    JSONObject content = new JSONObject(p);
    JSONArray games = content.getJSONArray("games");
    long v = content.getLong("version");
    if (
      !content.has("collection") || v < 1 || games.length() < 1 || games.length() > 150
    ) throw new IOException("Invalid update");
    // Expose only verified, embedded image bytes as same-origin WebView resources.
    // No WebView data-URL loading or network access is needed for guide photos.
    Map<String, byte[]> images = new HashMap<>();
    Set<String> sources = new HashSet<>();
    for (int i = 0; i < games.length(); i++) {
      JSONObject game = games.getJSONObject(i);
      for (String field : new String[] { "source", "photoSource", "faq", "forum", "variantSource" }) {
        String safe = officialBase(game.optString(field));
        if (safe != null) sources.add(safe);
      }
      if (game.has("art")) exposeImage(game, "art", v, images);
      JSONObject visuals = game.optJSONObject("visuals");
      if (visuals == null) continue;
      for (Iterator<String> keys = visuals.keys(); keys.hasNext();) {
        JSONArray frames = visuals.getJSONObject(keys.next()).getJSONArray("images");
        for (int j = 0; j < frames.length(); j++) exposeImage(frames.getJSONObject(j), "src", v, images);
      }
    }
    JSONArray collection = content.optJSONArray("collection");
    if (collection != null) for (int i = 0; i < collection.length(); i++) {
      JSONObject entry = collection.getJSONObject(i);
      if (entry.has("art")) exposeImage(entry, "art", v, images);
    }
    JSONObject stats = content.optJSONObject("bggStats");
    if (stats != null) for (Iterator<String> ids = stats.keys(); ids.hasNext();) {
      JSONObject row = stats.optJSONObject(ids.next());
      long bggId = row == null ? 0 : row.optLong("bggId", 0);
      if (bggId > 0 && bggId < 10000000) sources.add("https://boardgamegeek.com/boardgame/" + bggId);
      if (row != null && row.optInt("minAge", 0) > 0) {
        String ageSource = officialBase(row.optString("ageSource"));
        if (ageSource != null) sources.add(ageSource);
      }
    }
    return new Guide(v, content.toString().getBytes(StandardCharsets.UTF_8), images, sources);
  }

  private static void exposeImage(
    JSONObject parent,
    String property,
    long version,
    Map<String, byte[]> images
  ) throws Exception {
    final String prefix = "data:image/webp;base64,";
    String source = parent.getString(property);
    if (!source.startsWith(prefix)) throw new IOException("Missing embedded guide image");
    byte[] bytes = Base64.decode(source.substring(prefix.length()), Base64.NO_WRAP);
    if (
      bytes.length < 12 ||
      bytes[0] != 'R' ||
      bytes[1] != 'I' ||
      bytes[2] != 'F' ||
      bytes[3] != 'F' ||
      bytes[8] != 'W' ||
      bytes[9] != 'E' ||
      bytes[10] != 'B' ||
      bytes[11] != 'P'
    ) throw new IOException("Invalid guide image");
    String path = "/guide-photo/" + version + "/" + images.size() + ".webp";
    images.put(path, bytes);
    parent.put(property, path);
  }
}
