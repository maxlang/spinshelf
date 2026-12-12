import ctypes as c
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation

p = Path(sys.argv[1])
dest = Path(sys.argv[2])
dest.mkdir(parents=True, exist_ok=True)
lib = c.CDLL(str((p / "raster.so").resolve()))
lib.draw.restype = lib.triangles.restype = None
P = c.c_void_p
W = 640


def send(x):
    return P(x.ctypes.data)


# Work in camera coordinates. Project only foreground splats. Camera
# depth is positive forward. Quaternions from SHARP are in wxyz order.
def sh():
    a = np.load(p / "sharp-ndc.npz")
    m = a["mean_vectors"]
    u, v = ((m[:, :2] / m[:, 2:] + 1) * 512).T
    ok = (
        (ms[v.astype(int).clip(0, 1023), u.astype(int).clip(0, 1023)] > 0)
        & (a["colors"][:, 1] < 0.5)
        & (a["opacities"] > 0.015)
    )
    q = a["quaternions"][ok]
    B = (
        Rotation.from_quat(q[:, [1, 2, 3, 0]]).as_matrix()
        * a["singular_values"][ok, None, :]
    )
    D = np.array([1 / 3.3, 1 / 3.3, 1.0])
    B *= D[:, None]
    V = m[ok] * D
    print("GS kept", len(V), np.percentile(V[:, 2], [0.1, 1, 5, 50, 95, 99, 99.9]))
    return V, B, a["colors"][ok], a["opacities"][ok]


# Project each covariance using the pinhole Jacobian. Rasterize the
# resulting ellipses back to front. Apply the same code to (u,v,0)
# to generate coverage-weighted texture coordinates for the browser.
def render(G, M):
    V, B, C, O = G
    xyz = (V - [0, 0, 1]) @ M.T + [0, 0, 1]
    x, y, z = xyz.T
    u = x / z
    v = y / z
    F = 1.65 * W / z
    R = M @ B
    A = (R[:, 0] - u[:, None] * R[:, 2]) * F[:, None]
    T = (R[:, 1] - v[:, None] * R[:, 2]) * F[:, None]
    sq = lambda a, b: (a * b).sum(1)
    data = np.c_[
        W / 2 + F * x, W / 2 + F * y, sq(A, A) + 0.15, sq(A, T), sq(T, T) + 0.15, O, C
    ]
    data = np.ascontiguousarray(data[np.argsort(-z)], np.float32)
    out = np.zeros((W, W, 4), np.float32)
    lib.draw(len(x), W, send(data), send(out))
    col = out[:, :, :3]
    col[:] = np.maximum(
        0,
        np.where(
            col < 0.0031308,
            12.92 * col,
            1.055 * np.maximum(col, 0) ** (1 / 2.4) - 0.055,
        ),
    )
    return out


def mesh(G, M):
    V, F, C = G
    xyz = V @ M.T
    data = np.ascontiguousarray(
        np.c_[
            xyz[:, :2] * (W / 2.97) / (1 + xyz[:, 2:3] * 0.177) + W / 2, xyz[:, 2], C
        ],
        np.float32,
    )
    data[:, :2] = (data[:, :2] - W / 2) * 1.58 + W / 2
    F = np.ascontiguousarray(F, np.int32)
    out = np.zeros((W, W, 4), np.float32)
    d = np.ones((W, W), np.float32) * 99
    lib.triangles(len(F), W, send(data), send(F), send(out), send(d))
    return out


def tr():
    trip = np.load(p / "trip.npz")
    v = trip["v"]
    x, y, z = v.T
    return np.c_[y, -z, -x] / 0.701, trip["f"], trip["c"]


# Relative monocular depth has no metric scale. Use 18% of boot
# height for the 5th-to-95th percentile depth interval.
def dep():
    h, w = ms.shape
    y, x = np.where(ms > 0)
    z = np.load(p / "depth.npy")
    z = cv2.resize(z, (w, h))[y, x]
    z1, z2 = np.percentile(z, [5, 95])
    print("dep", z1, z2)
    V = np.c_[(x - 512) / 544, (y - 512) / 544, (0.5 - (z - z1) / (z2 - z1)) * 0.18]
    L = np.full_like(ms, -1, dtype=int)
    L[y, x] = np.arange(len(x))
    a, b, d, e = [ar.ravel() for ar in (L[:-1, :-1], L[1:, :-1], L[1:, 1:], L[:-1, 1:])]
    F = np.r_[np.c_[a, b, d], np.c_[a, e, d]]
    F = F[F.min(1) >= 0]
    return V, F, np.array(Image.open(p / "raw.png"))[y, x] / 255.0


def save(o, id):
    a = np.clip(o, 0, 1)
    im = Image.fromarray((a * 255).astype("uint8"))
    im.save(p / (id + ".png"))
    return Image.fromarray(
        (np.clip(a[:, :, :3] + 0.94 * (1 - a[:, :, 3:4]), 0, 1) * 255).astype("uint8")
    ).resize((245, 245))


ms = np.array(Image.open(p / "mask.png"))
T, D, G = tr(), dep(), sh()
# Color contact sheet stays with the local inputs.
sheet = Image.new("RGB", (245 * 5, 245 * 3))
for j, (a, b) in enumerate([(0, 0), (25, 0), (55, 0), (90, 0), (0, 90)]):
    M = Rotation.from_euler("yx", [a, b], degrees=True).as_matrix()
    for i, (name, out) in enumerate(
        [("dep", mesh(D, M)), ("gs", render(G, M)), ("trip", mesh(T, M))]
    ):
        sheet.paste(save(out, name + str(j)), (245 * j, 245 * i))
sheet.save(p / "all.png")


def gsuv():
    V, B, _, O = G
    uv = (V[:, :2] * 3.3 / V[:, 2:] + 1) / 2
    return V, B, np.c_[uv, np.zeros(len(V))], O


def dpuv():
    V, F, _ = D
    return V, F, np.c_[(V[:, :2] * 544 + 512) / 1024, np.zeros(len(V))]


sheet = Image.new("RGB", (320 * 3, 320 * 2))
for j, (a, b) in enumerate([(25, 0), (55, 0), (90, 0)]):
    M = Rotation.from_euler("yx", [a, b], degrees=True).as_matrix()
    for i, img in enumerate((mesh(dpuv(), M), render(gsuv(), M))):
        uv = img[:, :, :2]
        if i == 1:
            uv[:] = np.where(uv < 0.04045, uv / 12.92, ((uv + 0.055) / 1.055) ** 2.4)
        a1 = img[:, :, 3:]
        # Area filter and unpremultiply UV coordinates before quantizing.
        down = cv2.resize(
            np.concatenate([uv, a1], 2), (320, 320), interpolation=cv2.INTER_AREA
        )
        down[:, :, :2] /= np.maximum(down[:, :, 2:], 0.00001)
        down[:, :, 2] = np.round(down[:, :, 2] * 15) / 15
        down[down[:, :, 2] == 0] = 0
        sheet.paste(
            Image.fromarray(np.clip(down * 255 + 0.5, 0, 255).astype("uint8")),
            (320 * j, 320 * i),
        )
sheet.save(dest / "iron-uv.png", optimize=True)

# Only predicted vertex colors of the neural mesh are bundled.
neural = Image.new("RGBA", (960, 320))
for j in range(3):
    neural.paste(
        Image.open(p / f"trip{j + 1}.png").resize((320, 320), Image.Resampling.LANCZOS),
        (320 * j, 0),
    )
neural.save(dest / "iron-neural.webp", quality=95)
