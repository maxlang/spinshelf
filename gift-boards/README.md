# Spinshelf gift boards

A mobile-first gift finder built around **one occasion at a time**. The December 14, 2026 US catalog includes 2,032 products from 143 brands. Every one of the 243 featured products on the 64 boards has a specific reason to give it. The full catalog includes 727 individual stories.

## Run the GitHub copy

From the repository root, run the following with Python 3.9 or newer. It restores the exact product photos from the bundled archives, then starts a local server. Open [localhost on port 8000](http://127.0.0.1:8000/).

```sh
cd gift-boards
python3 serve.py
```

For static hosting, run `python3 serve.py --extract-only` and deploy the resulting `gift-boards/dist/` directory. The photo packs group the 2,032 original WebP files by category to keep the repository manageable. The app runs locally without credentials or network downloads. The other Spinshelf prototypes in the root `dist/` directory are separate.

## Try it

- Tap the camera on the home page. Check its reason, go directly to the seller or open the photo-walk board. No name or gift list is required.
- Try **Mom → Gardening**. The four seed packets for a backyard bouquet cost $17.96. Add **Together** to see a shared garden journal. At $50 the suggested flower press and notebook cost $44.99. The limit and the selection are separate decisions.
- Try **Dad → Girl dad**, or paste one person per line with clues such as “Mia, 5, trains, $150”. Matching uses a local vocabulary. Multiple interests are combined, with boards covering the most interests first. A kid’s age limits eligibility. A budget changes the order and the proposed sets.
- **Holiday gifts** opens 14 boards. Try searching for chocolates, teacher gifts or yogurt. A relevant board appears above the results when available.
- On a fresh board, tap a photo or its plus to add it. Tap a chosen photo for details, or its check to remove it. The two handwritten notes open the stories without selecting a product. View items shows the list and prices. The whole board can be added, cleared or restored with Undo.
- Dragging changes placement. Swapping preserves whether a piece was picked. A heart saves an idea. Review commits selected items to the recipient list only when the shopper confirms. A later edit is a draft until they choose to update the picks.

## Structure

Serve the static files in `dist/`. There is no build step or external API requirement. Use a local web server for the normal link and storage behavior. Open `/#board=truffles` or `/#board=keepsake` for a fresh example.

- `dist/boards.js` holds the compositions, their two callouts and editorial priorities. `dist/notes.js` measures visible image edges after loads, resizes, drags and swaps. Claims belong to a particular product ID.
- `dist/matching.js` handles the clue vocabulary and ordering. `dist/journey.js` handles people, the shopping list and the interactive homepage. `dist/picking.js` contains selection controls and announcements. `dist/engine.js` works in US cents and considers pins, omitted products, optional substitutions and brand preferences.
- `dist/catalog.js` contains product snapshots from merchants, including items from the prior Christmas List catalog. Price, variant, availability and delivery require confirmation with the seller. The app has no central checkout, payment processing or automatic fulfillment. It makes no runtime calls to Shopify tools.
- `photos.json` maps new inventory to the original merchant photos. Products with z-prefixed IDs use the prior catalog’s local images. Product imagery and brand marks belong to their respective owners. Review permissions and merchant agreements before commercial reuse. Font licenses are under `dist/assets/`.
- Individual stories are editorial. Product pages support listing details. Independent sources appear where available. A rating alone is insufficient evidence for a resale claim or award.
- Recipient information, saved versions and recent boards stay in the local browser. A board link includes the board name, arrangement, budget and picks. It omits the recipient list. A private deployment still requires site access.

## Verification

Run from this directory after the photos are in place. No package installation is required.

```sh
node check.cjs
node journey-check.cjs
node intent-check.cjs
```

The tests cover product and photo uniqueness, story coverage, budget feasibility, saved links, migration of old selections, replacement behavior, age constraints, multi-interest ordering, search, homepage destinations and note targets. The first check refreshes `heroes.json`.

## Design evidence and what remains to test

[Checkbox guidance](https://design-system.service.gov.uk/components/checkboxes/) supports leaving choices empty. [Baymard’s research on multiple filter values](https://baymard.com/research-articles/allow-applying-of-multiple-filter-values) supports keeping several related preferences active. Ranking the shared matches first is a design choice for this prototype.

[Chan and Mogilner’s research](https://academic.oup.com/jcr/article-abstract/43/6/913/2632328) found a relationship benefit from experiential gifts. The open question is whether showing a physical gift as part of an activity helps a shopper articulate why it fits someone. Ask a tester to pick one person and a budget, then explain what they chose without looking at the text. Record the time to the first confirmed choice, any accidental selections and whether the tester can predict what a second interest will do. No analytics or tracking are included.
