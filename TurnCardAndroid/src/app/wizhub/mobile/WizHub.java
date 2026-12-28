package app.wizhub.mobile;


import android.app.*;
import android.content.*;
import android.graphics.*;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.view.*;
import android.widget.*;
import java.io.*;
import java.util.*;
import org.json.*;

/** Private settings surface. Only the callback trampoline is exported. */
public final class WizHub extends Activity {
  private static final boolean sealedProfile = MobileConfig.APP.equals("flipcard");
  private static String scope = "all";
  private static String local;
  private String shown = Cloud.NONE, writer;
  private LinearLayout column;
  private TextView status;
  private byte[] export;
  private boolean busy;

  public static void open(Activity a, String data) {
    if (!MobileConfig.PACKAGE.equals(a.getPackageName())) {
      Toast.makeText(a, "WizHub needs the verified WizVault edition.", Toast.LENGTH_LONG).show();
      return;
    }
    local = data;
    a.startActivity(new Intent(a, WizHub.class));
  }

  public static final class Callback extends Activity {
    @Override
    protected void onCreate(Bundle b) {
      super.onCreate(b);
      String url = getIntent().getDataString();
      if (url == null
          || url.length() > 4096
          || !url.startsWith(Cloud.HOST + "/mobile/" + MobileConfig.APP + "?")) {
        finish();
        return;
      }
      getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
      setIntent(new Intent());
      TextView text = new TextView(this);
      text.setGravity(Gravity.CENTER);
      text.setTextSize(19);
      text.setTextColor(0xff1646db);
      text.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
      text.setBackgroundColor(0xfff3f6fc);
      text.setText("Connecting to WizHub…");
      setContentView(text);
      Cloud.IO.execute(
          () -> {
            try {
              Cloud.finish(getApplicationContext(), url);
              runOnUiThread(
                  () -> {
                    if (isFinishing() || isDestroyed()) return;
                    startActivity(
                        new Intent(this, WizHub.class)
                            .addFlags(
                                Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP));
                    finish();
                  });
            } catch (Exception ignored) {
              runOnUiThread(
                  () -> {
                    Toast.makeText(
                            this,
                            "Sign-in expired or canceled. Try again in the app.",
                            Toast.LENGTH_LONG)
                        .show();
                    finish();
                  });
            }
          });
    }
  }

