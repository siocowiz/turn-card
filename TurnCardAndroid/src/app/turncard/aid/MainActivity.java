package app.turncard.aid;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONObject;

public final class MainActivity extends Activity {

  private static final String UPDATE = "https://turn-card.devotedbuttercup32.chatgpt.site/update/";
  private static final int PICK = 642, SAVE_BACKUP = 643, OPEN_BACKUP = 644, PICK_COVER =
    645, BACKUP_LIMIT = 8 * 1024 * 1024;
  private WebView view;
  private GuideStore guides;
  private final ExecutorService io = Executors.newSingleThreadExecutor();
  // AI drafts: the only network use in the app. Java alone talks to this one host, with the user's own key.
  private final ExecutorService net = Executors.newSingleThreadExecutor();
  private static final String AI_URL = "https://api.venice.ai/api/v1/chat/completions", AI_MODEL =
    "gemini-3-8-flash", AI_PREFS = "turncard.ai", AI_KEY = "venice-key";
  private volatile boolean drafting = false;
  private static final String AI_PROMPT =
    "You write player aids for Turn Card, a phone app a Filipino-Chinese board-game group uses at the table.\n" +
    "Write in clear, natural English. No American slang, idioms, jokes or rules-lawyer wording. Use the exact names printed on the cards and board.\n" +
    "Be correct above all. Follow the official rulebook. If the user gives rulebook text, use only that text. Otherwise, use web search to find the publisher's rules. Never invent a rule. If you are unsure about something, leave it out and add it to \"unsure\".\n" +
    "Return JSON only, matching the schema. Each step is a short title, then \": \", then one or two plain sentences. Keep numbers as digits.\n" +
    "- teach: 3 to 5 steps that explain the goal and the flow in about one minute.\n" +
    "- setup: every setup step in order for the given player range; note player-count differences inside the step.\n" +
    "- turn: what a player does on a turn, in order, including choices and limits.\n" +
    "- finish: when the game ends, then each way to score, then tie-breakers.\n" +
    "- rulings: 4 to 8 questions players often ask, each written as \"Question?: Answer.\"\n" +
    "- unsure: short notes on anything you could not confirm (may be empty).";

  private String pendingBackup;
  private byte[] pendingFile;
  private static final int EXPORT_FILE = 646;

  @Override
  public void onCreate(Bundle state) {
    super.onCreate(state);
    // Game Night (the default palette) is dark; the page switches the bars if another palette is saved.
    int paper = Color.rgb(13, 15, 19);
    getWindow().setStatusBarColor(paper);
    getWindow().setNavigationBarColor(paper);
    getWindow().getDecorView().setSystemUiVisibility(0);
    guides = new GuideStore(this);
    view = new WebView(this);
    view.setBackgroundColor(paper);
    setContentView(view);
    WebView.setWebContentsDebuggingEnabled(false);
    WebSettings w = view.getSettings();
    w.setJavaScriptEnabled(true);
    w.setDomStorageEnabled(true);
    w.setAllowFileAccess(false);
    w.setAllowContentAccess(false);
    w.setSupportMultipleWindows(false);
    w.setJavaScriptCanOpenWindowsAutomatically(false);
    w.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    CookieManager.getInstance().setAcceptCookie(false);
    view.setWebViewClient(new LocalAssets(getAssets(), guides));
    view.addJavascriptInterface(new Actions(), "TurnCardNative");
    view.loadUrl(LocalAssets.ORIGIN + "/");
  }

  public final class Actions {

    @JavascriptInterface
    public String backupSelection() {
      return app.wizhub.mobile.Automatic.selection(MainActivity.this);
    }

    @JavascriptInterface
    public void offerBackup(String scope, String data) {
      app.wizhub.mobile.Automatic.offer(MainActivity.this, scope, data);
    }

    @JavascriptInterface
    public void wizHub(String data) {
      runOnUiThread(() -> app.wizhub.mobile.WizHub.open(MainActivity.this, data));
    }

