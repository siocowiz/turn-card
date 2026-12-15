# Turn Card v1.31

Browse your games, share player aids and record plays on Android.

- [Download Turn Card Night v1.31 for testing](apk/Turn-Card-v1.31-TEST.apk)
- [Installation and signing](apk/README.md)
- [Android source, build instructions and tests](TurnCardAndroid/README.md)
- [Editable launcher artwork](TurnCardAndroid/design/Turn-Card.svg)

Back up your data before updating. The test build updates Turn Card Night v1.29 and v1.30. It installs alongside the original Turn Card and the separate v1.28 test app.

## Browser preview

Install Python 3.10+, the Python package cryptography and Node.js 18+. Run from the repository root.

```sh
node tools/prepare-preview.cjs
python3 -m http.server 8765 --bind 127.0.0.1 --directory preview
```

Open http://127.0.0.1:8765/ in your browser. Use a fresh preview directory for each build. Native Android features require a device.

## Previous version

[Version 1.28 source and historical tests](https://github.com/siocowiz/turn-card/tree/c519d9a26de987c59e34a1e345a0f887ee87c892) · [Original notes](docs/README-v1.28.md)
