import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

p = Path(sys.argv[1])


def scale(mask, vert):
    x, y, w, h = cv2.boundingRect(mask)
    box = mask[y : y + h, x : x + w]
    s = 340 / (h if vert else w)
    return cv2.warpAffine(
        box,
        np.float32([[s, 0, (480 - s * w) / 2], [0, s, (480 - s * h) / 2]]),
        (480, 480),
        flags=cv2.INTER_NEAREST,
    )


def real(k, right):
    a = np.array(
        Image.open(p / ("shoe2.img" if k == 3 else "baltzar2.img")).convert("RGBA")
    )
    if k == 3:
        a = a[:368, 213:] if right else a[:367, :212]
    else:
        a = a[:, 455:] if right else a[:, :455]
    b = ((a[:, :, 1] < 175) & (a[:, :, 3] > 190)).astype("uint8")
    return scale(b if k == 3 else np.rot90(b, -1), k == 3)


def test(k):
    fit = np.fromfile(p / f"fit{k}.bin", "uint8").reshape(640, 640, 4)
    data = {}
    for name in ["fit", "trip", "gs", "dep"]:
        im = (
            fit if name == "fit" else np.array(Image.open(p / (name + str(k) + ".png")))
        )
        data[name] = scale((im[:, :, 3] >= 128).astype("uint8"), k == 3)
    return data


# Bits 0..3 are the model silhouettes. Bits 4 and 5 are the two
# singles in the held-out photo. Test both to expose camera sensitivity.
atlas = np.zeros((960, 480), np.uint8)
scores = {}
for k in (3, 4):
    tile = atlas[(k - 3) * 480 : (k - 2) * 480]
    predictions = test(k)
    both = [real(k, False), real(k, True)]
    for name, mask in predictions.items():
        scores.setdefault(name, []).extend(
            [100 * (mask & r).sum() / (mask | r).sum() for r in both]
        )
    for j, m in enumerate([*predictions.values(), *both]):
        tile[:] |= m << j
for name, vals in scores.items():
    print(name, np.round(vals, 2), "mean", np.mean(vals))
img = Image.fromarray(atlas, "P")
img.putpalette(np.repeat(np.arange(64, dtype=np.uint8), 3).tolist())
img.save(Path(sys.argv[2]) / "iron-outlines.png", optimize=True)
