# DoubleOrNothing

The game's title screen reads **Double Or NOTHING?**. This reference was reconstructed from the [Figma Make project](https://www.figma.com/make/ZgmnvM42MqRXyNEMZUv189/DoubleOrNothing) because its source export did not contain a `DESIGN.md`.

## Story and objective

The player owes the syndicate $5,000 after taking out loans to keep up with rent and interest. On a rainy night, Mr. Vane's men bring the player to a locked underground casino. Vane provides a $250 stake and gives the player five nights to pay off the debt. Clearing the ledger is the only way out.

The opening menu offers **Sign the ledger**, **Skip the story**, and a music toggle. The story moves through the apartment and rising bills, the encounter on 4th Street, Vane's office, the signed note, the locked stairs, and a view of the floor.

## Run and economy

- The player starts with 12 hands per night. A completed round spends one candle and records the outcome in the ledger. With no candles left, the tables close for that night.
- Mr. Vane collects a dawn vig. Its base is $200, $400, $700, and $1,000 on nights one through four. The game scales those amounts by the remaining share of the original debt, applies a 40% ratio floor, rounds to the nearest $25, and enforces a $50 minimum. On night five the entire remaining debt is due.
- The player can pay principal in the office during the night or add principal to an eligible dawn payment. Principal payments lower future vigs. Paying the debt in full ends the run immediately. Paying the vig allows the next night and replenishes the candles.
- The first profitable round at each table each night earns a principal credit equal to 25% of the round's final profit, rounded up to the next dollar. Each credit is capped at $100 and the remaining debt. The player keeps the full cash winnings, and Vane's ledger records the credit separately.
- Profit multipliers depend on the streak before the current win. Two previous wins pay 1.15×, three pay 1.3×, and four or more pay 1.5×. A loss breaks the streak. A push preserves it.
- Stakes use $10, $25, $50, $100, and $500 chips, with Clear and All in controls. Stakes stay within available cash. The HUD shows the night, hands as two rows of six candles, cash, streak, debt, and vig.

## Casino floor

From left to right, the floor contains the exit stairs, Sal's bar, six tables, Isaac's pawn cage, and Vane's office. The player walks with A/D, the left and right arrows, or a click on the floor. Use E or click a location to interact. L returns from an available table or closes a shop. Escape or the menu icon opens the pause menu during play. M toggles music. Press S to skip a first-visit tutorial. Hovering reveals contextual tips.

| Opens | Table | Host | Rules |
| --- | --- | --- | --- |
| Night 1 | Velvet 21 | Madame Solange | Four-deck blackjack. Aces count as 1 or 11, the dealer stands on 17, a natural pays 3:2, and an ordinary win pays even money. Hit, stand, double, or surrender half the stake. |
| Night 1 | Gilded Crown | The Machine | Three reels, with the center row as the payline. Pairs and triples pay by symbol. Hold reels and respin once for half the stake, subject to a $5 minimum. Each initial spin grows the jackpot from $1,500. Three crowns pay 50× plus the jackpot. |
| Night 2 | Devil's Bones | Lucky | Roll three dice and climb a cash-out ladder from 1.4× to 13×. A skull burns the pot, a pair adds a rung, and triples pay the top rung. Fever uses four dice and adds a second rung to a clean roll. |
| Night 3 | Midnight Hi-Lo | Pearl | Call higher or lower, with aces high. Odds depend on the current rank. Equal ranks push, and one skip per round swaps the displayed card. A wrong call loses the pot. Cash out after a correct call or automatically after ten. |
| Night 4 | Rat Race | Otto | Back one of five rats at 3×, 4×, 5×, 8×, or 12×. The winner is drawn with weights proportional to the inverse of the listed odds. |
| Night 5 | Red Wheel | Roux | A single-zero wheel with straight-up bets paying 35:1, dozens paying 2:1, and outside bets paying 1:1. Zero defeats the outside bets. |

### Charms and heirlooms

| Charm | Cost | Effect |
| --- | ---: | --- |
| Marked Sleeve | $120 | Peek at the blackjack dealer's hidden card. |
| Loaded Die | $150 | Turn one skull into a six when exactly one skull appears on the roll. |
| Brass Magnet | $160 | Nudge one slot reel up or down by one symbol. |
| Second Chance | $100 | In Midnight Hi-Lo, automatically keeps the pot after a wrong call and continues with the revealed card. |
| Track Ticket | $60 | In Rat Race, automatically refunds half of a losing stake, rounded down. |
| Green Token | $50 | In Red Wheel, automatically returns the stake when zero beats an even-money bet. |
| Double Marker | $140 | Arm it to double profit on the next win and then spend one marker. |

Browse Sal's shop with the mouse wheel, the up and down arrow keys, or the scrollbar. Press the number shown on a visible price button to buy that item.

Isaac buys Father's Watch ($200), Wedding Band ($350), and Coupe Keys ($500). Each can be sold once. When the player is short before the final dawn, Vane can take remaining heirlooms toward raising the required cash.

## Endings

**The Ledger Burns** starts with Vane stamping the last page. The player burns the note, briefly remembers an heirloom they pawned if applicable, and climbs the stairs as the chain falls. Outside, the rain clears and dawn reflects in the puddles. The player pauses for three seconds, jumps twice in place with an exclamation mark above their head, and walks away slowly. The camera cuts behind them for six seconds, looking down the long street toward the rising sun. Their hat and coat recede along the left sidewalk as amber light shimmers on the wet road. This view continues behind the winning summary.

**Ink in the Red** opens on an empty chip tray, a short payment at dawn, or the unpaid balance on the fifth night. Vane closes the ledger and the casino lights go out one by one. The player stays at the foot of the locked stairs as the chain pulls taut. The final shot shows the street above in the rain.

The epilogues advance automatically with smooth animation and the prologue's portrait dialogue panels. Press Escape or click Skip to go straight to the run summary, which includes nights reached, hands played, biggest win, best streak, heirlooms kept, and remaining cash or debt. The dawn street continues animating behind the winning summary. Vane's office animates behind every loss summary.

## Art, sound, and persistence

Dialogue, tutorials, tooltips, and controls use sentence case. Scene titles, signs, and result headlines use capitals. Dialogue, tooltips, and other explanatory text use the 7-pixel font with extra line spacing for descenders.

The game uses a 384 × 216 pixel canvas scaled to fit the window at 16:9. The UI uses a restrained noir palette and a hand-drawn bitmap font with uppercase and lowercase at both its 7-pixel and 5-pixel sizes. Amber marks light and chips, red marks debt and danger, and green and teal appear on felt and account controls. Backgrounds, portraits, card faces, dice, slot symbols, rain, and effects are drawn in code. Web Audio synthesizes the chip-jazz soundtrack, rain, voices, and game sounds after a user gesture.

Each table has an eight-bar chip-jazz theme. Velvet 21 pairs a relaxed piano melody with soft offbeat chords. Gilded Crown plays a three-note mallet figure like a winding music box. Devil's Bones answers a low bass drone with a hollow knock pitched to the tune. Midnight Hi-Lo pairs rising and falling reed phrases. Rat Race has a clipped piano shuffle, and Red Wheel turns in waltz time. Sparse accompaniment leaves the card, reel, dice, and wheel sounds audible. The parlor theme resumes on the floor. M and the music button mute the soundtrack across scenes.

A checkpoint records the run at the beginning of each night. Restart game starts a fresh run with the opening story. Return to checkpoint replays the current night. Save and quit returns to the title, where Continue loads that night's checkpoint. The browser keeps a local copy and syncs it to Supabase. Continue uses the same browser profile and site address. The browser also remembers which tutorials the player has completed.
