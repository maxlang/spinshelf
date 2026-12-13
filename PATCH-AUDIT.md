# Local boot review

This diagnostic compares the still renderer with the same sources used for fitting. It can locate a change, including a flaw inherited from the photograph. It cannot establish the accuracy of hidden surfaces, validate every stitch or predict the GPU image in motion.

## Laces and stitching, v28

Open [Black Prairie face-on](fit.html?boot=black&focus=front) or [Briar from behind](fit.html?boot=briar&focus=heel). Toggle **Laces & stitching** while rotating the boot or stepping through the fit. The camera stays put. [Previous part fit](fit.html?boot=black&focus=front&sewn=off) reproduces the step 6 baseline. **Photo** in these close-ups shows a different pose. The store viewer still uses its original boot.

The most useful comparison was a failed fix. Pushing every lace out of the leather independently made several crossings worse. In the second trial the lower lace is fitted first, then the upper lace clears both the lower one and the leather. Contact shadows use the new positions to show which strand passes under the other.

### Contact checks on the mesh

These are minimum signed gaps at step 6, in model coordinates with 872 units along the length of a boot. Positive means separated along the instep direction. A negative value means the expected depth order fails somewhere. The numbers describe local extrema, which can include parts hidden from the camera.

| Leather | Trial | Leather gap | Crossing gap | Spans violating leather clearance |
| --- | --- | ---: | ---: | ---: |
| Black Prairie | Previous part fit | −11.433 | −1.501 | 14 of 14 |
| Black Prairie | Lift over leather alone | 0.701 | −5.718 | 0 of 14 |
| Black Prairie | Solve both contacts | 0.701 | 0.622 | 0 of 14 |
| Briar | Previous part fit | −11.044 | −1.859 | 14 of 14 |
| Briar | Lift over leather alone | 0.700 | −6.600 | 0 of 14 |
| Briar | Solve both contacts | 0.700 | 0.621 | 0 of 14 |

Each of 14 free spans has 21 sections. Project the triangles perpendicular to a fixed instep direction, then test the depth order at projected vertices and edge intersections of overlapping triangles. These locations include the extrema of the linear depth difference over each complete overlap. Move each whole section along the instep subject to clearance bounds, diffuse the lift along the strand and transport its normals. Apply the compact result to the actual mesh and repeat the check. Both leathers pass at all seven fit stages.

The leather test covers sections 2 through 18. The crossing test covers the six Xs and the center of the last bar over the two diagonals. It excludes intentional contacts at a shared eyelet, the hook wraps and other unmodeled interactions. This is a directional test on a static mesh. It gives no bound on Euclidean clearance during motion, slack, the underside of the tongue or the quality of a knot.

### Heel checks on the render

A bright ridge can stay inside every inspection window while the dashes merge into a streak. The new test detects bright segments on a textured 860 × 250 render and measures the standard deviation of center-to-center pitch divided by the mean. Lower values indicate more regular spacing in that view. Perspective naturally changes the oblique result.

| Leather | Rear view, previous → sewn | Oblique rear, previous → sewn |
| --- | ---: | ---: |
| Black Prairie | 34.7% → 6.3% | 54.5% → 17.6% |
| Briar | 40.5% → 6.9% | 41.6% → 13.7% |

The separate Black Prairie heel check compares a 21-station arc with the Berlin reference. Its RMS deviation falls from 1.28% to 0.68% of the panel width. The largest step across adjacent 10 px windows falls from 4 to 2 px. That reference informed the shape, so this checks agreement with a known example. There is no equivalent matched Briar arc. All six fitted views retain seven camera-facing hardware sites, with outline overlap between 95.13% and 97.86%.

Inside a narrow band, neighboring material from the same source chart fills the old light stitch. The new line uses a single approximate surface-distance coordinate around the heel, including the chart boundaries. Each segment has a rounded end, a puncture and a soft contact shadow. Two dark rows on each side follow interpolated paths measured separately for each leather. A synthetic swatch test verifies that the two rows stay separate over 300 heights on each side. This layer is shaded on the surface. Its stitches have no independent silhouette. The swatch test cannot detect a stray photographic highlight, and regular spacing alone does not establish fidelity.

### Reproduce

Run from the project root. The first two commands need only the checked-in models and Node. The last command uses the private reference set and Sharp described below.

