#include <algorithm>
#include <cmath>
using namespace std;
extern "C" void draw(int N, int W, const float *a, float *out) {
  for (int i = 0; i < N; i++, a += 9) {
    float cx = a[0], cy = a[1], u = a[2], v = a[3], w = a[4], opa = a[5];
    float d = u * w - v * v;
    if (d <= 0)
      continue;
    int l = max(0, int(cx - 3 * sqrt(u))),
        r = min(W - 1, int(cx + 3 * sqrt(u)));
    int t = max(0, int(cy - 3 * sqrt(w))),
        b = min(W - 1, int(cy + 3 * sqrt(w)));
    for (int y = t; y <= b; y++)
      for (int x = l; x <= r; x++) {
        float dx = x + .5 - cx, dy = y + .5 - cy,
              q = (dx * dx * w + dy * dy * u - 2 * v * dx * dy) / d;
        if (q > 12)
          continue;
        float f = opa * expf(-q * .5f);
        auto p = out + 4 * (y * W + x);
        for (int k = 0; k < 3; k++)
          p[k] += (a[k + 6] - p[k]) * f;
        p[3] += (1 - p[3]) * f;
      }
  }
}
extern "C" void triangles(int N, int W, const float *v, const int *a,
                          float *out, float *d) {
  for (int i = 0; i < N; i++, a += 3) {
    const float *p = v + 6 * a[0], *q = v + 6 * a[1], *s = v + 6 * a[2];
    float ux = q[0] - p[0], uy = q[1] - p[1], vx = s[0] - p[0],
          vy = s[1] - p[1], det = ux * vy - uy * vx;
    if (fabs(det) < .00001)
      continue;
    int l = max(0, int(min({p[0], q[0], s[0]}))),
        r = min(W - 1, int(max({p[0], q[0], s[0]})));
    int t = max(0, int(min({p[1], q[1], s[1]}))),
        b = min(W - 1, int(max({p[1], q[1], s[1]})));
    for (int y = t; y <= b; y++)
      for (int x = l; x <= r; x++) {
        float dx = x + .5 - p[0], dy = y + .5 - p[1],
              m = (dx * vy - dy * vx) / det, n = (dy * ux - dx * uy) / det,
              o = 1 - m - n;
        if (min({m, n, o}) < -.00001)
          continue;
        float z = o * p[2] + m * q[2] + n * s[2];
        int j = y * W + x;
        if (z > d[j])
          continue;
        d[j] = z;
        for (int k = 0; k < 3; k++)
          out[j * 4 + k] = o * p[k + 3] + m * q[k + 3] + n * s[k + 3];
        out[j * 4 + 3] = 1;
      }
  }
}
