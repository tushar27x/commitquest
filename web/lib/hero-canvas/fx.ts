// Mood effects and the few level effects kept from the old ladder (rank chevron, glow from Lv30).
import type { Engine } from "./engine";
import type { Rig } from "./moods";
import { D, PH, PW } from "./palette";
import { BAYER, GOLD, OUTLINE, P, RED, SWEAT } from "./palette";
import { cap, ell, minus, poly, rect, ring, ringE } from "./geometry";
const Z_BIG = ['11111', '00010', '00100', '01000', '11111'], Z_SM = ['111', '010', '111'];
// ---- new moods: pumped, on fire, night owl, welcome back, proud, relaxed ----
const LET_H = ['101', '101', '111', '101', '101'], LET_I = ['111', '010', '010', '010', '111'], LET_X = ['1', '1', '1', '0', '1'];
const HEART_BM = ['01010', '11111', '01110', '00100'], LEAF_BM = ['001', '011', '110', '100'];
const CONF = [P('#e0503a'), P('#5d9ad6'), P('#f2b632'), P('#5e9e4e'), P('#e87ab0')];

// Drawn behind the hero: only fills empty pixels, so the hero keeps its outline.
const AURA_D = new Float32Array(PW * PH);
const AURA_C = [P('#fff8d0'), P('#ffe45c'), P('#ffbd2e'), P('#f58a1f')];
function hash2(x: number, y: number) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// Power-up aura: a golden flame that hugs the hero's silhouette and streams upward.
export function auraBehind(e: Engine, r: Rig, rm?: number, sp?: number) {
  const { buf, blendPx } = e;
  rm = rm || 1; sp = sp || 1;
  const t = r.t, dist = AURA_D, INF = 999;
  for (let i = 0; i < dist.length; i++) dist[i] = (buf[i] >>> 24) === 255 ? 0 : INF;
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const i = y * PW + x; let d = dist[i]; if (d === 0) continue;
    if (x > 0 && dist[i - 1] + 1 < d) d = dist[i - 1] + 1;
    if (y > 0) {
      if (dist[i - PW] + 1 < d) d = dist[i - PW] + 1;
      if (x > 0 && dist[i - PW - 1] + 1.4 < d) d = dist[i - PW - 1] + 1.4;
      if (x < PW - 1 && dist[i - PW + 1] + 1.4 < d) d = dist[i - PW + 1] + 1.4;
    }
    dist[i] = d;
  }
  for (let y = PH - 1; y >= 0; y--) for (let x = PW - 1; x >= 0; x--) {
    const i = y * PW + x; let d = dist[i]; if (d === 0) continue;
    if (x < PW - 1 && dist[i + 1] + 1 < d) d = dist[i + 1] + 1;
    if (y < PH - 1) {
      if (dist[i + PW] + 1 < d) d = dist[i + PW] + 1;
      if (x < PW - 1 && dist[i + PW + 1] + 1.4 < d) d = dist[i + PW + 1] + 1.4;
      if (x > 0 && dist[i + PW - 1] + 1.4 < d) d = dist[i + PW - 1] + 1.4;
    }
    dist[i] = d;
  }
  // the hero glows from within, pulsing
  const lift = (0.1 + 0.1 * r.pulse) * Math.min(1, rm), hot = P('#fff2a8');
  for (let i = 0; i < dist.length; i++) if (dist[i] === 0 && buf[i] !== OUTLINE) blendPx(i, hot, lift);
  const swell = 1 + 0.12 * Math.sin(t * 9);
  for (let py = 0; py < PH - 6; py++) for (let px = 0; px < PW; px++) {
    const i = py * PW + px, d = dist[i]; if (d === 0 || d > 40) continue;
    const n = vnoise(px * 0.2, py * 0.07 + t * 6 * sp) * 0.65 + vnoise(px * 0.46, py * 0.15 + t * 9 * sp + 40) * 0.35;
    const reach = 13 * rm * swell * (1 + 0.9 * Math.max(0, 1 - py / 75)) * (0.3 + 1.1 * n);
    if (d > reach) continue;
    const q = d / reach;
    if (q < 0.2) buf[i] = AURA_C[0];
    else if (q < 0.45) buf[i] = AURA_C[1];
    else if (q < 0.72) buf[i] = AURA_C[2];
    else if (BAYER[py & 1][px & 1] < 0.6) buf[i] = AURA_C[3];
  }
}
// Shockwave rings, crackling lightning and rising sparks, drawn over the hero.
export function auraFront(e: Engine, r: Rig) {
  const { paint, embers } = e;
  const t = r.t;
  [0, 0.5].forEach(o => { const ph = (t * 0.9 + o) % 1; paint(ringE(24, 59.4, 5 + ph * 19, 1.2 + ph * 4.2, 0.07), P('#ffe45c'), (1 - ph) * 0.8); });
  const k = Math.floor(t * 10);
  for (let b = 0; b < 3; b++) {
    const s = k * 7 + b * 13, rnd = (i: number) => { const v = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
    if (rnd(0) < 0.35) continue;
    const a = rnd(1) * 6.283, rad = 14 + rnd(2) * 6;
    let x = 24 + Math.cos(a) * rad * 0.8, y = 32 + Math.sin(a) * rad * 1.3;
    for (let i = 0; i < 4; i++) {
      const nx = x + (rnd(3 + i * 2) - 0.5) * 8, ny = y + (rnd(4 + i * 2) - 0.5) * 8;
      paint(cap(x, y, nx, ny, 0.3, 0.3), P('#e4f6ff'), 1); x = nx; y = ny;
    }
  }
  embers(r, 24, 58, 12, 52, 16, P('#ffe45c'), P('#fff8d0'), 1, 0.45);
}
export function cushionBehind(e: Engine) {
  const { buf } = e;
  const cx = 24, cy = 58.6, rx = 13, ry = 2.4;
  for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) {
    const idx = py * PW + px; if ((buf[idx] >>> 24) !== 0) continue;
    const x = (px + 0.5) / D, y = (py + 0.5) / D, q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    if (q > 1) continue;
    buf[idx] = q > 0.8 ? OUTLINE : (y < cy - 0.8 ? P('#9c8ce0') : P('#6b5fa8'));
  }
}
export function mug(e: Engine, t: number, cx: number, cy: number, liquid: number) {
  const { paint, dot } = e;
  paint(rect(cx - 0.5, cy - 0.5, cx + 5.1, cy + 4.1), P('#0a0910'), 1);
  paint(rect(cx, cy, cx + 4.6, cy + 3.6), P('#f4ecd8'), 1);
  paint(rect(cx + 0.5, cy + 0.5, cx + 4.1, cy + 1.4), liquid, 1);
  paint(ring(cx + 5.0, cy + 1.9, 1.1, 0.4), P('#f4ecd8'), 1);
  for (let s = 0; s < 3; s++) { const ph = ((t * 0.5) + s / 3) % 1; dot(cx + 2.2 + Math.sin(ph * 7 + s * 2) * 1.2, cy - 1 - ph * 9, P('#c9c0dc'), (1 - ph) * 0.8); }
}
export function moodFx2(e: Engine, r: Rig) {
  const { shape, flatShape, paint, dot, bitmap, glow, spark } = e;
  const M = r.M, t = r.t, hx = 24 + r.bx, hy = r.hy;
  { const f = lvFlags(e.st.level); if (f.chev) rankBadge(e, f.chev); }
  if (M.flame) auraFront(e, r);
  if (M.speed) {
    [[18, 0], [27, 0.33], [37, 0.66]].forEach(l => {
      const ph = ((t * 2.4) + l[1]) % 1;
      [-1, 1].forEach(sg => { const x0 = 24 + sg * (21 + ph * 5), y = l[0] + r.hop * 0.4; paint(cap(x0, y, x0 + sg * (3 + (1 - ph) * 2.5), y, 0.35, 0.35), P('#ffe58a'), (1 - ph) * 0.95); });
    });
  }
  if (M.moon) {
    paint(minus(ell(6.5, 8, 3.2, 3.2), ell(8.1, 7.2, 2.7, 2.7)), P('#f2e6a0'), 1);
    [[41, 6, 0], [45, 17, 1.7], [10, 20, 3.1]].forEach(s => { const z = Math.max(0, Math.sin(t * 2.2 + s[2])); if (z > 0.2) spark(s[0], s[1], z * 1.6, P('#ffe58a')); });
  }
  if (M.coffee) mug(e, t, 5.5, 55.5, P('#6b3f1d'));
  if (M.tea) mug(e, t, 5.5, 55.5, P('#7fb069'));
  if (M.hi) {
    const bb = Math.sin(t * 3.0) * 0.8, bxx = hx - 15.5, byy = 1.0 + hy * 0.4 + bb, gc = P('#2f6b3a'), ty = byy + 2.25;
    paint(rect(bxx - 0.9, byy - 0.9, bxx + 9.9, byy + 9.9), P('#0a0910'), 1);
    paint(rect(bxx, byy, bxx + 9, byy + 9), P('#f4ecd8'), 1);
    paint(poly([[bxx + 4.5, byy + 9], [bxx + 7.5, byy + 9], [bxx + 11.0, byy + 12.2]]), P('#f4ecd8'), 1);
    bitmap(LET_H, bxx + 0.45, ty, 0.9, gc); bitmap(LET_I, bxx + 4.05, ty, 0.9, gc); bitmap(LET_X, bxx + 7.65, ty, 0.9, gc);
  }
  if (M.hearts) {
    for (let n = 0; n < 3; n++) {
      const ph = ((t * 0.3) + n / 3) % 1, x = hx + 7 + Math.sin(ph * 6 + n * 2) * 2.2, y = 14 + hy - ph * 14, a = ph < 0.12 ? ph / 0.12 : 1 - Math.max(0, (ph - 0.55) / 0.45);
      bitmap(HEART_BM, x, y, 0.8, P('#ff7a8a'), a);
    }
  }
  if (M.crown) {
    const y = 2.2 + Math.sin(t * 2.2) * 0.5 + hy * 0.3;
    glow(hx, y + 1.6, 7, 0.3 + 0.14 * r.pulse, P('#ffd86a'));
    shape(poly([[hx - 3.4, y + 3.4], [hx - 3.4, y - 0.1], [hx - 1.7, y + 1.3], [hx, y - 1.0], [hx + 1.7, y + 1.3], [hx + 3.4, y - 0.1], [hx + 3.4, y + 3.4]]), GOLD, { k: 0.35 });
    flatShape(ell(hx, y + 2.4, 0.55, 0.55), RED[2]);
  }
  if (M.confetti) {
    for (let n = 0; n < 16; n++) {
      const ph = ((t * 0.32) + n * 0.137) % 1, x = (n * 17.3 % 44) + 2 + Math.sin(ph * 9 + n) * 1.5, y = ph * 62 - 2;
      dot(x, y, CONF[n % 5], 0.95, 2);
    }
  }
  if (M.leaves) {
    for (let n = 0; n < 3; n++) {
      const ph = ((t * 0.14) + n / 3) % 1, x = 6 + n * 18 + Math.sin(ph * 8 + n) * 3, y = ph * 58;
      bitmap(LEAF_BM, x, y, 0.8, P('#7fb069'), ph < 0.9 ? 0.9 : (1 - ph) * 9);
    }
  }
}

