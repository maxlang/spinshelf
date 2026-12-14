# Spinshelf gift boards

A mobile-first gift finder built around **one occasion at a time**. The December 14, 2026 US catalog includes 2,198 products from 158 brands. Every one of the 252 featured products on the 66 boards has a specific reason to give it. The full catalog includes 798 individual stories.

[Open the gift boards on GitHub Pages](https://maxlang.github.io/spinshelf/gift-boards/) · [Compare two boots](https://maxlang.github.io/spinshelf/gift-boards/#compare=on0,zboots)

Pages serves this folder directly. Photos load on demand from the stored WebP entries in `photo-packs/` via HTTP byte ranges. Run `python3 build_pages.py` here after changing the packs, catalog or `dist/index.html`. Commit both generated files, `index.html` and `dist/photo-index.json`.

## Mix and match

[Try a set for age five under $75](https://maxlang.github.io/spinshelf/gift-boards/#mix=stem,princess,books&age=5&budget=75) · [102 shades](https://maxlang.github.io/spinshelf/gift-boards/#shop=makeup&view=palette) · [Makeup](https://maxlang.github.io/spinshelf/gift-boards/#shop=makeup) · [LEGO](https://maxlang.github.io/spinshelf/gift-boards/#shop=lego) · [Books](https://maxlang.github.io/spinshelf/gift-boards/#shop=books)

- **Shop freely** opens from Search. Choose up to six products, including different shades from a single formula. A product photo opens details and a seller link. The plus puts a variant in the tray. In Makeup, tap **Palette** to see all 102 named shades across seven formulas. Tap a color to add it. Switch to **Photos** to compare product shots with the same picks. Colors are approximate.
- With one toy picked, **Pair with a book** offers up to four books on a shared subject when there’s a match. For example, try [Creative Dinosaurs at age five under $50](https://maxlang.github.io/spinshelf/gift-boards/#shop=lego&age=5&budget=50&q=creative+dinosaurs). A single lip or cheek pick can suggest the nearest colors from the other category using Oklab distance between brand swatches. Both features respect the remaining budget, show combined prices and require you to add a second pick. Color similarity is approximate and does not predict how a product will look on skin.
- **Build a set** opens from Mix & match. Pick a gift for each spot, or use **Edit set** to change the categories. Tap a filled spot to replace just that gift. **Suggest a set** and **Fill gaps** preview combinations without committing them. **Try another** preserves hand-picked items. **Fits all 3** tests whether each candidate leaves enough for a complete set of distinct gifts while keeping the other picks. **See board** brings the chosen pieces into the regular board editor. Review and confirm separately to assign a recipient.
- Type “one STEM toy, one princess toy and one book for age 5 under $75” on the homepage. The parser recognizes a limited set of categories, age phrases and price limits. Each mode has a separate working draft. Confirmation creates an editable custom board. Saved boards and recipients' confirmed choices stay separate.
- In Books, **Look up another book** sends only a manually entered title to [Open Library](https://openlibrary.org/dev/docs/api/search). Save a reading idea locally. These results have no merchant prices or verified ages, so stay out of the gift total. The [public API](https://openlibrary.org/developers/api) is intended for low-volume use. The page caches searches in memory and spaces calls at least a second apart.
- The catalog, filters, local phrase matching and combination planner run on the device. There is no hosted model, merchant feed or live inventory integration. A future [Shopify UCP catalog](https://shopify.dev/docs/agents/catalog) adapter could query specific missing categories on demand, resolve exact variants and refresh pricing through an authenticated server function. Keep names and the private recipient list out of provider queries.

## Run the GitHub copy

From the repository root, run the following with Python 3.9 or newer. It restores the exact product photos from the bundled archives, then starts a local server. Open [localhost on port 8000](http://127.0.0.1:8000/).

```sh
cd gift-boards
python3 serve.py
```

For static hosting, run `python3 serve.py --extract-only` and deploy the resulting `gift-boards/dist/` directory. The photo packs group the 2,198 original WebP files by category to keep the repository manageable. The app runs locally without credentials or network downloads. The other Spinshelf prototypes in the root `dist/` directory are separate.

## Try it

- Tap the camera on the home page. Check its reason, go directly to the seller or open the photo-walk board. No name or gift list is required.
- Try **Mom → Gardening**. The four seed packets for a backyard bouquet cost $17.96. Add **Together** to see a shared garden journal. At $50 the suggested flower press and notebook cost $44.99. The limit and the selection are separate decisions.
- Try **Dad → Girl dad**, or paste one person per line with clues such as “Mia, 5, trains, $150”. Matching uses a local vocabulary. Multiple interests are combined, with boards covering the most interests first. A kid’s age limits eligibility. A budget changes the order and the proposed sets.
- **Holiday gifts** opens 14 boards. Try searching for chocolates, teacher gifts or yogurt. A relevant board appears above the results when available.
- On a fresh board, tap a photo or its plus to add it. Tap a chosen photo for details, or its check to remove it. The two handwritten notes open the stories without selecting a product. View items shows the list and prices. The whole board can be added, cleared or restored with Undo.
- Dragging changes placement. Swapping preserves whether a piece was picked. A heart saves an idea. Review commits selected items to the recipient list only when the shopper confirms. A later edit is a draft until they choose to update the picks.

## Comparing two gifts

- Try the boots on the homepage or open `/#compare=on0,zboots`. Either item can be bought from its seller. A comparison link contains only a pair of catalog IDs. It opens in shopping mode and does not update a board. Only curated pairs can open through a link.
- Try `/#board=bird`, tap the Cornell note and compare the binoculars. Or open `/#board=truffles` and compare the two truffle boxes. When both items are on the board, choose either, both or neither.
- A swap opens alternatives. Tap a photo to compare the current idea with a candidate. The current picks stay untouched until confirmation. A selected swap previews the total and any budget overage. An unselected swap only replaces the idea. Use **Keep original** to return or **Back** to keep exploring with the same filters.
- `dist/compare.js` holds 41 pairs with original, product-specific guidance. These are editorial comparisons. Each source link refers to its own product. Shared resale data appears once per brand. For other pairs the interface presents available product evidence and details without inferring a winner.
- `dist/engine.js` limits substitutions in broad categories by purpose. When there is no direct substitute, shoppers can explicitly expand the search. Default ordering keeps the closest result and can surface a curated alternative within budget in the second spot. Price ordering stays separate.

## Why this gift

Select **With sources** in search or during a swap to see products with published coverage. Of 2,198 products, 188 have a linked source in this collection. They include 136 featured products. On 63 of the 66 boards, a handwritten note points directly to an award, a shortlist, a test, a review or an editorial selection.

- Open `/#board=train` to see BRIO’s Vehicle of the Year win, then compare it with the finalist on `/#board=reef`. Open `/#board=cutflowers` for a university study of the zinnia variety. Open `/#board=uniform` for an editor’s account of seven years in Blundstone 550s.
- `dist/references.js` ties publications to catalog IDs. Each entry needs a publisher, type, link, short label and a reason that explains the relevance to the person receiving the gift. Use the text to identify the scope when a source covers a series, formula or a different color. A finalist stays labeled as a finalist. A single review can describe one person’s experience.
- `dist/decisions.js` shows that evidence first. Where outside coverage is missing, the app can offer an editorial reason or just the product details. Sales data stays separate. [Mustgo’s Blundstone sample](https://getmustgo.com/price-check/blundstone-boots) and [Red Wing sample](https://getmustgo.com/price-check/red-wing-boots) are dated December 11, 2026, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The summaries use the sample median and count. Both include different models, sizes and conditions. They cannot establish what an individual pair will sell for or what share of its original price it retains.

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
node compare-check.cjs
node mix-check.cjs
node planner-check.cjs
node library-check.cjs
```

For a visual check, open [the three phone layouts](phone-check.html) from the repository root on Pages. The frames use the normal browser storage for this origin.

The tests cover product and photo uniqueness, story coverage, attribution labels and links, budget feasibility, saved links, migration of old selections, replacement behavior, age constraints, multi-interest ordering, search, homepage destinations, note targets, curated comparison links, source attribution and the cost of each available swap. The first check refreshes `heroes.json`.

## Design evidence and what remains to test

Baymard’s research on [variant grouping](https://baymard.com/research-articles/combine-variations-one-list-item), [beauty shopping](https://baymard.com/research-articles/health-and-beauty-ux-research), [product list length](https://baymard.com/research-articles/number-of-items-loaded-by-default) and [returning from details](https://baymard.com/research-articles/return-same-place) informed this version. The tray and guided set are hypotheses. Ask shoppers to pick three shades, replace a single gift in a set, and explain which products a suggestion can change. Observe whether they can do each without help.

[Checkbox guidance](https://design-system.service.gov.uk/components/checkboxes/) supports leaving choices empty. [Baymard’s research on multiple filter values](https://baymard.com/research-articles/allow-applying-of-multiple-filter-values) supports keeping several related preferences active. Ranking the shared matches first is a design choice for this prototype.

[Chan and Mogilner’s research](https://academic.oup.com/jcr/article-abstract/43/6/913/2632328) found a relationship benefit from experiential gifts. The open question is whether showing a physical gift as part of an activity helps a shopper articulate why it fits someone. Ask a tester to pick one person and a budget, then explain what they chose without looking at the text. Record the time to the first confirmed choice, any accidental selections and whether the tester can predict what a second interest will do. No analytics or tracking are included.


## Books

This December 14, 2026 US snapshot includes 69 print editions. [Chronicle Books](https://www.chroniclebooks.com/) supplied 51 listings and [Penguin Random House](https://www.penguinrandomhouse.com/) supplied 18. Each product links to its publisher or distributor. The edition can be matched by ISBN, binding and US list price. Some publisher pages offer multiple editions or direct the shopper to a bookseller. Check the price and availability there.

Publisher age ranges guide browsing and include shared reading. They do not assess individual reading ability. Ivy and Bean uses the publisher’s two catalog age bands, 6–8 and 9–12. The two Do You Know? books use the range in the product descriptions. The remaining 66 titles use the age field on the edition page. Topics, shelf placement and gift ideas are editorial suggestions.

The catalog records the credited author and publishing imprint. The source photo map links every cover to the corresponding product feed or edition page’s cover image. Original covers were resized where needed and encoded as WebP. Artwork belongs to the respective rights holders. External links and attribution do not grant reuse rights.

Eleven books link to independent coverage from Publishers Weekly, the American Library Association, Comic-Con International, Good Housekeeping, Kirkus Reviews or Lambda Literary. Honor books are labeled separately from medal winners in the recommendation text. Literary honors apply to the named work, including when the displayed edition is a later paperback.

## Beauty shade data

The December 14, 2026 US catalog includes **102 selectable shades** across seven lip and cheek products. The source for each shade is the brand’s public US storefront. The 97 new variants have their own product links, prices and photos. Five shade records extend existing products and preserve their editorial material.

| Brand and product | Shades | Swatch source |
| --- | ---: | --- |
| Rare Beauty [Soft Pinch Liquid Blush](https://www.rarebeauty.com/products/soft-pinch-liquid-blush) | 15 | Brand swatch image |
| Rare Beauty [Soft Pinch Tinted Lip Oil](https://www.rarebeauty.com/products/soft-pinch-tinted-lip-oil) | 8 | Brand swatch image |
| Pat McGrath Labs [LUST Gloss](https://www.patmcgrath.com/products/lust-gloss) | 22 | Brand swatch color |
| Pat McGrath Labs [MatteTrance Lipstick](https://www.patmcgrath.com/products/mattetrance-lipstick) | 20 | Brand swatch color |
| Kosas [Wet Lip Oil Gloss](https://kosas.com/products/wet-lip-oil-gloss) | 11 | Brand swatch color |
| Kosas [Blush is Life](https://kosas.com/products/blush-is-life) | 11 | Brand swatch color |
| ILIA [Lip Sketch Hydrating Crayon](https://iliabeauty.com/products/lip-sketch-hydrating-crayon-lipstick-lip-liner) | 15 | Brand swatch color |

Each brand listed these variants as available in the product data when captured. Each US link returned HTTP 200 with its variant identifier preserved and present on the product page. Current price, stock and the selected shade should be checked at the merchant before checkout.

The `hex` field uses the brand’s CSS color or, for Rare Beauty, the median color of the central 24% by width and height of its color chip. The single color is an approximation for browsing. Lighting, skin tone, transparency and shimmer affect how makeup looks when worn. The `tone` filters and concise `shadeNote` labels are editorial groupings informed by the brands’ shade descriptions. Colors across products with similar names may differ.

Each photo comes from the corresponding variant’s featured image in the merchant catalog. The same packaging process used for the original beauty assortment formats each for the boards. Product photography and trademarks belong to their respective owners.
