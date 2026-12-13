# Spinshelf handoff · December 13, 2026

## v28 · Keepers, crowded boards and Blacksmith contact

[Today’s game](https://spin-shelf-studio.maxlang.chatgpt.site/boards#play) · [34 products](https://spin-shelf-studio.maxlang.chatgpt.site/boards#seed/24) · [26 in the IT bag](https://spin-shelf-studio.maxlang.chatgpt.site/boards#seed/21) · [21 in the kitchen](https://spin-shelf-studio.maxlang.chatgpt.site/boards#seed/22) · [Laces](https://spin-shelf-studio.maxlang.chatgpt.site/fit?boot=black&focus=front) · [Heel seam](https://spin-shelf-studio.maxlang.chatgpt.site/fit?boot=briar&focus=heel)

The most useful playtest is whether a friend reworks the same hand and sends it back. [Research, data sources and evaluation plan](RESEARCH.md) separate conjecture from measurements. A share link includes a snapshot. The device stores personal estimates, best hands, drafts and saved boards. Challenge links use the deck version implemented in `keeper-model.js`. Preserve that ordering and the associated snapshot prices when evolving future versions.

Open a large board and select a product in the list to center it. Try a top view in **Spin in 3D**, save that angle, change its shade, then undo. The view camera and product size are independent. The source scripts include original meshes for board illustrations. Only cosmetics and the dedicated 3D viewers rotate out of plane. Prices for the main skin inventory are snapshots. Unknown prices remain unknown.

The Blacksmith part fit now solves clearance against the leather and the other laces together. The heel material uses one continuous seam coordinate. The old fit is available using the toggle. The shop baseline remains unchanged. The [audit](PATCH-AUDIT.md) reports where the mesh and render checks apply, including the remaining uncertainty at eyelets and hook wraps.

All 211 tests passed in the v28 checkout. Browser checks covered the 34-piece inventory, zoom and drag, a pose reopened from a share link, end-on lipstick scale, redo, automatic layout, budget and overage, personal cost and break-even, a four-pick win, a friend’s link, the resulting board and the heel toggle. Mobile checks used narrow browser frames. Physical phones and a multi-person retention test remain outstanding.

## v27 · Loading the leather

The first public Black Prairie check returned a plain upper until the manual Retry succeeded. The fit lab now names the loading state and retries missing profile and heel maps once, preserving the camera, current fit step and materials already in memory. Switching boots cancels the prior job. A persistent failure still warns and offers Retry. Viewing the full finish requires network access to the original images.

All 194 tests passed including checks for a successful load, a recovered profile, an unavailable heel and a cancelled load. Switching between Black Prairie and Briar during loading returned to a complete Black Prairie render in the preview.

## v26 · Boards and iterative boot fitting

[Store](https://spin-shelf-studio.maxlang.chatgpt.site/) · [Makeup challenge](https://spin-shelf-studio.maxlang.chatgpt.site/boards#challenge) · [Value game](https://spin-shelf-studio.maxlang.chatgpt.site/boards#game) · [Black Prairie](https://spin-shelf-studio.maxlang.chatgpt.site/fit?mode=parts&boot=black&view=quarter&step=6) · [Briar](https://spin-shelf-studio.maxlang.chatgpt.site/fit?mode=parts&boot=briar&view=quarter&step=6)

### What to put in someone’s hands

Give a friend the $78 starter bag. It still needs eye makeup. They can add the $20 mascara or the $4 palette, or reorganize the whole bag. Try both, set one aside, and share a version with the alternative in Maybe. The recipient can swap it back in. For boots, play five comparisons and turn the picks into a board. Open the combined percentage to inspect the actual sales.

The strongest question for a first test is whether a second person changes a shared board and sends it back unprompted. Compare this with how often people finish five guesses, inspect a surprising sale and choose a different boot. These are proposed observations. There is no tracking or checkout. Saves are browser-local and shared links contain a snapshot. One unsaved draft is retained per browser. The first version allows 28 pieces, including swatches, plus eight alternatives.

The root opens the board gallery. Previous camera, shelf and aisle URLs keep their routes, including [the boot shelf](https://spin-shelf-studio.maxlang.chatgpt.site/#boots). The grid menu also links to the older demos. The board editor uses a two-dimensional canvas with custom Blender cutouts and draggable color strokes. Product details link to the brands. See README for rendering and data notes.

### What improved on the Blacksmith

A shared deformation field controls connected leather, sole and hardware, with local resistance to stretching. Six accepted steps fit the cameras and mesh against three angles per boot. Final lighting, color and seam glare are separate. At 1,024 pixels, average hardware center error fell from 4.62 to 1.82 pixels, silhouette overlap rose from 95.61% to 97.12%, and mean absolute RGB error fell from 20.65 to 19.29. The isolated glare correction cut measured front-quarter stitch-window error by 26% on Black Prairie and 18% on Briar. All 14 rims stayed seated at each step on both boots.

Retain the production boot renderer. Withholding the side view from the incremental solve made side hardware placement worse on both leathers. A future pass needs a fresh oblique capture and direct curve targets for the seam under the laces, tongue edge and welt. The [audit](PATCH-AUDIT.md#iterative-blacksmith-fit-v26) includes camera ablations, withheld targets, visual limitations, and instructions to reproduce the fit.

All 190 tests passed. Browser checks covered arranging and sharing, drawing and downloading, the $98 bag and a swap, five rounds and the resulting board, sold records, shelf navigation, the step replay, photo split and switching leathers. Mobile layouts were checked at 350, 390 and 410 CSS pixels in desktop Chrome. Physical touch performance has not been measured.

## v25 · Blacksmith fit experiments

[Compare the rear quarter](https://spin-shelf-studio.maxlang.chatgpt.site/fit?boot=black&view=back-quarter&mode=refit) · [Turn the photo mesh](https://spin-shelf-studio.maxlang.chatgpt.site/fit?boot=black&view=back-quarter&mode=surface) · [Heel seam](https://spin-shelf-studio.maxlang.chatgpt.site/fit?boot=black&focus=heel) · [Briar under the laces](https://spin-shelf-studio.maxlang.chatgpt.site/fit?boot=briar&focus=lace)

The store remains on v24. The lab runs both versions through the same CPU renderer. Select **Store 3D** and check **Test the new camera alone** to see what a camera change can recover with the original shape. **Refit 3D** also changes the geometry, materials and seam mapping. **Photo mesh** turns a single product image into a shallow textured surface. Its center frame is the input image. Drag away from center to judge how well the estimate holds. **Split** resets to the marked pose, with the photograph on the left. Use the + and − controls to zoom. Shift-drag on a computer or use two fingers on a phone to pan.

The largest improvements in the rear quarter came from rotating the eyelet panels with their hardware, bringing the leather up beneath the cords, and registering the heel crossing as one row. Both models have seven near-side fitting axes pointing toward the rear camera, up from one. On 3340 a separate beveled tongue edge meets the triangulated vamp. On 3345 the light heel row uses the profile across the middle and transitions into the aligned rear exposure at each edge. The largest jump between neighboring 10 px stitch samples fell from 16 to 4 px. A different Red Wing Berlin pair supplied a separate arc check. See the [fit measurements and reproduction steps](PATCH-AUDIT.md#blacksmith-fit-lab).

### What to carry forward

Keep a complete geometric model for free rotation. Use one real exposure for close inspection, with only a small amount of depth motion. An automatic change between the two would need a camera handoff at which the whole outline, the tongue and the eyelets stay put. The current comparison leaves that choice manual. The boot is still visibly different from the photo, particularly at the front-quarter outsole, tongue shape, lace weave and reflections. Black Prairie front-quarter silhouette overlap was effectively unchanged. The new math targets this specific pair of lasts. New SKUs still need annotated photographs, a shape fit and independent views for review.

All 178 tests passed. The phone layouts were inspected at 350, 390 and 480 CSS pixels in desktop Chrome. Physical-phone interaction and performance remain unverified. No new merchant photo bytes are distributed.

## v24 · Black Prairie stitching below the laces

[Compare v23, v24 and the photo](https://spin-shelf-studio.maxlang.chatgpt.site/patches.html?boot=black&view=back-quarter&upper=back) · [Open the close-up in 3D](https://spin-shelf-studio.maxlang.chatgpt.site/?boot=black&expand=1&view=back-seam-detail#boots)

The 3345 back-quarter view was borrowing the profile from the opposite side. The highlights beside its white thread looked like ribs. The lower corner of the leather now meets the first stitch on this side. A fixed crop of the existing rear exposure wraps onto that panel only. Both rendering paths reduce the extra shine over that crop. The active camera requests it first. During loading the panel can appear plain. The viewer makes no additional gallery request.

| 1024 px review | v23 | v24 |
| --- | ---: | ---: |
| Dashes within 3 px of the reference row | 0 / 19 | 19 / 19 |
| Largest measured offset across the row | 19.43 px | 0.68 px |
| Excess brightness alongside the thread | 7 / 19 | 0 / 19 |
| Rear-quarter patches flagged | 25 | 18 |
| All 3345 patches flagged | 101 | 94 |

The rear photograph is both the material source and alignment reference. Six nearby views tracked all 114 projected positions to within 1.77 px of the mesh. Neither result verifies the physical depth of the leather. Check motion and texture detail on a physical phone. Other differences remain near the eyelets and welt.

The new [stitch check](PATCH-AUDIT.md#check-the-black-prairie-rear-quarter) passes. The complete review still flags 456 of 1,619 patches across four boots, with 31 at twice threshold. The other three boots have unchanged patch counts. All 87 gallery stops, structural checks and 171 automated tests passed. The shader was also rendered offscreen in OpenGL ES 3.2. The v23 mesh and light map only load for the rear-quarter comparison. Other upper close-ups retain v22 as their baseline.

## v23 · Blacksmith leather and laces

[Black Prairie grain](https://spin-shelf-studio.maxlang.chatgpt.site/patches.html?boot=black&view=side&upper=inside) · [Briar side seam](https://spin-shelf-studio.maxlang.chatgpt.site/patches.html?boot=briar&view=quarter&upper=seam) · [Copper from below](https://spin-shelf-studio.maxlang.chatgpt.site/patches.html?boot=copper&view=quarter&upper=low) · [Lowest lace](https://spin-shelf-studio.maxlang.chatgpt.site/patches.html?boot=black&view=quarter&upper=lace)

Use **Inspect in 3D** to open the selected camera and drag. The lower edge of the eyelet panel is fitted to the vamp with a small free curl by the tongue. The side is smoother through the transition from shaft to toe. The grain now follows three planes in model space. The opening below the last lace no longer folds through itself in the sampled region. The bar lies just above the tongue. The Iron Ranger mesh, photo cameras and shopping interactions are unchanged.

| Finish | Largest stitched-edge separation | Side bend | Grain stretch | Double hits under the lace | Patch flags |
| --- | ---: | ---: | ---: | ---: | ---: |
| Black Prairie | 1.02% → 0.83% | 24.0° → 12.6° | 4.36× → 1.34× | 294 → 0 | 106 → 101 |
| Briar Oil Slick | 2.39% → 0.99% | 41.5° → 10.9° | 6.60× → 1.34× | 292 → 0 | 104 → 100 |
| Copper Rough & Tough | 1.91% → 1.06% | 36.5° → 11.1° | 6.61× → 1.35× | 295 → 0 | 148 → 147 |

See [the structural checks](PATCH-AUDIT.md#check-the-blacksmith-upper) for units, scope and replay. Angles and stretch are the worse of the two side-specific 95th percentiles. The maximum gap is measured from the outside of a fold of finite thickness as a fraction of boot length. These values characterize a model. The original photography cannot measure hidden contact.

All 166 automated tests pass. The browser comparison and rotating view ran on the CPU. A separate OpenGL ES 3.2 run rendered the production shaders at the four inspection angles for each Blacksmith. All 87 gallery stops were rechecked. Complete side outlines changed by at most 0.3 percentage points. The patch report has 463 flags across 1,619 cells, down from 473 across 1,618. There are 31 flags at twice threshold. The additional Copper rear-quarter cell at (256, 512) just clears the area cutoff at the front edge of that view. Check the fit there and the four weak stations at the Briar heel counter on the next independent review. No pale heel patches returned. The existing four independent Black Prairie cut comparisons are unchanged, including the 12 px worst local mismatch for the tied Berlin side view. Verify sustained performance and fine texture on a physical phone.

## v22 · Play shop

[Conveyor](https://spin-shelf-studio.maxlang.chatgpt.site/play.html#belt) · [Mystery box](https://spin-shelf-studio.maxlang.chatgpt.site/play.html#box) · [Cards](https://spin-shelf-studio.maxlang.chatgpt.site/play.html#cards) · [Fitting room](https://spin-shelf-studio.maxlang.chatgpt.site/play.html#room)

The play budget, Bag and Maybe are shared. They persist in local storage when available. Undo lasts until reload. The budget is fictional and separate from the boot resale figures. No sign-in or checkout is involved. The three pocket models have separate moving parts. The daypack, headphones, earbud case and six boots reuse the studio and shelf renderers. Four boots have photo-fitted meshes. The Classic Moc and Lug 2239 use three illustrated views. The flat lay uses the corresponding local thumbnails.

Try the belt first. Pick a boot and use its sole view, then try a small object like the camera. The key question is whether people go back to a piece they put in Maybe once they have tried several alternatives. Test each starting point with the same budget and catalog. Watch for a voluntary second turn, a proposed trade that gets changed, and a saved kit. No analytics are installed.

## v22 · Boot review

[Copper before and after](https://spin-shelf-studio.maxlang.chatgpt.site/patches.html?boot=copper&view=back-quarter&proof=1) · [Sole comparison](https://spin-shelf-studio.maxlang.chatgpt.site/patches.html?boot=copper&view=sole) · [Offline audit](PATCH-AUDIT.md)

The dark outsole filter now scans in from both edges and discards rows containing only a studio shadow before minification. The rear projection follows each Blacksmith's own stitch geometry through the collar and ankle. The mapping in v21 is preserved separately to reproduce the visual comparison. All 87 photo views still pass the existing framing checks. The four aligned source angles per boot below supply an additional 16 full-resolution comparisons at 1024 px.

| Boot | Patches | Review flags v21 → v22 | Longest weak vertical run | Largest pale heel region in sole view | At least 2× threshold |
|---|---:|---:|---:|---:|---:|
| 8111 Amber | 410 | 115 → 115 | 4 → 4 | 0 → 0 | 8 |
| 3345 Black | 401 | 105 → 106 | 4 → 3 | 13 → 0 | 11 |
| 3343 Copper | 404 | 154 → 148 | 14 → 3 | 1,662 → 0 | 6 |
| 3340 Briar | 403 | 110 → 104 | 5 → 1 | 1,669 → 0 | 5 |

All 12 measured heel regions are clear. The Copper collar's longest weak run fell from 12 to 3. Black Prairie has one additional patch flag despite an improvement in the two longest rear gaps. Review that boot first, then inspect the remaining gaps at the Iron Ranger backstay and Briar heel counter. These are warnings from a still render against its fitting images. They need visual review and independent references. The 10 other shelf models have illustration-based previews and lack this measured coverage.

## v21 · Everyday carry and photo registration

[Build a flat lay](https://spin-shelf-studio.maxlang.chatgpt.site/carry.html) · [Walk the EDC aisle](https://spin-shelf-studio.maxlang.chatgpt.site/?gear=1#aisle) · [Compare photos](https://spin-shelf-studio.maxlang.chatgpt.site/quality.html) · [Black Prairie opening](https://spin-shelf-studio.maxlang.chatgpt.site/?boot=black&view=collar&expand=1&snap=1#boots)

### Store

The flat lay uses three starting arrangements, an empty table, five surfaces, 12 new concept illustrations and all 14 boot choices. The EDC aisle and boot detail pages link into the same editable table. The boot resale sample and existing shelf stay intact. The local key `spinshelf.carry.v1` stores the layout. Aisle picks are temporary. The 2400 × 1800 export uses only local artwork. Original product photos load from their hosts on demand in the viewer and audit.

### Photo behavior

- A tap chooses a photo. Releasing a turn never chooses one. Hold to compare, drag to keep turning from the displayed comparison, or use Back to 3D to restore the orbit saved before the first photo. Two fingers pan and pinch. One finger turns unless Pan is explicitly selected. Changing leather restores the explored pose.
- Black Prairie and Amber Harness have opposite native top orientations. Measure the photographed length and center in the source crop. Rotate these with the orbit and use the projected rectangle for zoom, pan limits and resize. The sole's camera scale also follows the roll. Registered details use the actual parent angle.
- Opening and other independent close-ups have separate camera estimates. In particular 3345 Opening is a side view of the foreground boot. The rear boot, tied state, tongue, lace paths and shaft geometry can differ. Review these with the draggable divider.

### Review results

| Model | Whole | Detail | Reference | Whole outline overlap | Exposed base samples before → after |
|---|---:|---:|---:|---:|---:|
| Iron Ranger 8111 | 7 | 8 | 7 | 90.7–97.4% | 352 → 0 of 1,104 |
| Black Prairie 3345 | 4 | 6 | 13 | 92.6–95.4% | 412 → 0 of 1,456 |
| Copper 3343 | 4 | 7 | 11 | 94.7–96.1% | 496 → 0 of 1,456 |
| Briar 3340 | 4 | 9 | 7 | 94.6–95.8% | 487 → 0 of 1,456 |

All 87 photo and render pairs were reviewed. Whole silhouette intersection over union uses a 420 px square and a 50% alpha threshold, including three mirrored views. The metric only covers framing and shape, and the photos also inform the fit. It is not a held-out reconstruction benchmark. The 56 hardware bases were seated against the finished leather. Check low angles near the lower laces and rear seams for differences between the texture and modeled leather.

The twelve shelf previews were also rebuilt and checked at six angles. Upward-facing interior surfaces beneath tall pull tabs now take a shaded edge tone. The ten boots without a fitted model have no photographed tread. Desktop and phone-width browser checks include 390 × 844 and 320 × 640. Physical iPhone multi-touch and frame rate are still unverified. See README for audit replay commands.

## v20 · Drag back into 3D

Start with the [Blacksmith viewer](https://spin-shelf-studio.maxlang.chatgpt.site/?boot=black&expand=1&snap=1#aisle) or [Iron Ranger viewer](https://spin-shelf-studio.maxlang.chatgpt.site/?boot=iron&expand=1&snap=1#aisle). Select a photo, then drag it to resume turning.

- One finger rotates at every zoom level. Dragging a photo exits to 3D as soon as the gesture passes the movement threshold, including after a stationary comparison hold. Two fingers pan and pinch while keeping the photo open. Mouse drag rotates, Shift-drag pans, and the wheel zooms. The four-arrow control explicitly enables one-finger Pan mode; zooming never enables it automatically.
- Calibrated photos and crops from the same camera retain their aligned presentation. Dragging resumes at the displayed camera. Independent close-ups, other shoots and pair scenes open in a framed photo card with their own zoom and pan. Dragging those references resumes the preserved 3D view. The reference card does not pretend an approximate camera is an exact match.
- The audit classified 15 aligned / 7 reference stops for the Iron Ranger, 10 / 13 for Black Prairie, 11 / 11 for Copper, and 13 / 7 for Briar. The same detail name can represent a different shoot, tied state, pair or crop between finishes. Changing leather exits the photo and restores the explored 3D pose. The shopper can explicitly choose a photo for the new finish.
- Photo pan limits use each image's width and height. Anchored zoom uses the actual photo center. Clamped movement is removed from the gesture state so dragging back from an edge responds immediately. Fit photo clears its pan; resizing preserves the view. Hold still for a temporary 3D peek, or use Back to 3D to restore the pose saved before the first photo.
- All 123 automated tests passed. Browser checks at 390 × 844 and 320 × 640 verified photo zoom without automatic Pan mode, explicit photo panning, drag into 3D from aligned and reference photos, matched-camera zoom retention, all three Blacksmith finishes, keyboard photo pan, hold/release, resize/fit and Back to 3D. Touch classification and pinch geometry have automated coverage; physical iPhone multi-touch and frame rate remain unverified.

## v19 · Photo frames

Start with the [Iron Ranger photo frames](https://spin-shelf-studio.maxlang.chatgpt.site/?boot=iron&expand=1&snap=1&view=laces#aisle) or [Blacksmith photo frames](https://spin-shelf-studio.maxlang.chatgpt.site/?boot=black&expand=1&snap=1&view=laces#aisle).

- Releasing a turn keeps the explored 3D angle. The previous automatic snap is gone. The optional **Photo frames** control keeps the existing `snap=1` deep links compatible.
- One full-view frame and up to two nearby detail frames identify available photographs. The details follow mapped physical landmarks. Frames are guides to the photographed subjects, not exact camera frusta. Crowded or off-screen details stay available in the thumbnail strip. The label buttons have 44-pixel minimum hit areas, keyboard activation and explicit mirrored/alternate-pair labels.
- Selecting a frame or thumbnail eases the full projected camera into the shot, then reveals the real photograph. **Back to 3D** restores the angle, zoom and pan from before the first photo. A deliberate turn or interruption adopts the displayed camera, including a registered macro's different camera, so it does not jump to the logical tour angle.
- Photo zoom and pan retain the selected image. Hold-to-compare preserves its registration. Resize rebases both the live pan and the original photo window, and changing Blacksmith leather preserves the original photo zoom reference. Fit photo clears its accumulated pan. Reduced motion skips the glide and fade. Pending photo responses remain abortable.
- All 114 automated tests passed, including six new geometry/camera checks. Browser checks at 390 × 844 and 320 × 640 covered release without snapping, frame selection, Enter/Space activation, whole-photo and macro zoom, pan/fit reset, all three Blacksmith leather switches, resizing, and return to the explored framing. Physical iPhone touch performance remains unverified.

## v18 · Low-angle audit

Check the [Blacksmith arch](https://spin-shelf-studio.maxlang.chatgpt.site/?boot=black&view=arch&expand=1#aisle), [bottom lace](https://spin-shelf-studio.maxlang.chatgpt.site/?boot=black&view=under-laces&expand=1#aisle) or [Iron Ranger](https://spin-shelf-studio.maxlang.chatgpt.site/?boot=iron&view=under-laces&expand=1#aisle). These are 3D inspection cameras. They add no photo stops.

- Four detailed fits. Checked both flanks, low and bottom views, heel and front, in motion and still software renders. The three Blacksmith finishes share a curved underside on the facing and a better seated bottom lace. The 8111 also needed more tongue support. Hidden leather thickness and contact remain estimates. The 3345 has 31,374 vertices and 55,576 triangles.
- Twelve shelf previews. Checked six angles per model, including the Iron Ranger and Blacksmith previews used before the full fits load. The other ten are Captain, Classic Moc, Indy 403, Wallabee Boot, Lug 2239, Comfort Craftsman, 2976 Chelsea, Mountain Light, Premium 6″ and 1460 Smooth. Their three illustrations have no bottom view. The renderer shades the underside with the median sole edge color. Do not infer actual tread from these models.
- Outsole comparison. Checked 8111, 8085, 3345 and 875. Trim edge-connected neutral shadows before filtering dark rubber. Preserve light stitching and the cream wedge. The excluded 9422 photo still fails the outline check.
- Run `node --test` for shadow, lace clearance and projection regressions. Run `node tools/check-facing.mjs` to compare the 3345 with the 35 independent marks. Mean errors remain 1.96, 3.50, 6.71 and 1.89 pixels. These checks do not validate hidden surfaces or device frame rates.

## v17 · Shelf, photo comparison and two more fits

Open the [boot shelves](https://spin-shelf-studio.maxlang.chatgpt.site/#boots). Drag the boot image to Wishlist or drop it on another boot to swap. Swipe labels or gaps to scroll. A ranked shelf switches to **My order** after a swap. Moving across categories relabels them so the headings remain honest. Undo reverses a swap or list move. Sorting by a metric restores the ranking. In My lists, drops across shelves change membership. The 100- and 1,000-pair layouts repeat the same twelve models and their positions change together.

Open any photo link below. The strip highlights the destination while turning. Hold the photo to reveal the underlying 3D estimate and release to restore it. Close-ups from a calibrated camera reuse the crop, pan and scale of the source. Other photos use an approximate focus. The boot has a two-pixel lift in the standalone 3D viewer, with no swing. The shopping shelf keeps its swinging pickup.

| Review link | Distinct tour sources | Stops including crops | Detail stops | Rear-quarter overlap |
| --- | ---: | ---: | ---: | ---: |
| [Iron Ranger 8111 · heel join](https://spin-shelf-studio.maxlang.chatgpt.site/?boot=iron&view=heel-seam&expand=1&snap=1#aisle) | 10 | 22 | 12 | 94.5% |
| [Blacksmith 3345 · back quarter](https://spin-shelf-studio.maxlang.chatgpt.site/?boot=black&view=back-quarter&expand=1&snap=1#aisle) | 11 | 23 | 15 | 95.5% |
| [Blacksmith 3343 · Copper](https://spin-shelf-studio.maxlang.chatgpt.site/?boot=copper&view=back-quarter&expand=1&snap=1#aisle) | 10 | 22 | 15 | 94.7% |
| [Blacksmith 3340 · Briar](https://spin-shelf-studio.maxlang.chatgpt.site/?boot=briar&view=heel-seam&expand=1&snap=1#aisle) | 9 | 20 | 14 | 94.6% |

The overlap figures are the intersection over union of the 3D silhouette and the near boot in a masked, paired US photograph at the actual 600 × 600 viewer placement. The camera and masks were tuned on these images. The previous implementation measured 91.0% for the 8111 and 92.6% for the 3345 using its own masks. This measures alignment during the switch. It does not measure product accuracy, underlying scale or individual threads.

The 8111 now registers the stitches at the join of the side and rear charts separately for each flank. The three Blacksmiths share a flared heel strip. The four fitted forefeet use 4.5 units of modeled lug height in place of 8, with the same footprint. This is an estimate from silhouettes in the shared 872-unit frame. There is no physical depth measurement.

Both added leathers use a [shared fitter](tools/fit-series.mjs) with a [small manifest](tools/blacksmith-series.json). There are no new hand-traced eyelets or seam paths per finish. The materials, gallery roles, secondary sources and paired-shot crops still require review. Only the 3345 has the reviewed tongue fiber treatment. The new SKUs have their own fits and appear through the Blacksmith swatches and next/previous controls. Neither has resale observations in the sample. Check the [replay steps and source credits](README.md#replay-the-two-additional-blacksmith-fits) before extending the family.

All 105 automated tests passed. Rebuilding reproduced the four meshes, their lighting and the generated gallery file byte for byte. Browser checks covered the mobile layouts, model switching, preview and release, hold to compare, shelf and aisle drops, Undo and persistence. Real phone performance and commercial image permissions remain unverified.

## Blacksmith 3345 review links

Open the [lower laces](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=facing#aisle). Tap **3D estimate · Photos** to compare the turn below the lowest eyelet on a tied pair from Red Wing Berlin. Close the photo to return to the same camera. Choose **Inspect detail** to jump to the back of the tongue, the stitching, the hooks or the toe.

| Review | What to look for |
| --- | --- |
| [Back of tongue](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=tongue#aisle) | Short uneven fibers and a rounded cut edge. The collar stays smooth. The rear photo shows a label that is absent in the estimate. |
| [Stitching at the turn](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=eyelet#aisle) | Both dark stitch paths converge above the first pale stitch. Inspect the last eyelet and the shadow under it. |
| [Front quarter](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=quarter#aisle) | Toggle Photo snap without rotating. The US image shows a looser pair. Photos opens the entire frame. |
| [Hardware](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=hardware#aisle) | Check the broad woven laces and three pairs of hooks against the original close-up. |
| [Outsole](https://maxlang.github.io/spinshelf/dist/soles.html#3345) | Select Center, then See photo. Full boot returns to the 3345. |
| [3345 collar](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=collar&perf=1#aisle) and [8111 collar](https://maxlang.github.io/spinshelf/dist/?boot=iron&expand=1&view=collar&perf=1#aisle) | Rotate across the top of the tongue. The meter shows the renderer, adaptive quality and moving frame rate. |

## Earlier 3345 pass

The lower leather starts its turn higher under the last lace, then runs farther down the sides before meeting the seam. The vamp is recessed beneath the fold. The lining material is assigned only to the documented surface. The browser shades a stable, generated fiber pattern with filtered detail during movement. Shadows now taper across the bottom eyelet. The 8111 retains its own geometry, round laces and lining.

The [Red Wing US](https://www.redwingshoes.com/mens/heritage/blacksmith/blacksmith-03345.html) set remains the source for four automatic photo poses and the original material projections. The two [Red Wing Berlin](https://redwingberlin.com/en/products/blacksmith-3345?variant=58555422572926) pictures are separate gallery entries. The photo strip now includes labeled views of this tied pair. The model still uses the US gallery for its textures. Also reviewed the independent [Heddels studio set](https://www.heddels.com/2018/08/red-wing-heritage-3345-blacksmith/) and the [Caine Clothiers overhead](https://www.caineclothiers.com/products/3345-blacksmith-in-black-prairie). The tongue label, lace knots and hidden leather differ in visibility across the sets. No label artwork or supplier photo files were added to the repository. Commercial reuse permission remains unverified.

## Earlier 3345 measurements

Each number below is the mean distance in pixels from hand-marked points on the near leather edge to the projected 3D fold. The source, crop, camera, two eyelet anchors and all 35 marks are in [the fixture](tools/facing-checks.json). Read across each row. The source resolutions, poses and pairs differ.

| Photo | Marks | Previous mesh | Current mesh |
| --- | ---: | ---: | ---: |
| Berlin front | 9 | 12.17 px | 1.96 px |
| Heddels front | 9 | 8.57 px | 3.50 px |
| Berlin side | 9 | 7.04 px | 6.71 px |
| US side | 8 | 1.85 px | 1.89 px |

The front improved in both sets. The US side is effectively unchanged and the Berlin side still has up to 12 px of error. These are local checks on reviewed photos. They cannot resolve physical dimensions, manufacturing differences, every stitch or hidden geometry. The [previous mesh](https://github.com/maxlang/spinshelf/blob/c909cc6c98ad60427561b821f95fdad03fb70bd5/dist/assets/black.bin) can be passed to the same checker.

The earlier US front-quarter silhouette measured **93.6% intersection over union**. The foreground boot was manually isolated. The camera was selected against the outline, then the masks were centered and uniformly scaled. That view was excluded from geometry generation and material sampling. It also served for visual review.

The software motion test compares the upper edge to a supersampled still at 90 positions over 20 angles on a simulated 390 × 610 viewport. Mean absolute frame-to-frame change in edge error on High fell from 0.163 to 0.093 CSS pixels for the Blacksmith. The Iron Ranger measured 0.105. This is an outline stability measurement. Physical phone performance remains untested.

The 3345 mesh uses 770,196 bytes plus 31,262 bytes for vertex visibility. That is 83,976 additional bytes over the previous build before compression. The 65,536-byte fiber tile is generated locally. The figures exclude decoded geometry, photo textures, render buffers and GPU copies.

## How to scale this

Use two independent decisions. First choose what the source material and permitted uses support. Then let Auto adjust motion cost on the device. A faster phone cannot establish the shape of an unseen pocket or supply missing construction details.

| Catalog evidence and permission | Shopper experience |
| --- | --- |
| Sparse photos, unusual shape, or unverified hidden features | Offer a photo navigator. A stylized proxy can guide turns to real views when available. Keep missing angles explicit. |
| A known family and reliable silhouettes | Build a clearly identified approximate preview from the category template. Exclude unverified details. |
| A verified variant with close-ups and cross-angle checks | Use the premium browser fit. Cache geometry and lighting per variant, match approved materials by panel, and keep original photos within reach. This is the current 3345 target. |
| Consistent calibrated capture or a validated manufacturer model | Evaluate photorealistic rendering with withheld angles and blind human comparisons. Keep a photo path for details that fail. |

These are routing recommendations. The current catalog contains four fitted boots and ten illustrated previews. Photo snap is available on the fitted boots. Standalone navigation for arbitrary objects, an automatic catalog router and photorealistic capture remain future work.

1. Record SKU, color, revision, side, tied state, source and allowed uses separately for display, fitting and textures. Deduplicate syndicated photos. Reserve an entire camera set before tuning.
2. For the next compatible boot, freeze the shared renderer and measurement code. Time landmark entry, mask edits and material review. Check both sides of the folded leather, hardware counts and local seam registration. A missing angle remains unknown.
3. Include an unrelated backpack with unusual pockets as a control. Check that the fallback never invents a zipper or a hidden compartment. Measure false approvals alongside the percentage of products that pass.
4. On a physical iPhone and a slower device, spin for 30 seconds in Auto, stop, zoom to the laces and switch repeatedly between photos and boots. Log slow frames, quality changes, time to sharpness and any reloads.

## Rebuild

Run `node tools/make-iron.mjs`, `node tools/bake-light.mjs`, `node tools/make-black.mjs`, `node tools/fit-series.mjs "$WORK" --fetch`, `node tools/check-facing.mjs`, `node tools/check-collar.mjs --boot=black`, `node tools/check-collar.mjs --boot=iron` and `node --test`. The [README](README.md) includes the optional original-photo replay. After changes, run `sh package-source.sh` and keep both hosted copies and the source download on one revision.
