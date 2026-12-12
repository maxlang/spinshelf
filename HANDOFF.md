# Spinshelf handoff · December 12, 2026

## Start with the Blacksmith 3345

Open the [lower laces](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=facing#aisle). Tap **3D estimate · Photos** to compare the turn below the lowest eyelet on a tied pair from Red Wing Berlin. Close the photo to return to the same camera. Choose **Inspect detail** to jump to the back of the tongue, the stitching, the hooks or the toe.

| Review | What to look for |
| --- | --- |
| [Back of tongue](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=tongue#aisle) | Short uneven fibers and a rounded cut edge. The collar stays smooth. The rear photo shows a label that is absent in the estimate. |
| [Stitching at the turn](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=eyelet#aisle) | Both dark stitch paths converge above the first pale stitch. Inspect the last eyelet and the shadow under it. |
| [Front quarter](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=quarter#aisle) | Toggle Photo snap without rotating. The US image shows a looser pair. Photos opens the entire frame. |
| [Hardware](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=hardware#aisle) | Check the broad woven laces and three pairs of hooks against the original close-up. |
| [Outsole](https://maxlang.github.io/spinshelf/dist/soles.html#3345) | Select Center, then See photo. Full boot returns to the 3345. |
| [3345 collar](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=collar&perf=1#aisle) and [8111 collar](https://maxlang.github.io/spinshelf/dist/?boot=iron&expand=1&view=collar&perf=1#aisle) | Rotate across the top of the tongue. The meter shows the renderer, adaptive quality and moving frame rate. |

## What changed

The lower leather starts its turn higher under the last lace, then runs farther down the sides before meeting the seam. The vamp is recessed beneath the fold. The lining material is assigned only to the documented surface. The browser shades a stable, generated fiber pattern with filtered detail during movement. Shadows now taper across the bottom eyelet. The 8111 retains its own geometry, round laces and lining.

The [Red Wing US](https://www.redwingshoes.com/mens/heritage/blacksmith/blacksmith-03345.html) set remains the source for four automatic photo poses and the original material projections. The two new [Red Wing Berlin](https://redwingberlin.com/en/products/blacksmith-3345?variant=58555422572926) pictures are separate gallery entries. They are loaded on demand, with attribution. They never replace a view automatically or supply a texture. Also reviewed the independent [Heddels studio set](https://www.heddels.com/2018/08/red-wing-heritage-3345-blacksmith/) and the [Caine Clothiers overhead](https://www.caineclothiers.com/products/3345-blacksmith-in-black-prairie). The tongue label, lace knots and hidden leather differ in visibility across the sets. No label artwork or supplier photo files were added to the repository. Commercial reuse permission remains unverified.

## Local evidence

Each number below is the mean distance in pixels from hand-marked points on the near leather edge to the projected 3D fold. The source, crop, camera, two eyelet anchors and all 35 marks are in [the fixture](tools/facing-checks.json). Read across each row. The source resolutions, poses and pairs differ.

| Photo | Marks | Previous mesh | Current mesh |
| --- | ---: | ---: | ---: |
| Berlin front | 9 | 12.17 px | 1.96 px |
| Heddels front | 9 | 8.57 px | 3.50 px |
| Berlin side | 9 | 7.04 px | 6.71 px |
| US side | 8 | 1.85 px | 1.89 px |

The front improved in both sets. The US side is effectively unchanged and the Berlin side still has up to 12 px of error. These are local checks on reviewed photos. They cannot resolve physical dimensions, manufacturing differences, every stitch or hidden geometry. The [previous mesh](https://github.com/maxlang/spinshelf/blob/c909cc6c98ad60427561b821f95fdad03fb70bd5/dist/assets/black.bin) can be passed to the same checker.

The US front-quarter silhouette still measures **93.6% intersection over union**. The foreground boot was manually isolated. The camera was selected against the outline, then the masks were centered and uniformly scaled. That view was excluded from geometry generation and material sampling. It also served for visual review.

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

These are routing recommendations. The current catalog contains two fitted boots and ten illustrated previews. Photo snap is available on the fitted boots. Standalone navigation for arbitrary objects, an automatic catalog router and photorealistic capture remain future work.

1. Record SKU, color, revision, side, tied state, source and allowed uses separately for display, fitting and textures. Deduplicate syndicated photos. Reserve an entire camera set before tuning.
2. For the next compatible boot, freeze the shared renderer and measurement code. Time landmark entry, mask edits and material review. Check both sides of the folded leather, hardware counts and local seam registration. A missing angle remains unknown.
3. Include an unrelated backpack with unusual pockets as a control. Check that the fallback never invents a zipper or a hidden compartment. Measure false approvals alongside the percentage of products that pass.
4. On a physical iPhone and a slower device, spin for 30 seconds in Auto, stop, zoom to the laces and switch repeatedly between photos and boots. Log slow frames, quality changes, time to sharpness and any reloads.

## Rebuild

Run `node tools/make-black.mjs`, `node tools/check-facing.mjs`, `node tools/check-collar.mjs --boot=black`, `node tools/check-collar.mjs --boot=iron` and `node --test`. The [README](README.md) includes the optional original-photo replay. After changes, run `sh package-source.sh` and keep both hosted copies and the source download on one revision.