    @JavascriptInterface
    public void appearance(String name) {
      final int color;
      final boolean dark;
      if ("equal".equals(name)) {
        color = 0xff101311;
        dark = true;
      } else if ("classic".equals(name)) {
        color = 0xfff5f6ef;
        dark = false;
      } else return;
      runOnUiThread(() -> {
        if (view == null) return;
        view.setBackgroundColor(color);
        getWindow().setStatusBarColor(color);
        getWindow().setNavigationBarColor(color);
        getWindow()
          .getDecorView()
          .setSystemUiVisibility(
            dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
          );
      });
    }

    @JavascriptInterface
    public void awake(boolean keep) {
      runOnUiThread(() -> {
        if (view != null) view.setKeepScreenOn(keep);
      });
    }

    @JavascriptInterface
    public void share(String url, boolean copy) {
      if (
        url == null ||
        url.length() > 15000 ||
        !url.startsWith("https://turncard-player-aids.devotedbuttercup32.chatgpt.site/#")
      ) return;
      runOnUiThread(() -> {
        try {
          if (copy) {
            android.content.ClipboardManager clipboard =
              (android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            clipboard.setPrimaryClip(android.content.ClipData.newPlainText("Turn Card", url));
            if (android.os.Build.VERSION.SDK_INT < 33) Toast.makeText(
              MainActivity.this,
              "Link copied",
              Toast.LENGTH_SHORT
            ).show();
          } else {
            Intent share = new Intent(Intent.ACTION_SEND)
              .setType("text/plain")
              .putExtra(Intent.EXTRA_TEXT, url);
            startActivity(Intent.createChooser(share, "Share player aid"));
          }
        } catch (Exception e) {
          Toast.makeText(
            MainActivity.this,
            "Sharing unavailable. Try a PDF.",
            Toast.LENGTH_SHORT
          ).show();
        }
      });
    }

    @JavascriptInterface
    public void saveFile(String data, String name) {
      if (
        data == null ||
        data.length() > 12 * 1024 * 1024 ||
        name == null ||
        !name.matches("turncard-[a-z0-9-]{1,70}[.](pdf|turncard[.]json)")
      ) return;
      final byte[] bytes;
      try {
        bytes = Base64.decode(data, Base64.NO_WRAP);
      } catch (Exception ex) {
        return;
      }
      runOnUiThread(() -> {
        if (pendingFile != null) return;
        pendingFile = bytes;
        Intent out = new Intent(Intent.ACTION_CREATE_DOCUMENT)
          .addCategory(Intent.CATEGORY_OPENABLE)
          .setType(name.endsWith(".pdf") ? "application/pdf" : "application/json")
          .putExtra(Intent.EXTRA_TITLE, name);
        try {
          startActivityForResult(out, EXPORT_FILE);
        } catch (Exception ex) {
          pendingFile = null;
          Toast.makeText(MainActivity.this, "No file picker available", Toast.LENGTH_SHORT).show();
        }
      });
    }

    @JavascriptInterface
    public void sync() {
      runOnUiThread(() -> showSync());
    }

    // Play-history backup: the user picks where the file goes and which file to restore.
    @JavascriptInterface
    public void saveBackup(String json, String name) {
      if (json == null || json.isEmpty() || json.length() > BACKUP_LIMIT) return;
      final String title = name != null && name.matches("[A-Za-z0-9._-]{1,80}")
        ? name
        : "turn-card-plays.json";
      runOnUiThread(() -> {
        pendingBackup = json;
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT)
          .addCategory(Intent.CATEGORY_OPENABLE)
          .setType("application/json")
          .putExtra(Intent.EXTRA_TITLE, title);
        try {
          startActivityForResult(i, SAVE_BACKUP);
        } catch (Exception e) {
          pendingBackup = null;
          Toast.makeText(
            MainActivity.this,
            "The Android file picker is unavailable.",
            Toast.LENGTH_SHORT
          ).show();
        }
      });
    }

