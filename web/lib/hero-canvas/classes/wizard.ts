// Ported from the Hero Roster v2 artifact.
import type { Engine } from "../engine";
import type { Rig } from "../moods";
import { gearFor } from "../../gear";
import { hsh } from "../palette";
import { APPR, BLUE, CELEST, CREAM, CRYSTAL, CYAN, EYE, FUR, GOLD, LEATHER, MANTLE, MUSTARD, P, PALE, PANTS, PURPLE, RED, RIM_ROBE, SASH, SLATE, TUNIC, WHITE, WOOD } from "../palette";
import { and, cap, ell, or, poly, rect } from "../geometry";
export function drawWizard(e: Engine, r: Rig) {
  const { shape, flatShape, paint, dot, glow, embers, limb, chain, drawHead, drawFace } = e;
  const { t, by, hy, cb, bx, sx1, pulse, M } = r, hx = 24 + bx;
  const G = gearFor(e.st.level), W = G.weapon, B = G.body, HD = G.head, K = G.back, T = G.trinket;
  const stx = 37.4 + bx, tip = Math.sin(t * 0.7) * 0.3, X = stx + tip;
  const RB = B === 0 ? TUNIC : B === 1 ? APPR : B === 2 ? PURPLE : CELEST;
  // mantle hangs behind the robe (Back II)
  if (K === 2) {
    const wv = Math.sin(t * 1.3) * 0.4;
    shape(poly([[17 + bx, 27 + by], [31 + bx, 27 + by], [39.2 + bx, 44], [41 + wv, 58.2], [7 - wv, 58.2], [8.8 + bx, 44]]), MANTLE, { k: 0.8, rim: RIM_ROBE });
  }
  // weapon, by tier
  if (W === 0) shape(cap(X, 9.5, stx, 60.4, 0.7, 0.95), WOOD, { k: 0.5 });
  else {
    shape(cap(X, W === 1 ? 6.5 : 8, stx, 60.4, W === 1 ? 0.9 : 1.0, 1.1), WOOD, { k: 0.5 });
    if (W === 1) {
      shape(ell(X + 0.3, 22, 1.5, 1.2), WOOD, { k: 0.5 });
      shape(or(cap(X - 1.9, 8.4, X - 1.5, 5.4, 0.45, 0.4), cap(X + 1.9, 8.4, X + 1.5, 5.4, 0.45, 0.4)), WOOD, { k: 0.4 });
      shape(poly([[X, 2.8], [X + 1.5, 5.4], [X, 8.2], [X - 1.5, 5.4]]), CRYSTAL, { k: 0.8, fn: (x: number) => x > X ? -1 : 0 });
    } else {
      const big = W === 3;
      shape(poly([[X, big ? 0.4 : 0.8], [X + (big ? 2.9 : 2.3), 4.8], [X, big ? 10.4 : 9.8], [X - (big ? 2.9 : 2.3), 4.8]]), CRYSTAL, { k: 0.8, fn: (x: number) => x > X ? -1 : 0 });
      shape(or(cap(X - 2.9, 9.8, X - 2.4, 5.2, 0.55, 0.5), cap(X + 2.9, 9.8, X + 2.4, 5.2, 0.55, 0.5)), GOLD, { k: 0.3 });
    }
  }
  // legs show under the short tunic
  if (B === 0) {
    shape(or(cap(20.4, 45, 20, 57.4, 2.3, 2.1), cap(27.6, 45, 28, 57.4, 2.3, 2.1)), PANTS, { k: 0.5 });
    shape(or(ell(19.6, 58.4, 3.2, 1.7), ell(28.4, 58.4, 3.2, 1.7)), LEATHER, { k: 0.5 });
  }
  const hem = []; for (let i = 0; i < 7; i++) hem.push([39 - i * 5, 56.6 + Math.sin(t * 1.6 + i * 0.8) * 0.45]);
  const robe = B === 0
    ? poly([[15.6 - cb + bx, 28.2 + by], [19.4 + bx, 25.8 + by], [28.6 + bx, 25.8 + by], [32.4 + cb + bx, 28.2 + by], [33, 40], [32.4, 47.6], [15.6, 47.6], [14.8, 40]])
    : poly([[15.6 - cb + bx, 28.2 + by], [19.4 + bx, 25.8 + by], [28.6 + bx, 25.8 + by], [32.4 + cb + bx, 28.2 + by], [33.4, 40]].concat(hem).concat([[14.6, 40]]));
  shape(robe, RB, {
    k: 1, rim: RIM_ROBE, fn: (x: number, y: number) => {
      if (B > 0 && y > 40) { const f1 = x - (16.4 - (y - 40) * 0.5), f2 = x - (31.6 + (y - 40) * 0.5); if (Math.abs(f1) < 0.5 || Math.abs(f2) < 0.5) return -1; if (Math.abs(f1 + 1.2) < 0.4) return 1; }
      return 0;
    }
  });
  if (B === 0) {
    shape(and(robe, rect(0, 37.4, 99, 39)), LEATHER, { k: 0.4 });
    flatShape(ell(20, 43, 1.7, 1.5), BLUE[2]); flatShape(ell(28.6, 32.6, 1.5, 1.3), SASH[2]); flatShape(ell(26, 45, 1.2, 1.0), MUSTARD[2]);
  } else if (B === 1) {
    shape(and(robe, rect(0, 38, 99, 39.6)), LEATHER, { k: 0.4 });
    paint(and(robe, rect(0, 55, 99, 55.7)), APPR[3], 0.7);
  } else {
    shape(and(robe, rect(23.2, 32 + by, 24.8, 70)), GOLD, { k: 0.3 });
    shape(and(robe, rect(0, 37.4, 99, 40)), GOLD, { k: 0.4 });
    paint(and(robe, rect(0, 53, 99, 53.7)), GOLD[1], 1);
    [[16.5, 46], [31.4, 48], [19.6, 51], [28.4, 43.6]].forEach(s => flatShape(ell(s[0], s[1], 0.55, 0.55), GOLD[2]));
    if (B === 3) {
      // celestial hem: a gold band and a twinkling constellation
      shape(and(robe, rect(0, 54.4, 99, 55.8)), GOLD, { k: 0.4 });
      for (let i = 0; i < 9; i++) paint(ell(16.4 + i * 2.05, 56.4 - (i % 2) * 0.1, 0.5, 0.5), P(i % 3 ? '#ffffff' : '#7fe8ff'), 0.45 + 0.55 * Math.max(0, Math.sin(t * 3 + i * 1.7)));
      [[19, 33], [28.6, 35.4], [17.6, 44.6], [30.6, 47.4]].forEach((q, i) => paint(ell(q[0], q[1], 0.6, 0.6), P('#ffffff'), 0.5 + 0.5 * Math.sin(t * 2.6 + i * 2)));
    }
  }
  // satchel strap and bag (Back I)
  if (K === 1) {
    shape(cap(30.2 + bx, 27.8 + by, 17.6, 45, 0.55, 0.55), LEATHER, { k: 0.5 });
    shape(poly([[13.2, 43.4], [20.2, 43.4], [20.8, 50.2], [12.8, 50.2]]), LEATHER, { k: 0.6 });
    paint(rect(13.2, 45.4, 20.4, 46), LEATHER[0], 0.9); flatShape(ell(17, 46.2, 0.7, 0.7), GOLD[2]);
    shape(cap(14.8, 42.2, 15.6, 44.6, 0.7, 0.7), CREAM, { k: 0.4 });
  }
  // spellbook on the belt (Trinket I)
  if (T === 1) {
    shape(cap(31.4, 38.8, 31.4, 43.6, 0.3, 0.3), LEATHER, { k: 0.4 });
    shape(poly([[29, 43.4], [33.8, 43.4], [33.8, 49.4], [29, 49.4]]), RED, { k: 0.6 });
    paint(rect(29.3, 48.6, 33.5, 49.1), CREAM[2], 1); flatShape(rect(32.8, 45.4, 33.4, 47), GOLD[2]); flatShape(ell(31.2, 46, 0.8, 0.8), GOLD[2]);
  }
  // beard
  const bw = Math.sin(t * 1.4) * 0.5;
  shape(poly([[hx - 5.4, 21.2 + hy], [hx + 5.4, 21.2 + hy], [hx + 6.4, 30 + by], [hx + 3.4, 40 + by + bw], [hx + sx1 * 0.4, 46 + by + bw * 1.4], [hx - 3.4, 40 + by + bw], [hx - 6.4, 30 + by]]), WHITE, { k: 0.9, fn: (x: number, y: number) => Math.abs(((x + y * 0.04) * 1.5) % 1.1) < 0.12 && y > 26 ? -1 : 0 });
  // mantle clasps
  if (K === 2) { flatShape(ell(18.2 + bx, 28.4 + by, 1, 1), GOLD[2]); flatShape(ell(29.8 + bx, 28.4 + by, 1, 1), GOLD[2]); paint(ell(18.2 + bx, 28.4 + by, 0.4, 0.4), P('#ffffff'), 0.9); paint(ell(29.8 + bx, 28.4 + by, 0.4, 0.4), P('#ffffff'), 0.9); }
  // arms
  const CUF = B >= 2 ? GOLD : B === 1 ? SLATE : LEATHER;
  const S = [32 + cb + bx, 29.2 + by], E = [36.4 + bx, 33.4 + by * 0.6], Hh = [37.2 + bx, 38.4 + by * 0.25];
  limb(S, E, Hh, 3.2, 3.6, 3.9, RB, { k: 0.9, rim: RIM_ROBE });
  shape(cap(Hh[0] - 0.2, Hh[1] - 1.7, Hh[0] + 0.1, Hh[1] - 1.0, 3.6, 3.6), CUF, { k: 0.4 });
  shape(ell(Hh[0], Hh[1] + 1.4, 1.9, 1.7), PALE, { k: 0.5 });
  const S2 = [16 + bx, 29.4 + by], E2 = [12.2 + bx, 35.2 + by * 0.6], H2 = [10.4 + bx, 39.8 + by * 0.25];
  limb(S2, E2, H2, 3.2, 3.6, 3.9, RB, { k: 0.9 });
  shape(cap(H2[0] + 0.5, H2[1] - 1.7, H2[0] + 0.1, H2[1] - 1.0, 3.6, 3.6), CUF, { k: 0.4 });
  shape(ell(H2[0] - 0.3, H2[1] + 1.0, 2.1, 1.3), PALE, { k: 0.5 });
  // owl familiar on the shoulder (Trinket II)
  if (T === 2) {
    const ox = 14.6 + bx, oy = 24.6 + by + Math.sin(t * 2.4) * 0.25, blink = (t % 3.6) > 3.45;
    shape(ell(ox, oy + 1.4, 2.7, 3.2), FUR, { k: 0.6 });
    shape(or(poly([[ox - 2.4, oy - 1.2], [ox - 1.4, oy - 3.4], [ox - 0.4, oy - 1.4]]), poly([[ox + 0.4, oy - 1.4], [ox + 1.4, oy - 3.4], [ox + 2.4, oy - 1.2]])), FUR, { k: 0.5 });
    flatShape(ell(ox, oy + 0.2, 2.3, 1.7), FUR[3]);
    if (blink) paint(rect(ox - 1.9, oy + 0.1, ox + 1.9, oy + 0.5), EYE, 1);
    else { flatShape(ell(ox - 1, oy + 0.2, 0.85, 0.85), GOLD[2]); flatShape(ell(ox + 1, oy + 0.2, 0.85, 0.85), GOLD[2]); paint(ell(ox - 1, oy + 0.25, 0.35, 0.45), EYE, 1); paint(ell(ox + 1, oy + 0.25, 0.35, 0.45), EYE, 1); }
    flatShape(poly([[ox - 0.5, oy + 1], [ox + 0.5, oy + 1], [ox, oy + 2]]), P('#e8963a'));
  }
  // head
  const cfg = { hx: 24, cy: 17.8, rx: 5.2, ry: 5.7, skin: PALE, sep: 2.3, eyeDy: 1.2, browDy: -1.3, browCol: P('#eceefa'), browW: 0.75, noNose: true, noMouth: true, noBlush: true };
  drawHead(r, cfg); drawFace(r, cfg);
  shape(ell(hx + 0.2, 20.2 + hy, 1.6, 1.3), PALE, { k: 0.5 });
  shape(or(cap(hx - 0.2, 21.6 + hy, hx - 3.8, 22.8 + hy, 1.1, 0.8), cap(hx + 0.2, 21.6 + hy, hx + 3.8, 22.8 + hy, 1.1, 0.8)), WHITE, { k: 0.4 });
  shape(or(cap(hx - 5.6, 15 + hy, hx - 5.4, 22 + hy, 1.4, 1.6), cap(hx + 5.6, 15 + hy, hx + 5.4, 22 + hy, 1.4, 1.6)), WHITE, { k: 0.5 });
  // headwear, by tier
  const bend = sx1 * 0.8;
  if (HD === 0) {
    shape(and(ell(hx, 13.4 + hy, 5.2, 3), rect(0, 0, 99, 13.6 + hy)), WHITE, { k: 0.5 });
    shape(or(cap(hx - 2.2, 11.6 + hy, hx - 2.8, 9.8 + hy, 0.5, 0.3), cap(hx + 1.2, 11 + hy, hx + 1.8, 9 + hy, 0.5, 0.3)), WHITE, { k: 0.4 });
  } else if (HD === 1) {
    chain([[hx, 11.6 + hy], [hx + 0.4, 8.4 + hy], [hx + 2.8 + bend * 0.4, 6.8 + hy * 0.8], [hx + 5.8 + bend, 8.6 + hy * 0.7]], [6.2, 4.2, 2.6, 1.2], SLATE, { k: 0.9 });
    shape(ell(hx, 12.6 + hy, 8.4, 1.9), SLATE, { k: 0.8 });
  } else {
    const arch = HD === 3, HC = arch ? CELEST : PURPLE;
    chain([[hx, 10.8 + hy], [hx + 0.6, 6.6 + hy], [hx + 3.4 + bend * 0.4, 3.4 + hy * 0.8], [hx + 8 + bend, 2.6 + hy * 0.6]], [6.4, 4.4, 2.6, 0.8], HC, { k: 0.9 });
    shape(ell(hx, 12.4 + hy, arch ? 11.8 : 10.4, arch ? 2.8 : 2.5), HC, { k: 0.8 });
    shape(and(ell(hx, 12.2 + hy, arch ? 10 : 8.6, 2.0), rect(0, 11.2 + hy, 99, 12.4 + hy)), GOLD, { k: 0.3 });
    if (arch) {
      flatShape(ell(hx, 11.8 + hy, 1.4, 1.1), CYAN[2]); paint(ell(hx - 0.3, 11.5 + hy, 0.5, 0.4), P('#ffffff'), 0.9);
      paint(ell(hx + 3.6, 7.4 + hy * 0.9, 0.7, 0.7), P('#ffffff'), 0.5 + 0.5 * Math.sin(t * 3));
    }
    flatShape(ell(hx + 1, 7.6 + hy * 0.9, 0.7, 0.7), GOLD[2]);
  }
  const gx = 9.6 + bx, gy = 33.4 + by * 0.25 + Math.sin(t * 1.7) * 1.1;
  return function post() {
    if (W === 1) {
      glow(X, 5.4, 6, 0.18 + 0.12 * pulse, P('#a58cff'));
    } else if (W >= 2) {
      glow(X, 4.8, 11, (0.32 + 0.3 * pulse), P('#a58cff'));
      paint(ell(X, 4.8, 1.0, 1.9), CRYSTAL[3], 0.5 + 0.4 * pulse);
      for (let m = 0; m < 3; m++) { const a = t * 1.6 + m * 2.094; dot(X + Math.cos(a) * 5.4, 4.8 + Math.sin(a) * 2.0, P('#d8ccff'), 0.9); }
      embers(r, X, 4, 5, 18, 3, P('#a58cff'), P('#f0e8ff'), 0.9, 0.3);
      if (W === 3) {
        // archstaff: gems orbit the crystal and lightning crackles
        for (let m = 0; m < 3; m++) { const a = -t * 1.3 + m * 2.094, gxx = X + Math.cos(a) * 7.4, gyy = 5 + Math.sin(a) * 2.6; paint(poly([[gxx, gyy - 1.3], [gxx + 0.9, gyy], [gxx, gyy + 1.3], [gxx - 0.9, gyy]]), m % 2 ? P('#7fe8ff') : P('#ffd86a'), 0.95); }
        const fl = Math.floor(t * 12);
        for (let b = 0; b < 2; b++) { const hh = hsh(fl * 3 + b), dir = b ? 1 : -1; if (hh > 0.45) { let px = X, py = 5; for (let k = 0; k < 4; k++) { px += dir * (1 + hsh(fl + k + b) * 1.6); py += (hsh(fl * 2 + k) - 0.5) * 3; dot(px, py, P('#f0e8ff'), 0.9, 1); } } }
      }
    }
    if (W >= 2) {
      const oi = M.orb, rad = 2.1 + pulse * 0.4;
      glow(gx, gy, 8, (0.3 + 0.2 * pulse) * oi, P('#b49cff'));
      shape(ell(gx, gy, rad, rad), CRYSTAL, { k: 0.5 });
      flatShape(ell(gx - 0.3, gy - 0.3, rad * 0.45, rad * 0.45), P('#ffffff'));
      for (let m = 0; m < 4; m++) { const a = -t * 2.2 + m * 1.571; paint(ell(gx + Math.cos(a) * 4.2, gy + Math.sin(a) * 1.6, 0.55, 0.55), P('#e6dcff'), 0.9); }
    }
  };
}

// ------------------------------------------------------------------ ARTIFICER
