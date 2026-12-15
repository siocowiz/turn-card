# Turn Card v1.28 — editable Android source

Unzip this archive and open the folder containing this README in Codex. Start with
`TurnCardAndroid/assets/app.js` and `styles.css` for screens and design, or
`TurnCardAndroid/src/app/turncard/aid/MainActivity.java` for Android behavior.
The APK is the installed build; this folder is the editable project.

## Quick browser preview, no signing keys required

1. From this folder, run `node tools/prepare-preview.cjs` (Node 18+).
2. Run `python3 -m http.server 8765 --bind 127.0.0.1 --directory preview`.
3. Open `http://127.0.0.1:8765/`. Stop the server when finished.

The script verifies the original signed guide payload, then writes its current,
readable JSON to `preview/guides.json` and copies the actual app assets for editing
and preview. This JSON is the complete Edition 12 dataset. Files in
`turn-card/` are historical authoring/test references, not the v1.27 data source.
Save guide diffs separately before rerunning the preview command. To make
permanent UI changes, edit the original files under `TurnCardAndroid/assets/`,
then run the preview script again. Browser storage is separate from the Android
app's history. Android behavior such as guide import cannot be verified there.

## Test and build

- Local search, rulings, and play-log logic: `node --test turn-card/tests/shelf.test.cjs`.
- Browser UI tests: `TurnCardAndroid/tests/bgg-ui.test.cjs` and `backup-ui.test.cjs`
  need `playwright-core` and `@sparticuz/chromium` in the folder named by
  `TURN_CARD_BROWSER_DEPS`. Any Playwright install works if you put a small shim
  there that re-exports it. Device and upgrade testing are separate.
- The original release build script takes `ANDROID_JAR`, `BUILD_TOOLS`,
  `ECJ_JAR`, and `SIGNING_DIR`; it clears its build directory first. Build Tools
  must contain AAPT2, D8, zipalign and apksigner. This archive contains neither
  SDK binaries nor private signing materials.
- Keep the signed bundled guide and its public verification key together.
  Editing the readable JSON does not automatically change the APK; modified
  guides must be signed before a release. For experiments use a separate test
  package ID and test key, not a replacement for the installed release.
- A test key cannot update the installed App Shelf copy. Keep production signing
  out of the repository and any prompts. Do not uninstall just to test.
- The package contains no play histories, production signing keys, pairing
  codes, Git history, or App Shelf deployment files.

See `Turn-Card-Full-Specification.md` for requirements and current gaps.

## Changes in v1.28 (version code 29; app update, guide content unchanged)

- **Play backup and restore.** Back up plays saves every play and saved player name to
  a `.json` file in a place the user picks. Restore from file adds missing plays and
  names, and never changes or deletes plays already on the device. You can open it from the game
  menu (⋯), the history screen, and the Recently played tab. On a fresh install, the empty
  Recently played tab offers Restore from a backup. On Android this uses the system file picker (`ACTION_CREATE_DOCUMENT` /
  `ACTION_OPEN_DOCUMENT`). No new permissions are needed.
- **Fixed silent play-log loss.** A stored play that failed validation was dropped from
  storage the next time any play was saved or deleted. One example is a play logged
  shortly after midnight before a time-zone change, which then looks dated in the future.
  Stored plays are now read leniently, and writes keep any rows they cannot read.
  New plays are still validated strictly.
- **Win tally on History.** It shows wins per player (each tied winner gets a win) and the
  best score, once a game has two or more plays.
- **Screen kept on activity recreation.** The current screen is restored if Android
  recreates the activity. Window-size, foldable and dark-mode changes no longer restart it.
