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
