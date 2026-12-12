# Spinshelf handoff · December 12, 2026

## Where to start

Open the [Blacksmith 3345 front quarter](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=quarter#aisle). Tap **Photo snap** and wait for **Photo · Quarter**. Toggle it again without moving the shoe. Look at the tongue, the lower lace crossing, the corner where the seams meet and the curve up to the toe. The original is cropped to the near boot. **3D estimate · Photos** opens the full frame with both boots.

| Review | What to look for |
| --- | --- |
| [Blacksmith hardware](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=hardware#aisle) | The broad laces, three pairs of brass-colored hooks and the leather edge. Open Photos for the original close-up. |
| [Blacksmith lower eyelets](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=eyelet#aisle) | Check the lifted facing and the curved dark stitch above the pale side seams. |
| [Blacksmith outsole](https://maxlang.github.io/spinshelf/dist/soles.html#3345) | Select Center, then See photo. Full boot should return to the 3345. |
| [Blacksmith collar](https://maxlang.github.io/spinshelf/dist/?boot=black&expand=1&view=collar&perf=1#aisle) | Rotate slowly past the top of the tongue and the rear lip. The meter shows the renderer and moving quality. |
| [Iron Ranger collar](https://maxlang.github.io/spinshelf/dist/?boot=iron&expand=1&view=collar&perf=1#aisle) | The 8111 remains a separate reference for the same motion check. |

## What is implemented

The viewer supports two fitted products and ten illustrated previews. The Iron Ranger 8111 retains its cap, round laces and original geometry. The Blacksmith 3345 has a separately fitted plain toe, leather facings, flat laces, hardware, heel and tread. Both use the same orbit controls, adaptive motion quality, higher-resolution stills and fallback renderer. The 3345 has four unmirrored photo poses. Unsupported directions stay in 3D.

The geometry, per-vertex lighting and source code are in the repository. The viewer fetches the original photos on demand. Photo availability depends on the image hosts. The 3345's 689,388-byte mesh and 28,094-byte light map exclude those downloads and decoded texture memory.

## How to interpret the checks

The 3345 outline overlaps the foreground boot in the front-quarter photo by **93.6%** using intersection over union. The image was excluded from geometry generation and texture sampling. Its hand-drawn mask separates two overlapping boots. Camera yaw and tilt were selected against that outline. The two silhouettes are centered and scaled uniformly by their longest side. The image also served for visual review. This is a repeatable comparison of one projection. It cannot establish surface accuracy, fit, leather color or the path of an individual stitch.

The software motion check samples 90 positions on the upper outline at 20 camera angles on a simulated 390 × 610 viewport. Mean absolute change in edge error between frames was 0.163 CSS pixels on High for the Blacksmith and 0.105 for the Iron Ranger. This measures edge stability against a supersampled still. It gives no phone frame-rate estimate.

## Next work

1. Check sustained motion on a physical iPhone. Use Auto, spin for 30 seconds, stop, zoom to the lower laces, then alternate boots and photos several times. Record the renderer, frame rate, quality changes and any tab reload. Repeat on a slower device. Physical phone testing remains open.
2. Check the tongue profile, inner side, heel strip, lace tension and hook reflections against additional same-SKU photos. The hidden surfaces and relief depths are estimates. The side lighting still affects the projected leather. Prefer original product photography for purchase-critical details.
3. Before another boot, freeze the measurement code. Use a compatible round-toe boot and record the manual work separately for landmark selection, masks and projection coordinates. Keep a second view entirely out of visual tuning for a final check. A different closure or sole pattern needs its own review. Keep the illustrated fallback until these checks pass.

## Rebuild

Start from the current main branch of [maxlang/spinshelf](https://github.com/maxlang/spinshelf). Run `node --test`, `node tools/make-black.mjs`, `node tools/check-collar.mjs --boot=black` and `node tools/check-collar.mjs --boot=iron`. The [README](README.md) has the optional source-photo replay, asset locations and release procedure. After changes, regenerate the source download with `sh package-source.sh`. Keep the two hosted copies and the download on the same revision.
