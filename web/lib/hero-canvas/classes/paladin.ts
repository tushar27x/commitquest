// Ported from the Hero Roster v2 artifact.
import type { Engine } from "../engine";
import type { Rig } from "../moods";
import { gearFor } from "../../gear";
import { BLUE, GOLD, GREYSH, HOLY, LEATHER, P, PANTS, RED, RIM_ROBE, STEEL, TUNIC, WOOD } from "../palette";
import { and, cap, ell, minus, or, poly, rect, ring } from "../geometry";
export function drawPaladin(e: Engine, r: Rig) {
  const { shape, flatShape, paint, glow, embers, spark, limb, chain, leg, drawHead, drawFace } = e;
  const { t, by, hy, cb, bx, sx1, sx2, sx3, pulse } = r, sw = Math.sin(t * 1.8) * 0.4;
  const G = gearFor(e.st.level), W = G.weapon, B = G.body, HD = G.head, K = G.back, T = G.trinket;
  const px0 = 24 + bx, py0 = 7.6 + hy, hx = 24 + bx;
  const MT = B === 0 ? TUNIC : B === 1 ? GREYSH : STEEL;
  // cape hangs behind the body (Back I short, Back II long with gold hem)
  if (K >= 1) {
    const L = K === 2 ? 58.4 : 46, wv = Math.sin(t * 1.3) * 0.5;
    const cp = poly([[17 + bx, 27 + by], [31 + bx, 27 + by], [(K === 2 ? 36.8 : 34.2) + bx, 40], [(K === 2 ? 38.2 : 34.6) + wv, L], [(K === 2 ? 9.8 : 13.4) - wv, L], [(K === 2 ? 11.2 : 13.8) + bx, 40]]);
    shape(cp, BLUE, { k: 0.8, rim: RIM_ROBE });
    if (K === 2) shape(and(cp, rect(0, L - 1.8, 99, 70)), GOLD, { k: 0.3 });
  }
  if (HD >= 2) chain([[px0, py0], [px0 + 3.5, py0 - 1.4 + sx1 * 0.2], [px0 + 7.5 + sx1 * 0.5, py0 + 0.6], [px0 + 10 + sx2 * 0.7, py0 + 4.6], [px0 + 10.8 + sx3 * 0.8, py0 + 9.8]], [1.8, 2.0, 1.7, 1.3, 0.7], RED, { k: 0.6 });
  leg(20.2, 44, 2.8, B === 0 ? PANTS : STEEL, LEATHER); leg(27.8, 44, 2.8, B === 0 ? PANTS : STEEL, LEATHER);
  // tabard + body armour
  if (B >= 1) shape(poly([[17.0, 37.6], [31.0, 37.6], [32.6, 51 + sw], [28, 53 + sw], [24, 52 + sw * 0.5], [20, 53 + sw], [15.4, 51 + sw]]), BLUE, { k: 0.9, rim: RIM_ROBE });
  if (B >= 2) shape(or(rect(23.3, 40.8, 24.7, 49.6), rect(20.6, 43.2, 27.4, 44.6)), GOLD, { k: 0.3 });
  shape(poly([[16.2 - cb + bx, 28.6 + by], [19.6 + bx, 26 + by], [28.4 + bx, 26 + by], [31.8 + cb + bx, 28.6 + by], [31.2, 38.2], [16.8, 38.2]]), MT, {
    k: 1, rim: RIM_ROBE, fn: (x: number, y: number) => B >= 2 ? ((Math.abs(x - 24) < 0.4 && y > 29 + by) ? -1 : (y > 33.4 && y < 34.2 ? -1 : 0)) : B === 1 ? (((Math.floor(x * 1.5) + Math.floor(y * 1.5)) % 2 === 0) ? -1 : 0) : 0
  });
  if (B === 3) { paint(rect(16.8, 38.0, 31.2, 38.6), GOLD[2], 1); paint(rect(19.6, 26.2, 28.4, 26.8), GOLD[2], 1); }
  shape(rect(16.4, 37.2, 31.6, 39.6), LEATHER, { k: 0.5 }); if (B >= 1) shape(rect(22.6, 36.9, 25.4, 39.9), GOLD, { k: 0.4 });
  shape(ell(24 + bx, 26.4 + by, 3.9, 1.9), MT, { k: 0.5 });
  // left arm + shield (Trinket)
  limb([15 + bx, 31 + by], [12.5, 35.6 + by * 0.6], [12.2, 41.5 + by * 0.25], 2.6, 2.5, 2.2, MT, { k: 0.8 });
  const sy = by * 0.4, sh = (pts: number[][]) => pts.map((p) => [p[0] + bx, p[1] + sy]);
  if (T === 1) {
    shape(ell(10.5 + bx, 37 + sy, 6.4, 6.4), WOOD, { k: 0.7 });
    shape(ring(10.5 + bx, 37 + sy, 4.2, 0.8), BLUE, { k: 0.8 });
    shape(ell(10.5 + bx, 37 + sy, 1.6, 1.6), STEEL, { k: 0.5 });
  } else if (T === 2) {
    shape(poly(sh([[3.4, 29.2], [17.6, 29.2], [17.6, 41.4], [10.5, 51.8], [3.4, 41.4]])), GOLD, { k: 0.6 });
    shape(poly(sh([[4.9, 30.7], [16.1, 30.7], [16.1, 40.8], [10.5, 49.6], [4.9, 40.8]])), BLUE, { k: 0.9 });
    shape(or(rect(9.8 + bx, 32.2 + sy, 11.2 + bx, 46.8 + sy), rect(6.6 + bx, 36.0 + sy, 14.4 + bx, 37.4 + sy)), GOLD, { k: 0.3 });
    shape(ell(10.5 + bx, 36.7 + sy, 1.9, 1.9), GOLD, { k: 0.4 });
  } else shape(ell(12.2 + bx, 42.4, 2.1, 1.9), MT, { k: 0.5 });
  if (B >= 2) shape(ell(14.8 - cb + bx, 29.4 + by, 3.9, 3.2), B === 3 ? GOLD : STEEL, { k: 0.8 });
  // sword arm, by weapon tier
  const S = [32.6 + cb + bx, 30.2 + by], E = [36.2 + bx, 35.8 + by * 0.6], H = [36.8 + bx, 41.6 + by * 0.25], tipx = 36.8 + bx + Math.sin(t * 0.9) * 0.25;
  const top = [13.4, 11.4, 8.4, 6.2][W], BR = [WOOD, GREYSH, STEEL, HOLY][W], bw = W === 3 ? 1.1 : 1.0;
  shape(or(cap(H[0], H[1] - 2, tipx, top + 4, 1.5, 1.0), poly([[tipx - bw, top + 4.2], [tipx + bw, top + 4.2], [tipx, top]])), BR, { k: 0.7, fn: (x: number) => Math.abs(x - tipx) < 0.35 ? 1 : 0 });
  shape(rect(H[0] - 3.8, H[1] - 3.3, H[0] + 3.8, H[1] - 2.1), W >= 2 ? GOLD : LEATHER, { k: 0.4 });
  shape(cap(32.6 + cb + bx, 30.2 + by, 36.2 + bx, 35.8 + by * 0.6, 2.7, 2.6), MT, { k: 0.8 });
  limb(S, E, H, 2.7, 2.6, 2.3, MT, { k: 0.8, rim: RIM_ROBE });
  shape(ell(H[0], H[1] + 0.5, 2.2, 2.0), MT, { k: 0.5 });
  shape(ell(H[0], H[1] + 3.6, 1.1, 1.1), W >= 2 ? GOLD : LEATHER, { k: 0.4 });
  if (B >= 2) shape(ell(33.2 + cb + bx, 29.4 + by, 3.9, 3.2), B === 3 ? GOLD : STEEL, { k: 0.8, rim: RIM_ROBE });
  // head + helm, by tier
  const cfg = { hx: 24, cy: 17.6, rx: 5.6, ry: 6.3, noEars: true, noNose: true, sep: 2.3, eyeDy: 1.4, browDy: -1.2, mouthDy: 5.0 };
  drawHead(r, cfg); drawFace(r, cfg);
  if (HD === 0) shape(and(ell(hx, 16.2 + hy, 6.2, 6.8), rect(0, 0, 99, 13.6 + hy)), LEATHER, { k: 0.9 });
  else if (HD === 1) {
    shape(and(ell(hx, 16.4 + hy, 6.5, 6.9), rect(0, 0, 99, 14.6 + hy)), STEEL, { k: 1, rim: RIM_ROBE });
    shape(rect(hx - 6.4, 13.6 + hy, hx + 6.4, 14.8 + hy), STEEL, { k: 0.5 });
  } else {
    const dome = ell(hx, 16.4 + hy, 7.0, 7.4);
    if (HD === 3) { [-1, 1].forEach(sg => { shape(poly([[hx + sg * 6.2, 11 + hy], [hx + sg * 12.8, 5.4 + hy], [hx + sg * 11.6, 13 + hy], [hx + sg * 6.4, 16 + hy]]), GOLD, { k: 0.5 }); shape(poly([[hx + sg * 6.6, 12 + hy], [hx + sg * 11.4, 8 + hy], [hx + sg * 10.4, 12.6 + hy]]), HOLY, { k: 0.4 }); }); }
    shape(and(dome, rect(0, 0, 99, 16.2 + hy)), STEEL, { k: 1, rim: RIM_ROBE });
    flatShape(and(dome, rect(0, 15.0 + hy, 99, 16.2 + hy)), GOLD[1]);
    shape(or(cap(hx - 5.4, 16.2 + hy, hx - 4.8, 23.4 + hy, 1.5, 1.1), cap(hx + 5.4, 16.2 + hy, hx + 4.8, 23.4 + hy, 1.5, 1.1)), STEEL, { k: 0.5 });
    shape(rect(hx - 0.5, 16.2 + hy, hx + 0.5, 20.8 + hy), STEEL, { k: 0.4 });
    shape(ell(hx, 9.4 + hy, HD === 3 ? 2.2 : 1.6, HD === 3 ? 1.8 : 1.3), GOLD, { k: 0.4 });
  }
  return function post() {
    if (B === 3) { const hl = minus(ell(hx, 2.6 + hy * 0.5, 6.2, 1.5), ell(hx, 2.6 + hy * 0.5, 4.6, 0.7)); paint(hl, HOLY[1], 1); paint(and(hl, rect(0, 0, 99, 2.4 + hy * 0.5)), HOLY[3], 0.9); glow(hx, 3, 9, 0.2 + 0.1 * pulse, P('#fff0a0')); }
    if (W >= 2) {
      glow(tipx, 26, 9, (W === 3 ? 0.34 : 0.2) + 0.16 * pulse, W === 3 ? P('#ffe9a0') : P('#bcd8ff'));
      embers(r, tipx, 12, W === 3 ? 8 : 5, 14, 3, P('#fff3b0'), P('#ffffff'), 0.9, 0.3);
      const gl = (t + 1.3) % 3.8; if (gl < 0.3) spark(tipx, top + 1.2, Math.sin(gl / 0.3 * Math.PI) * 2.4, P('#ffffff'));
    }
  };
}

// ------------------------------------------------------------------ BARBARIAN
