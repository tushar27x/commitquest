// Ported from the Hero Roster v2 artifact.
import type { Engine } from "../engine";
import type { Rig } from "../moods";
import { gearFor } from "../../gear";
import { hsh } from "../palette";
import { BLUE, CREAM, CYAN, GOLD, LEATHER, MAGENTA, P, PANTS, PURPLE, RED, RIM_ROBE, SKIN, TEAL, WOOD } from "../palette";
import { and, cap, ell, ellR, or, poly, rect, ring } from "../geometry";
const NOTE = ['00111', '00101', '00100', '00100', '01100', '11100', '11000'];
export function drawBard(e: Engine, r: Rig) {
  const { shape, flatShape, paint, bitmap, glow, limb, chain, leg, drawHead, drawFace } = e;
  const { t, by, hy, cb, bx, sx1, sx2, sx3, pulse } = r, hx = 24 + bx, sw = Math.sin(t * 1.8) * 0.4;
  const G = gearFor(e.st.level), W = G.weapon, B = G.body, HD = G.head, K = G.back, T = G.trinket;
  const DB = B === 0 ? CREAM : MAGENTA;
  if (K === 2) shape(poly([[15 + bx, 28 + by], [33 + bx, 28 + by], [37 + sx1 * 0.5, 40], [38.6 + sx2, 52], [9.4 + sx2 * 0.8, 52], [11 + sx1 * 0.5, 40]]), PURPLE, { k: 1 });
  // little drum companion (Trinket II) stands behind the feet
  if (T === 2) { const bn = Math.abs(Math.sin(t * 3.2)) * 0.6; shape(or(rect(3.2, 52 - bn, 10.8, 57.6 - bn), ell(7, 52 - bn, 3.8, 1.2)), WOOD, { k: 0.6 }); shape(ell(7, 52 - bn, 3.8, 1.2), CREAM, { k: 0.5 }); paint(rect(3.2, 54.4 - bn, 10.8, 55.2 - bn), RED[2], 1); }
  leg(20.2, 43, 2.5, B === 0 ? PANTS : BLUE, LEATHER); leg(27.8, 43, 2.5, B === 0 ? PANTS : MAGENTA, LEATHER);
  shape(ell(20.2, 52.4, 3.3, 1.2), B === 0 ? LEATHER : CREAM, { k: 0.4 }); shape(ell(27.8, 52.4, 3.3, 1.2), B === 0 ? LEATHER : CREAM, { k: 0.4 });
  shape(poly([[16.2 - cb + bx, 28.4 + by], [19.6 + bx, 25.8 + by], [28.4 + bx, 25.8 + by], [31.8 + cb + bx, 28.4 + by], [31, 39], [33, 43.4 + sw * 0.4], [24, 44.8], [15, 43.4 + sw * 0.4], [17, 39]]), DB, { k: 1, rim: RIM_ROBE });
  if (B >= 1) for (let k = 0; k < 4; k++) flatShape(ell(24 + bx, 30 + k * 2.5 + by * 0.5, 0.55, 0.55), GOLD[2]);
  shape(rect(16.4, 38, 31.6, 40), LEATHER, { k: 0.5 }); shape(ell(24, 39, 1.6, 1.3), GOLD, { k: 0.4 });
  if (B === 3) {
    for (let i = 0; i < 12; i++) { const px = 18 + hsh(i) * 12 + bx, py = 29 + hsh(i + 7) * 13; paint(ell(px, py, 0.55, 0.55), i % 2 ? P('#ffffff') : P('#ffd86a'), 0.35 + 0.65 * Math.max(0, Math.sin(t * 3.2 + i * 1.9))); }
    shape(rect(15.6, 42.6, 32.6, 43.6), GOLD, { k: 0.3 });
  }
  if (B >= 2) shape(ell(hx, 26.2 + by, 6.8, 2.1), CREAM, { k: 0.7 });
  if (K === 1) { shape(ell(hx, 26.6 + by, 5.6, 1.9), TEAL, { k: 0.7 }); chain([[hx + 3, 27 + by], [hx + 4.4 + sx1 * 0.3, 32], [hx + 5.2 + sx2 * 0.5, 37]], [1.4, 1.2, 0.7], TEAL, { k: 0.5 }); }
  if (T === 1) { shape(poly([[29.4, 43.2], [33.8, 43.2], [33.8, 49], [29.4, 49]]), MAGENTA, { k: 0.6 }); paint(rect(29.8, 48.2, 33.6, 48.8), CREAM[2], 1); flatShape(ell(31.6, 46, 1, 1), GOLD[2]); }
  // instrument, by tier
  const lx = 27.6 + bx, ly = 45.4 + by * 0.3, ang = 0.74, ls = W === 1 ? 0.8 : 1;
  const strum = Math.sin(t * (r.sing ? 9 : 2.6)) * (r.sing ? 1.4 : 0.5);
  const S = [32.2 + cb + bx, 29.8 + by], E = [34.8 + bx, 37.2 + by * 0.6], H = [lx + 1.8, 44.4 + strum];
  if (W >= 1) {
    shape(cap(lx - 5, ly - 4.6, 10.8, 32.0, 1.0, 0.9), WOOD, { k: 0.4 });
    shape(ellR(10.0, 31.2, 1.5, 2.0, -0.7), W >= 2 ? GOLD : WOOD, { k: 0.4 });
    shape(ellR(lx, ly, 7.4 * ls, 5.4 * ls, ang), WOOD, { k: 1.0, fn: (x: number, y: number) => (x - lx) * 0.9 + (y - ly) * 0.8 > 5 * ls ? -1 : 0 });
    flatShape(ell(lx - 1.4, ly - 1.4, 1.7 * ls, 1.7 * ls), P('#1c0e06'));
    if (W >= 2) paint(ring(lx - 1.4, ly - 1.4, 2.4, 0.4), GOLD[2], 1);
    [-0.5, 0, 0.5].forEach(o => flatShape(cap(11.4 + o, 32.6 - o, lx + 2 + o, ly + 1.4 - o, 0.17, 0.17), W === 3 ? P('#9ff7de') : CREAM[2]));
  } else {
    shape(cap(H[0] - 4.5, H[1] - 2.8, H[0] + 3.6, H[1] + 2.0, 0.7, 0.7), WOOD, { k: 0.5 }); paint(rect(H[0] - 3, H[1] - 1.4, H[0] - 2.4, H[1] - 0.6), GOLD[2], 1);
  }
  shape(ell(32.6 + cb + bx, 30, 3.8, 3.4), B >= 2 ? CREAM : DB, { k: 0.8 });
  limb(S, E, H, 2.7, 2.6, 2.2, DB, { k: 0.8 });
  shape(ell(H[0], H[1] + 0.6, 1.9, 1.7), SKIN, { k: 0.5 });
  const S2 = [15.8 - cb + bx, 29.8 + by], E2 = [11.8 + bx, 34.6 + by * 0.6], H2 = [12.6 + bx, 34.0 + by * 0.25];
  shape(ell(15 - cb + bx, 30, 3.8, 3.4), B >= 2 ? CREAM : DB, { k: 0.8 });
  limb(S2, E2, H2, 2.7, 2.6, 2.2, DB, { k: 0.8 });
  shape(ell(H2[0] + 0.2, H2[1] + 0.4, 1.9, 1.7), SKIN, { k: 0.5 });
  const cfg = { hx: 24, cy: 17.6, rx: 5.7, ry: 6.4, sep: 2.6, eyeDy: 1.9, browDy: -0.8, mouthDy: 5.8, noseDy: 4.0, sing: true };
  drawHead(r, cfg);
  shape(or(ell(hx - 6, 19.4 + hy, 1.9, 3.2), ell(hx + 6, 19.4 + hy, 1.9, 3.2)), LEATHER, { k: 0.5 });
  drawFace(r, cfg);
  if (HD === 0) shape(and(ell(hx, 16 + hy, 6.2, 6.6), rect(0, 0, 99, 13.6 + hy)), LEATHER, { k: 0.9 });
  else if (HD === 1) { shape(and(ell(hx, 15.4 + hy, 6.4, 6.0), rect(0, 0, 99, 13.2 + hy)), BLUE, { k: 0.9 }); shape(rect(hx - 6.2, 12.4 + hy, hx + 6.2, 13.6 + hy), BLUE, { k: 0.4 }); }
  else {
    chain([[hx + 4, 8.4 + hy], [hx + 8 + sx1 * 0.3, 4.8 + hy], [hx + 12 + sx2 * 0.6, 3.0 + hy], [hx + 15 + sx3 * 0.6, 5.0 + hy], [hx + 16.4 + sx3 * 0.7, 9.0 + hy]], [1.3, 1.5, 1.4, 1.1, 0.5], TEAL, { k: 0.5 });
    if (HD === 3) chain([[hx + 3, 8 + hy], [hx + 5.4 + sx1 * 0.3, 2.6 + hy], [hx + 8.4 + sx2 * 0.5, 0.6 + hy], [hx + 11.4 + sx3 * 0.5, 1.8 + hy]], [1.1, 1.3, 1.1, 0.4], GOLD, { k: 0.5 });
    shape(ell(hx + 0.4, 9.4 + hy, 5.8, 4.4), MAGENTA, { k: 0.9 });
    shape(ellR(hx, 12.0 + hy, 9.6, 2.6, -0.1), MAGENTA, { k: 0.7 });
    shape(and(ell(hx + 0.4, 10.4 + hy, 6.0, 5.4), rect(0, 10.4 + hy, 99, 11.6 + hy)), GOLD, { k: 0.3 });
    if (HD === 3) { flatShape(ell(hx + 0.4, 11, 1.2, 1.0), CYAN[2]); paint(ell(hx + 0.1, 10.7, 0.4, 0.35), P('#ffffff'), 0.9); }
  }
  return function post() {
    const nn = W === 3 ? 7 : 4;
    for (let n = 0; n < nn; n++) {
      const ph = ((t * 0.22) + n / nn) % 1, nx = 31 + ph * 11 + Math.sin(ph * 8 + n) * 1.6, ny = 40 - ph * 30, al = ph < 0.12 ? ph / 0.12 : 1 - Math.max(0, (ph - 0.6) / 0.4);
      bitmap(NOTE, nx, ny, 0.8, [P('#ff90b0'), P('#ffd86a'), P('#8cf2e2'), P('#d0b8ff')][n % 4], al * (r.sing ? 1 : W === 0 ? 0.35 : 0.6));
    }
    if (r.sing && W >= 1) glow(lx - 1.4, ly - 1.4, 6, 0.18 + 0.1 * pulse, P('#ffd86a'));
    if (W === 3) glow(lx - 1.4, ly - 1.4, 8, 0.3 + 0.14 * pulse, P('#9ff7de'));
  };
}

// ------------------------------------------------------------------ ROGUE
