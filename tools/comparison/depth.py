import sys
import time
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image

p = Path(sys.argv[1])
opt = ort.SessionOptions()
opt.intra_op_num_threads = 3
s = ort.InferenceSession(sys.argv[2], opt, providers=["CPUExecutionProvider"])
im = Image.open(p / "raw.png").resize((518, 518), Image.Resampling.BICUBIC)
inputs = (
    (np.asarray(im) / 255 - np.array([0.485, 0.456, 0.406]))
    / np.array([0.229, 0.224, 0.225])
).astype("float32")
start = time.perf_counter()
out = s.run(None, {s.get_inputs()[0].name: inputs.transpose(2, 0, 1)[None]})[
    0
].squeeze()
print(
    "Depth inference s",
    time.perf_counter() - start,
    out.shape,
    np.percentile(out, [0, 25, 50, 75, 90, 99, 100]),
)
np.save(p / "depth.npy", out)
Image.fromarray(((out - out.min()) / np.ptp(out) * 255).astype("uint8")).save(
    p / "depth.png"
)
