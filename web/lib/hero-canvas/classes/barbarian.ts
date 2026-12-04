// Ported from the Hero Roster v2 artifact.
import type { Engine } from "../engine";
import type { Rig } from "../moods";
import { gearFor } from "../../gear";
import { CREAM, FUR, GOLD, GREYSH, HAIR_O, LEATHER, P, R, RED, RIM_ROBE, STEEL, TAN, WOOD } from "../palette";
import { and, cap, ell, or, poly, rect } from "../geometry";
const EMBER = R(['#5a1408', '#c23a10', '#ff7a20', '#ffe070']);
export function drawBarbarian(e: Engine, r: Rig) {
  const { shape, flatShape, paint, glow, embers, limb, chain, leg, drawHead, drawFace } = e;
  const { t, by, hy, cb, bx, sx1, sx2, sx3, pulse } = r, hx = 24 + bx;
  const G = gearFor(e.st.level), W = G.weapon, B = G.body, HD = G.head, K = G.back, T = G.trinket;
  // war banner (Trinket II) and wolf-pelt cloak (Back II) sit behind
  if (T === 2) {
    const fw = Math.sin(t * 2) * 0.8;
    shape(cap(4.6 + bx, 10, 4.6 + bx, 60, 0.7, 0.8), WOOD, { k: 0.5 });
    shape(poly([[5.2 + bx, 11], [14.4 + bx + fw, 12.2], [12.6 + bx + fw, 16.8], [14.6 + bx + fw, 21.6], [5.2 + bx, 20.4]]), RED, { k: 0.7 });
    flatShape(ell(8.8 + bx, 16, 1.6, 1.6), CREAM[2]); flatShape(rect(8.2 + bx, 17, 9.4 + bx, 18.6), CREAM[2]);
  }
  if (K === 2) shape(poly([[13 + bx, 27 + by], [35 + bx, 27 + by], [39.4, 44], [37.4 + sx2 * 0.6, 56.4], [33.4, 54], [28.4, 57.2], [23.6, 54.4], [18.6, 57.2], [14, 54], [10.8 + sx2 * 0.6, 56.4], [8.8, 44]]), FUR, { k: 0.9, rim: RIM_ROBE, fn: (x: number, y: number) => (Math.abs(((x * 1.3 + y * 0.5) % 2.6)) < 0.3 && y > 34) ? -1 : 0 });
  shape(ell(hx, 14.8 + hy, 8.6, 8.2), HAIR_O, { k: 0.8 });
  chain([[hx - 7.2, 19 + hy], [hx - 8.6 + sx1 * 0.3, 24 + hy], [hx - 9.4 + sx2 * 0.5, 29 + hy], [hx - 9.8 + sx3 * 0.6, 33.6 + hy]], [1.3, 1.25, 1.1, 0.8], HAIR_O, { k: 0.4 });
  chain([[hx + 7.2, 19 + hy], [hx + 8.6 - sx1 * 0.3, 24 + hy], [hx + 9.4 - sx2 * 0.5, 29 + hy], [hx + 9.8 - sx3 * 0.6, 33.6 + hy]], [1.3, 1.25, 1.1, 0.8], HAIR_O, { k: 0.4 });
  // weapon, by tier
  const ax = 38 + bx, tl = Math.sin(t * 0.8) * 0.3, X = ax + tl;
  shape(cap(X, W === 0 ? 12 : 9, ax, 60.4, 1.2, 1.3), WOOD, { k: 0.5 });
  if (W === 0) { shape(ell(X, 11.4, 3.0, 5.2), WOOD, { k: 0.7 }); shape(or(ell(X - 1, 9, 0.5, 0.5), ell(X + 1.4, 12, 0.5, 0.5), ell(X - 0.6, 14, 0.5, 0.5)), LEATHER, { k: 0.3 }); }
  else if (W === 1) {
    shape(poly([[X + 0.6, 6.4], [X + 4.4, 5.2], [X + 5.6, 9.6], [X + 3.8, 13.4], [X + 0.6, 12]]), GREYSH, { k: 0.8 });
    shape(rect(X - 1.5, 11.8, X + 1.5, 13.6), LEATHER, { k: 0.4 }); shape(rect(X - 1.5, 7.6, X + 1.5, 8.8), LEATHER, { k: 0.4 });
  } else {
    shape(or(poly([[X + 0.6, 5.2], [X + 4.6, 2.6], [X + 7.4, 6.4], [X + 7.6, 11.6], [X + 4.8, 15.4], [X + 0.6, 12.8]]), poly([[X - 0.6, 6.8], [X - 3.4, 5.6], [X - 3.4, 11], [X - 0.6, 11.4]])), W === 3 ? EMBER : STEEL, { k: 0.9, fn: (x: number) => x > X + 5.2 ? 1 : 0 });
  }
  shape(rect(ax - 1.3, 44, ax + 1.3, 45.2), LEATHER, { k: 0.3 }); shape(rect(ax - 1.3, 47, ax + 1.3, 48.2), LEATHER, { k: 0.3 });
  leg(19.8, 44, 3.0, TAN, LEATHER); leg(28.2, 44, 3.0, TAN, LEATHER);
  shape(ell(19.8, 52.4, 3.9, 1.4), FUR, { k: 0.5 }); shape(ell(28.2, 52.4, 3.9, 1.4), FUR, { k: 0.5 });
  // torso
  shape(poly([[12.6 - cb + bx, 29.4 + by], [17.6 + bx, 25.6 + by], [30.4 + bx, 25.6 + by], [35.4 + cb + bx, 29.4 + by], [32.8, 38.8], [15.2, 38.8]]), TAN, {
    k: 1, rim: RIM_ROBE, fn: (x: number, y: number) => {
      const dx = Math.abs(x - 24);
      if (y > 28.5 + by && y < 35 && dx < 0.45) return -1;
      if (y > 34.3 + by && y < 35.2 + by && dx > 0.6 && dx < 6.5) return -1;
      if (y > 35.8 && y < 39 && dx < 0.4) return -1;
      if (y > 36.4 && y < 37 && dx > 0.6 && dx < 3.5) return -1;
      return 0;
    }
  });
  if (B >= 1) { shape(cap(17 + bx, 26.6 + by, 31.4 + bx, 38.2, 1.3, 1.3), LEATHER, { k: 0.4 }); shape(ell(24.2 + bx, 32.4 + by * 0.7, 1.1, 1.1), GOLD, { k: 0.3 }); }
  if (B >= 2) {
    shape(poly([[15.8 - cb + bx, 29 + by], [32.2 + cb + bx, 29 + by], [32, 38.6], [16, 38.6]]), B === 3 ? STEEL : LEATHER, { k: 0.8, fn: (x: number, y: number) => ((Math.floor((x + (Math.floor(y / 1.6) % 2) * 0.8) / 1.6) + Math.floor(y / 1.6)) % 2 === 0) ? -1 : 0 });
    shape(ell(24 + bx, 28.4 + by, 6.6, 2.2), FUR, { k: 0.8 });
    if (B === 3) { [-1, 1].forEach(sg => { shape(poly([[24 + sg * 9 + bx, 25 + by], [24 + sg * 13.6 + bx, 22.2 + by], [24 + sg * 13.4 + bx, 30 + by], [24 + sg * 8.6 + bx, 30 + by]]), STEEL, { k: 0.8 }); shape(poly([[24 + sg * 11.8 + bx, 23 + by], [24 + sg * 13.2 + bx, 18 + by], [24 + sg * 13.6 + bx, 23.6 + by]]), CREAM, { k: 0.4 }); }); }
  }
  if (K >= 1) shape(ell(33.4 + cb + bx, 27.4 + by, 5.2, 3.3), FUR, { k: 0.8 });
  shape(poly([[14.8, 38.2], [33.2, 38.2], [33.8, 45], [32, 47.4], [30.4, 45.4], [28.6, 48.6], [26.6, 46], [24, 49.4], [21.4, 46], [19.4, 48.6], [17.6, 45.4], [16, 47.4], [14.2, 45]]), FUR, { k: 0.8 });
  shape(rect(14.8, 37.2, 33.2, 40.0), LEATHER, { k: 0.5 });
  if (T === 2) { shape(ell(24, 39.2, 2.4, 2.2), CREAM, { k: 0.5 }); flatShape(ell(23, 39, 0.55, 0.65), P('#241410')); flatShape(ell(25, 39, 0.55, 0.65), P('#241410')); flatShape(rect(23.6, 40.2, 24.4, 41), P('#241410')); }
  else shape(ell(24, 38.6, 1.4, 1.2), LEATHER, { k: 0.4 });
  if (T >= 1) for (let i = 0; i < 7; i++) { const u = i / 6; shape(ell(17.6 + 12.8 * u + bx, 28.4 + by + 4.2 * (1 - Math.pow(2 * u - 1, 2)), 1.0, 1.2), CREAM, { k: 0.5 }); }
  // arms
  const BR = B === 3 ? STEEL : LEATHER;
  const S2 = [13.2 - cb + bx, 31 + by], E2 = [9.4 + bx, 37.4 + by * 0.6], H2 = [11.4 + bx, 43.8 + by * 0.25];
  limb(S2, E2, H2, 3.6, 3.3, 2.8, TAN, { k: 0.9 });
  shape(cap(E2[0] + 1.2, E2[1] + 3.2, H2[0] - 0.2, H2[1] - 1.2, 3.2, 3.0), BR, { k: 0.5 });
  shape(ell(H2[0], H2[1] + 1.1, 2.6, 2.3), TAN, { k: 0.5 });
  const S = [34.8 + cb + bx, 31 + by], E = [38.4 + bx, 36.8 + by * 0.6], H = [38.0 + bx, 42 + by * 0.25];
  limb(S, E, H, 3.6, 3.3, 2.8, TAN, { k: 0.9, rim: RIM_ROBE });
  shape(cap(E[0] - 0.2, E[1] + 2.6, H[0], H[1] - 1.2, 3.2, 3.0), BR, { k: 0.5 });
  shape(ell(H[0], H[1] + 1.1, 2.6, 2.3), TAN, { k: 0.5 });
  // head
  const cfg = { hx: 24, cy: 16.8, rx: 6.4, ry: 6.9, skin: TAN, sep: 2.8, eyeDy: 1.8, browDy: -0.9, browCol: P('#5a1a0a'), browW: 0.85, mouthDy: 5.5, noseDy: 3.9 };
  drawHead(r, cfg);
  shape(poly([[hx - 5.8, 20.6 + hy], [hx + 5.8, 20.6 + hy], [hx + 6.4, 25 + hy], [hx + 4.2, 30.6 + hy], [hx + sx1 * 0.3, 34.4 + hy], [hx - 4.2, 30.6 + hy], [hx - 6.4, 25 + hy]]), HAIR_O, { k: 0.8, fn: (x: number, y: number) => (Math.abs(((x * 1.6) % 1.2)) < 0.22 && y > 24 + hy) ? -1 : 0 });
  drawFace(r, cfg);
  shape(or(cap(hx - 0.2, 21.6 + hy, hx - 3.8, 22.8 + hy, 1.0, 0.8), cap(hx + 0.2, 21.6 + hy, hx + 3.8, 22.8 + hy, 1.0, 0.8)), HAIR_O, { k: 0.3 });
  shape(cap(hx - 2.4, 31 + hy, hx + 2.4, 31 + hy, 0.7, 0.7), GOLD, { k: 0.3 });
  if (T >= 1) [-1, 1].forEach(sg => { paint(rect(hx + sg * 3.6 - 1.4, 19.2 + hy, hx + sg * 3.6 + 1.4, 20 + hy), RED[2], 0.95); paint(rect(hx + sg * 3.6 - 1.2, 20.8 + hy, hx + sg * 3.6 + 1.2, 21.5 + hy), RED[2], 0.95); });
  if (HD <= 1) {
    shape(and(ell(hx, 15.4 + hy, 7.0, 6.4), rect(0, 0, 99, 13.8 + hy)), HAIR_O, { k: 0.8 });
    if (HD === 0) shape(or(poly([[hx - 5, 11 + hy], [hx - 6.4, 8 + hy], [hx - 2.6, 10.4 + hy]]), poly([[hx + 3, 10.6 + hy], [hx + 6.4, 8.4 + hy], [hx + 5.4, 12 + hy]])), HAIR_O, { k: 0.5 });
    if (HD === 1) shape(and(ell(hx, 16.8 + hy, 6.8, 7.2), rect(0, 12.4 + hy, 99, 14.2 + hy)), RED, { k: 0.5 });
  } else {
    shape(and(ell(hx, 15.4 + hy, 7.3, 6.8), rect(0, 0, 99, 13.8 + hy)), STEEL, { k: 1, rim: RIM_ROBE });
    shape(rect(hx - 7, 12.2 + hy, hx + 7, 13.8 + hy), LEATHER, { k: 0.5 });
    [-1, 1].forEach(sg => chain([[hx + sg * 6.6, 11.4 + hy], [hx + sg * 9.8, 8.2 + hy], [hx + sg * 10.8, 3.4 + hy]], [1.9, 1.5, 0.5], CREAM, { k: 0.5 }));
  }
  return function post() {
    if (W >= 2) {
      glow(X + 4, 9, 8, (W === 3 ? 0.3 : 0.18) + 0.14 * pulse, P('#ff8a40'));
      embers(r, X + 3, 6, W === 3 ? 9 : 5, 14, 3, P('#ff7a2c'), P('#ffd070'), 0.9, 0.35);
    }
    if (B === 3) { const a = 0.45 + 0.45 * pulse; paint(or(rect(23.6, 30, 24.4, 37), rect(19, 33.4, 29, 34.2)), P('#ff9a40'), a); [-1, 1].forEach(sg => paint(rect(24 + sg * 12.4 - 0.4, 33, 24 + sg * 12.4 + 0.4, 38), P('#ff9a40'), a)); }
    if (HD === 3) [-1, 1].forEach(sg => { glow(hx + sg * 10.8, 3.4 + hy, 4.4, 0.3 + 0.1 * pulse, P('#ff8a40')); embers(r, hx + sg * 10.8, 3.4 + hy, 3, 8, 2, P('#ff7a2c'), P('#ffd070'), 0.85, 0.4); });
    if (W <= 1 && B < 3) embers(r, 14, 28 + by, 2, 8, 3, P('#ff7a2c'), P('#ffd070'), 0.3, 0.2);
  };
}

// ------------------------------------------------------------------ WIZARD
