# NOT FOR SALE.

*An exhibition made possible by money.*

[**Play NOT FOR SALE.**](https://andreasboehlerstudio.github.io/not-for-sale/)

The Museum of Market Value is a first-person WebGL 2 game. Three playable works share one building. You can walk from the atrium to any opening, turn around and walk back, or click a doorway for a guided approach. Entry briefings pause the action.

The cast has oversized heads, faceted faces, individually cut jackets, articulated elbows and a wardrobe of wool, silk, leather and brass. The collector in the sand blazer waits on the left of the atrium. The same angular treatment extends to the player’s hands, cuffs and shoes. The artworks retain their screen-printed surfaces.

Click the collector in the sand blazer for a private commission. Step close to the two kinetic sculptures or select either one to read its label and get a tip. Characters respond to the player and to each other.

## Open a copy

Download [the standalone HTML file](https://raw.githubusercontent.com/andreasboehlerstudio/not-for-sale/main/docs/index.html) and open it in a modern WebGL 2 browser. The standalone file contains the entire exhibition and the Three.js license. It works offline. Sound begins after a gesture. Gallery announcements have English captions and use a local English speech voice when one is available.

For development, run `npm run dev` from this folder, then open [the museum](http://127.0.0.1:4187/). Reload after changing the source. Run `npm run build` to recreate both `dist/NOT FOR SALE.html` and `docs/index.html`. GitHub Pages serves the latter from the `main` branch. Both commands use Node.js and the local vendor files.

## Controls

The gallery opens with a short **How to play** guide. Start exploring or select **Got it** to dismiss it. Select **Controls** at the top right to pause and see instructions for your current room.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Walk | WASD or up and down arrows | Left stick |
| Turn | Hold the left mouse button and move the mouse, or use the left and right arrows | Swipe across the gallery |
| Look up or down | Mouse or Page Up and Page Down | Drag vertically |
| Approach a room | Click a doorway, aim and press E, or press 1, 2 or 3 | Tap a doorway or a title in the footer |
| Run | Hold Shift | Toggle Run |
| Jump | Space | ↑ |
| Act | Left click or E | Sell, Die, Face or Lift |
| Inspect a lot | Hold right click or R | Aim at the lot for its price |
| Private collection | C or Collection | Arch icon at the top |
| Pause and restart | P or Controls | Controls |
| Full screen | F or the expand icon | Expand icon where supported |

If the cursor disappears, move the mouse to look around without holding a button. Press Esc to bring the cursor back. If the browser blocks mouse capture, drag to aim and use E to act. Walking back through a doorway abandons the current round.

## The works

1. **Sold.** Get within reach and sell six things in 60 seconds. With the cursor visible, click or tap a particular item. Use E or the Sell button to sell what’s in the centre of the view. Press E or tap Sell to take the €8.4 million buyout. To refuse, follow EXIT back into the atrium before time runs out. Sell the plinth before the bronze to trigger a revaluation. Lights, visitors, your reflection and even your hands have buyers.
2. **Estate Sale.** Find a spot, stop walking and press E or tap Die. Stay in the coffin while the gallery auctions your work. Turning is safe. Moving before the red paddle appears interrupts your funeral. Once the paddle rises, press E again or tap Face to line up the bidder. Sprint to the bidder before the price falls. Your cut is 0.05% of each sale. Collect €850 in three lots to keep your studio.
3. **Feed the Artist.** Walk the last canapé past three pairs of collectors to the artist in red. Lift the tray as hands reach out, then rest between groups. Dodge right around the cherry and left around the plates. Running spills the food.

## Private collection

Three optional commissions unlock individual numbered prints. Press C or select **Collection** to view the series. In the atrium you can enter a room directly from the catalogue. During play the catalogue pauses the round.

| Print | Commission |
| --- | --- |
| 01 · Refusal | Sell six lots in **Sold.** and walk out on the buyer. |
| 02 · Afterlife | In **Estate Sale**, earn at least €400 in a single sprint. |
| 03 · Still Life | Deliver the canapé in **Feed the Artist** in less than ten seconds. |

Choose **See the wall** to face the rear of the atrium. Completing each commission replaces a monochrome proof with your own colour edition. Choose **Save print** for a 2400 × 3200 PNG. The serial on the print also determines a variation in the artwork. Saves belong to the current browser and device. Keep a downloaded copy if you clear site data.

## Visitor record

Finishing a round in every room unlocks a personal PDF certificate. A loss counts as a performance. A later win replaces the earlier outcome. The browser stores print serials, results and sound preference locally under `not-for-sale:v3` if storage is available. The certificate name stays on the device. Source and standalone editions can have separate browser storage.

## Verification

Run `npm run build` first. The browser checks require Playwright and Chromium. You can point `PLAYWRIGHT_DIR` at a local Playwright installation and `CHROME` at a browser executable.

- `node review/smoke.mjs` checks the three rooms and first-person controls. Add `mobile` for touch emulation.
- `node review/commissions.mjs` checks free cursor targeting, the refusal ending, all commissions, PNG dimensions, two-tab progress and restored editions.
- `node review/playthrough.mjs` checks all three outcomes, the PDF certificate, and a reload.
- `node review/stride.mjs` checks the procedural character rig.
- `node review/drink.mjs` checks the glass against the moving lips, arm length, expressions, interruptions and release at 30 and 60 fps.

Three.js is bundled under its [MIT license](vendor/LICENSE).
