// Ported from the Hero Roster v2 artifact.
import type { Engine } from "../engine";
import type { Rig } from "../moods";
import { gearFor } from "../../gear";
import { CREAM, EYE, GOLD, GREYSH, LEATHER, MUSTARD, NIGHT, P, R, SKIN, STEEL, WOOD } from "../palette";
import { and, cap, ell, or, poly, rect, ring } from "../geometry";
const RUST = R(['#3a1a0e', '#7a3a1e', '#a85a2e', '#d08a50']);
export function drawRogue(e: Engine, r: Rig) {
  const { shape, flatShape, paint, glow, embers, spark, limb, chain, leg, drawHead, drawFace } = e;
  const { t, M, cb, bx, sx1, sx2, sx3, pulse } = r, by = r.by + 1.5, hy = r.hy + 1.4, hx = 24 + bx;
  const G = gearFor(e.st.level), W = G.weapon, B = G.body, HD = G.head, K = G.back, T = G.trinket;
  const TQ = B === 0 ? GREYSH : B === 1 ? LEATHER : NIGHT;
  // cloak: short (Body II) or full with a tattered hem (Back II)
  if (K === 2) shape(poly([[15 + bx, 27 + by], [33 + bx, 27 + by], [38.4 + sx1 * 0.6, 44], [40 + sx2 * 0.9, 56.2], [35.4 + sx2, 54], [31, 57.4], [26.6 + sx2 * 0.6, 54.4], [22, 57.6], [17.4, 54.2], [13.6 + sx2 * 0.6, 57.2], [8.4 + sx2 * 0.9, 54.6], [9.6 + sx1 * 0.6, 44]]), NIGHT, { k: 1, rim: P('#6a8a72'), fn: (x: number, y: number) => (y > 44 && Math.abs(((x * 0.9 + y * 0.1) % 4)) < 0.35) ? -1 : 0 });
  else if (B >= 2) shape(poly([[16 + bx, 27 + by], [32 + bx, 27 + by], [35.4 + sx1 * 0.5, 40], [35 + sx2 * 0.6, 47], [13 + sx2 * 0.5, 47], [12.6 + sx1 * 0.5, 40]]), NIGHT, { k: 0.9, rim: P('#6a8a72') });
  leg(21, 45, 2.6, B === 0 ? GREYSH : NIGHT, LEATHER, -1.6); leg(27, 45, 2.6, B === 0 ? GREYSH : NIGHT, LEATHER, 1.6);
  shape(poly([[16.2 - cb + bx, 28.8 + by], [19.8 + bx, 26 + by], [28.2 + bx, 26 + by], [31.8 + cb + bx, 28.8 + by], [31, 41.4], [17, 41.4]]), TQ, { k: 1, rim: P('#6a8a72') });
  if (B >= 2) shape(cap(16.6 + bx, 29 + by, 30.8, 40.2, 1.0, 1.0), LEATHER, { k: 0.4 });
  shape(rect(16.6, 39.4, 31.4, 41.6), LEATHER, { k: 0.4 }); shape(rect(22.6, 39.2, 25.4, 41.8), MUSTARD, { k: 0.3 });
  // throwing-knife bandolier (Trinket I)
  if (T >= 1) {
    shape(cap(31 + bx, 29 + by, 17.2, 40.4, 0.8, 0.8), LEATHER, { k: 0.4 });
    for (let i = 0; i < 4; i++) { const u = (i + 0.7) / 4.6; flatShape(rect(31 - 13.8 * u + bx - 0.45, 29 + by + 11.4 * u - 0.2, 31 - 13.8 * u + bx + 0.45, 29 + by + 11.4 * u + 1.9), STEEL[2]); }
  }
  // left arm holds the bow (Weapon I and up)
  const S2 = [15.4 - cb + bx, 30 + by], E2 = [11.2 + bx, 36.8 + by * 0.6], H2 = [9.4 + bx, 43.4 + by * 0.25];
  if (W >= 1) {
    const y0 = W === 1 ? 33 : 27, y1 = W === 1 ? 54 : 58, mid = (y0 + y1) / 2, bw = W === 1 ? 2.2 : 3.6;
    const BOW = W === 3 ? NIGHT : WOOD;
    chain([[11.6 + bx, y0], [9.4 - bw * 0.2 + bx, y0 + (mid - y0) * 0.55], [8.4 - bw * 0.5 + bx, mid], [9.4 - bw * 0.2 + bx, mid + (y1 - mid) * 0.45], [11.6 + bx, y1]], [0.7, 1.0, 1.2, 1.0, 0.7], BOW, { k: 0.5 });
    if (W >= 2) { shape(ell(11.6 + bx, y0, 0.9, 0.9), GOLD, { k: 0.3 }); shape(ell(11.6 + bx, y1, 0.9, 0.9), GOLD, { k: 0.3 }); shape(rect(7.6 - bw * 0.5 + bx, mid - 1.6, 9.6 - bw * 0.5 + bx, mid + 1.6), GOLD, { k: 0.3 }); }
    flatShape(cap(11.6 + bx, y0, 11.6 + bx, y1, 0.16, 0.16), W === 3 ? P('#7dffa8') : CREAM[2]);
  }
  limb(S2, E2, H2, 2.7, 2.5, 2.1, TQ, { k: 0.8 });
  shape(ell(H2[0], H2[1] + 0.6, 2.0, 1.9), LEATHER, { k: 0.5 });
  // right arm: sidearm dagger (rusty at first)
  const S = [32.6 + cb + bx, 30 + by], E = [37 + bx, 35.6 + by * 0.6], H = [38.4 + bx, 40.6 + by * 0.25];
  const BL = W === 0 ? RUST : STEEL;
  shape(or(cap(H[0], H[1] - 1.4, H[0] + 0.4, 30.6, 1.1, 0.5), poly([[H[0] - 0.5 + 0.4, 30.8], [H[0] + 0.5 + 0.4, 30.8], [H[0] + 0.4, 27.4]])), BL, { k: 0.5, fn: (x: number) => Math.abs(x - H[0] - 0.2) < 0.3 ? 1 : 0 });
  shape(rect(H[0] - 2.4, H[1] - 2.4, H[0] + 2.4, H[1] - 1.4), W === 0 ? LEATHER : MUSTARD, { k: 0.3 });
  limb(S, E, H, 2.7, 2.5, 2.1, TQ, { k: 0.8, rim: P('#6a8a72') });
  shape(ell(H[0], H[1] + 0.4, 2.0, 1.9), LEATHER, { k: 0.5 });
  // smoke bomb and grappling hook (Trinket II)
  if (T === 2) {
    shape(ell(16.4, 44.6, 1.9, 1.9), GREYSH, { k: 0.6 }); flatShape(cap(16.4, 42.8, 17.4, 41.6, 0.2, 0.2), CREAM[2]);
    shape(ring(30.6, 45.6, 2.4, 0.45), LEATHER, { k: 0.4 }); shape(or(cap(30.6, 43, 32.6, 41, 0.4, 0.4), cap(32.6, 41, 34.4, 42.6, 0.4, 0.4)), STEEL, { k: 0.4 });
  }
  // scarf (Back I and up)
  if (K >= 1) {
    const SCF = K === 2 ? MUSTARD : GREYSH;
    shape(ell(hx, 26.2 + by, 5.6, 1.9), SCF, { k: 0.5 });
    chain([[hx + 4, 26.6 + by], [hx + 8 + sx1 * 0.4, 30.4], [hx + 11.2 + sx2 * 0.8, 35.4], [hx + 12.4 + sx3, 40.8]], [1.5, 1.4, 1.2, 0.7], SCF, { k: 0.5 });
  }
  // hood + face, by head tier
  const cfg = { hx: 24, cy: 18.8, rx: 5.6, ry: 6.4, sep: 2.5, eyeDy: 1.6, browDy: -0.8, mouthDy: 5.8, noseDy: 4.0 };
  const ec = M.eyes === 'closed' || r.blink ? 0 : (M.eyes === 'half' ? 1 : 2);
  if (HD === 0) {
    drawHead(r, cfg); drawFace(r, cfg);
    shape(and(ell(hx, 17.4 + hy, 6.0, 6.2), rect(0, 0, 99, 14.8 + hy)), NIGHT, { k: 0.9 });
  } else if (HD === 1) {
    drawHead(r, cfg); drawFace(r, cfg);
    shape(and(ell(hx, 17.4 + hy, 6.0, 6.2), rect(0, 0, 99, 14.8 + hy)), NIGHT, { k: 0.9 });
    shape(rect(hx - 5.6, 22.6 + hy, hx + 5.6, 26 + hy), GREYSH, { k: 0.6 });
    shape(rect(hx - 6, 14.4 + hy, hx + 6, 15.8 + hy), GREYSH, { k: 0.5 });
  } else {
    shape(ell(hx, 26.6 + by, 8.4, 2.7), NIGHT, { k: 0.8 });
    chain([[hx, 9.6 + hy], [hx + 2.2, 5.2 + hy], [hx + 4.8 + sx1 * 0.4, 2.8 + hy]], [5, 3.2, 1.0], NIGHT, { k: 0.8 });
    shape(ell(hx, 15.6 + hy, 8.2, 8.6), NIGHT, { k: 1, rim: P('#6a8a72') });
    if (HD === 2) {
      const face = ell(hx, 18.4 + hy, 5.0, 5.6);
      shape(face, SKIN, { k: 0.8 });
      paint(and(face, rect(0, 0, 99, 18.4 + hy)), NIGHT[1], 0.35);
      flatShape(and(face, rect(0, 0, 99, 17.2 + hy)), NIGHT[1]);
      const eyeY = 19.3 + hy;
      for (const side of [-1, 1]) {
        const inner = hx + side * 1.45;
        const outer = hx + side * 3.3;
        flatShape(cap(inner, eyeY, outer, eyeY - (ec ? 0.4 : 0), ec === 2 ? 0.64 : 0.3, 0.33), EYE);
      }
      const mask = and(face, poly([
        [hx - 5.2, 20.9 + hy], [hx, 22 + hy], [hx + 5.2, 20.9 + hy],
        [hx + 5.2, 24.6 + hy], [hx - 5.2, 24.6 + hy],
      ]));
      shape(mask, NIGHT, { k: 0.65 });
    } else {
      const face = ell(hx, 18.4 + hy, 5.0, 5.6);
      flatShape(face, P('#05070a'));
      flatShape(and(face, rect(0, 20.6 + hy, 99, 99)), P('#1b2522'));
      paint(and(face, rect(0, 20.6 + hy, 99, 21.0 + hy)), NIGHT[3], 0.6);
      const yel = P('#ffe24a');
      [-1, 1].forEach(sg => {
        const x0 = hx + sg * 1.4, x1 = hx + sg * 4.4;
        if (ec === 0) flatShape(cap(x0, 18.6 + hy, x1, 18.8 + hy, 0.3, 0.3), P('#8a7a2a'));
        else flatShape(cap(x0, 18.8 + hy, x1, ec === 2 ? 17.4 + hy : 18.2 + hy, 0.6, 0.45), yel);
      });
    }
  }
  return function post() {
    if (HD === 3 && ec) [-1, 1].forEach(sg => glow(hx + sg * 2.9, 18.2 + hy, 3.6, 0.34 + 0.12 * pulse, P('#ffe24a')));
    if (W === 3) { glow(8.4 + bx, 42, 10, 0.18 + 0.1 * pulse, P('#7dffa8')); embers(r, 8.4 + bx, 54, 4, 22, 3, P('#2a5a40'), P('#7dffa8'), 0.8, 0.3); }
    const mist = B === 3 ? 12 : 6;
    embers(r, 24, 56, mist, 20, 9, B === 3 ? P('#9a8fd0') : P('#8fb89a'), B === 3 ? P('#d8d0ff') : P('#c8e8d0'), B === 3 ? 0.7 : 0.5, 0.2);
    if (B === 3) { paint(rect(16, 40, 32, 40.5), P('#b8a8ff'), 0.4 + 0.3 * pulse); }
    if (T === 2) { const gl2 = (t + 1.2) % 3.0; if (gl2 < 0.3) spark(17.4, 41.6, Math.sin(gl2 / 0.3 * Math.PI) * 1.8, P('#ffffff')); }
    const gl = (t + 0.7) % 3.4; if (gl < 0.28) spark(H[0] + 0.4, 29.2, Math.sin(gl / 0.28 * Math.PI) * 2.2, P('#ffffff'));
  };
}

