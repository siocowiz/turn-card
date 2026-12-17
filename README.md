# Turn Card · Game night companion · 1.31

## WizHub for Android · 1.32 (build 33) · candidate

In Settings, use WizHub for favorites and bookmarks in built-in guides. Choose Restore from file after downloading. Missing items are added without replacing local positions. Plays, custom games, photos, notes and names stay local.

Sign-in and uploads are optional. Each app has one encrypted backup per account. Keep a separate local export and the password. The upload limit is 48 MiB. Downloaded JSON is readable on the phone, so keep it private and remove it after import.

This source update is awaiting release checks. Keep the installed app and its data.

Find a game for the people at the table, open its player aid and share the right chapter by QR code or link. When the last turn ends, log the players and scores. Turn Card keeps the history ready for your next game night.

![Turn Card — More play. Fewer page flips.](docs/showcase/showcase.webp)

**[Watch the 11-second preview](docs/showcase/preview.mp4?raw=true)**  ·  [View the full-size screens](docs/showcase/screens.webp)

*Turn Card Night Android interface with a sample shelf drawn from the bundled covers.*

Share a player aid with friends. Keep backups private, since they can contain your own player names, photos and notes.

<details>
<summary>App preview · three screens</summary>

![Pick a game for tonight, then Browse the shelf, then Log a play in History](docs/showcase/screens.webp)

</details>

## Turn Card Night for Android

In WizVault for Android, open **Updates → Check for updates**, then choose **Turn Card → Download & install**. If you already have v1.31, choose **Open**.

- [Turn Card Night v1.31 stable release](https://github.com/siocowiz/turn-card/releases/tag/v1.31)
- [Installation and signing](apk/README.md)
- [Android source, build instructions and tests](TurnCardAndroid/README.md)
- [Editable launcher artwork](TurnCardAndroid/design/Turn-Card.svg)

Back up your data before updating. The WizVault build updates Turn Card Night v1.29 and v1.30. It installs alongside the original Turn Card and the separate v1.28 test app.

## Browser preview

Install Python 3.10+, the Python package cryptography and Node.js 18+. Run from the repository root.

```sh
node tools/prepare-preview.cjs
python3 -m http.server 8765 --bind 127.0.0.1 --directory preview
```

Open http://127.0.0.1:8765/ in your browser. Use a fresh preview directory for each build. Native Android features require a device.

## Previous version

[Version 1.28 source and historical tests](https://github.com/siocowiz/turn-card/tree/c519d9a26de987c59e34a1e345a0f887ee87c892) · [Original notes](docs/README-v1.28.md)
