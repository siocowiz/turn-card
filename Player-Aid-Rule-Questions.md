# Player aids: rule questions checked against the official rulebooks

I downloaded each game’s official rulebook (the link stored in the app) and checked every flagged spot against it. Each line gives the verdict and a short quote from the rulebook.

Fixes were applied to the app text (`assets/guide-text.json`). The rewritten text quotes the rulebook's own rule. Nothing was added from memory.

## A Wild Venture
- **✏️ Reworded from the rulebook.** finish[0] matches the rulebook. teach[3] leaves out finishing the current turn, so it reads as if the final turns start at once.
  > “When the deck is empty, finish the current turn and then each player takes one final turn.” (p. 14)

## Architects of the West Kingdom
- **✅ Aid was right.** The 1 VP and 3 VP values apply per bot Worker in the Guildhall, by difficulty, which is what the aid's second line says.
  > “Workers in the Guildhall Constantine (1 VP each) Helena (3 VP each)” (p. 27 (Appendix 7))

## Café Baras
- **✏️ Reworded from the rulebook.** The rulebook pays 1 coin per desired food provided, and a ×3 Coffee request is one food that needs 3 Coffees. The ruling is right, but the teach line reads as if each Coffee pays.
  > “Some customers want multiple Coffees. Your café must provide that many Coffees in order to fulfill that desire, but it still only counts as a single food served, earning 1.” (p. 6)

## Combo Creatures: The Witty Ones
- **✅ Aid was right.** No contradiction. A played creature's ability is optional by default, but the Performer card itself says "Do not use its ability", which is the exception the ruling allows for ("unless the power forbids it").
  > “Whenever you play a creature in front of you (either as your action or the result of an ability), you can use that creature's ability as well, unless noted otherwise. [Performer card: PLAY for free. Do not use its ability.]” (p. 2, 4)

## Concordia: Salsa
- **✏️ Reworded from the rulebook.** The swap is per salt city token: each salt city token of letter A-D is replaced by a tool/wine/cloth/brick city token from the unused letter group, which the aid compresses into 'A becomes tools'.
  > “At first the game setup remains the same (with salt city tokens). The salt cities are than exchanged with city tokens from the unused letter group: Salt city A becomes a tool city” (p. 1)

## Critter Kitchen
- **✅ Aid was right.** The threshold table (0-5 not presentable, 6-11, 12-20, 21+) shows star amounts as icons, but the worked examples confirm 12 earns 2 and 21 earns 4, so 21+ is 4, not 3. The 6-11 value of 1 is only in an icon.
  > “(2x2) + (2x7) + 3 = 21 The quality of this meal is 21 and earns Nathan 4 stars. ... 6 + 2 + 3 + 1= 12 The quality of this meal is 12 and earns Nathan 2 stars.” (p. 14)

## Dice Forge: Rebellion
- **❓ Rulebook doesn’t say.** The Rebellion rulebook never uses the word "Reinforcement" and does not restate the base-game turn order. It only defers to the base game and adds the timing-conflict rule, so this phrase can't be checked here. The timing sentence is correct (p4: "resolve them in turn order, starting with the active player").
  > “This booklet explains the new rules introduced in this expansion. Although the setup changes slightly, all rules from the base game still apply.” (p. 1 (timing rule p4))

## Five Tribes: The Djinns of Naqala
- **✅ Aid was right.** An owned tile never changes owner, and tile actions are performed 'regardless of whether you then took control of that Tile or not' (p.6), matching the aid.
  > “the control of that Tile doesn't change: it remains under the control of its previous owner. Once a player's Camel sits on a Tile, that Tile will never change ownership.” (p. 5)
- **✏️ Reworded from the rulebook.** Aid is right but vague about whose tile and omits that the second tile gives no action and that the end tile takes priority for camels.
  > “If as a result of your Assassins Action, you completely empty a new Tile out of ALL its Meeples, you immediately gain control of that Tile! ... you do not get to perform the actions of that Tile” (p. 6)