    @JavascriptInterface
    public void restoreBackup() {
      runOnUiThread(() -> {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT)
          .addCategory(Intent.CATEGORY_OPENABLE)
          .setType("*/*");
        try {
          startActivityForResult(i, OPEN_BACKUP);
        } catch (Exception e) {
          Toast.makeText(
            MainActivity.this,
            "The Android file picker is unavailable.",
            Toast.LENGTH_SHORT
          ).show();
        }
      });
    }

    // Box photo for a game the user adds: picked from the gallery, shrunk on this device, never uploaded.
    @JavascriptInterface
    public void pickCover() {
      runOnUiThread(() -> {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT)
          .addCategory(Intent.CATEGORY_OPENABLE)
          .setType("image/*");
        try {
          startActivityForResult(i, PICK_COVER);
        } catch (Exception e) {
          Toast.makeText(
            MainActivity.this,
            "The Android photo picker is unavailable.",
            Toast.LENGTH_SHORT
          ).show();
        }
      });
    }

    // Venice key: kept in this app's private storage, never handed back to the page.
    @JavascriptInterface
    public boolean hasAiKey() {
      return aiKey() != null;
    }

    @JavascriptInterface
    public boolean saveAiKey(String key) {
      String k = key == null ? "" : key.trim();
      if (!k.matches("[A-Za-z0-9._\\-]{16,200}")) return false;
      return getSharedPreferences(AI_PREFS, MODE_PRIVATE).edit().putString(AI_KEY, k).commit();
    }

    @JavascriptInterface
    public void forgetAiKey() {
      getSharedPreferences(AI_PREFS, MODE_PRIVATE).edit().remove(AI_KEY).commit();
    }

    @JavascriptInterface
    public boolean aiDraft(String request) {
      final String key = aiKey();
      if (key == null || drafting || request == null || request.length() > 260000) return false;
      final JSONObject body;
      try {
        JSONObject in = new JSONObject(request);
        String name = in.optString("name", "").trim(), edition = in
          .optString("edition", "")
          .trim(), rules = in.optString("rules", "").trim();
        int min = in.optInt("min", 0), max = in.optInt("max", 0);
        if (
          name.isEmpty() ||
          name.length() > 60 ||
          edition.length() > 60 ||
          min < 1 ||
          max < min ||
          max > 20 ||
          rules.length() > 200000
        ) return false;
        String user =
          "Game: " +
          name +
          "\nEdition: " +
          (edition.isEmpty() ? "not given" : edition) +
          "\nPlayers: " +
          min +
          " to " +
          max +
          "\n" +
          (rules.isEmpty()
              ? "\nNo rulebook text was given. Search the web for the official rules."
              : "\nRulebook text:\n" + rules);
        JSONObject list = new JSONObject()
          .put("type", "array")
          .put("items", new JSONObject().put("type", "string"));
        JSONObject props = new JSONObject();
        JSONArray req = new JSONArray();
        for (String s : new String[] { "teach", "setup", "turn", "finish", "rulings", "unsure" }) {
          props.put(s, list);
          req.put(s);
        }
        JSONObject schema = new JSONObject()
          .put("type", "object")
          .put("additionalProperties", false)
          .put("required", req)
          .put("properties", props);
        body = new JSONObject()
          .put("model", AI_MODEL)
          .put("temperature", 0.2)
          .put(
            "messages",
            new JSONArray()
              .put(new JSONObject().put("role", "system").put("content", AI_PROMPT))
              .put(new JSONObject().put("role", "user").put("content", user))
          )
          .put(
            "response_format",
            new JSONObject()
              .put("type", "json_schema")
              .put(
                "json_schema",
                new JSONObject().put("name", "player_aid").put("strict", true).put("schema", schema)
              )
          )
          .put(
            "venice_parameters",
            new JSONObject()
              .put("enable_web_search", rules.isEmpty() ? "auto" : "off")
              .put("include_venice_system_prompt", false)
          );
      } catch (Exception e) {
        return false;
      }
      drafting = true;
      net.execute(() -> {
        JSONObject reply = new JSONObject();
        try {
          javax.net.ssl.HttpsURLConnection c = (javax.net.ssl.HttpsURLConnection) new java.net.URL(
            AI_URL
          ).openConnection();
          c.setConnectTimeout(20000);
          c.setReadTimeout(180000);
          c.setRequestMethod("POST");
          c.setDoOutput(true);
          c.setInstanceFollowRedirects(false);
          c.setRequestProperty("Authorization", "Bearer " + key);
          c.setRequestProperty("Content-Type", "application/json");
          try (OutputStream o = c.getOutputStream()) {
            o.write(body.toString().getBytes(StandardCharsets.UTF_8));
          }
          int code = c.getResponseCode();
          if (code == 401 || code == 403) throw new IOException(
            "Venice did not accept your key. Check it in Venice settings."
          );
          if (code == 402) throw new IOException("Your Venice account needs more credit.");
          if (code == 429) throw new IOException("Venice is busy. Try again in a minute.");
          if (code != 200) throw new IOException(
            "Venice could not make a draft (error " + code + "). Try again."
          );
          String text;
          try (InputStream i = c.getInputStream()) {
            text = new String(GuideStore.read(i, 4 * 1024 * 1024), StandardCharsets.UTF_8);
          }
          String content = new JSONObject(text)
            .getJSONArray("choices")
            .getJSONObject(0)
            .getJSONObject("message")
            .getString("content")
            .trim();
          int a = content.indexOf('{'), b = content.lastIndexOf('}');
          if (a < 0 || b < a) throw new IOException(
            "Venice sent a draft the app could not read. Try again."
          );
          reply.put("ok", true).put("draft", new JSONObject(content.substring(a, b + 1)));
        } catch (
          java.net.UnknownHostException | java.net.SocketTimeoutException | java.net.ConnectException e
        ) {
          try {
            reply
              .put("ok", false)
              .put("error", "No connection to Venice. Check your internet and try again.");
          } catch (Exception ignored) {}
        } catch (Exception e) {
          String m = e instanceof IOException && e.getMessage() != null && e.getMessage().length() < 200
            ? e.getMessage()
            : "Venice could not make a draft. Try again.";
          try {
            reply.put("ok", false).put("error", m);
          } catch (Exception ignored) {}
        } finally {
          drafting = false;
        }
        final String js =
          "window.TurnCardAiResult&&window.TurnCardAiResult(" + JSONObject.quote(reply.toString()) + ")";
        runOnUiThread(() -> {
          if (view != null) view.evaluateJavascript(js, null);
        });
      });
      return true;
    }

    @JavascriptInterface
    public void openOfficial(String raw) {
      if (guides.isOfficial(raw)) runOnUiThread(() -> openBrowser(raw));
    }
  }

  private void openBrowser(String link) {
    try {
      startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(link)));
    } catch (Exception e) {
      Toast.makeText(this, "No browser is available.", Toast.LENGTH_SHORT).show();
    }
  }

  private void showSync() {
    new AlertDialog.Builder(this)
      .setTitle("Update guides")
      .setMessage(
        "Get the latest guide pack from your private Turn Card site. Then come back and import the downloaded file. Your current guides work offline."
      )
      .setNeutralButton("Cancel", null)
      .setNegativeButton("Get update", (d, n) -> openBrowser(UPDATE))
      .setPositiveButton("Import file", (d, n) -> {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT)
          .addCategory(Intent.CATEGORY_OPENABLE)
          .setType("*/*");
        try {
          startActivityForResult(i, PICK);
        } catch (Exception e) {
          Toast.makeText(this, "The Android file picker is unavailable.", Toast.LENGTH_SHORT).show();
        }
      })
      .show();
  }

  @Override
  protected void onActivityResult(int req, int result, Intent data) {
    super.onActivityResult(req, result, data);
    if (req == EXPORT_FILE) {
      final byte[] file = pendingFile;
      pendingFile = null;
      if (result != RESULT_OK || data == null || data.getData() == null) return;
      final Uri uri = data.getData();
      if (!"content".equals(uri.getScheme()) || file == null) {
        Toast.makeText(this, "Please export again.", Toast.LENGTH_SHORT).show();
        return;
      }
      io.execute(() -> {
        try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
          out.write(file);
          out.flush();
        } catch (Exception e) {
          runOnUiThread(() -> Toast.makeText(this, "Could not write file", Toast.LENGTH_LONG).show());
          return;
        }
        runOnUiThread(() -> Toast.makeText(this, "Player aid saved", Toast.LENGTH_SHORT).show());
      });
      return;
    }
    if (req == SAVE_BACKUP || req == OPEN_BACKUP) {
      backupResult(req, result, data);
      return;
    }
    if (req == PICK_COVER) {
      coverResult(result, data);
      return;
    }
    if (req != PICK || result != RESULT_OK || data == null || data.getData() == null) return;
    Uri uri = data.getData();
    if (!"content".equals(uri.getScheme())) return;
    io.execute(() -> {
      String message;
      boolean changed = false;
      try {
        InputStream i = getContentResolver().openInputStream(uri);
        if (i == null) throw new IOException("No file");
        int comparison = guides.install(i);
        changed = comparison > 0;
        message = changed
          ? "Guides updated."
          : comparison < 0
            ? "That file is older than your current guides."
            : "Your guides are already up to date.";
      } catch (Exception e) {
        message = "That isn’t a valid signed Turn Card update.";
      }
      final String reply = message;
      final boolean reload = changed;
      runOnUiThread(() -> {
        if (reload && view != null) view.reload();
        Toast.makeText(this, reply, Toast.LENGTH_LONG).show();
      });
    });
  }

  private String aiKey() {
    String k = getSharedPreferences(AI_PREFS, MODE_PRIVATE).getString(AI_KEY, null);
    return k == null || k.isEmpty() ? null : k;
  }

  private void coverResult(int result, Intent data) {
    if (result != RESULT_OK || data == null || data.getData() == null) return;
    final Uri uri = data.getData();
    if (!"content".equals(uri.getScheme())) return;
    io.execute(() -> {
      String url = null;
      try {
        BitmapFactory.Options bounds = new BitmapFactory.Options();
        bounds.inJustDecodeBounds = true;
        try (InputStream i = getContentResolver().openInputStream(uri)) {
          BitmapFactory.decodeStream(i, null, bounds);
        }
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) throw new IOException("Not an image");
        int sample = 1;
        while (Math.max(bounds.outWidth, bounds.outHeight) / (sample * 2) >= 720) sample *= 2;
        BitmapFactory.Options opts = new BitmapFactory.Options();
        opts.inSampleSize = sample;
        Bitmap bmp;
        try (InputStream i = getContentResolver().openInputStream(uri)) {
          bmp = BitmapFactory.decodeStream(i, null, opts);
        }
        if (bmp == null) throw new IOException("Not an image");
        int degrees = 0;
        try (InputStream i = getContentResolver().openInputStream(uri)) {
          int o = new ExifInterface(i).getAttributeInt(
            ExifInterface.TAG_ORIENTATION,
            ExifInterface.ORIENTATION_NORMAL
          );
          degrees = o == ExifInterface.ORIENTATION_ROTATE_90
            ? 90
            : o == ExifInterface.ORIENTATION_ROTATE_180
              ? 180
              : o == ExifInterface.ORIENTATION_ROTATE_270 ? 270 : 0;
        } catch (Exception ignored) {}
        float k = Math.min(1f, 720f / Math.max(bmp.getWidth(), bmp.getHeight()));
        Matrix m = new Matrix();
        m.postScale(k, k);
        if (degrees != 0) m.postRotate(degrees);
        Bitmap out = Bitmap.createBitmap(bmp, 0, 0, bmp.getWidth(), bmp.getHeight(), m, true);
        byte[] bytes = null;
        for (int q : new int[] { 78, 62, 45 }) {
          ByteArrayOutputStream b = new ByteArrayOutputStream();
          out.compress(Bitmap.CompressFormat.WEBP, q, b);
          bytes = b.toByteArray();
          if (bytes.length <= 230 * 1024) break;
        }
        if (bytes == null || bytes.length > 230 * 1024) throw new IOException("Too large");
        url = "data:image/webp;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP);
      } catch (Exception e) {
        url = null;
      }
      final String reply = url;
      runOnUiThread(() -> {
        if (reply == null) {
          Toast.makeText(this, "That picture could not be opened.", Toast.LENGTH_LONG).show();
          return;
        }
        if (view != null) view.evaluateJavascript(
          "window.TurnCardCoverPicked&&window.TurnCardCoverPicked('" + reply + "')",
          null
        );
      });
    });
  }

  private void backupResult(int req, int result, Intent data) {
    final String text = req == SAVE_BACKUP ? pendingBackup : null;
    if (req == SAVE_BACKUP) pendingBackup = null;
    if (result != RESULT_OK || data == null || data.getData() == null) return;
    final Uri uri = data.getData();
    if (!"content".equals(uri.getScheme())) return;
    if (req == SAVE_BACKUP && text == null) {
      Toast.makeText(this, "The backup was not saved. Please try again.", Toast.LENGTH_LONG).show();
      return;
    }
    io.execute(() -> {
      if (req == SAVE_BACKUP) {
        String message;
        try (OutputStream o = getContentResolver().openOutputStream(uri, "w")) {
          if (o == null) throw new IOException("No file");
          o.write(text.getBytes(StandardCharsets.UTF_8));
          message = "Backup file saved.";
        } catch (Exception e) {
          message = "The backup file could not be saved.";
        }
        final String reply = message;
        runOnUiThread(() -> {
          if ("Backup file saved.".equals(reply) && view != null) view.evaluateJavascript(
            "window.TurnCardBackupSaved&&window.TurnCardBackupSaved()",
            null
          );
          Toast.makeText(this, reply, Toast.LENGTH_LONG).show();
        });
        return;
      }
      try {
        InputStream i = getContentResolver().openInputStream(uri);
        if (i == null) throw new IOException("No file");
        // The page validates the backup; this only passes the text across as a safe JS string.
        final String script =
          "window.TurnCardRestoreBackup&&window.TurnCardRestoreBackup(" +
          JSONObject.quote(new String(GuideStore.read(i, BACKUP_LIMIT), StandardCharsets.UTF_8)) +
          ")";
        runOnUiThread(() -> {
          if (view != null) view.evaluateJavascript(script, null);
        });
      } catch (Exception e) {
        runOnUiThread(() ->
          Toast.makeText(this, "That backup file could not be opened.", Toast.LENGTH_LONG).show()
        );
      }
    });
  }

  @Override
  public void onBackPressed() {
    if (view == null) {
      super.onBackPressed();
      return;
    }
    view.evaluateJavascript("window.TurnCardBack ? window.TurnCardBack() : false", closed -> {
      if ("true".equals(closed) || view == null) return;
      if (view.canGoBack()) view.goBack();
      else super.onBackPressed();
    });
  }

  @Override
  protected void onDestroy() {
    net.shutdownNow();
    io.shutdown();
    if (view != null) {
      view.removeJavascriptInterface("TurnCardNative");
      view.destroy();
      view = null;
    }
    super.onDestroy();
  }
}
