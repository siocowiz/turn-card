package app.wizhub.mobile;

import static java.nio.charset.StandardCharsets.UTF_8;

import android.content.*;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

/** Foreground snapshots. All encryption and network work runs on the token rotation queue. */
public final class Automatic {
  private static final AtomicBoolean pending = new AtomicBoolean();

  public static String selection(Context c) {
    return Cloud.prefs(c).getString("selection", "");
  }

  static void stop(Context c) {
    Cloud.prefs(c)
        .edit()
        .remove("selection")
        .remove("wrapped")
        .remove("owner")
        .remove("expected")
        .remove("fingerprint")
        .remove("notice")
        .remove("generation")
        .apply();
  }

  private static String wrap(char[] password) throws Exception {
    Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
    cipher.init(Cipher.ENCRYPT_MODE, Cloud.key());
    cipher.updateAAD(("auto/" + MobileConfig.APP).getBytes(UTF_8));
    byte[] bytes = new String(password).getBytes(UTF_8);
    try {
      return Cloud.encode(cipher.getIV()) + "." + Cloud.encode(cipher.doFinal(bytes));
    } finally {
      Arrays.fill(bytes, (byte) 0);
    }
  }

  private static char[] unwrap(String encrypted) throws Exception {
    String[] parts = encrypted.split("[.]");
    Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
    cipher.init(
        Cipher.DECRYPT_MODE, Cloud.key(), new GCMParameterSpec(128, Cloud.decode(parts[0])));
    cipher.updateAAD(("auto/" + MobileConfig.APP).getBytes(UTF_8));
    byte[] bytes = cipher.doFinal(Cloud.decode(parts[1]));
    try {
      return new String(bytes, UTF_8).toCharArray();
    } finally {
      Arrays.fill(bytes, (byte) 0);
    }
  }

  // Ignore only the export timestamp, never the underlying records.
  static String fingerprint(String data) throws Exception {
    String stamp = null;
    switch (MobileConfig.APP) {
      case "platesnap":
        stamp = "createdAt";
        break;
      case "chalkline":
        stamp = "exportedAt";
        break;
      case "yonder":
        stamp = "sharedAt";
        break;
    }
    if ("flipcard".equals(MobileConfig.APP)) {
      // Avoid parsing and duplicating the potentially large embedded pages.
      data = data.replaceFirst("[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]+Z", "");
    } else if (stamp != null) {
      JSONObject file = new JSONObject(data);
      file.remove(stamp);
      data = file.toString();
    }
    return Cloud.digest(data.getBytes(UTF_8));
  }

  private static JSONObject send(Cloud cloud, String data, char[] pass, String revision)
      throws Exception {
    if (pass == null) {
      if (!MobileConfig.APP.equals("baseline"))
        throw new Cloud.Problem("Turn automatic backup off and on to set a new passphrase.");
      return cloud.save(new JSONObject(data), revision);
    }
    return cloud.upload(
        Archive.crypt(true, data.getBytes(UTF_8), pass, MobileConfig.APP), revision);
  }

  static void first(
      Context c,
      Cloud cloud,
      String data,
      String scope,
      char[] pass,
      String revision,
      boolean enable)
      throws Exception {
    try {
      if (data == null || scope.isEmpty()) throw new Cloud.Problem("Reopen backup from the app.");
      String protectedKey = enable && pass != null ? wrap(pass) : "";
      String hash = fingerprint(data);
      JSONObject row = send(cloud, data, pass, revision);
      if (enable) {
        Cloud.prefs(c)
            .edit()
            .putString("owner", cloud.user)
            .putString("selection", scope)
            .putString("wrapped", protectedKey)
            .putString("expected", Cloud.version(row))
            .putString("generation", UUID.randomUUID().toString())
            .putString("fingerprint", hash)
            .remove("notice")
            .apply();
      }
    } finally {
      if (pass != null) Arrays.fill(pass, (char) 0);
    }
  }

  public static void offer(Context context, String scope, String snapshot) {
    Context c = context.getApplicationContext();
    SharedPreferences p = Cloud.prefs(c);
    String generation = p.getString("generation", "");
    if (generation.isEmpty() || !scope.equals(selection(c)) || !pending.compareAndSet(false, true))
      return;
    Cloud.IO.execute(
        () -> {
          try {
            if (!generation.equals(p.getString("generation", ""))) return;
            String data = snapshot;

            if (data == null) throw new Cloud.Problem("Waiting for data to back up.");
            String hash = fingerprint(data);
            if (hash.equals(p.getString("fingerprint", ""))) {
              if (p.contains("notice")) p.edit().remove("notice").apply();
              return;
            }
            Cloud cloud = new Cloud(c);
            String expected = p.getString("expected", "");
            if (!cloud.user.equals(p.getString("owner", "")) || expected.isEmpty())
              throw Cloud.stale();
            String key = p.getString("wrapped", "");
            if (!generation.equals(p.getString("generation", ""))) return;
            JSONObject row = send(cloud, data, key.isEmpty() ? null : unwrap(key), expected);
            if (generation.equals(p.getString("generation", "")))
              p.edit()
                  .putString("expected", Cloud.version(row))
                  .putString("fingerprint", hash)
                  .remove("notice")
                  .apply();
          } catch (Exception e) {
            if (generation.equals(p.getString("generation", "")))
              p.edit()
                  .putString(
                      "notice",
                      e instanceof Cloud.Problem
                          ? e.getMessage()
                          : "Backup pending. We’ll retry while the app is open.")
                  .apply();
          } finally {
            pending.set(false);
          }
        });
  }
}