- **✏️ Reworded from the rulebook.** Aid omits that you pay the amount shown on the spot, that only 0 spots are shared, and the three-zero limit.
  > “Except when bidding 0, players cannot bid for, nor place their Turn Marker on, the same spot as any other Turn marker ... if all three "0"s are taken, the last player must bid at least 1” (p. 3)

## Flamecraft Duals
- **✏️ Reworded from the rulebook.** The aid's 'After the legal coin use option, running out of ways to continue' is muddled. The rule is simply: each turn complete a card or spend a coin, or you lose.
  > “each turn you must complete at least 1 card (shop or fountain card) or spend a coin to take a new turn. If you cannot, you have lost!” (p. 16)
- **✏️ Reworded from the rulebook.** Solo removes a second set of 6 tokens on top of the normal endgame reserve, and these are not used at all. The rulebook doesn't say whether the normal endgame reserve is used in solo, but solo is lost if the tokens run out.
  > “Remove an additional 6 artisan dragon tokens, 1 of each color, from the bag and set them aside. They are not needed when playing this mode.” (p. 16)

## Flip 7
- **✏️ Reworded from the rulebook.** Both are right. The player must take 3 cards but stops early on a bust or a Flip 7. turn's "3 cards ... stops early" is clearer than teach's "up to three".
  > “The player who receives this card must accept the next three cards, flipping them one at a time. Regardless of how many cards remain to flip, stop if the player can Flip 7 number cards, or the player busts.” (p. 2)
- **❓ Rulebook doesn’t say.** "At least 200" matches "reaches 200". The rulebook text has no tie rule, so the extra-rounds tiebreak can't be confirmed from it. If that row is kept, it should say "200 or more" rather than "above 200", to match the end trigger.
  > “At the end of the round when at least one player reaches 200 points, the player with the most points wins.” (p. 2)

## Gloomhaven: Buttons & Bugs
- **✏️ Reworded from the rulebook.** The answer is right but the follow-up line reads like it contradicts the 'No'; it is about actions that list Move without an attack.
  > “if their rolled action does not list a move ability, they will not move ... If the attacker cannot attack on its turn, either because it does not have an attack ability ... it focuses and moves as it would to make a melee attack.” (p. 29-30)
- **✏️ Reworded from the rulebook.** The choice applies only to characters with 5 cards per level and is made each scenario.
  > “If your character has five level 1 ability cards and five level 2 ability cards, at the start of each scenario, you must choose which four of their five cards you want to bring into that scenario.” (p. 7)
- **✏️ Reworded from the rulebook.** The 'redraw' is suffering 1 damage to lose a different random card, once per short rest.
  > “If you would like to keep the card that was lost, you can suffer 1 damage to lose a different random card instead, but this can only be done once per short rest.” (p. 27)

## Harmonies
- **✏️ Reworded from the rulebook.** Both refills happen at the end of your turn. The aid's 'replace it now, not right away' contradicts itself.
  > “At the end of your turn, draw 3 tokens from the Pouch and refill the Central board. Refill the row of Animal cards if needed, so that there are 5 faceup cards.” (p. PDF 3)
- **✏️ Reworded from the rulebook.** Side A is right. For side B, 'with at least one island' is unclear. The rulebook means you always score at least 1 island. It says 'spaces', not tokens, and doesn't say outright that empty spaces count.
  > “Each space or group of spaces separated from each other by blue tokens forms an Island. You score 5 points for each island. NOTE: You always have at least 1 island, even if you don’t create any separation using blue tokens.” (p. PDF 5)

## High Society
- **✏️ Reworded from the rulebook.** The rule is right, but "everybody passes" clashes with "the last player still in". The case is that everyone passes without anyone bidding.
  > “It's possible (but rare) that everyone will pass without making a bid, in which case the last remaining player gets the card for free.” (p. 4)

## In the Hall of the Mountain King
- **✏️ Reworded from the rulebook.** Spells are a flat 3; only workshops scale (2 per player plus 1).
  > “Shuffle the workshop tiles face down, then reveal 2 per player plus 1 more. ... reveal 3 face up to form the spellbook” (p. 4)

