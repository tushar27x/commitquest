// Ported from the Hero Roster v2 artifact.
import type { Engine } from "../engine";
import type { Rig } from "../moods";
import { gearFor } from "../../gear";
import { CREAM, CYAN, GOLD, HOLY, LEATHER, MUSTARD, P, RIM_ROBE, SKIN, STEEL, TEAL, WHITE, WOOD } from "../palette";
import { and, cap, ell, minus, or, poly, rect } from "../geometry";

// ------------------------------------------------------------------ CLERIC
export function drawCleric(e: Engine, r: Rig) {
  const { shape, flatShape, paint, glow, limb, drawHead, drawFace } = e;
  const { t, by, hy, cb, bx, pulse, M } = r, hx = 24 + bx;
  const G = gearFor(e.st.level), W = G.weapon, B = G.body, HD = G.head, K = G.back, T = G.trinket;
  const stx = 37.4 + bx, tip = Math.sin(t * 0.8) * 0.3, X = stx + tip;
  // mantle behind the robe (Back II)
  if (K === 2) { const wv = Math.sin(t * 1.3) * 0.4, mp = poly([[17 + bx, 27 + by], [31 + bx, 27 + by], [39 + bx, 44], [40.6 + wv, 58], [7.4 - wv, 58], [9 + bx, 44]]); shape(mp, WHITE, { k: 0.8, rim: RIM_ROBE }); shape(and(mp, rect(0, 56, 99, 70)), GOLD, { k: 0.3 }); }
  // staff, by tier
  const SC = W === 3 ? GOLD : WOOD;
  shape(cap(X, W === 0 ? 11 : 12, stx, 60.4, 0.95, 1.05), SC, { k: 0.5 });
  if (W === 0) shape(ell(X, 10.6, 1.5, 1.5), WOOD, { k: 0.5 });
  else if (W === 1) shape(ell(X, 10.2, 2.0, 2.0), MUSTARD, { k: 0.6 });
  else {
    const rot = t * 0.5, n = W === 3 ? 12 : 8, rad = W === 3 ? 3.9 : 3.3, len = W === 3 ? 6.6 : 5.3;
    for (let i = 0; i < n; i++) { const a = rot + i * Math.PI * 2 / n; shape(cap(X + Math.cos(a) * rad, 9.8 + Math.sin(a) * rad, X + Math.cos(a) * len, 9.8 + Math.sin(a) * len, 0.6, 0.35), HOLY, { k: 0.3 }); }
    shape(ell(X, 9.8, W === 3 ? 3.3 : 2.7, W === 3 ? 3.3 : 2.7), HOLY, { k: 0.6 });
  }
  const RB = B === 0 ? CREAM : WHITE;
  const hem = []; for (let i = 0; i < 7; i++) hem.push([38.4 - i * 4.7, 56.6 + Math.sin(t * 1.7 + i * 0.8) * 0.4]);
  const robe = poly([[15.8 - cb + bx, 28.2 + by], [19.2 + bx, 25.8 + by], [28.8 + bx, 25.8 + by], [32.2 + cb + bx, 28.2 + by], [33.2, 40]].concat(hem).concat([[14.8, 40]]));
  shape(robe, RB, { k: 1, rim: RIM_ROBE, fn: (x: number, y: number) => (y > 41 && (Math.abs(x - 17) < 0.4 || Math.abs(x - 31.2) < 0.4)) ? -1 : 0 });
  if (B >= 1) { shape(and(robe, rect(0, 52.6, 99, 70)), TEAL, { k: 0.5 }); paint(and(robe, rect(0, 52.6, 99, 53.3)), GOLD[2], 1); }
  if (B >= 2) {
    shape(or(cap(20.4 + bx, 26.6 + by, 20.0, 53, 1.7, 2.0), cap(27.6 + bx, 26.6 + by, 28.0, 53, 1.7, 2.0)), TEAL, { k: 0.7 });
    shape(or(rect(23.4 + bx, 31 + by, 24.6 + bx, 37 + by), rect(21.6 + bx, 32.8 + by, 26.4 + bx, 34 + by)), GOLD, { k: 0.3 });
    shape(ell(hx, 27.2 + by, 8.8, 3.1), TEAL, { k: 0.8 });
    shape(ell(hx, 29.4 + by, 1.1, 1.1), GOLD, { k: 0.3 });
  } else if (B === 1) shape(ell(hx, 27.2 + by, 7.4, 2.4), TEAL, { k: 0.8 });
  shape(rect(16, 38.2, 32, 40.2), B >= 1 ? TEAL : LEATHER, { k: 0.5 }); if (B >= 1) shape(ell(24, 39.2, 1.3, 1.3), GOLD, { k: 0.3 });
  if (B === 3) {
    shape(rect(23.4 + bx, 40, 24.6 + bx, 56), GOLD, { k: 0.3 });
    for (const side of [-1, 1]) {
      const shoulder = 24 + bx;
      shape(poly([
        [shoulder + side * 8, 27.5 + by], [shoulder + side * 9.2, 25.6 + by],
        [shoulder + side * 13.3, 25.2 + by], [shoulder + side * 11.6, 27.5 + by],
      ]), WHITE, { k: 0.55 });
      shape(poly([
        [shoulder + side * 8.1, 28.4 + by], [shoulder + side * 11.4, 28.2 + by],
        [shoulder + side * 13, 28 + by], [shoulder + side * 11.4, 30.1 + by],
        [shoulder + side * 8.5, 30.7 + by],
      ]), WHITE, { k: 0.55 });
    }
  }
  if (K >= 1) { shape(or(cap(21 + bx, 28 + by, 24 + bx, 31.4 + by, 0.25, 0.25), cap(27 + bx, 28 + by, 24 + bx, 31.4 + by, 0.25, 0.25)), GOLD, { k: 0.3 }); shape(ell(24 + bx, 32.2 + by, 1.1, 1.1), GOLD, { k: 0.4 }); }
  const CF = B >= 1 ? TEAL : LEATHER;
  const S = [32 + cb + bx, 29.6 + by], E = [36 + bx, 35 + by * 0.6], H = [37.4 + bx, 40.4 + by * 0.25];
  limb(S, E, H, 3.1, 3.5, 3.4, RB, { k: 0.9, rim: RIM_ROBE });
  shape(cap(H[0] - 0.1, H[1] - 1.9, H[0] + 0.1, H[1] - 1.1, 3.1, 3.1), CF, { k: 0.4 });
  shape(ell(H[0], H[1] + 1.2, 1.9, 1.7), SKIN, { k: 0.5 });
  const S2 = [16.2 - cb + bx, 29.6 + by], E2 = [12.4 + bx, 34.6 + by * 0.6], H2 = [10.2 + bx, 39 + by * 0.25];
  limb(S2, E2, H2, 3.1, 3.5, 3.4, RB, { k: 0.9 });
  shape(cap(H2[0] + 0.4, H2[1] - 1.9, H2[0] + 0.1, H2[1] - 1.1, 3.1, 3.1), CF, { k: 0.4 });
  shape(ell(H2[0] - 0.3, H2[1] + 0.9, 2.1, 1.3), SKIN, { k: 0.5 });
  // lantern in hand (Trinket I)
  const gx = 9.8 + bx, gy = 33.2 + by * 0.25 + Math.sin(t * 1.7) * 1.0;
  if (T === 1) {
    const ly = gy + 4.6;
    shape(cap(gx, ly - 5, gx, ly - 2.6, 0.25, 0.25), LEATHER, { k: 0.3 });
    shape(rect(gx - 2, ly - 2.6, gx + 2, ly + 2.6), LEATHER, { k: 0.5 });
    flatShape(rect(gx - 1.1, ly - 1.7, gx + 1.1, ly + 1.7), P('#ffe58a'));
  }
  const cfg = { hx: 24, cy: 17.4, rx: 5.6, ry: 6.3, sep: 2.6, eyeDy: 1.8, browDy: -0.8, mouthDy: 5.8, noseDy: 4.0 };
  drawHead(r, cfg);
  shape(or(cap(hx - 5.4, 14.4 + hy, hx - 6.0, 22 + hy, 1.6, 1.3), cap(hx + 5.4, 14.4 + hy, hx + 6.0, 22 + hy, 1.6, 1.3)), LEATHER, { k: 0.5 });
  drawFace(r, cfg);
  shape(and(ell(hx, 15.6 + hy, 6.2, 6.0), rect(0, 0, 99, 13.8 + hy)), LEATHER, { k: 0.9 });
  if (HD === 1) shape(and(ell(hx, 16.4 + hy, 6.4, 6.4), rect(0, 12.6 + hy, 99, 14.4 + hy)), WHITE, { k: 0.5 });
  if (HD === 2) { paint(and(ell(hx, 16.4 + hy, 6.6, 6.6), rect(0, 12.8 + hy, 99, 13.8 + hy)), STEEL[2], 1); flatShape(ell(hx, 13.2 + hy, 0.9, 0.9), CYAN[2]); }
  const hy2 = 6.2 + hy * 0.7 + Math.sin(t * 1.8) * 0.7;
  return function post() {
    if (HD === 3) {
      glow(hx, hy2, 10, 0.3 + 0.18 * pulse, P('#ffd86a'));
      const halo = minus(ell(hx, hy2, 6.0, 2.1), ell(hx, hy2, 4.7, 1.2));
      paint(halo, HOLY[1], 1);
      paint(and(halo, rect(0, 0, 99, hy2 - 0.3)), HOLY[3], 0.95);
    }
    if (W >= 2) glow(X, 9.8, W === 3 ? 12 : 9, (W === 3 ? 0.34 : 0.22) + 0.16 * pulse, P('#ffd86a'));
    else if (W === 1) glow(X, 10.2, 5, 0.18 + 0.1 * pulse, P('#ffd86a'));
    if (T === 1) glow(gx, gy + 4.6, 6, 0.3 + 0.12 * pulse, P('#ffd070'));
    if (T === 2) {
      const bx2 = 7 + bx, by2 = 26 + by * 0.4 + Math.sin(t * 1.6) * 1.2;
      shape(poly([[bx2 - 3, by2 - 2.4], [bx2 + 3, by2 - 2.4], [bx2 + 3, by2 + 2.6], [bx2 - 3, by2 + 2.6]]), TEAL, { k: 0.6 });
      paint(rect(bx2 - 0.4, by2 - 1.6, bx2 + 0.4, by2 + 1.8), GOLD[2], 1); paint(rect(bx2 - 1.4, by2 - 0.6, bx2 + 1.4, by2 + 0.2), GOLD[2], 1);
      paint(rect(bx2 - 2.6, by2 + 2.0, bx2 + 2.6, by2 + 2.5), CREAM[2], 1);
      glow(bx2, by2, 6, 0.22 + 0.1 * pulse, P('#ffd86a'));
    }
    if (T === 2) {
      const oi = Math.max(M.orb, 0.3), L = 3.1 + pulse * 0.5, hx2 = gx, hy3 = gy;
      glow(hx2, hy3, 9, (0.26 + 0.2 * pulse) * oi, P('#5ef0c8'));
      paint(or(rect(hx2 - 0.9, hy3 - L, hx2 + 0.9, hy3 + L), rect(hx2 - L, hy3 - 0.9, hx2 + L, hy3 + 0.9)), TEAL[2], 1);
      paint(or(rect(hx2 - 0.45, hy3 - L + 0.7, hx2 + 0.45, hy3 + L - 0.7), rect(hx2 - L + 0.7, hy3 - 0.45, hx2 + L - 0.7, hy3 + 0.45)), P('#e8fff8'), 1);
      for (let k = 0; k < 4; k++) {
        const ph = ((t * 0.3) + k / 4) % 1, px = hx2 + Math.sin(k * 4.1 + ph * 5) * 3.2, py = hy3 - 3 - ph * 18, al = (1 - ph) * oi;
        paint(or(rect(px - 0.4, py - 1.1, px + 0.4, py + 1.1), rect(px - 1.1, py - 0.4, px + 1.1, py + 0.4)), P('#9ff7de'), al);
      }
    }
    if (B === 3) for (let n = 0; n < 6; n++) { const ph = ((t * 0.25) + n / 6) % 1; paint(ell(hx + Math.sin(n * 2.3) * 11, 52 - ph * 36, 0.55, 0.55), P('#fff6c0'), (1 - ph) * 0.9); }
  };
}

// ------------------------------------------------------------------ BARD
