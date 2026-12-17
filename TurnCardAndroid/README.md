# Turn Card for Android

**WizHub candidate** · Version 1.32 (build 33) adds optional backup of favorites and bookmarks. It awaits a signed upgrade test on the Game Night package `app.turncard.aid.gamenight`. Keep v1.31 installed until the new release is verified.

**WizVault stable release** · Turn Card Night v1.31 (build 32) uses the same APK and Game Night test certificate as `Turn-Card-v1.31-TEST.apk`. The filename in the source tree reflects its original distribution. In WizVault, select **Updates → Check for updates**, then open **Turn Card**. The unsigned package is for the separate original app.

## Install or update Turn Card Night

**Back up your data first.** Install **Turn-Card-v1.31-TEST.apk** on Android 8.0 or later with an up-to-date Android System WebView. If Android asks, allow your installer to install apps only for the installation.

- **Already using Turn Card Night v1.29 or v1.30?** Install v1.31 over it. All three builds have the same package name and test certificate. Keep the old installation in place. Uninstalling deletes its local data.
- **Using Turn Card or the older v1.28 test app?** Turn Card Night installs alongside them. To bring over your games, players, photos and history, export a backup from the previous app. In Turn Card Night, open **… → Settings → Restore from file**. Keep the original installation and backup until you verify the result. Backups contain personal information. Use a player aid to share rules with friends.

## Launcher icon update

Version 1.31 only changes the launcher artwork and version information. Two cards frame a meeple in the negative space. The editable master is in `design/Turn-Card.svg`. Android uses `res/drawable/launcher_cards.xml` for the adaptive foreground and for the monochrome layer on supported Android 13+ launchers. The system chooses the mask shape and themed colors. The older PNG fallback is for clients that cannot render adaptive icons.

The compiled foreground was checked against the 66 dp safe circle and previewed at 24–64 px. The Android code and 446 app assets in both packages are byte-identical to their v1.30 counterparts. The test build uses the same signing certificate. APK verification and alignment passed. Preview renders simulate launcher masks. A physical phone was unavailable.

## Performance changes in v1.30

- The app opens a small catalog and loads guides when selected. It keeps up to eight recently opened guides in memory. All 121 collection entries and 115 built-in guides remain available offline.
- Search filters existing tiles. The carousel updates at most once per animation frame during a swipe. History reuses its sorted results until plays change.
- Reading progress saves separately from plays and box photos. Chapter changes can be combined into a single small write. Progress is also flushed when leaving a guide or putting the app in the background.
- PDF and QR tools load on demand. PDF creation can run in a background worker. The build removes duplicate covers and adds no Android runtime libraries.

## Measurements from v1.30

| Measure | v1.29 | v1.30 |
| --- | ---: | ---: |
| Signed test APK size | 21.32 MB | 8.02 MB |
| Home screen ready | 346.4 ms | 111.1 ms |
| Initial uncompressed assets excluding images | 3,283,725 bytes | 418,214 bytes |
| Search input handlers across 13 edits | 65.9 ms | 8.1 ms |
| Grid tiles attached during those edits | 679 | 0 |
| Characters written to local storage over 10 rapid chapter taps | 4,491,608 | 235 |

The APK sizes use decimal megabytes. The other numbers are medians of five measured runs after one warm-up per APK. The same headless Chromium setup used a 390 × 844 mobile viewport, reduced motion, simulated native calls, and 1,500 synthetic plays. See `tests/results-v1.30.jsonl` for every run.

Home readiness runs from browser navigation until the title appears and the loading overlay clears. The harness prepares the older guide bundle before timing starts. Search time covers synchronous event handling. The write count measures the length of strings passed to local storage. These measurements exclude Android process startup, physical disk I/O timings and frame rates on a phone.

## Use the build

