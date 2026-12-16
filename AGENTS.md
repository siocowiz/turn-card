# Android app instructions

## Cross-window sync

For every edit, including a resumed task, use the latest GitHub default branch and the requested work branch. Recheck each app independently. Earlier chat messages can be stale.

1. At the app root inspect the origin, branch, status and worktrees. Keep other people's edits intact. Use a separate clean worktree for concurrent work. Never discard changes, auto-stash, rewrite shared history or force-push.
2. Obtain the current private `siocowiz/wizvault` branch `wizvault-2` as `WV` outside the app. Use the trusted session helper below. It fetches remote tips and only fast-forwards a clean checkout on its own branch. Check recent commits, open PRs, relevant branch changes, the current instructions and `HANDOFF.md` before editing. Compare the signed library version and any pending build with the source version. Preserve shipped features, designs, migrations and existing signing identities unless the requested change requires otherwise.

```bash
SYNC="$WV/android/tools/session.py"
TICKET=$(python3 "$SYNC" start turn-card)
```

3. After testing, run `python3 "$SYNC" record "$TICKET" --changes "$CHANGES" --decisions "$DECISIONS" --tests "$TESTS" --status "$STATUS" --next "$NEXT"` using factual, repository-safe summaries. Review and include the appended root handoff with the work in the same commit or PR. Keep older entries and any project-specific handoff up to date. Never copy confidential data, credentials or private release details into the log.
4. After committing, run `python3 "$SYNC" check "$TICKET"` immediately before a normal push or PR. If the remote, branch, live build or queue moved, preserve your work, compare both histories, integrate compatible changes, recheck versions, resolve overlapping decisions and retest. Restart from a fresh base. Never overwrite another window's work. Verify the resulting remote commit and only submit the exact tested revision for release.
5. If the helper is unavailable, perform the equivalent Git, GitHub and private catalog checks manually and append the same handoff. If a required check fails, keep work isolated and report what remains unverified. A new repository with no upstream can start with the starter and first handoff, then recheck the remote before its first push.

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
