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

### 2026-12-17 · WizVault coordination from `77fb55ddf8fb`

- **Changes** — Corrected the publisher checkout and signing instructions for concurrent Codex sessions.
- **Decisions** — Preserve `app.turncard.aid.gamenight` and the central certificate. Build 33 is reserved for the coordinated transition until superseded in the signed library. Check the separate `wizhub-phase2` changes before editing login or backup.
- **Checks** — Reviewed the signed catalog, remote branch, queue and guide changes. No application code or device changes in this commit.
- **Status** — Documentation only. This entry does not indicate a release.
- **Next** — Check the live version and any pending request with the session helper before building.

### 2026-12-17 · Signing workflow from `259ff7d2022a`

- **Changes** — Clarified the private unsigned submission and signed distribution rules.
- **Decisions** — Keep the existing app package and use the owner-approved certificate in WizVault.
- **Checks** — Reviewed the signing instructions and build path. No new production APK in this commit.
- **Status** — The existing signed download stays in place pending verification of the coordinated release.
- **Next** — Keep this workflow during merges. Reject temporary signing identities and verify the signed library before reporting a new release.