- Set your table once. Swipe through covers or tap **Pick for us**. A single supported player count opens directly. Tap the count inside a guide to switch when available.
- Add a game from **Library → +**. For a box photo, hold a game and select **Change box photo**. Enter your own rules or opt into a Venice draft using your own key. Venice receives game details and any supplied rules when you request a draft. Charges may apply. Check generated rules before using them. Automatic artwork lookup is not included.
- Inside a guide use **… → Share player aid**. The QR code and link open the same player count and chapter at https://turncard-player-aids.devotedbuttercup32.chatgpt.site/ . This reader has its own saved list and contains the built-in text at the time of publication. A future signed guide update requires a corresponding reader update to share new rules online. PDFs are generated from the current local guide.
- Send only content you intend to share. Custom aid links encode the game details and guide text. Anyone with the link can read them. Very long guides use files. For offline reading use PDF. In the Android app import a link or guide file with **Library → + → Import a shared guide**.
- Log a play to remember names. Previous names are available to tap, and compatible games can reuse the group from the same session. Back up regularly and before changing phones.

## Production signing

**Turn-Card-v1.31-unsigned.apk** is aligned for the original package `app.turncard.aid`, version code 32. It requires the original release key before installation. Keep that key and its password private. The test APK uses `app.turncard.aid.gamenight` and can only update the matching test app. Verify a backed-up real-device upgrade from production v1.28 before distribution.

## Rebuild

The project is based on siocowiz/turn-card v1.28. The public reader is deployed separately.

- `src/app/turncard/aid/` contains the Android activity, local asset routing and signed update handling.
- `web/` contains the JavaScript modules. Edit markup, styling, fonts and covers in `assets/`.
- `content/compile_guides.py` checks the pinned verification key and the original signature of `content/bundled.turncard`. It compiles the catalog, per-game rules and media. The APK signature protects the packaged files. The app still verifies imported signed content updates on device in the background.
- `assemble.py` stages the generated assets under a new build directory. Source files stay separate from generated files.

Use Bash, Python 3.10+ with cryptography, zip, Java 21, Android API 35, Build Tools 35 and ECJ 3.39.0. Set `ANDROID_JAR` to the platform android.jar, `BUILD_TOOLS` to the build tools directory, `ECJ_JAR` to the compiler jar and `SIGNING_DIR` to the private folder containing the original Game Night `turncard.p12` with alias `turncard` and its `pass` file. The build checks the signing certificate against the published Game Night edition. Keep the original signing files outside the repository. The unsigned output targets a different package and cannot update Game Night. Run `bash build.sh`. Outputs appear under `build/`.

## Verification

Both APKs passed alignment checks. All 446 assets and the compiled Android code matched across packages. The test APK passed v2 and v3 signature checks. Its certificate SHA-256 is `f77e20ec7ea1968091d80e719331629460e8b88e0ae7c1fb63b7f0862ba357fb`.

Install Python packages playwright, PyMuPDF and cryptography, with Chromium at `/usr/bin/chromium`. Run from the project root after building. The comparison command also needs the earlier test APK next to the project folder.

```bash
python3 tests/verify.py build/Turn-Card-v1.31-TEST.apk
python3 tests/catalog.py build/Turn-Card-v1.31-TEST.apk
python3 tests/bench.py ../Turn-Card-v1.29-TEST.apk build/Turn-Card-v1.31-TEST.apk
```

Both regression suites passed on v1.30. They exercise the packaged interface with simulated native calls, including search, swipes, saved players, player counts, logging and undo, migrations, backup restore and deduplication, sharing, PDF export, guide import, storage failures and delayed or failed guide reads. All 575 chapters were checked at 320 CSS pixels for missing content and horizontal overflow. Representative screens were reviewed at 320, 412 and 800 CSS pixels.

No Android device or emulator was available. Before distribution, check installation with real backups, cold startup, smoothness on a slower phone, rotation and process recreation, Android sharing and file pickers, camera scanning, live Venice requests and production-key upgrades.
