# Turn Card v1.31 APKs

**WizVault stable release** · Turn Card Night v1.31 (build 32) uses the same APK and Game Night test certificate as `Turn-Card-v1.31-TEST.apk`. The filename in the source tree reflects its original distribution. In WizVault, select **Updates → Check for updates**, then open **Turn Card**. The unsigned package is for the separate original app.

**Back up your data first.** Install `Turn-Card-v1.31-TEST.apk` on Android 8 or later with an up-to-date Android System WebView. The app appears as Turn Card Night. You can install over the matching v1.29 or v1.30 test build without uninstalling.

Turn Card Night installs alongside Turn Card and Turn Card TEST v1.28. To transfer data from either app, export a backup and open **Settings → Restore from file** in Turn Card Night.

`Turn-Card-v1.31-unsigned.apk` is for release signing only. It requires the original production key before installation. Version code 32.

---

# Turn Card v1.28 APKs

## Turn-Card-v1.28-TEST.apk: try it on your phone now
- Package `app.turncard.aid.test`, app name **Turn Card TEST**.
- It installs **next to** your current Turn Card and does not replace it. Your plays, games and photos in the real app are not touched.
- The test app starts empty. To try it with your plays, use **Back up plays** in the real app, then **Restore from file** in the test app.
- It is signed with a throwaway test key, so it can never update the real app. When you're done, uninstall Turn Card TEST.

Install it by opening the file on the phone and allowing "Install unknown apps" for your file manager or browser when asked.

## Turn-Card-v1.28-unsigned.apk: the real update, for you to sign
- Package `app.turncard.aid`, version 1.28 (code 29), built with the same steps as `build.sh`, and already zip-aligned.
- It is **unsigned**, so Android won't install it as is. Sign it with your own release key. That key is the only one that can update the Turn Card you already have installed:

    apksigner sign --ks turncard.p12 --ks-key-alias turncard --out Turn-Card-v1.28.apk Turn-Card-v1.28-unsigned.apk
    apksigner verify --verbose Turn-Card-v1.28.apk

  (or run `TurnCardAndroid/build.sh` on your machine with your usual SIGNING_DIR).
- Don't uninstall the old app to install this one. Uninstalling deletes your plays.

Built with Android build-tools 34.0.0, platform android-34 and ECJ 3.47.0. The guide pack inside is the same signed pack as before. The new text is in `assets/guide-text.json`.
