# Turn Card
Board-game guides for a Filipino-Chinese group. Write in clear, natural English. Avoid American slang, regional idioms, jokes that need cultural context, and rules-lawyer wording. Use the labels the players see on the board or cards. Answer likely table questions directly, then add a concrete example. Each player-count version starts with a teach that fits roughly one minute. Preserve edition differences and cite publisher rules.

The private website and offline Android app share the same guide data. For a content release, increment the version in guide-data.cjs, then run release-content.cjs with the authorized content key. Publish the site with its existing audience. An Android user can download and import the signed guide pack from the private site without reinstalling. The update changes guide copy and photos; changes to the Android app itself need a new APK.

Check BoardGameGeek discussions for common disputes, but use publisher rules and confirmed errata to settle them. The Android app is the main version; keep touch targets and text comfortable on a phone.

## Game shelf and private play history
Use unique stable game IDs when adding games; play records are tied to the game ID. Add alternative spellings to `searchAliases`. Shelf search runs on the device, supports partial words and short typos, and sorts all titles alphabetically when unfiltered. Test it with `node --test tests/shelf.test.cjs`.

Names, play dates, winners, and scores stay in this device's app or browser storage. Never include player history in a guide pack or sharing link. A guide import updates game data, not the play log.