## Jaipur
- **✅ Aid was right.** The aid's turn[0] and rulings match. You take 2 or more goods, return as many cards (camels, goods or a mix), never 1-for-1, and never the same goods type both ways.
  > “Take all the goods cards that you want into your hand (they can be of different types), then... exchange the same number of cards. The returned cards can be camels, goods, or a combination of the two.” (p. PDF 4, 7)

## Kushi Express: Grandmaster
- **✅ Aid was right.** The rulebook really does leave the final tiebreak to any method the players choose, and the aid's "settle it any way you like" says exactly that.
  > “In the event of a tie, the player with the most Order Cards wins. If there is still a tie, resolve it by any arbitrary method.” (p. 3)

## Lorenzo il Magnifico
- **✅ Aid was right.** A player below 5 Faith at the end of round 6 is excommunicated but still scores VP for their current Faith step, then resets. The new answer is accurate and fits the question.
  > “At the end of the 6th Round, the players who do not have the Faith Points required, after suffering excommunication, gain the Victory Points indicated on the step of the Faith track they are currently on. Then they move their marker back” (p. 10)

## Megaland
- **✏️ Reworded from the rulebook.** The 'No' is right (falling to the rabbit's bite blocks the trade), but the question should say the rabbit causes the fall.
  > “You still take a damage though. He bites before the trade! If you fall because of the rabbit, you cannot trade carrots.” (p. 12)
- **✅ Aid was right.** The limit is per round, so you can own several copies; the rulebook names one card whose copies don't stack (p.11), consistent with a non-stacking exception (the Soap Maker name itself comes from errata, not the rulebook text).
  > “You may only buy one of each building type per turn. For example, you could not buy four "Sandwich Stand"s in one turn. But you could buy four if you bought only one each round.” (p. 8)

## Orléans: Trade & Intrigue
- **❌ Aid was wrong, fixed.** The rulebook allows any combination of modules. Each of these 2 modules replaces the base Beneficial Deeds board, and nothing says you must pick one, so the aid's 'pick one action board' is not supported. The rulebook does not say anything more specific about using the 2 new boards together.
  > “You can add each module to the base game individually or use them in any combination.” (p. 1 (also 4-5: each module says "Do not use the 'Beneficial Deeds' board from the base game. Instead, use..."))

## Parks: Europe
- **✏️ Reworded from the rulebook.** Adding the third Park completes the first set of 3. The benefit you still get is the one printed on the board, not on the award. Mixing 'third Park' and 'first set' reads as two different things.
  > “If you completed your first set of 3 in a suit and a Park Award is not available, you only gain the instant benefit printed on the board for that set.” (p. 8)

## Pond
- **✏️ Reworded from the rulebook.** The current aid's numbers are right, but "middle starting position" is vague. The rulebook names the player whose starting Pond is between the other 2 players.
  > “In 2 player games, everyone takes 12 Frogs. In 3 player games, the player in the starting Pond between the other 2 players take 12 Frogs.” (p. 4)

## Project L
- **✏️ Reworded from the rulebook.** Finishing Touches cost 1 point per piece placed. "at 1 VP each" in finish[0] can be read as a gain. finish[1] is correct.
  > “Place any number of pieces from your supply on the puzzles in front of you. For each piece you place this way, deduct 1 point from your final score” (p. 5)
- **✏️ Reworded from the rulebook.** The row is mostly right but vague. "Its reserve" should be all pieces in the AI's supply. It leaves out refilling after the AI takes a puzzle. It also doesn't say that locks removed when every column is locked go to the general reserve.
  > “If the opponent can't take a puzzle because all three columns are locked, remove one piece from above each of the three columns and return it into the reserve (not in the opponent's supply).” (p. 6)
- **✅ Aid was right.** "one a level higher" matches the upgrade rule.
  > “Upgrade a piece in your supply 1 level up (return the original piece to the reserve and take another piece that is 1 level higher).” (p. 4)

