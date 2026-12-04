// Ported from the Hero Roster v2 artifact.
import type { Engine } from "../engine";
import type { Rig } from "../moods";
import { gearFor } from "../../gear";
import { hsh } from "../palette";
import { APPR, APRON, CYAN, GOLD, GREYSH, LEATHER, MUSTARD, P, PANTS, RED, RIM_ROBE, SKIN, STEEL, TUNIC, WOOD } from "../palette";
import { and, cap, ell, minus, or, poly, rect, ring, withBB } from "../geometry";
export function drawArtificer(e: Engine, r: Rig) {
  const { shape, flatShape, paint, dot, glow, embers, chain, leg, drawHead, drawFace } = e;
  const { t, by, hy, cb, bx, pulse, M } = r, hx = 24 + bx, sw = Math.sin(t * 1.7) * 0.4;
  const G = gearFor(e.st.level), W = G.weapon, B = G.body, HD = G.head, K = G.back, T = G.trinket;
  const SH = B === 0 ? TUNIC : GREYSH;
  // backpack with steam pipes (Back II) sits behind
  if (K === 2) {
    shape(rect(13.6 + bx, 28 + by, 34.4 + bx, 45), LEATHER, { k: 0.7 });
    chain([[16 + bx, 29 + by], [12.6 + bx, 22 + by], [12.2 + bx, 16 + by]], [1.3, 1.2, 1.0], STEEL, { k: 0.5 });
    chain([[32 + bx, 29 + by], [35.6 + bx, 23 + by], [35.8 + bx, 17 + by]], [1.3, 1.2, 1.0], STEEL, { k: 0.5 });
    shape(rect(11.4 + bx, 15, 13.2 + bx, 16.6), GOLD, { k: 0.4 }); shape(rect(34.8 + bx, 16, 36.8 + bx, 17.6), GOLD, { k: 0.4 });
  }
  const LG = B === 0 ? APPR : PANTS;
  leg(20.4, 43, 2.7, LG, LEATHER); leg(27.6, 43, 2.7, LG, LEATHER);
  shape(poly([[15.6 - cb + bx, 28.6 + by], [19.4 + bx, 25.8 + by], [28.6 + bx, 25.8 + by], [32.4 + cb + bx, 28.6 + by], [31.6, 40], [16.4, 40]]), SH, { k: 1, rim: RIM_ROBE });
  const BIB = B === 0 ? APPR : APRON;
  shape(poly([[19.4 + bx, 29.6 + by], [28.6 + bx, 29.6 + by], [30.4, 40], [31.8, 51 + sw], [16.2, 51 + sw], [17.6, 40]]), BIB, { k: 1, rim: RIM_ROBE, fn: (x: number, y: number) => (B >= 1 && y > 41 && Math.abs(x - 24) < 0.35) ? -1 : 0 });
  shape(or(cap(19.8 + bx, 26.2 + by, 20.8, 30.4, 1.1, 1.1), cap(28.2 + bx, 26.2 + by, 27.2, 30.4, 1.1, 1.1)), LEATHER, { k: 0.4 });
  if (B >= 2) {
    shape(rect(20.4, 43, 27.6, 48.4), APRON, { k: 0.6, fn: (x: number, y: number) => (y < 43.8 ? -1 : 0) });
    flatShape(rect(21.2, 41.2, 22.2, 43.4), STEEL[2]); flatShape(rect(23.5, 40, 24.5, 43.4), RED[2]); flatShape(rect(25.6, 41.4, 26.6, 43.4), GOLD[2]);
  }
  if (K >= 1) {
    shape(rect(16, 38.2, 32, 40.8), LEATHER, { k: 0.5 }); shape(ell(24, 39.5, 1.7, 1.4), GOLD, { k: 0.4 });
    shape(ell(18.2, 41.6, 1.8, 1.9), LEATHER, { k: 0.4 }); shape(ell(29.8, 41.6, 1.8, 1.9), LEATHER, { k: 0.4 });
  } else shape(rect(16.4, 38.4, 31.6, 39.8), LEATHER, { k: 0.4 });
  // wrench, by tier
  const wx = 37.6 + bx, wt = Math.sin(t * 0.9) * 0.25;
  if (W === 0) {
    shape(cap(wx + wt, 36, wx, 59, 0.9, 1.0), STEEL, { k: 0.5 });
    shape(minus(ell(wx + wt, 33.4, 2.4, 2.8), rect(wx + wt - 0.8, 30.2, wx + wt + 0.8, 33)), STEEL, { k: 0.6 });
  } else if (W === 1) {
    shape(cap(wx + wt, 27, wx, 59, 1.1, 1.2), STEEL, { k: 0.5 });
    shape(minus(ell(wx + wt, 23.4, 3.2, 3.6), rect(wx + wt - 1.1, 19, wx + wt + 1.1, 23)), STEEL, { k: 0.7 });
    shape(rect(wx + wt - 3, 25.6, wx + wt + 3, 27), GOLD, { k: 0.3 });
  } else {
    shape(cap(wx + wt, 19, wx, 59, 1.3, 1.4), STEEL, { k: 0.5 });
    shape(minus(ell(wx + wt, 15.4, 3.9, 4.4), or(rect(wx + wt - 1.4, 9.6, wx + wt + 1.4, 14.2), ell(wx + wt, 15.6, 1.2, 1.2))), W === 3 ? CYAN : STEEL, { k: 0.7 });
  }
  // arms
  const AM = B === 3 ? STEEL : SH, FA = B === 3 ? STEEL : SKIN, rr = B === 3 ? 3.5 : 3.0;
  const S = [32.2 + cb + bx, 29.8 + by], E = [36.2 + bx, 35.6 + by * 0.6], H = [37.6 + bx, 41.4 + by * 0.25];
  shape(cap(S[0], S[1], E[0], E[1], rr, rr - 0.2), AM, { k: 0.8, rim: RIM_ROBE });
  shape(cap(E[0], E[1], H[0], H[1], rr - 0.5, rr - 0.8), FA, { k: 0.6 });
  shape(ell(E[0], E[1] + 0.2, 3.2, 1.6), B === 3 ? CYAN : SH, { k: 0.5 });
  shape(ell(H[0], H[1] + 0.7, 2.3, 2.1), B === 3 ? STEEL : LEATHER, { k: 0.5 });
  const S2 = [15.8 - cb + bx, 29.8 + by], E2 = [12.6 + bx, 36.4 + by * 0.6], H2 = [9.8 + bx, 41.4 + by * 0.25];
  shape(cap(S2[0], S2[1], E2[0], E2[1], rr, rr - 0.2), AM, { k: 0.8 });
  shape(cap(E2[0], E2[1], H2[0], H2[1], rr - 0.5, rr - 0.8), FA, { k: 0.6 });
  shape(ell(E2[0], E2[1] + 0.2, 3.2, 1.6), B === 3 ? CYAN : SH, { k: 0.5 });
  shape(ell(H2[0] - 0.2, H2[1] + 0.6, 2.4, 1.5), B === 3 ? STEEL : LEATHER, { k: 0.5 });
  if (B >= 2) { shape(ell(S[0] + 0.4, S[1] - 0.6, 3.6, 2.4), STEEL, { k: 0.7 }); shape(ell(S2[0] - 0.4, S2[1] - 0.6, 3.6, 2.4), STEEL, { k: 0.7 }); }
  // gear gadget in hand (Trinket I)
  const gx = 9.4 + bx, gy = 34 + by * 0.25 + Math.sin(t * 1.8) * 1.0, rot = t * (r.M.eyes === 'closed' ? 0.4 : 1.5);
  if (T >= 1) {
    const gear = withBB((x, y) => { const dx = x - gx, dy = y - gy, d = Math.sqrt(dx * dx + dy * dy); if (d < 1.0 || d > 4.0) return false; const th = Math.atan2(dy, dx); return d <= (Math.cos(8 * (th - rot)) > 0.1 ? 3.9 : 3.0); }, [gx - 4.2, gy - 4.2, gx + 4.2, gy + 4.2]);
    shape(gear, GOLD, { k: 0.6 });
  }
  // head
  const cfg = { hx: 24, cy: 17.6, rx: 6.0, ry: 6.6, sep: 2.6, eyeDy: 2.0, browDy: -0.6, mouthDy: 7.2, noseDy: 4.2 };
  drawHead(r, cfg); drawFace(r, cfg);
  shape(or(cap(hx - 0.2, 22.2 + hy, hx - 3.8, 23.0 + hy, 1.0, 0.8), cap(hx + 0.2, 22.2 + hy, hx + 3.8, 23.0 + hy, 1.0, 0.8)), LEATHER, { k: 0.3 });
  const cyh = 17.6 + hy;
  if (HD === 0) shape(and(ell(hx, cyh - 1.4, 6.4, 6.0), rect(0, 0, 99, cyh - 2.6)), WOOD, { k: 0.9 });
  else {
    const CP = HD === 1 ? MUSTARD : LEATHER;
    shape(and(ell(hx, cyh - 1.4, 6.9, 6.2), rect(0, 0, 99, cyh - 2.2)), CP, { k: 0.9 });
    shape(rect(hx - 6.8, cyh - 2.6, hx + 6.8, cyh - 1.3), CP, { k: 0.4 });
    if (HD >= 2) {
      flatShape(cap(hx - 6.6, cyh - 5.4, hx + 6.6, cyh - 5.4, 0.6, 0.6), LEATHER[0]);
      [-3.1, 3.1].forEach(sg => { shape(ring(hx + sg, cyh - 5.4, 2.0, 0.55), STEEL, { k: 0.4 }); flatShape(ell(hx + sg, cyh - 5.4, 1.5, 1.5), CYAN[1]); });
    }
  }
  return function post() {
    const li = 0.5 + 0.4 * pulse;
    if (HD >= 2) [-3.1, 3.1].forEach(sg => { paint(ell(hx + sg - 0.3, cyh - 5.8, 0.7, 0.7), P('#d4faff'), 0.9); glow(hx + sg, cyh - 5.4, 3.6, 0.28 * li, P('#6fe8ff')); });
    if (HD === 3) { paint(rect(hx - 5.8, cyh + 1.2, hx + 5.8, cyh + 3.0), CYAN[1], 0.5 + 0.2 * pulse); paint(rect(hx - 5.8, cyh + 1.8, hx + 5.8, cyh + 2.2), CYAN[3], 0.8); glow(hx, cyh + 2, 8, 0.2 * li, P('#6fe8ff')); }
    if (T >= 1) {
      glow(gx, gy, 8, (0.22 + 0.2 * pulse) * M.orb, P('#6fe8ff'));
      paint(ell(gx, gy, 0.95, 0.95), CYAN[3], 0.95);
      embers(r, gx, gy, 4, 10, 2.5, P('#ffa040'), P('#ffe0a0'), 0.85, 0.4);
    }
    if (W === 3) {
      const hxw = wx + wt, hyw = 15.4, fl = Math.floor(t * 14);
      glow(hxw, hyw, 7, 0.3 + 0.15 * pulse, P('#6fe8ff'));
      for (let b = 0; b < 3; b++) { if (hsh(fl * 3 + b) > 0.35) { let px = hxw, py = hyw; const dir = b - 1; for (let k = 0; k < 4; k++) { px += dir * (1 + hsh(fl + k + b) * 1.4); py += -1.2 + (hsh(fl * 2 + k) - 0.5) * 2.4; dot(px, py, P('#d4faff'), 0.9, 1); } } }
    }
    if (K === 2) { for (let n = 0; n < 4; n++) { const ph = ((t * 0.5) + n / 4) % 1, ax = (n % 2 ? 35.8 : 12.2) + bx + Math.sin(ph * 5 + n) * 1.2; paint(ell(ax, 15 - ph * 10, 1.0 + ph * 1.6, 0.9 + ph * 1.2), P('#ffffff'), (1 - ph) * 0.7); } }
    if (B === 3) { glow(24, 33, 6, 0.3 + 0.15 * pulse, P('#6fe8ff')); paint(ell(24, 33, 1.5, 1.5), CYAN[3], 0.95); }
    if (T === 2) {
      const dx = 41 + bx + Math.sin(t * 1.3) * 1.5, dy = 14 + by * 0.5 + Math.sin(t * 2.2) * 1.6, rf = Math.floor(t * 20) % 2;
      shape(ell(dx, dy, 3.0, 1.9), STEEL, { k: 0.6 }); flatShape(ell(dx, dy + 0.2, 1.0, 1.0), CYAN[3]);
      paint(rect(dx - 4.2 + rf, dy - 2.6, dx + 4.2 - rf, dy - 2.1), STEEL[3], 0.9);
      glow(dx, dy + 0.5, 4, 0.2, P('#6fe8ff'));
    }
  };
}
