# Adding a new board game to Turn Card

There are two ways. Use the first one the day you get the game, and the second when you want a full player aid.

## 1. On your phone, right away (new in v1.28)

1. On the home screen, tap **+** (next to search), or the **Got a new game?** card at the bottom of the rows.
   If you search for a game and it isn't there, the **Add "…" as a new game** button fills in the name for you.
2. Fill in:
   - **Box photo** (optional): pick one from your gallery. Take it straight-on, from the front, so it matches the other covers.
     The app shrinks it on the phone. It is never uploaded.
   - **Name**, **Players** (from–to), and optionally the edition, play time and a rulebook link.
   - **Player aid** (all optional, and you can fill it in later): Quick teach, Setup, Turn, Scoring and Rulings.
     Write one step per line. Start a line with a short title and a colon to make it bold:
     `Deal cards: Give everyone 5.` For Rulings, write the question and then the answer:
     `Can I pass? Yes, once per round.`
   - **Draft it with AI** (optional): let Venice write the player aid for you.
     - The first time, tap **Add key** and paste your Venice API key. Create one at venice.ai under Settings → API.
     - Paste the rulebook text if you can: copy it from the publisher's PDF. Without it, Venice searches the web, which makes more mistakes.
     - Tap **Draft player aid** and wait about 30 seconds. Then read every step and fix anything wrong. The game stays marked **AI draft** so nobody treats it as checked.
3. Tap **Add game**. It now works like the other games:
   - It shows in an **Added by you** row on the home screen, in search, and in your Collection.
   - The game page has player counts, and Setup is a checklist you can tick off.
   - **Log play** and **History** (with the win tally) work.
4. To change it later, open the game and tap **Edit**, or use the ⋯ menu. You can also remove it there.

Good to know:
- Games you add are saved only on this phone, like your play log. **Back up plays** now includes them, photos too,
  and restoring a backup brings them back without touching anything already on the phone.
- You can add up to 30 games.
- They are never put into a guide pack or a sharing link.
- If the same game later arrives in an official guide pack, keep using whichever you like. Plays logged under
  your own copy stay under your own copy.

## 2. As a full player aid in the signed guide pack

This is the same quality as the built-in games: a one-minute teach, setup by player count, scoring and rulings,
with page references to the publisher's rules.

1. Send me in a chat:
   - the **rulebook**: a PDF or a link to the publisher's PDF. Clear photos of every page work too;
   - a **straight-on photo of the box front**, or tell me the publisher and edition;
   - which **edition** you own, and anything your group always argues about.
2. I write the guide entry in the same format as the other games. I flag anything the rulebook doesn't settle.
3. On your PC, add the entry to your master guide data, bump the version, and sign it with your own
   `release-content.cjs` and content key. I never see the key. The `guide-data.cjs` in this source zip is an older
   Edition 9 extract, so use your master copy.
4. On the phone: **Updates → Get update → Import file**. Your play log and the games you added stay as they are.

## Fixing a box photo that looks off

Open the game, tap **⋯ → Change box photo**, and pick a picture from your phone. A straight-on front image works best:
open the game on boardgamegeek.com in your phone's browser, long-press the box image and save it.
**⋯ → Use the original box photo** puts the original back. Your photos are included in **Back up plays**.
