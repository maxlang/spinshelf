# Spinshelf

**[Gift boards](gift-boards/)** · Start with a person or shop a featured gift. Explore 66 boards, choose individual pieces and fit a budget. Run `python3 gift-boards/serve.py` to try it locally.

[Play Keepers](https://spin-shelf-studio.maxlang.chatgpt.site/boards#play) · [Explore boards](https://spin-shelf-studio.maxlang.chatgpt.site/boards) · [Try the $100 bag](https://spin-shelf-studio.maxlang.chatgpt.site/boards#challenge) · [Play the value game](https://spin-shelf-studio.maxlang.chatgpt.site/boards#game) · [Compare resale](https://spin-shelf-studio.maxlang.chatgpt.site/boards#ranks) · [Try the Blacksmith solver](https://spin-shelf-studio.maxlang.chatgpt.site/fit?boot=black&mode=parts&view=quarter&step=6)

## Product boards

Choose from 29 boards or start from **Create**. The largest starter contains 34 real inventory entries. Product pieces, including swatches, are limited to 48 per board, with another 48 items in Maybe. Pinch or scroll to zoom, drag the background or switch to the hand to pan. The percentage button fits everything. Drag a product, use the circular handles to rotate or resize, or select a row in the searchable list to zoom to it. **Tidy** lines up the whole collection or changes every size. Use the undo and redo buttons or Control/Command Z and Shift Z.

Tap **Spin in 3D** or double-tap a cosmetic. Turn it, zoom and choose **Use this angle**. The board retains both view angles separately from the flat layout. All 24 shades and 45 skin products have procedural meshes. A swatch is an independent stroke. The kitchen and new EDC pieces are cutouts rendered from Blender models.

**Set budget** adds a dollar target to a priced board. **Set aside** removes an item from the subtotal. Select another product and open **Maybe** to trade in place. The separate $100 bag requires makeup for eyes, lips and cheeks. Personal value inputs stay local.

**Keepers** deals 12 cards in each of three categories. Find up to four pieces, then share a challenge or create a board that carries the deal. A new set appears each day at midnight UTC. See [the research and evaluation plan](RESEARCH.md) for sources, category formulas and limitations.

**Save** writes a named copy to this browser. The latest unsaved draft is recoverable from **My boards**. **Share** creates a self-contained fragment with the board name, background, item identifiers, transforms, custom budget, source or challenge identifiers and Maybe choices. Anyone with the link can read and change their own copy. Avoid private names. Snapshots do not update when the original changes. **Save PNG** exports the art at 1,800 pixels wide without editor controls or Maybe items.

The challenge covers eyes, lips and cheeks for at most $100. Cosmetic prices are US list snapshots from the linked brand pages. The 24 variants are original Blender studies of eight products. Colors and packaging are illustrative. The canvas uses pre-rendered cutouts, procedural pigment strokes and contact shadows. Gear concepts do not contribute to the dollar total. Boot rankings use 66 historical Grailed sales across 12 styles and retail snapshots. Open a row to see each observation. Briar and Copper are excluded from resale estimates. A board’s combined share kept divides the sum of the measured boots’ median sold prices by the sum of their retail prices. This is descriptive and ignores fees, age, condition and size differences.

To update the art, use Blender 4.3 with Cycles and the fonts in `tools/beauty/render.py`, then Node with sharp. If a font is unavailable, Blender substitutes its default and labels may differ. The site has no Blender runtime dependency.

```sh
work=$(mktemp -d)
SPIN_SIZE=1000 SPIN_SAMPLES=32 blender -b -t 5 -P tools/beauty/render.py -- "$work"
node tools/beauty-exports.mjs "$work"
node --test
```

Rebuild the additional board art with Blender and with Node packages `sharp` and `@napi-rs/canvas` available.

```sh
blender -b -t 3 -P tools/beauty/everyday.py -- dist/assets
blender -b -t 3 -P tools/beauty/kitchen.py -- dist/assets
node tools/vanity-thumbs.mjs
```

## 3D shelf

A browser-only prototype that makes small, interactive 3D products from still images. The general photo importer supports one to four camera directions. The backpack and headphones use four generated photos each. The earbud case is built from 3D parts. The five packaged goods use one image each with hand-picked shapes and sizes. The browser builds these samples on every visit. Four Red Wing SKUs have separately fitted meshes. The [current handoff](HANDOFF.md) lists the review links, measurements and remaining work.

## Blacksmith fit lab

Toggle **Laces & stitching** to hold the camera still and compare [Black Prairie lacing](https://spin-shelf-studio.maxlang.chatgpt.site/fit?boot=black&focus=front) and [Briar stitching](https://spin-shelf-studio.maxlang.chatgpt.site/fit?boot=briar&focus=heel). See [the audit](PATCH-AUDIT.md) for the measured regions, trial results and untested areas. The legacy shelf remains a baseline.

**Part fit** replays six precomputed updates on each Blacksmith. Use **Lock camera** to isolate the geometry change and toggle **Finish at step 6** for the material correction. Both final poses and the full 360° geometry are interactive. [Read the methods, failure cases, and reproducibility instructions](PATCH-AUDIT.md#iterative-blacksmith-fit-v26).

[Compare a 360° refit with a photo mesh](https://spin-shelf-studio.maxlang.chatgpt.site/fit). Try **Back quarter** and **Split**, then inspect the Black Prairie heel seam and the cut edge underneath the Briar laces. Only the two full models can rotate all the way around. The regular boot shelf keeps the previous renderer and models. See the [audit](PATCH-AUDIT.md#blacksmith-fit-lab) for the camera experiment and remaining differences.

## Play shop

[Pull an object off the conveyor](https://spin-shelf-studio.maxlang.chatgpt.site/play.html#belt), [open a free box](https://spin-shelf-studio.maxlang.chatgpt.site/play.html#box), [deal three cards](https://spin-shelf-studio.maxlang.chatgpt.site/play.html#cards) or [try a budget](https://spin-shelf-studio.maxlang.chatgpt.site/play.html#room). The four demos share 12 interactive objects and two baskets on this device. Prices are fictional. Pick the balance to set a whole-dollar limit. A swap proposes which pieces to set aside, lets you change the selection and shows the result before you commit. Undo reverses the latest basket or budget change within the page.

Try an exact $500 kit with the Iron Ranger, field watch and bifold. Now try the camera. Would you give up your boots? Keep the alternatives in Maybe, then select **Flat lay** and **Lay out my bag** to make a photo. The layout transfers a list of product IDs only. Undo in the editor restores its previous layout.

Tap or drag to choose. Drag the model to spin, pinch or scroll to zoom, or double tap to toggle magnification. With the model focused, use the arrow keys to turn, plus or minus to zoom, 0 to reset, Space to spin and Enter for its moving part or sole view. The conveyor has a pause button and starts still with reduced motion. Sound is opt-in. To regenerate the seven extra thumbnails, see `tools/play-thumbnails.mjs`.

## Review boot details

[Check the Black Prairie seam below the laces](https://spin-shelf-studio.maxlang.chatgpt.site/patches.html?boot=black&view=back-quarter&upper=back). Compare v23 and v24, choose **Show photo** to see the matched gallery crop on the left, or [turn the boot](https://spin-shelf-studio.maxlang.chatgpt.site/?boot=black&expand=1&view=back-seam-detail#boots). In the viewer, **Inspect detail → Rear quarter seam** returns to the same spot.

[Inspect the Black Prairie grain](https://spin-shelf-studio.maxlang.chatgpt.site/patches.html?boot=black&view=side&upper=inside), [the lower Briar facing](https://spin-shelf-studio.maxlang.chatgpt.site/patches.html?boot=briar&view=quarter&upper=seam) or [the Copper heel](https://spin-shelf-studio.maxlang.chatgpt.site/patches.html?boot=copper&proof=1). The close-ups in the lower-lace comparison share their camera with the 3D viewer. Only that comparison loads the earlier Blacksmith geometry and light map. Run `node tools/check-upper.mjs --check` to check the three pairs without photos. Select a square on either image in the photo grid to inspect matched crops. Four whole views per fit supply 1,619 qualifying patches. [Run the local checks](PATCH-AUDIT.md) to compare two revisions with matching photos. The replay in the browser renders from live sources, so measurements come from the saved audit.

## Everyday carry

[Arrange a flat lay](https://spin-shelf-studio.maxlang.chatgpt.site/carry.html) or [browse the aisle](https://spin-shelf-studio.maxlang.chatgpt.site/?gear=1#aisle). There are 15 pieces of gear and clothing and 14 boot choices. Gear combines concept art and rendered studio miniatures. The boot tiles use the original illustrated shelf or a local render of the fitted mesh. The EDC view adds no prices or sales to the resale data.

Pick a layout, drag items into place and use two fingers to turn or resize the selection. The same actions are available as buttons. With an item focused, use arrow keys to move it, Shift for a larger step, square brackets to turn, plus or minus to resize and Delete to remove. The last layout stays in this browser. Save photo exports a 2400 × 1800 PNG with no controls, or offers the system share sheet where available. The photo is composed entirely from local assets. Real sizes will vary.

## Review photo alignment

[Compare all four fitted models](https://spin-shelf-studio.maxlang.chatgpt.site/quality.html) side by side or drag the divider across an image. Choose a view and follow **Inspect in 3D** for the same boot and photo. The comparison uses a square viewport. The full viewer adjusts the framing and roll to fit the device.

Run `node --test` and `node tools/check-eyelets.mjs` with Node. Two optional visual checks also use the Node package `sharp`. Keep review imagery outside the checkout.

- `node tools/audit-previews.mjs /tmp/shelf-review.jpg` rebuilds the three-view previews from the packaged illustrations and renders each one from six directions.
- `node tools/audit-photos.mjs /tmp/boot-review` writes a manifest called `required.json` there. On the first run it stops if sources are missing. Place the unmodified originals at the relative filenames listed in that manifest. Rerun to check dimensions, crops, camera directions, nonempty images and full silhouettes. This writes private comparison sheets, `results.json` and a metrics-only `quality-data.js`. Review the sheets and compare the last file with `dist/quality-data.js` before updating the audit. The source archive excludes the originals and review sheets.

## Compare leather boots

The **Boots** view opens with twelve men's models. It sorts each shelf by median resale price as a percentage of the listed US price for a new pair. Choose **All together** to see one ranking across styles. You can change the shelving feature independently of the ranking metric. Switch angles to compare the toe shape, or tap one pair to lift, rotate or spin it.

Drag a boot into **Maybe**, **Wishlist** or a list you create with **+**. On a longer phone layout, swipe the labels or open shelf space to scroll. The detail panel also has buttons for moving or removing a pair. When a boot has keyboard focus, M and W toggle the two default lists. Delete clears its assignment. Choose **My lists** to sort by hand on the shelves, or **Compare** to sort a table of selected pairs. Undo restores up to 40 recent list edits for the current visit. List names, list identifiers, boot assignments and the manual order go into localStorage, under `spinshelf.lists.v1`. If writes are blocked the collection stays in memory.

### Pick up, save and inspect

Drag the boot image directly onto a list, or drop it on another boot to swap positions. The first swap selects **My order**. The shelf keeps its positions between visits on this browser. Moving across categories changes the headings to neutral shelf numbers. Choose a ranking criterion to restore its sort. In **My lists**, dropping across lists transfers membership and dropping within a list swaps positions. Swipe labels or empty space to scroll. In the aisle a swap applies to every repeated instance. Manual order for an imported catalog lasts until you leave it.

Tap any boot and drag on two axes to rotate it. One finger keeps turning at every zoom level; two fingers pan or pinch to zoom. With Photo frames enabled, tap a frame to open a photograph, then start dragging to return to 3D and keep turning. Hold still to peek at 3D and release to restore the photo. The four-arrow control explicitly selects one-finger Pan mode. With a mouse, drag to turn, Shift-drag to pan and scroll to zoom. Double-tap to magnify or fit. With keyboard focus on the model use arrows to turn and tilt, Shift+arrows to pan, Space to toggle spin, or 0 to fit.

### Inspect the Blacksmith

Open the [Black Prairie 3345](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=quarter#aisle), [Copper Rough & Tough 3343](https://maxlang.github.io/spinshelf/dist/?boot=copper&expand=1&view=back-quarter&snap=1#aisle) or [Briar Oil Slick 3340](https://maxlang.github.io/spinshelf/dist/?boot=briar&expand=1&view=heel-seam&snap=1#aisle). Use the swatches to change leather. The 3343 and 3340 are unranked variants in the detail viewer. The resale sample stays at twelve models.

Enable **Photo frames**. Releasing a turn preserves the current 3D angle. A full-view rectangle and up to two nearby detail rectangles show available photographs; their labels are tappable and keyboard accessible. Tap a frame or thumbnail to open that photo. Calibrated photographs share the displayed 3D camera; independent close-ups and other shoots open as framed reference photos. Drag to return to 3D, or hold still for a temporary peek. **Back to 3D** restores the orbit, zoom and pan from before the first photograph. Changing leather also returns to that explored 3D pose, since a label such as Toe can refer to a different shoot or crop in each finish. The viewer labels mirrored views and alternate pairs. If a photo fails, the model stays available.

The [3345](https://www.redwingshoes.com/mens/heritage/blacksmith/blacksmith-03345.html), [3343](https://www.redwingshoes.com/mens/heritage/blacksmith-03343.html) and [3340](https://www.redwingshoes.com/mens/heritage/blacksmith-03340.html) use the respective US galleries. Additional snap references come from [Red Wing Berlin](https://redwingberlin.com/en/products/blacksmith-3345), [Caine Clothiers](https://www.caineclothiers.com/products/3345-blacksmith-in-black-prairie), [Reserve Supply Company](https://reservesupplycompany.com/products/blacksmith-style-3343-copper-rough-tough) and [stuf|f](https://stuf-f.com/products/red-wing-shoes-blacksmith-3340-briar-oil-slick). Keep separate pairs out of the model textures. The complete image remains available through **3D estimate · Photos** for the primary gallery.

The [lower eyelets](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=eyelet#aisle), [hooks](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=hardware#aisle), [side seam](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=quarter-seam#aisle) and [outsole](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=tread#aisle) have direct inspection links. **Auto** adapts during motion on all four fitted boots. The switcher uses separate model requests, material caches and gallery selections for each product.

The 3345 has 31,374 vertices and 55,576 triangles. It uses two measured outlines, a smoothed welt profile, three hooks and four eyelets per side, a plain forefoot, a curved facing and a flat cross-section for the laces. The side, oblique upper, rear-quarter, grain and sole textures belong to its own gallery. Heel width and the occluded side are estimated from the shared boot template. Hardware depth, thread paths, individual tread heights and the tongue shape are approximations.

Choose **Inspect detail** for the [lower laces](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=facing#aisle) and [back of the tongue](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=tongue#aisle). The facing follows a fitted cut with a recess underneath. Both dark seams approach a common point. The upper edge of the tongue has 42 intervals, with matching vertices on both sides. Its exposed back uses a seeded 256 × 256 tile of short fibers anchored in model space. The GPU filters the tile with mipmaps. Software motion uses a prefiltered copy. The logo patch visible in the Berlin photo is absent from the model. Its position is uncertain on the looser pair.

### Replay the two additional Blacksmith fits

Use Node 24, curl and sharp. Keep the working folder outside the checkout. The command caches the two product pages and downloads missing originals only. Repeat with a fresh folder to check for gallery changes.

```sh
npm install --no-save --package-lock=false sharp@0.35.6
WORK=$(mktemp -d)
node tools/fit-series.mjs "$WORK" --fetch
node tools/check-angles.mjs "$WORK" copper back-quarter
node tools/check-angles.mjs "$WORK" briar back-quarter
node --test
```

Each entry in [blacksmith-series.json](tools/blacksmith-series.json) identifies a finish, the appropriate photo slots and a leather sample. The fitter checks the SKU, source order, 1200-square dimensions, photo fingerprints and studio layout. It traces the side and bottom, follows the welt, finds seven hardware centers near the Blacksmith prior and estimates the colors. It writes the gallery and frame data to `dist/series.js` and the separate meshes and lighting to `dist/assets/`. The two product-specific N6 URLs returned identical outsole bytes in the reviewed galleries.

For a new finish, inspect the source gallery first. Check the construction, select a clean vamp patch and verify each crop and the near boot in paired poses. Add only supported materials. The eyelet and hook searches reuse the Blacksmith pattern. The facing, tread pattern and hidden surfaces depend on the template. The rear texture, studio masks and alternate-pair stops still require visual review. If images change, inspect them before updating [series-lock.json](tools/series-lock.json) with `node tools/fit-series.mjs "$WORK" --review`. The optional `--preview` flag on check-angles writes a mask comparison into the working folder. The `--search` flag fits the camera on that reference.

### Replay the 3345 fit

Run `node tools/make-black.mjs` to regenerate the mesh and lighting from the stored measurements without downloading images. The optional steps below remeasure the original side and sole and compare the completed model with another photo. They use Node and sharp. The source images stay outside the repository.

```sh
npm install --no-save --package-lock=false sharp@0.35.6
WORK=$(mktemp -d)
for i in 0 4 2
do
  url=$(node --input-type=module -e "import {fits} from './dist/boot-fits.js'; console.log(fits.black.gallery[$i])")
  curl --fail --location "$url" --output "$WORK/$i.webp"
done
node tools/measure-round.mjs "$WORK/0.webp" "$WORK/4.webp"
node tools/make-black.mjs
node tools/check-facing.mjs
node tools/check-plain.mjs "$WORK/2.webp"
node tools/check-collar.mjs --boot=black
node --test
```

The side, sole and front-quarter replays reject changed input bytes. The fitting code measures the outlines, side height, welt curve and leather tone. `tools/plain-anchors.json` records human observations, including hook positions, the cut beside the laces, the heel strip and tread blocks in a rotated crop. The camera registration and crop coordinates in `dist/round-charts.js` and `dist/boot-fits.js` also need review for each new product. The automated checks cannot certify a new model without that work.

The benchmark renders an 800-pixel square silhouette with no photos attached. The reference is a hand-isolated foreground boot in a front-quarter view excluded from mesh and texture inputs. Each mask is centered and uniformly scaled to its longest dimension. The measured intersection over union is 93.9%. Add `--search` to repeat the 77-pose yaw and pitch search used for camera alignment. This is a single camera-aligned outline score. The 3345 result and the older four-method comparison use different image sets and alignment rules.

The optional `facing` entries in `tools/plain-anchors.json` hold four authored values per station. The first is an angle on the last in radians. Next come the longitudinal and vertical offsets from the registered cut. The last adjusts the lateral lift. These offsets use the shared 872-unit frame. `tongueBack` selects the observed material independently of those controls. A new fit requires fresh evidence for both.

Run `node tools/check-facing.mjs [path-to-mesh]` for a local comparison that does not download images. The script reads the annotated native-resolution crops in `tools/facing-checks.json`. The two marked eyelets determine scale, origin and roll for each fixed projection. The mean distance is from each hand-placed mark to the nearest point of the projected folded edge. Set `DETAIL=1` to print that polyline. One left-facing profile is reflected for coordinate comparison only. Inspect the [results and scope](HANDOFF.md) before interpreting these numbers. The test for penetration casts rays from both facings into the upper.

### Inspect the Iron Ranger

Open [the Iron Ranger 8111](https://maxlang.github.io/spinshelf/dist/?boot=iron#aisle) or tap the tagged Iron Ranger on a mobile aisle shelf. Select **Sole** to see the difference between the inner and outer curves. From **Side**, drag up to see the tread or down to look into the collar. **Front**, **Heel** and **Top** are fixed views of the same surface.

The [Red Wing gallery](https://www.redwingshoes.com/mens/heritage/iron-ranger/iron-ranger-08111.html) supplies eight references. A ninth [rear view from Red Wing London](https://www.redwinglondon.com/products/red-wing-iron-ranger-boots-8111) anchors the backstay and heel counter. The side profile and outsole guide the length, toe spring, arch and tread. In the [three-quarter view](https://maxlang.github.io/spinshelf/dist/?boot=iron&view=laces#aisle), look just ahead of the bottom lace. The two leather facings curve up off the vamp and fold back under their edges. The eyelets and crossed cords follow the raised surface.

Select **Photos** to check the original product details. Swipe or use the arrows to browse eight manufacturer photos. Tap to magnify, drag to pan, or pinch. Closing Photos returns to the same 3D pose. The loupe requests one image at a time and drops the previous image when you switch or close it.

### Inspect the leather, lacing and hardware

[Compare the v11 and v14 finishes](https://maxlang.github.io/spinshelf/dist/detail.html). Pick Hooks, Laces, Toe cap or Side seam, then select **Inspect in 3D** to open that detail in the rotating viewer. Both sides of the split show reconstructions at the same pose.

The v14 mesh has 26,256 vertices, 44,796 triangles and 636,368 bytes. The [collar](https://maxlang.github.io/spinshelf/dist/?boot=iron&expand=1&view=collar#aisle) uses one set of 140 points to shape the opening, rolled edge and lining. At the front, the two leather edges turn down on either side of the raised tongue. The inside heel seam comes from a small crop of the open-boot photo. It fades where the near side obscures the lining. The [two rows near the bottom eyelet](https://maxlang.github.io/spinshelf/dist/?boot=iron&expand=1&view=eyelet#aisle) turn with the leather into the side seam. The viewer spaces stitches by distance along each curve. Each hook has a foot, a post and a flared lip. The weave follows the length of the cord. A 26,256-byte map stores how much light reaches each vertex. The viewer combines it with soft light, surface reflections and shadows under the laces and hardware.

The hidden surfaces, positions of the lining and tongue, fold, thread paths, hook profile, lacing and lighting are estimates. Use **3D estimate · Photos** to check the actual product. The collar, eyelet and [tread](https://maxlang.github.io/spinshelf/dist/?boot=iron&expand=1&view=tread#aisle) links each open at a close-up with a corresponding photo crop. Closing the gallery restores the pose. A mirrored photo cannot verify the hidden side.

The viewer loads product textures one at a time. It retains crops of the profile, toe and tongue, heel and outsole, and a small grain map. Magnifying the upper requests a 2,400-pixel side photo. Looking underneath requests the larger sole where available. The large 8111 sole crop preserves 1,925 pixels along the boot's length, up from about 513. The lettering comes from the photograph. The viewer extends the edge colors before filtering so that white background pixels cannot bleed into the tread. The browser may briefly decode each whole image. Closing the boot releases the working textures. The repository omits the original photographs.

### Motion quality and verification

**Auto** begins at High. During sustained turns it steps down to Balanced and then Smooth if the trimmed mean frame interval exceeds 35 ms (about 29 fps). It drops the single longest and shortest sample, ignores idle periods and allows 650 ms after a change. Four consecutive windows under 22 ms allow one step back up. **High** and **Smooth** lock the moving quality. The preference stays on the device. All modes sharpen to the same quality at rest.

The WebGL 2 path requests multisample antialiasing, mipmaps and up to 4× anisotropic filtering when supported. It caps stills at 2.45 million pixels. If WebGL 2 is unavailable or lost, the software path calculates fractional coverage at the outline during motion and takes four samples per pixel at rest. It crops empty margins and caps the final canvas at 640,000 pixels on compact layouts and 880,000 on desktop. A new drag cancels the pending refinement. The aisle keeps its separate thumbnail budget.

[Measure motion on your device](https://maxlang.github.io/spinshelf/dist/?boot=iron&expand=1&view=collar&perf=1#aisle). Drag or tap **Spin**, then stop. The local meter reports the renderer, quality tier, approximate frame rate during motion and, on software, elapsed time to the sharper still. Add `&renderer=cpu` before the hash to test the software fallback. Use a physical phone to assess thermal throttling and sustained frame rate.

Run `node tools/check-collar.mjs /path/to/v12/dist` with a separate v12 checkout. This samples the top edge in 90 columns across 20 front views at 390 × 610 CSS pixels and simulated device pixel ratio 3. The reference for each version is its own four-sample still at 1.8× logical resolution. Across 1,710 comparisons, mean absolute frame-to-frame change in edge position error fell from 0.387 CSS pixels in v12 to 0.105 on High, 0.116 on Balanced and 0.189 on Smooth. The test measures the software silhouette only. It does not establish phone speed or agreement with the real product.

### Outsoles across products

[Compare four outsoles](https://maxlang.github.io/spinshelf/dist/soles.html#3345). The same fitter reads the outline from the bottom view and estimates rise from the side view. Select a section, tilt the sole and use **See photo** to compare. Tread relief comes from the photograph. The two Iron Rangers share an identical sole photo, so these four listings cover three distinct bottom images. The Blacksmith and Classic Moc use their own photos. Only the 8111 has a complete fitted upper. These estimates provide a check on the reusable fitting code before any manual adjustment of the next boot.

### The round toe

[Compare the original and revised toe](https://maxlang.github.io/spinshelf/dist/toe.html) or [turn the revised 8111](https://maxlang.github.io/spinshelf/dist/?boot=iron&expand=1&view=front#aisle). Select **Quarter** and **Shape only** in the comparison to isolate the shoulder of the toe. Both sides use the same camera and lighting. The toe comparison preserves v10 and v11. The full viewer uses v14.

The earlier upper inherited local changes in the tread outline. Each horizontal ring sampled that outline over its own length, so the same notch appeared at different positions up the leather. A small bump was also modeled into the cap seam. The new fit smooths the center and half-width of the sole independently over about 2% of boot length, preserving the offset of the inside edge. It builds a continuous arch at each position from that width and the height in the profile. It rolls under at the welt. The thread follows the cap in the texture. The tread, hooks and cords remain separate geometry. Both v10 and v11 meshes contain 20,254 vertices and 34,560 triangles and occupy 490,924 bytes.

The table records the v10 to v11 update. The current finish preserves the dip and angle measurements and scores 79.50% across the reference silhouettes. Run the first check with Node alone. The second uses the optional sharp package, as does the batch pilot below.

```sh
node tools/check-toe.mjs dist/assets/iron-v10.bin dist/assets/iron-v11.bin dist/assets/iron.bin
node tools/check-outlines.mjs
```

| 8111 measurement | Original | Revised |
|---|---:|---:|
| Largest local dip as a fraction of slice width | 1.282% | 0.056% |
| Largest change of slope angle | 25.4° | 10.9° |
| Front pair silhouette overlap | 71.27% | 71.77% |
| Overhead pair silhouette overlap | 87.08% | 87.23% |
| Mean across the four silhouettes | 79.17% | 79.50% |

The first test intersects the decoded triangles at 25 positions from 72% through 96% of upper length. In each slice it measures the width near the crown and samples the central 80% at 33 points. A dip is how far a point falls below the line between its neighbors 5% of that width to either side. This catches ribs on round toes. It would penalize intentional seams on other shapes. The second test reuses the reference masks and fixed cameras from the original experiment and checks that the baseline projection matches pixel for pixel. The overlap difference is small. Neither measure establishes photorealism. These views have been inspected during development, so use fresh angles for an independent acceptance test.

### Repeat the fit across a catalog

The pilot fits the front 30% of a round-toe upper as an open OBJ surface. It shares outline and arch code with the 8111 and 3345. The original two full models needed hand calibration. The additional Blacksmith colors reuse a reviewed template and camera layout. A successful toe fit alone does not enable a 3D badge.

For the optional tools install sharp in your Node environment (tested with 0.35.6). The online replay uses curl and the gallery positions and SHA-256 checksums in `tools/toe-pilot.json`. It decodes the source photos in memory and flags missing or changed inputs. Each run needs an empty destination so yesterday's mesh cannot survive a failed fit.

```sh
npm install --no-save --package-lock=false sharp@0.35.6
WORK=$(mktemp -d)
node tools/toe-pilot.mjs "$WORK/pilot"
cat "$WORK/pilot/report.json"
```

For a local catalog, supply a JSON array of records like the one below. Paths are relative to the manifest file. Run `node tools/fit-toes.mjs manifest.json "$WORK/local"`. This command works offline.

```json
[
  {"id":"8111","family":"round","side":"8111-profile.webp","sole":"8111-sole.webp"}
]
```

Use a single upright boot facing right and a single sole with the toe pointing up. Both need plain, light backgrounds and clear margins. The fitter takes the toe family from catalog metadata and assumes the views are of the same variant. It checks orientation, bounds, the step down to the welt and fit quality. For each contour it estimates a curve from sparse samples and measures the 95th percentile error at intervening scanlines. The pilot sends a row to review if either error exceeds 1% of length, the maximum dip exceeds 0.25% of local width or the slope changes by over 15°. These are provisional limits. Agreement with the two inputs says little about the hidden side.

| Trial record | Side error | Sole error | Output |
|---|---:|---:|---|
| Iron Ranger 8111 | 0.20% | 0.19% | Candidate toe |
| Iron Ranger 8085 | 0.16% | 0.19% | Candidate toe |
| Blacksmith 3345 | 0.14% | 0.12% | Candidate toe |
| Beckman 9422 | — | — | Review. Fifth gallery image was a close-up |
| Classic Moc 875 | — | — | Review. Supplied moc family requires a separate template |

Both Iron Rangers share the same sole image by checksum. This is a test of the workflow on two distinct outsole images among the successes. Three candidates from five selected entries cannot predict catalog yield. In one local CPU run the median of nine warm batches was 98 ms per candidate across those three entries. That includes file reads, decoding, fitting, geometric checks and OBJ output. It excludes fetching, photo selection, manual review, texture projection and the rest of the boot.

For production, group assets by exact variant and camera direction. Check for duplicates and mismatched lacing. Fit each family offline, then compare the projected toe, seam and hardware to a separate three-quarter photo before enabling rotation. Cache the accepted mesh by template version and input hashes. Share it between colors only after confirming the same last, sole and construction. Keep original pictures available for close detail and use photos alone wherever the fit is uncertain. Evaluate success by family on a larger untouched set, recording approval rate, review minutes and false approvals.

### Zoom and Photo frames

[Try Photo frames on the 8111](https://spin-shelf-studio.maxlang.chatgpt.site/?boot=iron&expand=1&snap=1&view=braid#aisle). Drag in either direction and let go: the boot stays at the explored angle. The rectangles follow the whole boot and nearby mapped details. A tap on a frame label or a thumbnail chooses a photograph. Calibrated views ease the complete camera into their registered view before revealing the image. Independent close-ups, external shoots and pair scenes open as framed reference photos with an estimated comparison camera. Frames identify photographed subjects; they do not certify exact camera alignment. All photographs remain available in the strip when there is insufficient room for detail labels. Mirrored and alternate-pair views are labeled before and after selection. **Photo frames** is optional and never selects a photograph automatically. The existing `snap=1` links enable it.

**Back to 3D** restores the orbit, zoom and pan saved before the first photo, including after resizing. Dragging either kind of photo resumes from the displayed comparison camera. This works while magnified and after a stationary comparison hold. Pinch, two-finger pan, Shift-drag and explicitly selected Pan mode keep the photograph open. Fit photo returns to the native crop; the minus control stops there. Changing leather exits the photo and restores the explored 3D pose, instead of assuming the next finish has an equivalent photograph. Closing or switching boots aborts stale image loads. Reduced motion skips the camera movement and fade. The model remains usable if an image host is unavailable.

For the 8111, seven live photos cover ten full directions. Twelve more stops include details from those photos and three additional images. The three mirrored directions are the opposite profile and two opposite quarter views. The downward and upward cameras retain the current roll. The side, two quarters and sole request 2,400-pixel Red Wing renditions with a 1,200-pixel fallback. The rear uses Red Wing London. The [front pair](https://www.theshoemart.com/red-wing-heritage-mens-iron-ranger-8111-amber-harness/) and [overhead pair](https://baltzar.com/en-de/products/amber-harness-iron-ranger) supply the other views. Each pair is cropped to a single boot. These shoots differ in lighting, lacing, framing and resolution. The front is especially soft at high zoom. A mirrored frame cannot establish which details are on the far side.

On a phone, turning, pinching or zooming expands the stage. The corner icon restores the details without closing the product. Pinch, double-tap, scroll or press + and − to magnify up to 5×. One finger turns at every zoom level; two fingers pan and pinch together. The four-arrow control is an optional one-finger Pan mode and is never enabled automatically by zoom. Tap the zoom number to fit. The fitted model projects into the visible viewport at every zoom level. The photo layer retains at most one cropped image in memory. The static aisle never loads it.

### Reconstruction comparison

This experiment retains the original v10 boot so the images match the recorded measurements. [Compare the four methods](https://maxlang.github.io/spinshelf/dist/reconstruction.html) at 25°, 55° and 90° from the side. **Compare outlines** shows projected coverage versus a held-out camera. Only the comparison page requests the experimental assets. The neural inference jobs ran offline on CPU.

| Method | Front pair mean | Overhead pair mean | Four silhouettes | What stood out |
| --- | ---: | ---: | ---: | --- |
| Fitted 8111, nine references | 71.3% | 87.1% | 79.2% | Most useful for interactive inspection, with simplified laces and an estimated interior |
| TripoSR, one profile | 68.3% | 87.0% | 77.7% | Complete mesh, soft seams and a twisted sole |
| Depth Anything V2 Small, one profile | 53.0% | 63.9% | 58.4% | The visible surface stretches across the hidden side |
| SHARP, one profile | 26.3% | 23.8% | 25.0% | Fine near the source, gaps and floating material when viewed end-on |

This is an exploratory test of one SKU. Intersection over union measures outline coverage. The 1.5-point difference between the first two methods is small compared with the effect of picking a different member of a pair. Each method saw the same side profile, and only the fitted boot used eight additional references plus hand calibration. Neither held-out photo contributed to the geometry. Each test applies a 90° camera change from the input. That is a stress test for [SHARP](https://apple.github.io/ml-sharp/), which targets nearby viewpoints. The comparison cannot rank photorealism in general.

The front mask is scaled by height and the overhead mask by length, then centered without stretching, perspective correction or per-method pose optimization. Both members of each pair receive equal weight. The test uses coverage of at least 50% for each render, including the splats. The custom CPU splat renderer projects anisotropic covariances, keeps foreground splats and blends in depth order. Camera intrinsics, depth scaling, the cutout and the renderer can all affect the score. The single-image boot did not receive a clean turntable sequence.

The deployed experiment contains three small files. The bit-packed PNG stores silhouettes. A second PNG stores texture coordinates and coverage for the depth and splat projections, which sample the live profile in the browser. Their preview colors can differ from a full neural render. The WebP shows three novel views of the synthetic TripoSR mesh with predicted vertex colors. The main fitted mesh renders live. No weights, merchant photographs or individual customer uploads are packaged.

#### Reproduce the experiment

Use Python 3.11 or later, Node and a C++ compiler. The offline tools use NumPy, Pillow, OpenCV, SciPy and scikit-image. The three prediction steps can run in separate Python environments. Use the official dependencies of [TripoSR](https://github.com/VAST-AI-Research/TripoSR) and [SHARP](https://github.com/apple/ml-sharp), plus ONNX Runtime for depth. The test used PyTorch 2.7.1 CPU, Transformers 4.46.3 and ONNX Runtime 1.32.0. Install the upstream code or put it on the Python path for its respective step. TripoSR also needs the facebook/dino-vitb16 configuration.

Set WORK to a private temporary directory outside the repository. Supply the 1200 × 1200 first gallery view as 1.webp and the two held-out pairs as shoe2.img (416 × 400) and baltzar2.img (900 × 900). Their URLs are in iron-sources.js and iron-snap.js. Set DEPTH to the [FP32 ONNX checkpoint](https://huggingface.co/onnx-community/depth-anything-v2-small), SHARP to the upstream SHARP checkpoint file and TSR to a [TripoSR model directory](https://huggingface.co/stabilityai/TripoSR) containing config.yaml and model.ckpt. Use one trusted input set at a time.

```sh
python tools/comparison/prepare.py "$WORK"
python tools/comparison/depth.py "$WORK" "$DEPTH"
python tools/comparison/splats.py "$WORK" "$SHARP"
python tools/comparison/neural_mesh.py "$WORK" "$TSR"
c++ -O3 -fPIC -shared tools/comparison/raster.cpp -o "$WORK/raster.so"
node tools/comparison/fitted.mjs "$WORK"
python tools/comparison/render.py "$WORK" "$WORK/results"
python tools/comparison/score.py "$WORK" "$WORK/results"
```

The private work directory holds the contact sheet all.png and intermediate arrays. Discard these after evaluating the run. The three web assets are written separately under results. Dependencies and CPU rounding can affect pixel-level reproduction.

### Extending the viewer to other products

The 8111 and three fitted Blacksmiths share a viewer and a round-toe template. All four need manual review. The following is a proposed selection policy for a broader catalog.

| Available product data | Representation to try | Check before enabling full rotation |
|---|---|---|
| Merchant glTF or GLB | Use the supplied mesh with matching materials and part transforms | Confirm the SKU, dimensions, color, units and joint limits |
| A consistent turntable or many overlapping views | Fit a textured mesh or a Gaussian splat with a simple collision mesh | Withhold several angles and compare outlines, highlights, seams, and small features |
| Several catalog shots | Fit a category template or evaluate a sparse-view reconstruction on a server | Verify foreground masks, camera poses, part positions and detail against an unused view |
| One photo, mismatched variants or major unseen surfaces | Show the original photos with modest depth or a limited orbit | Keep unsupported angles out of the purchase view |

1. Group images by exact product, color, left or right item, and state. Separate tied, untied, worn, paired and detail shots before estimating camera positions. Retain a close-up as a material reference even when it cannot supply geometry. [Apple’s capture guidance](https://developer.apple.com/documentation/realitykit/capturing-photographs-for-realitykit-object-capture/) explains how overlap and movement affect alignment.
2. Use one consistent pose for flexible parts. For the 8111, isolate the cords from the leather and route one set through the eyelets. For headphones, fit the cups separately from the band. Give an earbud case a hinge with a measured axis and stops. Share geometry between colors only after checking the silhouettes, seams and hardware. The [glTF material variants extension](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_materials_variants) supports switching finishes.
3. Benchmark [3D Gaussian Splatting](https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/) on stable captures. Changed laces, lighting and occlusions are separate problems. [WildGaussians](https://proceedings.neurips.cc/paper_files/paper/2024/hash/25c0fe7b157821dd3140727dc07461da-Abstract-Conference.html) addresses inconsistent inputs. [GRM](https://arxiv.org/abs/2403.14621) is a sparse-view candidate. [SuGaR](https://arxiv.org/abs/2311.12775) describes binding splats to an editable mesh. Use a rigid or jointed proxy for picking and physics.
4. Test on unseen product photos. Track silhouette overlap, the error in projected landmarks such as eyelets, material color under comparable lighting, and visible defects during rotation. Reject doubled seams, incorrect hardware and invented logos. On a physical phone, measure time to first interaction, slow frames and peak memory across repeated opens and closes. Stream a single detailed product only after selection.

### Time an 8111 rebuild

Open [the rear view with timing enabled](https://maxlang.github.io/spinshelf/dist/?boot=iron&view=heel&bench=1#aisle) and select **Time a rebuild**. The optional worker fetches up to four compressed files concurrently but decodes one 1200 × 1200 image at a time. It measures the manufacturer's eight references, generates a replacement mesh and transfers it to the viewer. Timings stay in the tab. Closing the viewer or pressing **Cancel** terminates the worker.

- Processing includes image decoding, reading pixels, measuring the side and outsole, sampling colors and generating geometry.
- Network wait counts only time blocked on the next image. Transfers can continue while a different photo is being processed.
- Elapsed time also includes worker startup and transferring and decoding the mesh. The test starts from an open product panel, so it excludes initial page load and display textures.
- The source order, camera alignment, component positions and rear landmarks are hand-calibrated for the 8111. Rebuilding uses those inputs. The test excludes discovering this calibration for an unfamiliar boot. Unseen surfaces and the opposite side remain estimates.

Run `node tools/make-iron.mjs` to regenerate the mesh from the measurements and shared shape code. Then run `node tools/bake-light.mjs` to regenerate the matching vertex lighting. Keep these files together when shipping a mesh change. To repeat the source measurements, make `sharp` and `curl` available, then run `node tools/fit-iron.mjs` before rebuilding. Recheck the landmarks if the gallery changes.

For CPU timing, `node tools/time-iron.mjs PHOTO_DIR 20 4` uses the eight original WebP inputs named `1.webp` through `8.webp` from a temporary directory. The last two arguments set the number of warm runs and parallel decodes. Local file reads and decoding are included. Network time is excluded. Every run checks its mesh byte for byte against the shipped model.

On an AMD EPYC 9V74 host with Node 24, the median of 20 warm runs with one decode at a time was 256 ms. Four concurrent decodes reached 147 ms median and 250 ms at the 90th percentile. A five-run desktop Chrome test using the mobile layout measured 256 ms median for processing and 1.64 seconds median elapsed with image downloads. A physical phone and a different network will give different results.

### Walk down the aisle

Choose **Aisle** or open `#aisle`. On mobile, tap a shelf to face it, then tap a boot to inspect it or drag it directly to a list or another boot. Tap the floor arrows to go forward. Swipe up or down on the aisle background to move one bay. Swipe left to bring the right shelf into view and right to bring the left shelf into view. A short or canceled swipe returns to the same stop. Select **Aisle** between the shelf buttons to face forward. Use **Prev**, **Next** or the position slider to move without swiping. On desktop, drag to move freely or use the arrow keys or WASD. Each bay has two sides, four levels and four positions per level. A 1,000-pair layout uses 32 bays.

The 100 and 1,000 pair options repeat the filtered twelve models for layout testing. A saved model is marked everywhere it appears. **Actual models** shows only one of each. Distant bays reuse a simplified decorative texture. Move close to see their actual contents.

Phones, touch devices, small windows and low-memory browsers render a perspective view into a single canvas. To test it in a desktop browser, open `?lite=1#aisle`. The drawing surface is capped at 640,000 pixels. The renderer reuses up to four 552 × 624 shelf images and two smaller background images. It releases those buffers when leaving the aisle. Desktop browsers with more capacity use CSS 3D with at most five detailed bays. Both paths share controls, catalog ordering, list updates and picking. Opening the aisle directly loads just the profile illustrations. The extra views and mesh worker load when an illustrated model needs them.

Use the catalog button next to Filters to select product photos, upload a UCP JSON file or paste a response. Up to 1,000 product and variant galleries are supported here. The first supported still represents each imported gallery. Prices and comparable sales are only supplied for the reference boots. The aisle shows an enlarged still for an imported product and a link when present. Its picks and manual order stay in memory until you leave this catalog. Remote hosts need to allow cross-origin reads. The mobile queue processes one image at a time and caches up to 72 small previews in memory. The desktop queue processes up to three images at a time and caches up to 260 previews. Closing the import aborts outstanding requests.

### Interpreting the numbers

- This is a fixed sample of 66 sold Grailed listings reviewed on December 11, 2026. Tap a boot, then expand the sold listings to see the source, price and size for each observation. The retail link supplies the reference price for that model. This catalog is separate from the UCP importer in **Store**.
- All listings were marked gently used by the seller. Prices are in USD. Listings marked as including shipping were excluded. Sizes, years, colors and wear vary. The detail panel flags exceptions and variants. Selection is manual, with two to eleven observations per model. Use **Filters** to set a minimum number of sales.
- **Value kept** divides the median of the observed sale prices by the listed new price. A price paid years ago may differ from the reference price. This measure omits fees and taxes. **Price gap** is the new price less the median sale price. The shelf bands use the displayed, rounded percentages. Rankings use the unrounded ratios.
- The ten other ranked models use generated side, toe and heel illustrations. The browser fits geometry from the side and toe silhouettes. Color weights and texture coordinates for the three views stay fixed on the surface as the camera moves. The other side mirrors the first. The tilt range is limited because the interior, tread and depth are estimates. The illustrations approximate the shape and finish. The retailer links show the actual products.

## Pick up a product

The **Store** opens with eight items. Drag one onto another to swap them. The orange markers on the labels indicate moving parts. Tap to inspect. Pinch, use the wheel or press the zoom buttons to change scale. Drag the background to pan when magnified. Tap the percentage to reset the view. When extra rows are present, wheel scrolling pans through them. At normal size, swipe empty space in a close-up to rotate the item.

- Pull the gold zipper partway across the daypack and release it. The open portion of the pocket bends forward. Grab the bag above the pocket and move it to make the pull swing.
- Lift the headphones by the headband, move sideways and release. Each cup pivots independently, with a shared twist and separate stops. **Pick up** suspends them for hands-free inspection.
- Lift the yellow lid, then drag either bud by its white shell. Release over the shelf or near the matching socket. Tap a loose bud to return it. The other bud stays in place.
- **Reset product** resets the close-up. **All products** returns to the current layout. **Shuffle** and **Undo** act on the store. **Reset store** restores the example order and keeps imported products. Changes last for this tab.
- With the keyboard, Tab to a product and press Enter. Shift and an arrow key move a product on the shelf or rotate it in close-up. Left and right step between items. Escape returns to the store. Use +, − or 0 to zoom or reset.

The physics runs in shelf coordinates. A spring attaches the grip to a point on the body. Mass, angular motion, gravity, floor impacts, friction and joint damping respond to movement and release. Weights, constraints and scale are artistic estimates. Shelf placement uses slots. This prototype does not simulate arbitrary collisions between products, derive joint specifications from UCP, or model the interior of an entire bag.

Products imported as **Backpack** or **Headphones** receive the same class of movable parts. A horizontal contrast scan estimates the front seam and a category template positions the earcup pivots. If a photo has no matching seam or a different arrangement, the fit can look wrong or show a second photographed pull. The bundled pack has a calibrated track and a cleaned working texture. The yellow case and removable pieces are a separate procedural 3D example. Ordinary imported earbud photos receive generic pickup physics.

## Try the multi-photo path

Select **3D shelf** for the original spinning view.

- Drag the orange backpack, then tap **Back** and **Originals**. The shoulder straps come from the rear photo. Return to **3D shelf** to see the same angle on the fitted surface.
- Choose the blue headphones, tap **Left** and slowly drag toward the front. Notice the changing earcup silhouette and the open space under the headband.
- Under **Add product → UCP JSON → Try example**, preview one item and change a side to **Skip** to see how the estimate changes. Alternatively choose **Add 5 products to shelf** to run the same fitting process automatically. The example is a small UCP-shaped fixture using the bundled images.
- For your own product, choose up to six photos in one selection, drop them together, paste one direct HTTPS image address per line, or paste a catalog response. Use one upright product per gallery with a transparent or plain background, a consistent pose, little perspective, and a similar camera height. Include a straight-on front. Choose **Left** for a profile with the front pointing right. The angle review can swap assignments and exclude extra images. Select **General** for other objects with two or more photos.
- Drag the model or choose a thumbnail to pause. The arrows browse items. Shift with an arrow key rotates 15 degrees. Space toggles playback when focus is outside controls. Full spin, Sway and Spin all are under the motion control. Use the shape menu for depth, reset or removal. Reload to clear imports.

## Hosting

The app is static and has no server dependencies. For GitHub Pages publish the repository root from the main branch. The root index forwards paths, query strings and fragments into `dist/`. All in-app references are relative for project sites. A static host can also serve `dist/` directly.

## Run locally

From the project root serve the dist directory with a static HTTP server.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [the local shelf](http://127.0.0.1:8080/). ES modules and workers require an HTTP origin. There is no build, dependency install, API key, inference service or model download. To run the tests with Node 22 or newer, use `node --test`. To regenerate the in-app download, run `sh package-source.sh` with zip and unzip installed.

## Integrate with a catalog client

Pass a parsed [UCP catalog](https://ucp.dev/latest/specification/shopping/catalog/) product, specific variant, cart item, catalog result, or supported result wrapper to the adapter. This presentation layer accepts the media subset. It does not discover merchants, authenticate, fetch catalog data or load 3D model files.

```js
import { galleries } from './catalog.js'
import { loadGallery, makeProduct } from './gallery.js'
import { makeMesh } from './mesh.js'

async function prepareProduct(selectedVariant, signal) {
  const [records] = galleries(selectedVariant)
  const shots = await loadGallery(records, signal)
  // Inspect shots.errors and optionally show shots.roles for review here.
  const item = await makeProduct(shots, records[0].name, null, signal)
  item.mesh ??= makeMesh(item.photo, item.kind)
  return item
}

const controller = new AbortController()
// const item = await prepareProduct(selectedVariant, controller.signal)
```

Pick the shopper’s exact variant upstream. Each product and each nested variant has a separate gallery. In Store, the batch action takes the first gallery per product for up to five products. Eight imported products can be on the shelf at once. A media object's sources are candidate renditions of one image. The adapter prefers a supported rendition near 720 pixels on its longest side. It favors labeled angles over generic images and filters obvious detail or lifestyle shots. No more than six candidates per gallery are requested. A preview image can stand in for a missing still.

## Geometry and tradeoffs

The browser isolates the subject by alpha or edge-connected background removal and normalizes the crop by height. Explicit labels and filenames supply angles. When those are absent, silhouette similarity, width and sometimes a visible strap gap inform the assignment. Two unlabeled symmetric profiles are ambiguous. Check the side buttons, colors and pose before relying on an automatic fit.

The multi-view fitter combines horizontal foreground spans from front, rear and profile images. It rounds the resulting sections and extracts a smoothed indexed mesh using surface nets. The Headphones fit keeps the gap between the earcups. Backpack fits can separate shoulder straps and a projecting pocket. A 1024 × 1024 texture atlas holds four views. The shader projects the visible front or back and the relevant side onto each surface. Its blend weights depend on orientation and the local surface normal.

The result is a visual approximation for a shelf. Depth is relative to width. The algorithm cannot measure an unseen surface. Missing backs repeat the front, a missing profile mirrors its partner, and a missing pair of profiles uses estimated depth and sampled edge colors. Inner earcup shading and strap placement are approximations. Inconsistent photos, near-white objects, reflective materials, perspective, cast shadows, off-axis views and multiple objects can cause distorted surfaces or visible transitions. Try Sway if only one angle is reliable. For a verified full rotation use calibrated turntable frames or a merchant-supplied model.

Single packages follow different geometry. Cylinders and bottles follow the outline. Pouches and boxes use rounded or folded profiles. Cutouts preserve transparent holes and have a plain back. Single images have a background adjustment when the original has no alpha. Select a shape manually if needed.

## Runtime and data

Imported photos are processed in the current tab. Remote hosts must permit browser pixel access through [CORS](https://developer.mozilla.org/en-US/docs/Web/HTML/How_to/CORS_enabled_image). Image requests use [no-store](https://developer.mozilla.org/en-US/docs/Web/API/Request/cache), no referrer and no cross-origin cookies. The image host receives its own requests. Local files stay on the device. The photo studio has no proxy, analytics, service worker, localStorage, IndexedDB or Cache API writes. Bundled examples and code are ordinary static assets.

Each input is limited to 16 MiB and the working canvas to a 900-pixel long edge. Full-size browser decoding happens before the resize. Prefer appropriately sized renditions for phones. Decode and contour extraction are sequential within a gallery, and batch imports proceed one product at a time. Workers fit shapes where available. After atlas construction the refit masks take one byte per pixel. The carousel and ordinary products share a WebGL 2 surface. The articulated parts use a depth-tested software renderer with capped buffers, cached resting poses and substeps for hand motion. A capped software rasterizer uses the same triangle mesh when WebGL is unavailable. The animation pauses behind dialogs and in hidden tabs, and honors reduced-motion preferences.

| Module | Responsibility |
| --- | --- |
| boot-catalog.js, collections.js | Hold source references, calculate medians and group boot records |
| wayfinding.js, aisle-plan.js | Lock swipes to one axis and compute shelf and bay positions |
| boot-fits.js, iron-sources.js | Keep gallery, camera and detail choices separate by product |
| iron.js, iron-heel.js, round-charts.js | Decode geometry and register the material views |
| tools/measure-round.mjs, tools/make-black.mjs, tools/check-plain.mjs | Remeasure, build and check the 3345 |
| tools/check-facing.mjs, tools/facing-checks.json | Compare the lower cut against four registered photo crops |
| nap.js, quarter.js | Build short fibers and curved thread paths in material coordinates |
| inspection.js, iron-snap.js, photo-tour.js | Frame the model, zoom, pan and match an available product photo |
| reconstruction.html, reconstruction.js, tools/comparison/ | Compare fitted and single-image reconstructions |
| iron-photos.js | Inspect one full-resolution Red Wing photograph at a time |
| iron-measure.js, iron-build.js, tools/ | Measure reference photos and build the mesh in Node or in a browser |
| iron-bench.js, iron-timing.js | Time optional worker builds and report results on the device |
| aisle.js, aisle-canvas.js, aisle.css, walk-import.js | Project the aisle and stream local or remote catalog previews |
| gestures.js | Resolve pickup, pan, tilt, list slots and compact rows |
| boots.js, boots.css | Lay out the boot shelves, comparison and lists |
| boot-model.js, boot-worker.js | Fit boot surfaces from the generated contact sheets on demand |
| catalog.js, views.js | Normalize media, isolate variants, infer poses and choose a rendition |
| images.js, worker.js, photo.js | Decode and isolate each product |
| gallery.js, hull-worker.js, hull.js | Assemble a gallery, fit geometry and build the texture atlas |
| mesh.js | Construct one-photo package and cutout geometry |
| gl.js, cpu.js, fusion.js | Render meshes with WebGL 2 or software |
| app.js, motion.js, studio.js | Manage carousel layout, lighting cues, animation and controls |
| store.js | Position shelves, translate pointer gestures and coordinate product inspection |
| dynamics.js | Integrate grip forces, impacts, friction, damped joints, zoom and slot changes |
| rig.js | Fit the zipper and earcup pivots to photo meshes |
| earbuds.js, solids.js | Model and render the case, rotating lid, sockets and detachable earbuds |
| import.js | Handle source selection, camera review, errors and batch loading |

Icons are from Lucide. DM Sans and Caveat are included as font subsets. See the three license files in the assets folder.
