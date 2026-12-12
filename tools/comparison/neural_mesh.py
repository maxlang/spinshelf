import sys
import time
from pathlib import Path

import numpy as np
import torch
from omegaconf import OmegaConf
from PIL import Image
from skimage.measure import marching_cubes
from tsr.system import TSR

p = Path(sys.argv[1])
# Use the official config.yaml and model.ckpt in argv[2]. TripoSR
# resolves its DINO configuration from the local HF cache or Hub.
cfg = OmegaConf.load(Path(sys.argv[2]) / "config.yaml")
OmegaConf.resolve(cfg)
t = time.time()
tsr = TSR(cfg).eval()
tsr.load_state_dict(
    torch.load(
        Path(sys.argv[2]) / "model.ckpt",
        map_location="cpu",
        weights_only=True,
        mmap=True,
    ),
    assign=True,
)
print("load", time.time() - t)
tsr.renderer.set_chunk_size(32768)
with torch.inference_mode():
    im = Image.open(p / "mid.png")
    t = time.time()
    plane = tsr([im], device="cpu")[0]
    print(plane.shape, "forward", time.time() - t)
    N = 176
    a = torch.linspace(-0.87, 0.87, N)
    surface = []
    for chunk in a.split(5):
        xyz = torch.stack(torch.meshgrid(chunk, a, a, indexing="ij"), -1).reshape(-1, 3)
        surface.append(
            tsr.renderer.query_triplane(tsr.decoder, xyz, plane)["density_act"].numpy()
        )
    grid = np.concatenate(surface).reshape(N, N, N)
    v, f, _, _ = marching_cubes(grid, 25.0)
    v = (v / (N - 1.0) - 0.5) * 1.74
    print("MC", len(v), len(f), v.min(axis=0), v.max(axis=0), time.time() - t)
    c = tsr.renderer.query_triplane(tsr.decoder, torch.tensor(v.copy()), plane)[
        "color"
    ].numpy()
    np.savez(p / "trip.npz", v=v, f=f, c=c)
    print("done", time.time() - t)