- `build.sh` names the APK from the manifest's `versionName`.
- **New home screen.** A swipeable featured carousel sits at the top: Continue (the last guide, opening its turn rules), then recently played games, then top-rated picks, up to 10 in all. Swipe left or right. Each cover snaps to the center and grows, while the neighbors shrink, tilt back and dim like books on a shelf. The title, details and Open button below fade in for the centered game. Tap a side cover to bring it to the center, or the centered one to open it. Motion follows the system's reduced-motion setting. Below the carousel are rows you scroll sideways: Recently played, Made for two, 30 minutes or less, Big groups (5+), Co-op, Easy to teach, Solo, and Heavier games. Search and the full A–Z shelf stay below. The carousel and rows hide while you search.
- **Add your own games.** Tap **+** on the home screen, the "Got a new game?" card, or "Add … as a new game" on an empty search. Enter a name, player range, and optionally an edition, play time, rulebook link, box photo, and player-aid text (teach, setup, turn, scoring, rulings; one step per line, "Title: details"). The game then works like a pack game: shelf, search, collection, the "Added by you" row, the game page, the setup checklist, Log play and History.
  - **Storage:** games are saved in local storage under `turncard.my-games.v1` (logic in `my-games.js`, up to 30 games). They never go into a guide pack or link.
  - **Backups:** **Back up plays** includes them, photos too. Restore adds missing ones and never overwrites.
  - **Photos:** picked with Android's `ACTION_OPEN_DOCUMENT` (`image/*`), then shrunk on the device to at most 720 px WebP, EXIF-rotated and capped at 230 KB. No new permissions.
  - **Content policy:** now allows `data:` images, needed for these photos.
  - **How-to:** see `How-to-Add-a-New-Game.md` (in the handoff folder), which also covers the signed-pack route.
- **Draft a player aid with AI (Venice).** On the Add a game screen, **Draft it with AI** sends the name, edition, player range and any rulebook text you paste to Venice (`gemini-3-8-flash`, JSON-schema output). The draft fills the five sections for you to edit. Without rulebook text, Venice searches the web, which is less reliable. Drafts are flagged in the form and on every guide page ("AI draft: check against the rulebook"), along with anything the model could not confirm.
  - **Key:** you paste your own Venice API key once. It is kept in the app's private `SharedPreferences`, never returned to the page and not included in backups (Android backup stays disabled).
  - **Network:** the manifest now declares `INTERNET`. Only `MainActivity` (Java) makes requests, to `https://api.venice.ai/api/v1/chat/completions` alone, and only when you tap Draft. The WebView still blocks every remote resource.
  - **Cost:** about 1 US cent per draft, from your Venice credit.
- **Change any box photo.** The game page's ⋯ menu has **Change box photo**. Pick an image from the phone, for example one saved from BoardGameGeek in the phone's browser. **Use the original box photo** puts it back. These are stored on the device (`turncard.cover-overrides.v1`, up to 40), included in backups, and credited as your own photo.
- **New app icon and logo.** A cream playing card with a T inside a gold "your turn" arrow, on Game Night charcoal with a soft gold glow.
  - **Android:** adaptive icon with separate background (`ic_release_bg`), foreground (`ic_release_layer`) and monochrome (`ic_release_monochrome`) layers, so it supports Android 13+ themed icons. Artwork stays inside the 66 dp safe zone; legacy mipmaps are regenerated.
  - **In the app:** `turncard-mark.png` and `icon.svg` use the same mark. The header reads "Turn **Card**", with "Card" in the palette accent.
  - **Source:** the icon is vector-drawn; its SVGs and generator (`gen.py`) are in `TurnCardAndroid/icon-source/`.
