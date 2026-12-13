# Local boot review

This diagnostic compares the still renderer with the same sources used for fitting. It can locate a change, including a flaw inherited from the photograph. It cannot establish the accuracy of hidden surfaces, validate every stitch or predict the GPU image in motion.

## Blacksmith fit lab

Run `node --test fit-lab.test.js` for the standalone geometry and photo projection checks. With the private 1200 px gallery, the Berlin rear reference and the existing `required.json` manifest, run `node tools/fit-audit.mjs /path/to/photos`. Add `--solve` to try more camera adjustments from the saved poses. The search tries yaw, pitch, focal length and roll at quarter resolution. It prints proposed cameras without changing the checked-in calibration. Review both the final image and numbers at full resolution.

The v25 study uses the 3345 front quarter as an input for landmark calibration. That image remains excluded from the original v24 fitting pipeline. All six registered comparisons below are in-sample. Each score is the mean Euclidean distance in the original 1024 px audit frame from a manually marked hook or eyelet center to the corresponding projected ring center. The silhouette number is the intersection over union of the two foreground masks using the interaction renderer. More overlap is better. Small changes in threshold or edge pixels can affect the last decimal place.

| Leather and pose | Store error | Camera only | Refit error | Store overlap | Refit overlap |
| --- | ---: | ---: | ---: | ---: | ---: |
| Black Prairie, back quarter | 11.38 px | 10.51 px | 5.44 px | 95.56% | 96.86% |
| Black Prairie, front quarter | 31.85 px | 16.61 px | 5.28 px | 92.86% | 92.85% |
| Black Prairie, side | 11.10 px | 4.60 px | 3.77 px | 95.36% | 96.19% |
| Briar, back quarter | 16.62 px | 12.14 px | 4.59 px | 94.48% | 96.15% |
| Briar, front quarter | 21.47 px | 9.07 px | 5.59 px | 95.06% | 95.47% |
| Briar, side | 12.28 px | 5.49 px | 3.07 px | 95.33% | 96.15% |

Rear-quarter axis direction improved from 1/7 to 7/7 on both boots. Recalibrating the old camera alone left it at 1/7. Facing the camera does not guarantee that the fitting is unobstructed. The two boots also pass the geometric checks for rim contact, panel lift, bend, grain stretch and support under the lowest lace.

The Black Prairie heel has two additional tests. The first finds the brightest thread in 27 neighboring windows of a 582 × 412 still and measures the largest vertical jump. The result went from 16 px to 4 px. The dimmest peak went from 197 to 182 on a 255 scale. The second compares 21 points across the stay with a tied pair photographed by Red Wing Berlin. The detector subtracts the straight line through the endpoints and divides the height by the span between the two panel edges. Root mean square deviation fell from 1.92% to 1.27% of that span. The Berlin photo was not used to texture the heel or solve the camera. This check measures the shape of the row only. Individual stitches and leather depth can still differ.

### Why try a photo mesh