```sh
node --test fit-threads.test.js fit-parts.test.js fit-lab.test.js fit-loading.test.js
node tools/comparison/fit-threads.mjs
node tools/fit-audit.mjs "$photos" --sewn
```

Use `node tools/comparison/fit-threads.mjs --write` to regenerate the 14 routes at each step after fitting either last. The checker also reruns the failed independent-lift trial. Only numeric section offsets and procedural materials ship with this experiment.

### Research behind the trials

- [Discrete Elastic Rods](https://www.cs.columbia.edu/cg/rods/) motivated keeping a material frame along the cord and transporting it through bends.
- [Codimensional Incremental Potential Contact](https://ipc-sim.github.io/C-IPC/file/paper.pdf) informed the separate clearance constraints for slender strands and neighboring surfaces.
- [Stitch Meshes for Modeling Knitted Clothing with Yarn-level Detail](https://research.cs.cornell.edu/stitchmeshes/) motivated defining the path on the garment before rendering its yarn detail.

The lab borrows those modeling ideas. It implements a small static solve and a surface shader. The papers' full rods, dynamics and yarn simulations are outside this implementation.


## Iterative Blacksmith fit, v26

Open [Black Prairie, front quarter](fit.html?boot=black&view=quarter&mode=parts&step=6&sewn=off) or [Briar under the last lace](fit.html?boot=briar&focus=lace&mode=parts&step=6&sewn=off). Replay shows six accepted updates from the v25 refit. **Lock camera** keeps the starting lens and angles, with the usual automatic framing. **Finish** switches the final material correction on and off. The store still uses its original model. The site ships numeric controls, with no added photo files.

### What changed

The fit uses a shared volume around each individual boot. Thirty-eight overlapping controls move the tongue, quarters, toe box, vamp, welt, heel and the rows of fittings. A connected piece of leather and its trim follow the same displacement. The optimizer estimates 114 movement coefficients and 12 camera parameters per boot. The controls describe a continuous deformation of the existing last. They cannot invent a missing panel or change how the boot is sewn.

At each iteration, intersect the projected triangle edges with horizontal and vertical scan lines spaced five pixels apart. Keep the extrema and sample the signed distance to the foreground mask at each one. Combine the robust contour cost with squared distances to seven hand-marked metal centers in each photograph. Estimate a damped Gauss–Newton step while holding the active edges fixed. Recompute visibility, framing and the whole cost before accepting a step. Try shorter steps on a rejected update. Only the **joint** cost has to decrease. Individual view errors can rise.

The prior penalizes first-order edge strain, with greater stiffness for metal and the sole. This is a local approximation to stretching. It does not simulate leather under load. Constrain the previously calibrated backstay, smooth the transition into the surrounding quarter, transform normals by the cofactor and keep shading charts in their original material coordinates. After each step, extend only the recessed metal stems as needed to leave at least 0.1 profile units of rim contact. The visible crown stays in place. The shell, both panel edges, all 14 fitting rims, the lower cord and Briar cut edge are checked on the packed mesh at **every** step.

For the final finish, use the renderer's depth at visible samples to recover 3D positions. Robust ridge regression estimates broad RGB offsets in the shared basis. A second solve measures the render response to a directional toe highlight and fill light on the facing and laces. The highlight tracks surface normals as the shoe turns. This is a limited lighting model. Exposure and leather color can still be confused.

### Results at 1,024 px

All six of these registered images contributed to the solve. Each row gives the v25 start and v26 finish. Hardware error is the mean Euclidean distance to seven marked ring centers. Overlap is foreground intersection over union. RGB error is mean absolute channel error on pixels with both alpha values over 240, in 8-bit levels. Scores use the software interaction renderer.

| Leather and pose | Hardware px | Outline overlap | RGB error |
| --- | ---: | ---: | ---: |
| Black Prairie, back quarter | 5.44 → 2.51 | 96.86% → 97.73% | 15.76 → 13.66 |
| Black Prairie, front quarter | 5.28 → 1.81 | 92.85% → 95.56% | 24.32 → 21.94 |
| Black Prairie, side | 3.77 → 1.76 | 96.19% → 97.63% | 19.88 → 18.75 |
| Briar, back quarter | 4.59 → 1.62 | 96.15% → 96.83% | 19.01 → 18.79 |
| Briar, front quarter | 5.59 → 1.35 | 95.47% → 97.23% | 25.51 → 23.89 |
| Briar, side | 3.07 → 1.87 | 96.15% → 97.71% | 19.42 → 18.69 |

The average center error fell from 4.62 to 1.82 px. The final shape and cameras alone changed mean RGB error from 20.65 to 20.75. The material pass reduced it to 19.29. Fixing the lens and angle at the old values gives an important counterexample. On the Black Prairie front quarter the new shape alone measures 7.28 px, worse than the 5.28 px start. The displayed gain depends on fitting both camera and shape.

### Front-quarter stitch check

The side photo carries a broad reflection on the leather beside the pale seam. It can resemble a second bright row when viewed obliquely. The v26 finish follows the main thread in the side photo coordinates and lets the surrounding reflection fall away as the camera turns. The dark stitch holes remain. This addresses the extra shine under the laces. The spacing of individual stitches and the drape of the cord can still differ.

The bake compares the same front-quarter view with and without this correction. It finds bright thread columns in the uncorrected image, then measures the same 46-pixel vertical windows in each render against the photograph. The score uses mean absolute error of the RGB average. In the table, adjacent brightness is the mean of the brightest samples 5 to 15 px away from each original peak. Reject a correction if error or adjacent brightness fails to fall, or if less than 90% of the original peak brightness survives.

| Leather | Columns | Window error | Main thread brightness | Adjacent brightness |
| --- | ---: | ---: | ---: | ---: |
| Black Prairie | 124 | 31.85 → 23.61 | 194.21 → 186.20 | 96.55 → 59.33 |
| Briar | 153 | 33.75 → 27.62 | 195.69 → 184.61 | 127.65 → 96.63 |

### Checks outside the objective

- Withhold the first and last eyelets from the incremental solve in every view. Mean error on these 12 observations falls from 5.78 to 5.36 px. Three of the six view pairs get worse. All silhouettes are still used.
- Withhold both the side mask and its seven targets from the incremental solve and freeze its starting camera. Black Prairie side error rises from 3.77 to 8.58 px and overlap falls from 96.19% to 95.88%. Briar side error rises from 3.07 to 5.14 px even though overlap improves from 96.15% to 96.81%. These photographs already contributed to v25. Neither test establishes performance on a new shoe.
- The first unconstrained fit degraded the white heel seam. After protecting the backstay, the 27-window Black Prairie test retains a 4 px maximum jump and minimum peak of 182. Deviation from the separate Berlin heel reference is 1.28% of span versus 1.27% for v25. This diagnostic informed the constraint. Reserve a fresh independent image for any later generalization claim.

The side-view result is the reason to keep this in the lab. For a new last, check topology first. A different number of eyelets, a new toe panel or a different seam route needs a matching template. For the same construction, reserve an independently photographed oblique view and mark the actual tongue edge, seam path and sole boundaries. Review these measurements before accepting a smaller fitting error.

### Reproduce

The tests use only the released mesh. Rebuilding needs the private gallery and manifest described below, Node with sharp, Python with NumPy and SciPy. The recorded run used Node 24, Python 3.12, NumPy 2.3 and SciPy 1.17. Keep all work directories outside the site. The output contains numeric snapshots and private renders.

```sh
node --test fit-parts.test.js fit-lab.test.js
photos=/path/to/photos
work=$(mktemp -d)
export OPENBLAS_NUM_THREADS=1
node tools/comparison/fit-parts.mjs "$photos" "$work" prepare
python tools/comparison/fit-parts.py "$work" --rounds 6
node tools/comparison/fit-parts.mjs "$photos" "$work" bake
diff dist/fit-coefficients.js "$work/fit-coefficients.js"
node tools/fit-audit.mjs "$photos"
```

For either stress test, prepare a separate work folder, then run the Python step with `--hold-out side` or `--hold-markers`. Use `check` in place of `bake` to omit all material fitting. The per-view arrays report center error, forward-facing count, overlap percent, and mean error on the two test eyelets. A full bake also reports RGB before the final finish and RGB at that step. Review the generated start and final renders alongside the logs before copying any new coefficients into the site.


## Blacksmith fit lab, v25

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
