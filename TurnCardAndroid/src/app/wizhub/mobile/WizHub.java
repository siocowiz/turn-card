package app.wizhub.mobile;

import static java.nio.charset.StandardCharsets.UTF_8;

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
      text.setText("Finishing your WizHub sign-in…");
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
    column.setBackgroundColor(0xfff6faf7);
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

  TextView text(String s, int size) {
    TextView v = new TextView(this);
    v.setText(s);
    v.setTextSize(size);
    v.setTextColor(0xff183d38);
    v.setPadding(10, 12, 10, 18);
    column.addView(v);
    return v;
  }

  void button(String name, Runnable task) {
    button(name, false, task);
  }

  void button(String name, boolean allowWhenBusy, Runnable task) {
    Button btn = new Button(this);
    btn.setText(name);
    btn.setAllCaps(false);
    btn.setMinHeight((int) (52 * getResources().getDisplayMetrics().density));
    btn.setOnClickListener(
        v -> {
          if (!busy || allowWhenBusy) task.run();
        });
    column.addView(btn);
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
    text("WizHub   /   " + MobileConfig.NAME, 15);
    text("Private backup", 27).setTypeface(Typeface.DEFAULT_BOLD);
    text(MobileConfig.INFO, 16);
    status = text("Your data stays local until you choose to send it.", 15);
    boolean connected = Cloud.prefs(this).contains("session");
    button(
        connected ? "Sign in again" : "Connect with Google",
        () ->
            run(
                () -> {
                  Uri uri = Uri.parse(Cloud.authorize());
                  return () -> {
                    status.setText("Finish sign-in in your browser.");
                    try {
                      startActivity(
                          new Intent(Intent.ACTION_VIEW, uri)
                              .addCategory(Intent.CATEGORY_BROWSABLE));
                    } catch (ActivityNotFoundException e) {
                      status.setText("Open a system browser to sign in.");
                    }
                  };
                }));
    if (connected) {
      button("Refresh cloud status", this::show);
      button(
          "Sign out on this phone",
          () ->
              confirm(
                  "Sign out?",
                  "Stops transfers on this device. Use WizHub to disconnect the app everywhere.",
                  () ->
                      run(
                          () -> {
                            Cloud.login = null;
                            Cloud.prefs(this).edit().clear().commit();
                            return this::show;
                          })));
    }
    button("Done", this::finish);
    if (connected)
      run(
          () -> {
            Cloud cloud = new Cloud(this);
            JSONObject row = cloud.load();
            shown = Cloud.version(row);
            writer = cloud.user;
            String label =
                row == null
                    ? "No copy saved yet."
                    : "Cloud copy · "
                        + row.getString("updated_at").replace('T', ' ').substring(0, 16)
                        + " UTC";
            return () -> {
              status.setText("Account " + writer.substring(0, 8) + " · " + label);
              actions(row);
            };
          });
  }

  private Cloud current() throws Exception {
    Cloud c = new Cloud(this);
    if (!c.user.equals(writer)) throw Cloud.stale();
    return c;
  }

  void actions(JSONObject row) {
    if (local != null) {
      if (sealedProfile) {
        button(
            "Upload encrypted profile",
            () ->
                confirm(
                    "Save this profile?",
                    "This replaces your previous FlipCard copy. Keep the profile backup password"
                        + " separately.",
                    () ->
                        run(
                            () -> {
                              String data = local;
                              if (data == null || !data.startsWith("FC3."))
                                throw new Cloud.Problem("Create a new encrypted profile first.");
                              current().upload(data.getBytes(UTF_8), shown);
                              return this::show;
                            })));
      } else {
        button("Encrypt and upload", () -> password(true));
      }
    }
    if (row != null)
      button(
          "Download for restore",
          () -> {
            if (sealedProfile) fetch(null);
            else password(false);
          });
    text(
        "Manage access, read-only mode and sessions in WizHub. Never uninstall to fix an update.",
        14);
    button(
        "Open WizHub",
        () -> {
          try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(Cloud.HOST + "/")));
          } catch (Exception e) {
            status.setText("No browser available.");
          }
        });
  }

  void password(boolean upload) {
    EditText field = new EditText(this);
    field.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
    field.setHint("At least 12 characters");
    new AlertDialog.Builder(this)
        .setTitle(upload ? "Replace cloud backup?" : "Unlock backup")
        .setMessage(
            upload
                ? "This will replace the current cloud copy for this app. Choose a backup"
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
                              current()
                                  .upload(
                                      Archive.crypt(
                                          true, data.getBytes(UTF_8), pass, MobileConfig.APP),
                                      shown);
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
