// Shape primitives on the 48x64 unit grid. Each one carries a bounding box in `.bb`. Pure: no buffer.
export type BB = number[];
export type Opts = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export type Inside = ((x: number, y: number) => boolean) & { bb?: BB | null };

export function withBB<F extends Inside>(f: F, bb: BB | null): F { f.bb = bb; return f; }
export function ell(cx: number, cy: number, rx: number, ry: number) {
  return withBB((x, y) => { const dx = (x - cx) / rx, dy = (y - cy) / ry; return dx * dx + dy * dy <= 1; }, [cx - rx, cy - ry, cx + rx, cy + ry]);
}
export function ellR(cx: number, cy: number, rx: number, ry: number, a: number) {
  const ca = Math.cos(a), sa = Math.sin(a), m = Math.max(rx, ry);
  return withBB((x, y) => { const dx = x - cx, dy = y - cy, u = (dx * ca + dy * sa) / rx, v = (-dx * sa + dy * ca) / ry; return u * u + v * v <= 1; }, [cx - m, cy - m, cx + m, cy + m]);
}
export function cap(x1: number, y1: number, x2: number, y2: number, r1: number, r2: number) {
  const vx = x2 - x1, vy = y2 - y1, ll = vx * vx + vy * vy || 1e-6, m = Math.max(r1, r2);
  return withBB((x, y) => {
    let t = ((x - x1) * vx + (y - y1) * vy) / ll; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = x1 + vx * t, py = y1 + vy * t, r = r1 + (r2 - r1) * t;
    return (x - px) * (x - px) + (y - py) * (y - py) <= r * r;
  }, [Math.min(x1, x2) - m, Math.min(y1, y2) - m, Math.max(x1, x2) + m, Math.max(y1, y2) + m]);
}
export function poly(pts: number[][]) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  pts.forEach((p) => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
  return withBB((x, y) => {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c;
    }
    return c;
  }, [x0, y0, x1, y1]);
}
export function rect(x0: number, y0: number, x1: number, y1: number) { return withBB((x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1, [x0, y0, x1, y1]); }
export function ring(cx: number, cy: number, r: number, w: number) { return withBB((x, y) => Math.abs(Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) - r) <= w, [cx - r - w, cy - r - w, cx + r + w, cy + r + w]); }
export function ringE(cx: number, cy: number, rx: number, ry: number, w: number) { return withBB((x, y) => { const q = Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2); return Math.abs(q - 1) <= w; }, [cx - rx * (1 + w), cy - ry * (1 + w), cx + rx * (1 + w), cy + ry * (1 + w)]); }
export function or(...fs: Inside[]) {
  const ok = fs.every((f) => f.bb);
  let bb: BB | null = null;
  if (ok) {
    const acc = [1e9, 1e9, -1e9, -1e9];
    fs.forEach((f) => { const b = f.bb as BB; acc[0] = Math.min(acc[0], b[0]); acc[1] = Math.min(acc[1], b[1]); acc[2] = Math.max(acc[2], b[2]); acc[3] = Math.max(acc[3], b[3]); });
    bb = acc;
  }
  const g: Inside = (x: number, y: number) => { for (let i = 0; i < fs.length; i++) if (fs[i](x, y)) return true; return false; };
  g.bb = bb; return g;
}
export function and(f: Inside, g: Inside) {
  const h: Inside = (x: number, y: number) => f(x, y) && g(x, y);
  if (f.bb && g.bb) h.bb = [Math.max(f.bb[0], g.bb[0]), Math.max(f.bb[1], g.bb[1]), Math.min(f.bb[2], g.bb[2]), Math.min(f.bb[3], g.bb[3])];
  else h.bb = f.bb || g.bb || null;
  return h;
}
export function minus(f: Inside, g: Inside) { const h: Inside = (x: number, y: number) => f(x, y) && !g(x, y); h.bb = f.bb; return h; }