export function moodFx(e: Engine, r: Rig) {
  const { paint, bitmap, spark } = e;
  const M = r.M, t = r.t, hx = 24 + r.bx, hy = r.hy;
  if (M.sparkle) {
    [[7, 12, 0], [41, 22, 2.1], [34, 4, 4.2], [5, 47, 1.0]].forEach(s => {
      const sz = Math.max(0, Math.sin(t * 3.0 + s[2])); if (sz < 0.15) return;
      spark(s[0], s[1], sz * 2.6, P('#ffe58a'));
    });
  }
  if (M.sweat) {
    const sp = (t * 0.55) % 1, sxp = hx + 7.6, syp = 10.5 + hy + sp * 10, al = sp < 0.15 ? sp / 0.15 : 1 - Math.max(0, (sp - 0.7) / 0.3);
    paint(poly([[sxp, syp - 1.9], [sxp + 1.0, syp - 0.2], [sxp - 1.0, syp - 0.2]]), SWEAT[1], al);
    paint(ell(sxp, syp + 0.3, 1.05, 1.15), SWEAT[1], al);
    paint(ell(sxp - 0.3, syp - 0.1, 0.3, 0.4), SWEAT[3], al);
  }
  if (M.bubble) {
    const bb = Math.sin(t * 3.0) * 0.8, bxx = hx - 15.5, byy = 1.0 + hy * 0.4 + bb;
    paint(rect(bxx - 0.9, byy - 0.9, bxx + 9.9, byy + 9.9), P('#0a0910'), 1);
    paint(rect(bxx, byy, bxx + 9, byy + 9), P('#f4ecd8'), 1);
    paint(poly([[bxx + 4.5, byy + 9], [bxx + 7.5, byy + 9], [bxx + 11.0, byy + 12.2]]), P('#f4ecd8'), 1);
    paint(rect(bxx + 3.6, byy + 1.9, bxx + 4.6, byy + 4.9), P('#c8452a'), 1);
    paint(rect(bxx + 3.6, byy + 6.1, bxx + 4.6, byy + 7.1), P('#c8452a'), 1);
  }
  moodFx2(e, r);
  if (M.zzz) {
    for (let z = 0; z < 3; z++) {
      const zp = ((t * 0.28) + z / 3) % 1, zx = hx - 11 - zp * 4 + Math.sin(zp * 6 + z) * 1.2, zy = 11 + hy - zp * 12;
      const za = zp < 0.15 ? zp / 0.15 : 1 - Math.max(0, (zp - 0.6) / 0.4);
      bitmap(z % 2 === 0 ? Z_BIG : Z_SM, zx, zy, 0.9, P('#c9c0dc'), za);
    }
  }
}

export function lvFlags(level: number) {
  return { glow: level >= 30, chev: level >= 20 ? 3 : level >= 10 ? 2 : level >= 5 ? 1 : 0 };
}

/** Rank chevrons: bronze at Lv5, silver at Lv10, gold at Lv20. */
function rankBadge(e: Engine, n: number) {
  const col = n === 1 ? P("#cd8a4a") : n === 2 ? P("#d6dcea") : P("#f2b632");
  for (let i = 0; i < n; i++) {
    e.bitmap(CHEV, 3.5, 3 + i * 3.6 + 0.5, 1, OUTLINE);
    e.bitmap(CHEV, 3, 3 + i * 3.6, 1, col);
  }
}

/** Drawn behind the hero: only fills empty pixels, so the hero keeps its outline. */
export function backFx(e: Engine, r: Rig) {
  const f = lvFlags(e.st.level);
  if (f.glow) e.backGlow(24 + r.bx, 33, 24, 0.12 + Math.min(e.st.level, 30) * 0.004, e.st.accent);
  if (r.M.flame) auraBehind(e, r);
  if (r.M.cushion) cushionBehind(e);
}
const CHEV = ["10001", "01010", "00100"];