## Puerto Rico 1897
- **✅ Aid was right.** The rulebook uses only 'Trading House' (never 'Traders' House'), so the unification is right.
  > “When all players have completed this action, if the Trading House is full, the Trader empties it by returning the 4 barrels to the supply.” (p. 5)

## Radlands
- **✏️ Reworded from the rulebook.** Taking the Silo costs 1 water, and junking it later gives 1 extra water. 'Take your Water Silo for 1 water' can be read as gaining water. The ruling is correct.
  > “Spend 1 water to take your Water Silo into your hand. The Water Silo may be junked to gain an extra water. When you junk the Water Silo, return it to your play area instead of discarding it.” (p. 11)

## Sky Team
- **✅ Aid was right.** The rulebook always spells it "Co-Pilot" (10 times, never "Copilot"), so unifying on Co-Pilot is right.
  > “the side of the orange spaces plays the Co-Pilot” (p. 3)

## Space Base
- **✅ Aid was right.** space-base finish[0] contains no mystery box line and matches the rulebook; the flag appears to belong to space-base-the-emergence-of-shy-pluto finish[0] ('Opening a mystery box is not a win'), whose rulebook was not downloaded.
  > “Finish playing the current round so that each player gets an equal number of turns ... the player sitting to the right of the starting player will take the last turn of the game.” (p. 16)

## Star Wars: The Deckbuilding Game – Rebels & Empire Reinforcements Expansion
- **✏️ Reworded from the rulebook.** The unchosen mission goes face down at the bottom of the mission deck, not your player deck. Setup[0] is right and teach[1] is ambiguous.
  > “Look at the top 2 cards of your mission deck. Choose one to put into play faceup on top of your mission deck and place the other facedown on the bottom of it.” (p. 5)
- **✏️ Reworded from the rulebook.** This swap is for starting bases (Lothal is the Empire's original starting base). It doesn't touch the Rebel Lothal mission card, and the originals go back to the box.
  > “Before the game begins, each player replaces their starting base with a base from this expansion: The Rebel player replaces Dantooine with Shantipole. The Empire player replaces Lothal with Eadu.” (p. 14)

## Super Motherload
- **✏️ Reworded from the rulebook.** The joke refers to the start-player rule (whoever most recently dug a hole goes first), but the aid doesn't say what the lie was about. The row also never says that most VP wins.
  > “The player with the most VPs is declared the winner. In case of a tie, the player who lied about digging a hole to become the start player loses.” (p. 11 (PDF sheet 6))

## The Search for Planet X
- **✅ Aid was right.** 1-3 sectors back allows one theory (optional) and 4-5 back up to two, as the aid states.
  > “If you are 1, 2, or 3 sectors back, you may submit one theory. If you are 4 or 5 sectors back, you may submit up to two theories.” (p. 16)

## Wingspan Pocket
- **✏️ Reworded from the rulebook.** The aid's 'meeting each displayed goal' is vague. Each goal card scores 1 point per egg on the bird type it names, and 1 egg can count for both goal cards. The tiebreak goes to the player with the most cards in Reserve.
  > “advanced: Goal cards are worth 1 point per egg on specific types of birds. The same egg can potentially count towards both goal cards.” (p. 12)

## Not checked: no rulebook text available here

- **The White Castle** (solo turn): the official PDF is scanned images with no text.
- **Gwent** (solo FAQ pointers): the PDF is images only.
- **Bomb Busters**: the publisher's download link returns "Access denied".
- **Yokohama**: the rulebook is on Dropbox, which can't be allowed by exact host.
- **Eternal Decks** and **Steampunk Rally Fusion**: the links point to tesera.ru, which redirects to another blocked mirror.
- **Keep the Heroes Out: Guild Master's Revenge**: the stored link is a Ukrainian rulebook on gallu.com.ua.
- **Clans of Caledonia**: the stored link is the French rulebook.
- **Space Base: Shy Pluto** ("mystery box" line): its rulebook wasn't part of this check. The base Space Base text matched.

For these, the original meaning is kept as it was.
