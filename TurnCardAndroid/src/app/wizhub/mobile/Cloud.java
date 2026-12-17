package app.wizhub.mobile;

import static java.nio.charset.StandardCharsets.UTF_8;

import android.content.*;
import android.security.keystore.*;
import com.siocowiz.core.SiocowizClient;
import java.io.*;
import java.net.*;
import java.security.*;
import java.util.*;
import java.util.concurrent.*;
import javax.crypto.*;
import javax.crypto.spec.*;
import org.json.*;

/** All transfers and token rotations run in order, away from the main thread. */
public final class Cloud {
  static final ExecutorService IO = Executors.newSingleThreadExecutor();
  static final String REF = "jjctgvzguylyxxecfell";
  static final String ROOT = "https://" + REF + ".supabase.co";
  static final String HOST = "https://wizhub.louiesioco.workers.dev";
  static final String KEY = "sb_publishable_raIyk08jgsfnKgHJmjrhNA_uG1OGn9l";
  static final String ALIAS = "wizhub.oauth.v1";
  static final String NONE = "new";
  static final int MAX = 48 * 1024 * 1024;

  static final class Problem extends IOException {
    Problem(String reason) {
      super(reason);
    }
  }

  static SharedPreferences prefs(Context c) {
    return c.getSharedPreferences("wizhub.private", Context.MODE_PRIVATE);
  }

  static String encode(byte[] bytes) {
    return Base64.getEncoder().encodeToString(bytes);
  }

  static byte[] decode(String text) {
    return Base64.getDecoder().decode(text);
  }

