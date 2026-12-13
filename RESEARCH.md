# Spinshelf · What would someone send back?

December 13, 2026

**The design hypothesis** is that a collection becomes a game when the next person can improve it. Start from a real shelf, reduce it to a few picks, and give someone the same limits. The hand can become an edited still life. Its recipient can try the puzzle, recover the original picks, or send back a different layout.

## What we learned and what we built

| Evidence | Decision in this version | How it could fail |
| --- | --- | --- |
| [Ryan, Rigby and Przybylski](https://doi.org/10.1007/s11031-006-9051-8) relate autonomy, competence and social connection to enjoyment and future play across four studies of video games. Intuitive controls were also associated with the first two experiences. | The player can choose a collection, see the effect of every pick, undo a trade, reach a verified optimum and invite a friend. | Knowing every rule could reduce discovery. If the player stops after one swap, ask what they thought they were optimizing. |
| [Norton, Mochon and Ariely](https://doi.org/10.1016/j.jcps.2011.08.002) found higher valuation of self-built objects in experiments where people could finish building them. | A winning set becomes an editable board. A quick layout action gives people a finished composition even on a full shelf. | Applying this finding to digital boards is an extrapolation. Check whether players change, save and share their own work. |
| [Josh Wardle on the design of Wordle](https://techcrunch.com/2022/01/12/josh-wardle-interview-wordle/) describes the shared daily puzzle and the emergence of a compact result people sent one another. | Each day has the same deck and limits for everyone. A link carries the exact deal and the sender’s picks. The score is recomputed and the recipient can try first. Extra deals stay available. | Showing a solution immediately may spoil the challenge. The recipient chooses when to reveal the hand. |
| [NIST’s unit price guidance](https://www.nist.gov/programs-projects/uniform-unit-pricing-tools-consumers-fight-shrinkflation) and the [European Commission’s life-cycle cost method](https://green-forum.ec.europa.eu/green-business/green-public-procurement/life-cycle-costing_en) illustrate two different comparison questions. | Put package price on a common basis for consumables. For durable goods, separate acquisition, upkeep, residual value and actual use. | A cheap package may go unfinished. An expensive tool may last less time than assumed. Both require personal inputs. |

These studies and examples motivated design choices. No retention experiment has been run on Spinshelf. There is no streak penalty, paid draw, forced wait or tracking service.

## Value by category

| Category | First comparison | What can change the decision |
| --- | --- | --- |
| Boots | Median sold price divided by current listed retail for that style in the sample | Condition, fees, size and wear matter. Look at the sample count and individual listings. For a pair you will keep, enter wear days, resoles and expected net resale. |
| Skin care | Price per 100 ml or 100 g within the same product group and unit | Package value says nothing about effectiveness. Estimate full-package uses and how much gets used. The dated snapshots in [skin-prices.js](dist/skin-prices.js) link to each listing. The two mass-based packages never enter the volume puzzle. |
| Makeup | Purchase price divided by estimated wears before replacing it | Adjust the fraction finished. A shade worn 15 times and one worn 150 times have different economics. |
| Everyday carry | Net ownership cost per actual carry day | Ask how often it makes the bag, which jobs it displaces and what can be replaced. The puzzle uses illustrative space and jobs. |
| Buy It For Life | Net ownership cost divided by years in service, and cost per use | Compare with an alternative’s annual cost. A $400 purchase with zero upkeep and resale breaks even against $50 a year in eight years. This is arithmetic, not a product lifespan forecast. |

Net cost is purchase plus total maintenance minus expected proceeds after selling costs. The calculator uses nominal amounts with no discount rate. Personal inputs stay in the browser, outside link fragments and published price records. Unknown prices remain excluded from totals and budget checks. [Service evidence](dist/upkeep.js) distinguishes a documented part or service route from a brand satisfaction policy. Examples include [KitchenAid’s mixer service options](https://producthelp.kitchenaid.com/Countertop_Appliances/Stand_Mixers/Product_Info/Stand_Mixer_Cleaning_and_Care/Stand_Mixer_Repair_Options), [Vitamix’s C-Series container](https://www.vitamix.com/us/en_us/products/classic-64-ounce-container), [Bose 700 cushion kit](https://www.bose.com/p/accessories/bose-noise-cancelling-headphones-700-cushion-kit/CMWB-NC700-SCRIM-CUSHIONKIT.html) and [OXO’s exclusions](https://www.oxo.com/guarantee).

## Six source threads and nine boards

The sample combines high-engagement threads and posts with explicit item lists. Reddit ranking changes over time. This is a curated selection. Art is newly modeled and colors, lettering, sizes and accessories can differ from the original photographs. Each source button records the starting point for later remixes.

| Thread | What made it into the board |
| --- | --- |
| [AsianBeauty inventory](https://www.reddit.com/r/AsianBeauty/comments/1wvyic0/my_current_skincare_inventory_an_unreasonable/) | [All 34](https://spin-shelf-studio.maxlang.chatgpt.site/boards#seed/24) and [15 sun products](https://spin-shelf-studio.maxlang.chatgpt.site/boards#seed/26). The inventory contains alternatives and two prescriptions, which are excluded from pricing and games. |
| [AsianBeauty routine and shelf](https://www.reddit.com/r/AsianBeauty/comments/oldigz/) | [12 products](https://spin-shelf-studio.maxlang.chatgpt.site/boards#seed/20) listed by the author. The layout preserves the collection without suggesting a sequence. |
| [EDC UK work bag](https://www.reddit.com/r/EDC/comments/1i5p55r/) | [26 pieces](https://spin-shelf-studio.maxlang.chatgpt.site/boards#seed/21) including the pouch, six cables and four flash drives. Cable styling is illustrative. |
| [EDC satellite engineer](https://www.reddit.com/r/EDC/comments/n8577q/) | [11-piece selection](https://spin-shelf-studio.maxlang.chatgpt.site/boards#seed/25) with two computers and separate key sets. |
| [BuyItForLife kitchen](https://www.reddit.com/r/BuyItForLife/comments/1lhu3n8/started_buying_for_life/) | [Six from the post](https://spin-shelf-studio.maxlang.chatgpt.site/boards#seed/27) with one skillet standing for family cookware. The [21-piece composite](https://spin-shelf-studio.maxlang.chatgpt.site/boards#seed/22) also labels the author’s wish and selections from the comments. |
| [Inexpensive BuyItForLife items](https://www.reddit.com/r/BuyItForLife/comments/1y84gi9/what_are_some_surprisingly_cheap_bifl_products/) | [Nine kitchen picks](https://spin-shelf-studio.maxlang.chatgpt.site/boards#seed/28) from comments, also used in the larger kitchen. |

The ninth board, [The lip drawer](https://spin-shelf-studio.maxlang.chatgpt.site/boards#seed/23), is an original arrangement for testing swatches and product angles.

## What to test with real players

Give pairs of friends either a ready-made community board or the same category’s four-pick puzzle. Let them decide whether to send anything. The primary outcome is a second person making a change and sending something back within a day, per pair assigned. Also observe the first successful trade, the fraction that finish, how often someone opens cost evidence, and voluntary return a week later. Record whether they understood the prices and the distinction between game rules and product facts. Count a copied link separately from a confirmed recipient action. Keep the personal calculator private.

If people enjoy the puzzle but never send a board, test a ready-to-share result with a single suggested trade. If friends exchange boards but skip the score, make remixing the primary action. If participants infer a recommended medical regimen or guaranteed lifespan, revise that presentation before widening the test.

## Boot work

[Patch audit and reproduction instructions](PATCH-AUDIT.md) include the baseline, the failed independent clearance pass, the joint solver and rendered heel-spacing checks. The next evidence needed is an independent rear-quarter photograph of the same specimen, with visible eyelet entrances and a calibrated camera. Preserve the shop baseline for that comparison.
