// Ported from the Hero Roster v2 artifact.
import type { Engine } from "../engine";
import type { Rig } from "../moods";
import { gearFor } from "../../gear";
import { BAND, BEAD, CREAM, GOLD, HOLY, LEATHER, MUSTARD, P, RIM_ROBE, ROBE, SASH, SKIN, WOOD } from "../palette";
import { and, cap, ell, poly, rect, ring } from "../geometry";
export function drawMonk(e: Engine, r: Rig) {
  const { shape, flatShape, paint, dot, glow, embers, spark, limb, chain, drawHead, drawFace } = e;
  const { t, by, hy, cb, bx, sx1, sx2, sx3, pulse, M, hop } = r;
  const G = gearFor(e.st.level), W = G.weapon, B = G.body, HD = G.head, K = G.back, T = G.trinket;
  const hbx = 28.0 + bx, hby = 13.3 + hy;
  const tp = [[hbx, hby], [hbx + 3.4 + sx1 * 0.6, hby + 2.4], [hbx + 5.0 + sx2, hby + 6.4], [hbx + 5.3 + sx3, hby + 10.4]];
  if (HD >= 2) chain(tp, [1.3, 1.1, 0.95, 0.5], BAND, { k: 0.5 });
  if (K === 2) chain([[30 + bx, 28 + by], [34 + bx + sx1 * 0.4, 36], [35.4 + bx + sx2 * 0.7, 46], [35.6 + sx3, 55]], [2.6, 2.4, 2.2, 1.5], MUSTARD, { k: 0.6 });
  // staff, by tier
  const stx = 37.6 + bx, tip = Math.sin(t * 0.9) * 0.35, SC = W === 3 ? GOLD : WOOD;
  shape(cap(stx + tip, W === 0 ? 11 : 9.2, stx, 60.2, 0.95, 1.0), SC, { k: 0.5 });
  if (W >= 1) shape(ring(stx + tip, 7.6, 2.6, 0.65), GOLD, { k: 0.5 });
  if (W >= 2) {
    shape(ell(stx + tip, 4.3, 0.9, 0.9), GOLD, { k: 0.4 });
    shape(ell(stx + tip - 2.6, 9.1, 0.75, 0.9), GOLD, { k: 0.3 });
    shape(ell(stx + tip + 2.6, 9.1, 0.75, 0.9), GOLD, { k: 0.3 });
  }
  [19.2, 28.8].forEach(fx => {
    shape(cap(fx, 54.5, fx, 57.2, 1.5, 1.4), SKIN, { k: 0.5 });
    shape(ell(fx + (fx < 24 ? -0.6 : 0.6), 58.3, 3.2, 1.45), WOOD, { k: 0.5 });
    flatShape(rect(fx - 1.6, 56.1, fx + 1.6, 56.6), P('#2b1609'));
  });
  flatShape(rect(21.6, 21.5, 26.4, 28.5 + by), SKIN[0]);
  shape(poly([[20.2, 25 + by], [27.8, 25 + by], [24 + bx, 33 + by]]), SKIN, { k: 0.6 });
  const RB = B === 0 ? CREAM : B === 3 ? GOLD : ROBE;
  const hem = [];
  for (let i = 0; i < 6; i++) hem.push([36.4 - i * 4.9, 56.4 + Math.sin(t * 1.8 + i * 0.9) * 0.35]);
  const robe = poly([[15.4 - cb + bx, 28.6 + by], [19.2 + bx, 25.5 + by], [24 + bx, 32.8 + by], [28.8 + bx, 25.5 + by], [32.6 + cb + bx, 28.6 + by], [32.8 + cb * 0.3, 38.5]].concat(hem).concat([[15.2 - cb * 0.3, 38.5]]));
  shape(robe, RB, {
    k: 1.0, rim: RIM_ROBE,
    fn: (x: number, y: number) => {
      if (y > 41) {
        const f1 = x - (18.4 - (y - 41) * 0.24), f2 = x - (24 + (y - 41) * 0.02), f3 = x - (30.0 + (y - 41) * 0.22);
        if (Math.abs(f1) < 0.55 || Math.abs(f2) < 0.45 || Math.abs(f3) < 0.55) return -1;
        if (Math.abs(f1 + 1.3) < 0.45 || Math.abs(f3 - 1.3) < 0.45) return 1;
      }
      return 0;
    }
  });
  shape(cap(19.4 + bx, 26.0 + by, 24.2 + bx, 32.4 + by, 1.1, 0.95), CREAM, { k: 0.45 });
  shape(cap(28.6 + bx, 26.0 + by, 23.8 + bx, 32.4 + by, 1.1, 0.95), CREAM, { k: 0.45 });
  if (K === 2) shape(ell(24 + bx, 27.4 + by, 8.8, 2.8), MUSTARD, { k: 0.8 });
  if (B >= 2) {
    shape(poly([[15.4 - cb * 0.3 + bx, 37.2 + by * 0.5], [32.8 + cb * 0.3 + bx, 37.2 + by * 0.5], [33.5, 41.6 + by * 0.3], [14.7, 41.6 + by * 0.3]]), SASH, { k: 0.8, rim: RIM_ROBE });
    const kx = 20.2 + bx, ky = 40.0 + by * 0.3;
    shape(ell(kx, ky, 2.5, 2.3), SASH, { k: 0.6 });
    chain([[kx - 0.5, ky + 1.5], [kx - 1.4 + sx1 * 0.4, ky + 5.2], [kx - 2.0 + sx2 * 0.7, ky + 9.0]], [1.5, 1.3, 0.9], SASH, { k: 0.5 });
    chain([[kx + 0.8, ky + 1.5], [kx + 1.5 + sx2 * 0.4, ky + 4.9], [kx + 1.1 + sx3 * 0.7, ky + 7.9]], [1.4, 1.2, 0.8], SASH, { k: 0.5 });
  } else shape(rect(15.4, 37.4, 32.8, 39.2), LEATHER, { k: 0.5 });
  if (B === 3) {
    shape(and(robe, rect(0, 54, 99, 56)), HOLY, { k: 0.4 });
    [[24, 44.6], [24, 48.4], [24, 52.2]].forEach((q, i) => paint(ring(q[0] + bx, q[1], 1.1, 0.35), P('#fff6c0'), 0.55 + 0.45 * Math.sin(t * 2.4 + i * 1.6)));
  }
  if (K >= 1) for (let bi = 0; bi < 7; bi++) {
    const u = bi / 6, bxp = 20.0 + 8.0 * u + bx, byp = 27.0 + by + 6.0 * (1 - Math.pow(2 * u - 1, 2));
    shape(ell(bxp, byp, 1.05, 1.05), bi === 3 ? GOLD : BEAD, { k: 0.4 });
  }
  const S = [31.8 + cb + bx, 29.8 + by], E = [35.0 + bx, 35.6 + by * 0.6], H = [37.5 + bx, 41.4 + by * 0.25];
  limb(S, E, H, 3.0, 2.9, 2.5, RB, { k: 0.9, rim: RIM_ROBE });
  shape(cap(H[0] - 0.2, H[1] - 1.9, H[0] + 0.1, H[1] - 1.2, 2.6, 2.6), CREAM, { k: 0.45 });
  shape(ell(H[0], H[1] + 0.9, 2.0, 1.9), SKIN, { k: 0.5, fn: (x: number, y: number) => (Math.abs(((y - (H[1] - 0.2)) % 1.15)) < 0.3 && y > H[1] - 0.6 && y < H[1] + 2.4) ? -1 : 0 });
  shape(ell(H[0] - 1.9, H[1] + 0.3, 0.9, 1.4), SKIN, { k: 0.4 });
  const cfg = { hx: 24, cy: 16.4, rx: 6.2, ry: 7.2 };
  const head = drawHead(r, cfg);
  const hx = 24 + bx;
  if (HD >= 1) {
    shape(and(head, rect(0, 12.4 + hy, 99, 14.2 + hy)), BAND, { k: 0.5 });
    paint(and(head, rect(0, 12.4 + hy, 99, 12.8 + hy)), P('#d86a50'), 0.35);
  }
  if (HD >= 2) flatShape(ell(hx, 10.2 + hy, 0.65, 0.65), P('#c13a2e'));
  if (HD === 3) { flatShape(ell(hx, 10.2 + hy, 1.1, 1.1), P('#ffe070')); }
  drawFace(r, cfg);
  const S2 = [16.2 - cb + bx, 29.8 + by], E2 = [13.4 + bx, 37.4 + by * 0.6], H2 = [8.4 + bx, 41.0 + by * 0.25];
  limb(S2, E2, H2, 3.0, 2.9, 2.5, RB, { k: 0.9 });
  shape(cap(H2[0] + 2.4, H2[1] - 1.9, H2[0] + 1.6, H2[1] - 1.3, 2.5, 2.5), CREAM, { k: 0.45 });
  shape(ell(H2[0] - 0.3, H2[1] + 0.5, 2.3, 1.35), SKIN, { k: 0.5 });
  shape(ell(H2[0] - 2.4, H2[1] - 0.1, 0.9, 0.75), SKIN, { k: 0.3 });
  return function post() {
    if (T >= 1) {
      const ox = 8.2 + bx, oy = 35.0 + by * 0.25 + Math.sin(t * 1.7) * 1.1 + (M.hop ? hop * 0.5 : 0), oi = M.orb;
      glow(ox, oy, 9 * (0.8 + 0.2 * oi), (0.34 + 0.26 * pulse) * oi, P('#ffc94a'));
      const orad = (2.5 + pulse * 0.5) * (0.65 + 0.35 * Math.min(oi, 1.2));
      shape(ell(ox, oy, orad, orad), GOLD, { k: 0.5 });
      flatShape(ell(ox - 0.3, oy - 0.3, orad * 0.5, orad * 0.5), P('#fffbe0'));
      for (let m = 0; m < 3; m++) { const a = t * 2.1 + m * 2.094; dot(ox + Math.cos(a) * (4.4 + pulse * 0.4), oy + Math.sin(a) * 1.7, P('#ffe58a'), 0.95); }
      embers(r, ox, oy, 7, 24, 5, P('#ffb347'), P('#fff0a0'), oi * 0.95, 0.32 * (0.6 + oi * 0.5));
      if (T === 2) for (let m = 0; m < 8; m++) { const a = -t * 1.2 + m * 0.785, ex = ox + Math.cos(a) * 8.6, ey = oy + Math.sin(a) * 3.4; shape(ell(ex, ey, 0.95, 0.95), m % 4 === 0 ? GOLD : BEAD, { k: 0.4 }); }
    }
    if (W === 3) { glow(stx + tip, 7.6, 7, 0.3 + 0.14 * pulse, P('#ffb040')); embers(r, stx + tip, 6, 6, 14, 3, P('#ff9a30'), P('#fff0a0'), 0.9, 0.4); }
    if (HD === 3) glow(hx, 10.2 + hy, 4, 0.3 + 0.2 * pulse, P('#ffe070'));
    const gl = t % 4.2;
    if (W >= 2 && gl < 0.28) spark(stx + tip, 4.3, Math.sin(gl / 0.28 * Math.PI) * 2.6, P('#ffffff'));
  };
}

// ------------------------------------------------------------------ PALADIN