[Waechter, Moehrle and Goesele](https://download.mmag.hrz.tu-darmstadt.de/media/FB20/GCC/paper/Waechter-2014-LTB.pdf) describe ghosting when photographs are misregistered. [Debevec, Yu and Borshukov](https://pauldebevec.com/Research/VDTM/abstract.html) use geometry to decide which photographs can supply a surface. In this prototype one photograph supplies the visible color. The fitted depth buffer provides the distance along each ray. The seven landmarks locally register that depth lookup. The app extrapolates uncovered depths, smooths the depth grid and triangulates it. A software rasterizer projects the triangles with a depth test during movement. The source view is a construction constraint. Its pixel similarity has no value as a reconstruction score.

The small 9° horizontal and 6° vertical limits are design choices. Back surfaces remain absent and highlights move with the leather. [Google Research’s shoe visualization work](https://research.google/blog/bringing-3d-shoppable-products-online-with-generative-ai/) suggests a path to additional views from sparse inputs. A generated angle can invent a seam or hardware. Test any generated view against a withheld photograph before using it to make product claims. A further option for the full model is [joint mesh, material and lighting optimization](https://nvlabs.github.io/nvdiffrec/). Neither neural approach ran in this experiment.

## Check the Blacksmith upper

Run `node tools/check-upper.mjs --check` without any photos. Add `--export` to update the numeric comparison after review. Run `node --test upper.test.js` to verify the recorded values and to inject a lifted and then a buried stitch. A failing check returns status 2. Missing parts or insufficient coverage stop the audit. The separate photo review below still checks the four original views.

The checker decodes the released mesh. All three Blacksmiths share the same construction and coordinate system. A boot is 872 units long. The largest connected surface must be the continuous upper. Distances use that surface alone so the return on the underside of the flap cannot hide a gap. Confirm this assumption, the position of the last bar and the seam landmarks before adapting these thresholds to another last.

| Check | Measurement | Reason to inspect |
| --- | --- | --- |
| Stitched edge | Find the shortest distance from 17 points per side to the upper triangles. Cast lateral rays to check whether the edge is buried. Leave the unstitched lip and blended tail out. | A crossing or a distance above 1.25% of length. The outer fold includes leather thickness. |
| Side bend | Trace outer depth at 4-unit intervals in a 240 × 144 window on each flank. Take the absolute change of slope between consecutive 8-unit segments along the height. | The 95th percentile exceeds 15° or there are fewer than 1,700 usable samples on either side. |
| Grain stretch | Compare the fastest and slowest sampling rates in each local tangent plane. For three projections use their normal-weighted mean squared rates. This estimates distortion of the mapping before filtering and shading. | The 95th percentile exceeds 2× on either side. |
| Throat and lace | Cast 840 rays from above the space between the two free lips. Check vertical clearance at the central vertices of the last lace. | A ray hits two layers of the continuous upper, or the minimum clearance is outside (0, 3] units. |

These thresholds are review settings calibrated against known defects. A short crease can fall below a percentile. Look at the same camera in both columns, inspect the original photo, then drag through nearby angles. Compare on a phone as well. The archived v22 meshes, visibility maps and prior grain calculation stay in the diagnostic path. The current side comparison reuses the same source images. The rear and sole panel separately replays the v21 mapping on today's mesh.

## Check the Black Prairie rear quarter

Use the source folder described below. The targeted check is also included in the complete review.

```sh
node tools/patch-audit.mjs /tmp/boot-sources /tmp/quarter --id black --check-quarter
node --test quarter.test.js
```

The 3345 rear photo has 19 identified cream dashes below the bottom eyelet. The original 1200 px image supplies the centers in `tools/quarter-check.mjs`. Re-measure them if the camera or source changes. For each one, follow the local direction of the seam. Sample an 11 px strip across its normal in the 1024 px registered image. The center of the light thread is the brightness-weighted position around the strongest peak above 110 on a 0–255 scale. Search up to 4 px from the reference landmarks and 22 px in the render. The wider search allows a displaced row to be measured without extending into the welt.

- Require an observable reference at every station. Flag a missing thread, displacement above 3 px, or light energy below 32% of the reference. Check both the still and motion rendering paths.
- Measure the 95th percentile of luminance 5–11 px on either side of each detected center. Flag the station if this exceeds the matching photo by more than 30 levels. Centering the bands separately keeps a shifted white stitch from being counted as excess shine.
- Find each reference dash on one upper triangle in the new texture coordinates. Require at least 85% weight from the rear photo. Project those surface positions through six nearby cameras and trace the rendered thread again. Missing or displaced stations fail. These are motion checks against the model's prediction. They add no independent photographs.
- The saved v23 mesh supplies the old reading for this targeted comparison. The ordinary patch counts still compare with the chosen baseline. `--check-quarter` exits with code 2 for failed stitch checks independently of unrelated patch flags. A missing or ambiguous mapping stops the audit. The 3D test also checks for a jump in spacing. Synthetic regressions cover an isolated bend, a missing dash, a bright band and an absent reference.

## Run a review

Use Node 24 and `sharp` as in [the photo review setup](README.md#review-photo-alignment). Choose private working folders **outside** the checkout. The first command below creates a manifest and stops until the original files are in place. Populate `required.json`'s listed relative filenames with the unmodified originals, then repeat that command.

```sh
node tools/audit-photos.mjs /tmp/boot-sources
node tools/patch-audit.mjs /tmp/boot-sources /tmp/before
# After editing the renderer, repeat against the same sources and poses.
node tools/patch-audit.mjs /tmp/boot-sources /tmp/after --baseline /tmp/before/metrics.json
node --test patch-audit.test.js
```

Open `/tmp/after/index.html` locally. Choose a boot, then a camera. Click an orange cell to see its photograph and render at the same scale, with the strongest mismatches first. Use **Show review boxes** to check the silhouettes without overlays. The table below each view includes unflagged cells. The named seam cards show the weakest continuous run. The heel strip includes two extra rendered views.

- Keep both review folders private. They contain supplier photographs and textured renders. The report makes no network requests. The separate `summary.json` contains only aggregate measurements.
- `metrics.json` stores individual measurements, original-photo center coordinates, camera angles, source hashes and seam stations. Baseline mode rejects changed photo bytes, policy or registration. If a new fit changes the camera framing, review the two runs separately and establish a fresh baseline.
- Use `--id copper` for one finish. `--policy thresholds.json` accepts a partial override such as `{"deltaE":18,"weakRun":4}`. The active policy is saved with the results. `--check` exits with code 2 after writing the report if **any** patch, seam or heel needs review, or coverage is incomplete. Ordinary runs allow review findings. Invalid inputs are errors in either mode.

## Interpret the measurements

The square 1024 px frame follows the viewer's fitted pose and crop. The four views are the side, front quarter, rear quarter and outsole. Mirrored copies and duplicate detail crops add no independent samples. Alternate shoots, unmatched angles and hidden surfaces stay out of the grid.

| Check | Default review trigger |
| --- | --- |
| Shape | The two foreground masks disagree on at least 35% of their union in a cell. |
| Color | The two mean colors differ by at least 16 ΔE76 in D65 Lab. The mean uses linear RGB on shared interiors. Positive ΔL means a brighter render. |
| Lost or added lines | At least 82% of narrow light or dark ridge pixels lack a compatible line within ±4 px. Each direction needs 80 ridge pixels. Laces, tread and grain can trigger this too. |
| Rear stitching | Three consecutive stations retain less than 55% of visible source contrast. Stations are 8 px apart. A paired dark-line check follows the backstay. Two crosswise traces follow the collar and heel counter. |
| Pale heel edge | A light neutral region of 60 or more connected pixels touches the heel edge. This catches a studio shadow baked into dark rubber even if the same shape appears in the source. Recalibrate for a light sole. |

A 64 × 64 px cell needs 16% foreground in either mask combined. Color additionally needs 10% shared interior. A missing value means too little evidence. The highest ratio to a threshold determines each cell's priority. Multiple categories can flag the same cell. The seam and heel checks are counted separately. A weak run counts measurement stations, **not** missing stitches.

Inspect aligned pairs before adjusting materials. A one-sided outline mismatch can come from a wrong crop, camera or mask. Lighting changes can dominate ΔE. Check the original outsole for shadows before interpreting its edge. Zero detected heel pixels applies only to the three sampled regions. The synthetic tests cover known local defects and clean controls. The cutoffs still require human calibration.

## Onboard another boot

1. Identify the precise pair and finish. Check construction against a template, including toe cap, facing, heel, tread and hardware. Reserve a distinct photograph or angle for an independent check before fitting.
2. Fit the side and outsole, verify quarter-view registration, then confirm the material crops, near-boot mask and camera angles for this SKU. Use the [existing fit workflows](README.md#replay-the-two-additional-blacksmith-fits). Update `tools/patch-render.mjs` when the material layout changes.
3. Trace the actual rear photograph in `tools/patch-seams.mjs` using original source pixel coordinates. Give the vertical path increasing y and crosswise paths increasing x. Verify heel regions for all three poses. The coverage indicator needs four views, 100 tested cells, a sole and three observable traces.
4. Inspect high-priority cells and long seam gaps. If several views show the same structural error after camera correction, revise the mesh or create a different template. For local defects, adjust the relevant mask, material projection or seam. Replay all finishes sharing that code.
5. Compare against the reserved reference and inspect a full orbit on the actual viewer. Record which parts remain inferred. A complete coverage count alone cannot approve a new model.

## Publish a numeric comparison

After reviewing **all four** current fits with the same baseline, run `node tools/patch-export.mjs /tmp/after/metrics.json`, then `node --test`. The compact file contains numeric differences and trace coordinates. It excludes image bytes and source hashes. Never copy the offline report into the site or its source archive.

On `patches.html`, choose a boot and an angle. Use **Map** to see the surface without overlay marks. The linked crops follow clicks on either image. Use the arrows to move down the list by the highest ratio to a limit. Line and color checks can be blank when foreground overlap is low. A patch can pass all four checks and still contain an individual weak seam sample. Conversely, removing an unwanted shadow can increase the measured color difference from a photo that contains that shadow.

**Rear stitching and heel** loads the archived v21 texture mapping in `dist/patch-reference.js` on demand, then compares it with current mapping on the same geometry. It covers the upper rear seam, underside and arch. Update that reference and the numeric baseline together when changing baselines. Do not use this replay to measure changes to mesh geometry.
