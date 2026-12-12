import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

p = Path(sys.argv[1])
src = np.asarray(Image.open(p / "1.webp").convert("RGB"))
mask = (src[:, :, 1] < 178).astype("uint8")
mask[975:] = 0
cnt = max(
    cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0],
    key=cv2.contourArea,
)
mask = cv2.drawContours(np.zeros_like(mask), [cnt], 0, 255, -1)
x, y, w, h = cv2.boundingRect(cnt)
print("bbox", x, y, w, h)
M = np.float32([[1, 0, 512 - x - w / 2], [0, 1, 512 - y - h / 2]])
rgb = cv2.warpAffine(src, M, (1024, 1024), borderValue=(242, 242, 242))
ms = cv2.warpAffine(mask, M, (1024, 1024))
for bg, n in [(242, "raw"), (128, "mid")]:
    tmp = np.where((ms > 120)[:, :, None], rgb, bg)
    Image.fromarray(tmp).save(p / (n + ".png"))
Image.fromarray(ms).save(p / "mask.png")
