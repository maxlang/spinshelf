import resource
import sys
import time
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from sharp.models import PredictorParams, create_predictor

p = Path(sys.argv[1])
t = time.time()
with torch.device("meta"):
    model = create_predictor(PredictorParams()).eval()


def mem():
    print(
        round(time.time() - t, 2),
        resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1024,
        "MB",
    )


mem()
model.load_state_dict(
    torch.load(sys.argv[2], map_location="cpu", mmap=True, weights_only=True),
    assign=True,
)
mem()
with torch.inference_mode():
    x = (
        torch.tensor(np.array(Image.open(p / "raw.png")), dtype=torch.float32).permute(
            2, 0, 1
        )[None]
        / 255
    )
    x = torch.nn.functional.interpolate(
        x, (1536, 1536), mode="bilinear", align_corners=True
    )
    focal = 1.65
    mem()
    out = model(x, torch.tensor([focal]))
    mem()
    print([g.shape for g in out])
    np.savez(
        p / "sharp-ndc.npz", **{k: v[0].cpu().numpy() for k, v in out._asdict().items()}
    )
    mem()