- **Player aids rewritten.** The wording of all 115 guides has been rewritten: Quick teach, Setup, Turn, Scoring and Rulings, plus player-count variants, worked examples and quick tables. Every step now has a short action title and a detail broken into one-idea lines, which show as bullets. The text has no semicolons, uses the printed component names, and puts the answer first in each ruling. Rules, numbers and rulebook page references are unchanged, and nothing was added from memory. A checker confirmed that every number in every row survived. The manual pictures are untouched (all 699 still show), and each ruling's original wording stays in its search aliases, so every search word that found a ruling before still finds it. The text ships as `assets/guide-text.json` and is applied by game ID over the signed pack, which is unchanged and needs no re-signing. Each entry carries a fingerprint of the pack text it was written from. If a future signed pack changes a game, that game falls back to the pack's own text instead of showing stale wording. `MainActivity` serves `/guide-text.json` from assets. Presentation: steps on the Turn tab are joined by a timeline, each row shows a "Rulebook p. N" chip that opens the manual page, rulings show a Yes/No badge, and each tab header shows a one-line summary ("4 steps, in order"). Rows that looked unclear or self-contradictory during the rewrite were checked against the official rulebooks for 30 games: 13 were already right, 25 were reworded from the rulebook's own text, and 1 was wrong (Orleans: Trade & Intrigue, where the modules can be combined). See `Player-Aid-Rule-Questions.md` beside the source zip.
- **Uniform covers.** Every cover sits in the same square tile, with spare space filled in the cover's own edge color. 91 covers ship inside the APK as `assets/covers/<game-id>.webp`. 60 of them were angled 3D box shots and have been perspective-straightened to flat, front-facing covers, with each corner placed by hand and checked so that no box side, lid or background shows. The other 31 were flat pack images whose transparent edges were trimmed. These are the real box photos, geometrically corrected and not AI redrawn. Proportions were then checked against each game's real box dimensions (from BoardGameGeek, publisher and retailer listings) and against the photo's perspective, and 42 covers that came out too narrow or too tall were reshaped to the real box ratio. Flip 7 and Tacta were left as they are because the listings looked like a different edition. `app.js` uses them by game ID in place of the pack image, and `MainActivity` serves `/covers/` only for names matching `[a-z0-9-]+.webp`. The signed guide pack is unchanged, so it needs no re-signing. Still soft or hazy because the only source photo is small or poor: Valeria, Gwent, Space Base: Shy Pluto, Star Wars (base) and Lure: Deep Waters (shot through its plastic bag). Replace any of them with "Change box photo" or a better source image. Modern Art is a top-down view and is left as is.
- **Easier-to-read guides (layout only, same words).** Numbers are bold in guide text, and number words are bold in Setup. Setup is a checklist: tap a step's number to tick it off, with a progress bar and a Reset button. Ticks last for the current app session.
- **Complete visual redesign.** `styles.css` has been rewritten as one design system, replacing years of layered overrides.
  - **Spacing:** one page margin (20 px, or 16 px on phones 360 px or narrower) and one inner padding for every card and panel, on a 4/8 px spacing scale.
  - **Look:** one type scale and consistent rounded corners and shadows. Game Night is now charcoal and gold, and all five palettes share the same tokens.
  - **Screens:** a frosted sticky header, a cinematic game page (blurred cover backdrop, title over a fade, tile stats, large player-count buttons, sticky "Open turn rules"), segmented section tabs, and a bottom-sheet Rulings view.
  - **Android:** status and navigation bar colors now match each palette, and the app opens dark to avoid a light flash.
  - **Checked:** a margin audit (`tools`-free Playwright script in the session notes) found nothing crossing the page margins and no horizontal scrolling on any screen, in all five palettes, at 320, 360 and 412 px.
- **Ambient backdrops.** Original art made with Nano Banana 3 through the Venice API. There is one per palette (`bg-equal.webp`, `bg-midnight.webp`, `bg-classic.webp`, `bg-sea-glass.webp`, `bg-terracotta.webp`), about 135 KB in total. They sit only behind the top of the home screen and fade into the palette background before any list or rules text. They contain no real game boxes, logos or text. `MainActivity` serves them like the other assets.
- **Credit badge.** A "Built by siocowiz" footer sits at the bottom of the shelf. It uses the dark logo on light palettes and the light logo on dark palettes (`siocowiz-dark.webp`, `siocowiz-light.webp`, served by `MainActivity`).