  static SecretKey key() throws Exception {
    KeyStore store = KeyStore.getInstance("AndroidKeyStore");
    store.load(null);
    if (store.containsAlias(ALIAS)) return (SecretKey) store.getKey(ALIAS, null);
    KeyGenerator k = KeyGenerator.getInstance("AES", "AndroidKeyStore");
    k.init(
        new KeyGenParameterSpec.Builder(
                ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes("GCM")
            .setEncryptionPaddings("NoPadding")
            .build());
    return k.generateKey();
  }

  static void save(Context c, JSONObject session, String id, boolean fresh) throws Exception {
    session
        .put("id", id)
        .put("until", System.currentTimeMillis() + session.getLong("expires_in") * 1000L);
    session.getString("refresh_token");
    Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
    cipher.init(Cipher.ENCRYPT_MODE, key());
    String data =
        encode(cipher.getIV()) + "." + encode(cipher.doFinal(session.toString().getBytes(UTF_8)));
    SharedPreferences.Editor e = prefs(c).edit();
    if (fresh) {
      e.clear();
    }
    if (!e.putString("session", data).commit()) throw new IOException();
  }

  static JSONObject session(Context c) throws Exception {
    String[] data = prefs(c).getString("session", "").split("[.]");
    if (data.length != 2) throw new Problem("Connect to WizHub first.");
    Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
    cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, decode(data[0])));
    return new JSONObject(new String(cipher.doFinal(decode(data[1])), UTF_8));
  }

  static byte[] request(
      String path, String method, Map<String, String> headers, byte[] body, int max)
      throws Exception {
    HttpURLConnection h = (HttpURLConnection) new URL(path).openConnection();
    try {
      h.setRequestMethod(method);
      h.setInstanceFollowRedirects(false);
      h.setUseCaches(false);
      h.setConnectTimeout(15000);
      h.setReadTimeout(45000);
      for (Map.Entry<String, String> e : headers.entrySet())
        h.setRequestProperty(e.getKey(), e.getValue());
      if (body != null) {
        h.setDoOutput(true);
        h.setFixedLengthStreamingMode(body.length);
        try (OutputStream out = h.getOutputStream()) {
          out.write(body);
        }
      }
      int status = h.getResponseCode();
      if (status == 401 || status == 403)
        throw new Problem("Access denied. Check WizHub permissions or reconnect.");
      if (status == 409) throw stale();
      if (status < 200 || status >= 300)
        throw new Problem(
            "WizHub could not complete the request (" + status + "). Check access and try again.");
      try (InputStream in = h.getInputStream()) {
        return read(in, max);
      }
    } finally {
      h.disconnect();
    }
  }

  static byte[] read(InputStream input, int max) throws Exception {
    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
    byte[] buf = new byte[32768];
    int n;
    while ((n = input.read(buf)) != -1) {
      if (bytes.size() + n > max)
        throw new Problem("Copy is too large. Save a local backup instead.");
      bytes.write(buf, 0, n);
    }
    return bytes.toByteArray();
  }

  static String send(SiocowizClient.Request r) throws Exception {
    return new String(
        request(r.url, r.method, r.headers, r.body == null ? null : r.body.getBytes(UTF_8), 262144),
        UTF_8);
  }

  static SiocowizClient client(String id) {
    return new SiocowizClient(REF, KEY, UUID.fromString(id), HOST + "/mobile/" + MobileConfig.APP);
  }

  static SiocowizClient.Login login;
  static String pending;

  static String authorize() throws Exception {
    String path = HOST + "/mobile-clients.json";
    JSONObject clients =
        new JSONObject(new String(request(path, "GET", Collections.emptyMap(), null, 4096), UTF_8));
    pending = clients.optString(MobileConfig.APP, "");
    if (!MobileConfig.CLIENT.equals(pending))
      throw new Problem("WizHub setup is pending for this app. You can keep working offline.");
    login = client(pending).start();
    return login.authorizationUrl();
  }

  static void finish(Context c, String callback) throws Exception {
    if (login == null) throw new Problem("Sign-in expired. Return to the app and try again.");
    SiocowizClient.Request exchange = login.exchange(callback);
    login = null;
    JSONObject tokens = new JSONObject(send(exchange));
    identity(tokens, pending);
    save(c, tokens, pending, true);
  }

  static String identity(JSONObject session, String id) throws Exception {
    // Claims only locate the file. Supabase verifies the JWT, owner, active session and grant.
    String raw = session.getString("access_token").split("[.]")[1];
    JSONObject claims = new JSONObject(new String(Base64.getUrlDecoder().decode(raw), UTF_8));
    if (!id.equals(claims.getString("client_id"))) throw new IOException();
    return UUID.fromString(claims.getString("sub")).toString();
  }

  final String id, token, user;
  final SiocowizClient api;
  final Context context;

  Cloud(Context c) throws Exception {
    context = c.getApplicationContext();
    JSONObject s = session(context);
    id = s.getString("id");
    if (!MobileConfig.CLIENT.equals(id)) throw new Problem("Sign in again in this app.");
    api = client(id);
    if (s.getLong("until") < System.currentTimeMillis() + 90000) {
      String old = identity(s, id);
      s = new JSONObject(send(api.refresh(s.getString("refresh_token"))));
      if (!old.equals(identity(s, id))) throw new IOException();
      save(context, s, id, false);
    }
    token = s.getString("access_token");
    user = identity(s, id);
    JSONArray grants = new JSONArray(send(api.access(token)));
    if (grants.length() != 1 || !grants.getJSONObject(0).getString("client_id").equals(id))
      throw new Problem("Access is blocked or disconnected. Check WizHub.");
  }

  static Problem stale() {
    return new Problem(
        "Cloud copy changed or access stopped. Reopen WizHub and review the latest copy.");
  }

  Map<String, String> headers(String type) {
    Map<String, String> h = new HashMap<>();
    h.put("apikey", KEY);
    h.put("Authorization", "Bearer " + token);
    h.put("Content-Type", type);
    return h;
  }

  JSONObject load() throws Exception {
    JSONArray rows = new JSONArray(send(api.load(token)));
    return rows.length() == 0 ? null : rows.getJSONObject(0);
  }

  static String version(JSONObject row) throws Exception {
    return row == null ? NONE : row.getString("revision");
  }

  JSONObject save(JSONObject payload, String expected) throws Exception {
    String data = new JSONObject().put("payload", payload).toString();
    JSONArray result =
        new JSONArray(
            send(api.save(token, NONE.equals(expected) ? null : UUID.fromString(expected), data)));
    if (result.length() != 1) throw stale();
    return result.getJSONObject(0);
  }

  String path(String name, boolean read) throws Exception {
    if (!name.matches("[a-f0-9-]{36}[.]bin")) throw new IOException();
    return ROOT
        + "/storage/v1/object/"
        + (read ? "authenticated/" : "")
        + "wizhub-mobile/"
        + user
        + "/"
        + id
        + "/"
        + name;
  }

  static String digest(byte[] data) throws Exception {
    return encode(MessageDigest.getInstance("SHA-256").digest(data));
  }

  private void discard(String f) {
    try {
      request(path(f, false), "DELETE", headers("application/json"), null, 65536);
    } catch (Exception ignored) {
      /* A disconnected owner can clean up the folder. */
    }
  }

  JSONObject upload(byte[] data, String expected) throws Exception {
    if (data.length == 0 || data.length > MAX)
      throw new Problem("The file limit is 48 MiB. Use local backup for larger files.");
    JSONObject old = load();
    if (!version(old).equals(expected)) throw stale();
    String f = UUID.randomUUID() + ".bin";
    request(path(f, false), "POST", headers("application/octet-stream"), data, 65536);
    JSONObject result;
    try {
      result =
          save(
              new JSONObject()
                  .put("format", "mobile-v1")
                  .put("app", MobileConfig.APP)
                  .put("file", f)
                  .put("bytes", data.length)
                  .put("sha256", digest(data)),
              expected);
    } catch (Exception failure) {
      // Policy protects the current file even if the commit response was lost.
      discard(f);
      throw failure;
    }
    if (old != null) discard(old.getJSONObject("payload").optString("file", ""));
    return result;
  }

  byte[] download(String expected) throws Exception {
    JSONObject row = load();
    if (row == null || !expected.equals(version(row))) throw stale();
    JSONObject p = row.getJSONObject("payload");
    if (!MobileConfig.APP.equals(p.optString("app"))) throw new IOException();
    byte[] result =
        request(
            path(p.getString("file"), true), "GET", headers("application/octet-stream"), null, MAX);
    if (!digest(result).equals(p.getString("sha256")) || result.length != p.getLong("bytes"))
      throw new Problem("File verification failed. Your phone data is unchanged.");
    return result;
  }
}