  @Override
  protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
    ScrollView scroll = new ScrollView(this);
    column = new LinearLayout(this);
    column.setOrientation(LinearLayout.VERTICAL);
    int p = (int) (20 * getResources().getDisplayMetrics().density);
    column.setPadding(p, p * 3, p, p * 3);
    column.setBackgroundColor(0xfff3f6fc);
    getWindow().setStatusBarColor(0xff1646db);
    getWindow().setNavigationBarColor(0xff1646db);
    scroll.addView(column);
    scroll.setFillViewport(true);
    setContentView(scroll);
    show();
  }

  @Override
  protected void onNewIntent(Intent intent) {
    super.onNewIntent(intent);
    show();
  }

  @Override
  protected void onDestroy() {
    if (isFinishing()) {
      local = null;
    }
    export = null;
    super.onDestroy();
  }

  private int dp(int value) {
    return Math.round(value * getResources().getDisplayMetrics().density);
  }

  private android.graphics.drawable.GradientDrawable panel(int color, int radius) {
    android.graphics.drawable.GradientDrawable shape =
        new android.graphics.drawable.GradientDrawable();
    shape.setColor(color);
    shape.setCornerRadius(dp(radius));
    return shape;
  }

  TextView text(String s, int size) {
    TextView v = new TextView(this);
    v.setText(s);
    v.setTextSize(size);
    v.setTextColor(size >= 18 ? 0xff101d3b : 0xff50607b);
    v.setLineSpacing(dp(2), 1);
    v.setPadding(dp(3), dp(6), dp(3), dp(6));
    column.addView(v);
    return v;
  }

  void button(String name, Runnable task) {
    button(name, false, task);
  }

  void button(String name, boolean allowWhenBusy, Runnable task) {
    boolean primary = name.equals("Connect to WizHub") || name.equals("Turn on automatic backup");
    Button btn = new Button(this);
    btn.setText(name);
    btn.setAllCaps(false);
    btn.setTextSize(16);
    btn.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
    btn.setTextColor(primary ? Color.WHITE : 0xff1646db);
    btn.setBackgroundTintList(null);
    btn.setBackground(
        new android.graphics.drawable.RippleDrawable(
            android.content.res.ColorStateList.valueOf(0x332850ed),
            panel(primary ? 0xff1646db : Color.WHITE, 16),
            null));
    btn.setElevation(dp(1));
    btn.setStateListAnimator(null);
    btn.setMinHeight(dp(52));
    btn.setPadding(dp(14), dp(10), dp(14), dp(10));
    LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
    params.topMargin = dp(9);
    btn.setOnClickListener(
        v -> {
          if (!busy || allowWhenBusy) task.run();
        });
    column.addView(btn, params);
  }

  interface Task {
    Runnable run() throws Exception;
  }

  void run(Task task) {
    if (busy) return;
    busy = true;
    status.setText("Checking WizHub…");
    Cloud.IO.execute(
        () -> {
          try {
            Runnable done = task.run();
            runOnUiThread(
                () -> {
                  busy = false;
                  if (!isFinishing() && !isDestroyed()) done.run();
                });
          } catch (Exception e) {
            String problem =
                e instanceof Cloud.Problem
                    ? e.getMessage()
                    : "Could not finish. Check your connection or reconnect. Local data is safe.";
            runOnUiThread(
                () -> {
                  busy = false;
                  status.setText(problem);
                });
          }
        });
  }

  void confirm(String label, String message, Runnable yes) {
    new AlertDialog.Builder(this)
        .setTitle(label)
        .setMessage(message)
        .setNegativeButton("Cancel", null)
        .setPositiveButton("Continue", (d, i) -> yes.run())
        .show();
  }

  void show() {
    column.removeAllViews();

    SharedPreferences prefs = Cloud.prefs(this);
    boolean connected = prefs.contains("session");
    boolean active = !Automatic.selection(this).isEmpty();
    TextView eyebrow = text("WIZHUB    /    " + MobileConfig.NAME, 13);
    eyebrow.setTextColor(0xff1646db);
    eyebrow.setLetterSpacing(.09f);
    eyebrow.setTypeface(Typeface.DEFAULT_BOLD);
    text("WizHub backup", 30).setTypeface(Typeface.DEFAULT_BOLD);
    status =
        text(
            connected
                ? "Checking WizHub…"
                : "Not connected\nSign in to back up and restore across devices.",
            16);
    android.graphics.drawable.GradientDrawable banner = panel(0xff1646db, 20);
    banner.setOrientation(android.graphics.drawable.GradientDrawable.Orientation.TL_BR);
    banner.setColors(new int[] {0xff1034b5, 0xff2457ee});
    status.setBackground(banner);
    status.setTextColor(Color.WHITE);
    status.setPadding(dp(18), dp(18), dp(18), dp(18));
    status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
    text("What’s included", 18).setTypeface(Typeface.DEFAULT_BOLD);
    text(MobileConfig.INFO, 15);
    if (!connected) {
      text("Connecting won’t start automatic backup. You choose when to turn it on.", 15);
      button("Connect to WizHub", this::connect);
      button("Done", this::finish);
      return;
    }
    text("Automatic backup  ·  " + (active ? "On" : "Off"), 19).setTypeface(Typeface.DEFAULT_BOLD);
    text(
        "Checks for changes every 30 seconds while the app is open. WizHub keeps one backup."
            + " Restore is manual.",
        15);
    if (active) {
      String message = prefs.getString("notice", "");
      if (!message.isEmpty()) text(message, 15);
      button(
          "Turn off automatic backup",
          true,
          () -> {
            Automatic.stop(this);
            if (busy) finish();
            else show();
          });
    }
    LinearLayout controls = column;
    LinearLayout account = new LinearLayout(this);
    account.setOrientation(LinearLayout.VERTICAL);
    controls.addView(account);
    column = account;
    button("Refresh status", this::show);
    button("Sign in again", this::connect);
    button(
        "Sign out",
        () ->
            confirm(
                "Sign out on this phone?",
                "Automatic backup will stop. Your existing backup stays in WizHub.",
                () ->
                    run(
                        () -> {
                          Automatic.stop(this);
                          Cloud.login = null;
                          Cloud.prefs(this).edit().clear().commit();
                          return this::show;
                        })));
    button("Done", this::finish);
    column = controls;
    run(
        () -> {
          Cloud cloud = new Cloud(this);
          JSONObject row = cloud.load();
          shown = Cloud.version(row);
          writer = cloud.user;
          String label =
              row == null
                  ? "No backup yet"
                  : "Last backup · "
                      + row.getString("updated_at").replace('T', ' ').substring(0, 16)
                      + " UTC";
          return () -> {
            status.setText("Connected  ·  " + writer.substring(0, 8) + "\n" + label);
            column.removeView(account);
            actions(row);
            column.addView(account);
          };
        });
  }

  void connect() {
    run(
        () -> {
          Uri uri = Uri.parse(Cloud.authorize());
          return () -> {
            status.setText("Finish sign-in in your browser.");
            try {
              startActivity(
                  new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE));
            } catch (ActivityNotFoundException e) {
              status.setText("Open a system browser to sign in.");
            }
          };
        });
  }

  private Cloud current() throws Exception {
    Cloud c = new Cloud(this);
    if (!c.user.equals(writer)) throw Cloud.stale();
    return c;
  }

  void actions(JSONObject row) {
    SharedPreferences pref = Cloud.prefs(this);
    boolean active = !Automatic.selection(this).isEmpty();
    if (active && !shown.equals(pref.getString("expected", ""))) {
      text(
          "Backup paused. The cloud copy changed. Review it before turning automatic backup off and"
              + " on again.",
          16);
    }
    if (!active && local != null) {
      button("Turn on automatic backup", () -> password(true, true));
      button("Back up now", () -> password(true));
    } else if (!active) text("Save a game or bookmark to start.", 15);
    if (row != null)
      button(
          "Restore backup",
          () -> {
            if (sealedProfile) fetch(null);
            else password(false);
          });
    text("Manage connected apps and permissions in WizHub.", 14);
    button(
        "Manage WizHub account",
        () -> {
          try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(Cloud.HOST + "/")));
          } catch (Exception e) {
            status.setText("No browser available.");
          }
        });
  }

  void password(boolean upload) {
    password(upload, false);
  }

  void password(boolean upload, boolean enable) {
    EditText field = new EditText(this);
    field.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
    field.setHint("At least 12 characters");
    new AlertDialog.Builder(this)
        .setTitle(enable ? "Turn on automatic backup?" : upload ? "Back up now?" : "Unlock backup")
        .setMessage(
            upload
                ? (enable
                        ? "This phone will remember your passphrase using Android Keystore. "
                        : "")
                    + "This replaces the current WizHub backup. Choose a backup"
                    + " passphrase. You will need it to restore on a new phone. Store it"
                    + " separately."
                : "Save the unlocked JSON in a private folder, then import it in the app. Protect"
                    + " or remove that file after use.")
        .setView(field)
        .setNegativeButton("Cancel", null)
        .setPositiveButton(
            "Continue",
            (d, i) -> {
              char[] pass = new char[field.length()];
              field.getText().getChars(0, pass.length, pass, 0);
              field.setText("");
              if (pass.length < 12) {
                status.setText("Use at least 12 characters.");
                return;
              }
              if (!upload) {
                fetch(pass);
                return;
              }
              EditText again = new EditText(this);
              again.setInputType(
                  InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
              new AlertDialog.Builder(this)
                  .setTitle("Confirm backup passphrase")
                  .setView(again)
                  .setNegativeButton("Cancel", null)
                  .setPositiveButton(
                      "Encrypt and save",
                      (dlg, index) -> {
                        char[] check = new char[again.length()];
                        again.getText().getChars(0, check.length, check, 0);
                        again.setText("");
                        boolean matches = Arrays.equals(check, pass);
                        Arrays.fill(check, (char) 0);
                        if (!matches) {
                          Arrays.fill(pass, (char) 0);
                          status.setText("Passphrases did not match. No data was sent.");
                          return;
                        }
                        String data = local;
                        run(
                            () -> {
                              Automatic.first(this, current(), data, scope, pass, shown, enable);
                              return this::show;
                            });
                      })
                  .show();
            })
        .show();
  }

  void fetch(char[] pass) {
    run(
        () -> {
          byte[] bytes = current().download(shown);
          try {
            export = sealedProfile ? bytes : Archive.crypt(false, bytes, pass, MobileConfig.APP);
          } catch (java.security.GeneralSecurityException e) {
            throw new Cloud.Problem("Incorrect backup passphrase or damaged file.");
          }
          return () -> {
            status.setText("Choose a private folder.");
            try {
              startActivityForResult(
                  new Intent(Intent.ACTION_CREATE_DOCUMENT)
                      .addCategory(Intent.CATEGORY_OPENABLE)
                      .setType(sealedProfile ? "application/octet-stream" : "application/json")
                      .putExtra(
                          Intent.EXTRA_TITLE,
                          MobileConfig.APP + (sealedProfile ? ".fc3" : ".json")),
                  701);
            } catch (Exception e) {
              export = null;
              status.setText("No file picker available.");
            }
          };
        });
  }

  @Override
  protected void onActivityResult(int code, int result, Intent intent) {
    super.onActivityResult(code, result, intent);
    byte[] data = export;
    export = null;
    if (code != 701
        || data == null
        || result != RESULT_OK
        || intent == null
        || intent.getData() == null) {
      status.setText("Download canceled.");
      return;
    }
    Uri uri = intent.getData();
    if (!"content".equals(uri.getScheme())) return;
    run(
        () -> {
          try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
            out.write(data);
          }
          return () -> status.setText("Saved. " + MobileConfig.RESTORE);
        });
  }
}
