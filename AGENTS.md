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

## Release checks for WizVault 2

Follow the shared standard in `$WV/android/starter/AGENTS.md` for every approved Android release. Before building, run `python3 "$WV/android/tools/starter.py" version turn-card SOURCE_CODE` with the current numeric versionCode. Use the returned build number. Record the feature delta and any follow-up work. Test cold launch, main flows, compact layouts, large text and data-safe upgrades using sample data. Never uninstall a user's copy to fix an upgrade.

The submit command above starts private listing preparation when --listing is omitted. Finish that review within the same task. Follow the listing steps in `$WV/android/README.md`. Refresh changed visuals and descriptions using synthetic data, preview the result, record real test results in checks and pending work in followUp, then submit with --listing. For a listing correction to a live version use --listing-only without a build or notes. Keep the last verified download when blocked. Verify the live media, catalog and APK before reporting a release.
