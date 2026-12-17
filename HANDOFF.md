# Turn Card development handoff

Start with the latest GitHub default branch, the working branch, open changes and this log. Confirm versions and pending releases separately. A historical entry cannot tell you what is installed on a phone.

Append one dated entry per change in the same commit or PR as the work. Include the starting revision, changes and features, decisions to preserve, actual checks and gaps, delivery status, and unfinished work. Keep earlier entries, including parallel work. Do not put personal data, credentials or private release details here.

## History

### 2026-12-16 · starting point `274760a62b3e`

- **Changes** — Added cross-window checks and this development log. No Android product changes.
- **Decisions** — Keep the game shelf, player aids, QR or link sharing, scoring and game history consistent. Review Turn-Card-Full-Specification.md and the game authoring notes before changing bundled content.
- **Checks** — Reviewed the repository state and release instructions. No device tests were performed for this documentation change.
- **Status** — Use the public README and the build configuration for this edition. Keep private release information out of this repository.
- **Next** — Compare the latest commits and open work with this snapshot before the next edit. Record tests and outstanding tasks with the change.


### 2026-12-17 05:24 UTC · based on `77fb55ddf8fb`

- **Changes** — 1.32 · build 33. In Settings, use WizHub for favorites and bookmarks in built-in guides. Choose Restore from file after downloading. Missing items are added without replacing local positions. Plays, custom games, photos, notes and names stay local.
- **Decisions** — Keep the original package, signing certificate and local data. Use the verified Android link and a separate public client. Cloud copies require an explicit user action.
- **Tests** — Guide compilation, unsigned Android build, shelf filtering and merge, storage rollback, signed guide checks, browser-based v1.28 and v1.29 upgrade simulations and existing export checks passed. Verified the current published APK against the catalog and checked the hosted sign-in route.
- **Status** — Source candidate. Live backup and signed upgrade checks are pending. No APK submitted.
- **Next** — Verify production storage permissions and recovery on trusted devices with sample data. Check the final signer, upgrade and refreshed listing before publishing.


### 2026-12-17 05:37 UTC · based on `57c1ffe13ac6`

- **Changes** — Documented the Game Night signer and distinguished the WizHub candidate from the stable download and the separate unsigned edition.
- **Decisions** — Keep the published package and signing certificate. Keep the existing download in place.
- **Tests** — Compared the Android package and certificate with the published version. The local database tests passed for account and app separation, read-only access, session blocks and revocation. Checked the live client registration and private storage configuration.
- **Status** — WizHub service configured. Android release blocked pending an original-signer build.
- **Next** — Use the original publisher to sign the candidate. Verify an in-place upgrade and backup recovery with sample data, then update and review the listing.
