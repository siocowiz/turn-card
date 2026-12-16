# Android app instructions

## WizVault 2 Android releases

For each user-approved Android app update, include distribution to **WizVault 2** in the work unless the user opts out. Documentation-only edits, experiments and changes outside the Android product do not trigger a release.

1. Preserve the existing app ID, signing identity and user data. Check the current signed production catalog in the owner's private WizVault repository, branch `android-library-v2`. Increase Android `versionCode` above the published and source builds. Set a meaningful version name and write concise user-facing release notes. Run this project's tests and upgrade checks.
2. Keep private staging files out of the public repository. Use the signed installable release, never an unsigned APK. Update the listing description, actual icon, screenshots and preview when the experience changes. Use sample data and identify any media that could not be refreshed.
3. Once the tested source is on `main`, use a clean checkout of that exact commit. Clone `siocowiz/wizvault` branch `wizvault-2` into a separate private folder. Set `WV` to that checkout, `ANDROID_HOME` to the SDK with Android 35 build tools and `NOTES` to the release notes. Set `APK` to the full release APK for `app.turncard.aid.gamenight` signed by its existing publisher. Run from the app repository root.

```bash
python3 "$WV/android/tools/inbox.py" submit turn-card "$PWD" --apk "$APK" --notes "$NOTES"
```

The command queues a private release. The central publisher verifies the APK, signs the catalog and checks the live download. Never create a fallback key, change certificate pins, publish a private artifact here, or put passwords, tokens or signing files in Git or chat. If the build, signing or access fails, keep the previous release and explain the blocker. Report the version, build and actual state (queued, verified live, or blocked). Only claim it is downloadable after the signed catalog and remote APK match.
