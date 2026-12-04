// The pixel engine: one Engine owns one 96x128 frame buffer, so canvases never share state.
import { BAYER, BLUSH, D, EYE, BROW, MOUTH, OUTLINE, P, PH, PW, SKIN, pack, unpack } from "./palette";
import { cap, ell, or, rect, type Inside, type Opts } from "./geometry";
import type { Rig } from "./moods";

export function createEngine() {
  const buf = new Uint32Array(PW * PH);
  const st = { level: 1, accent: 0, id: "" };
function bounds(inside: Inside | null, o?: Opts) {
  const bb = (o && o.bb) || (inside && inside.bb);
  if (!bb) return [0, 0, PW - 1, PH - 1];
  return [Math.max(0, Math.floor(bb[0] * D) - 1), Math.max(0, Math.floor(bb[1] * D) - 1), Math.min(PW - 1, Math.ceil(bb[2] * D) + 1), Math.min(PH - 1, Math.ceil(bb[3] * D) + 1)];
}

// Bevel-lit shape; light from top-left; optional rim on right edge.
function shape(inside: Inside, ramp: number[], o?: Opts) {
  o = o || {};
  const k = o.k || 1, fn = o.fn, rim = o.rim, flat = o.flat, b = bounds(inside, o);
  for (let py = b[1]; py <= b[3]; py++) {
    const y = (py + 0.5) / D;
    for (let px = b[0]; px <= b[2]; px++) {
      const x = (px + 0.5) / D;
      if (!inside(x, y)) continue;
      let i = 1;
      if (!flat) {
        if (!inside(x - 0.9 * k, y - 0.9 * k)) i = 3;
        else if (!inside(x - 1.9 * k, y - 1.9 * k)) i = 2;
        else if (!inside(x + 1.0 * k, y + 1.0 * k) || !inside(x + 2.0 * k, y + 1.7 * k)) i = 0;
      }
      if (fn) { i += fn(x, y); i = i < 0 ? 0 : i > 3 ? 3 : i; }
      let c = ramp[i];
      if (rim && !inside(x + 0.95, y) && inside(x - 0.95, y)) c = rim;
      buf[py * PW + px] = c;
    }
  }
}
function flatShape(inside: Inside, col: number) { shape(inside, [col, col, col, col], { flat: true }); }

function blendPx(idx: number, col: number, a: number) {
  const d = unpack(buf[idx]), s = unpack(col), da = d[3] / 255, oa = a + da * (1 - a);
  if (oa <= 0) return;
  const k = (c1: number, c2: number) => Math.round((c2 * a + c1 * da * (1 - a)) / oa);
  buf[idx] = pack(k(d[0], s[0]), k(d[1], s[1]), k(d[2], s[2]), Math.round(oa * 255));
}
function paint(inside: Inside, col: number, a?: number) {
  const b = bounds(inside);
  for (let py = b[1]; py <= b[3]; py++) {
    const y = (py + 0.5) / D;
    for (let px = b[0]; px <= b[2]; px++) if (inside((px + 0.5) / D, y)) blendPx(py * PW + px, col, a == null ? 1 : a);
  }
}
function dot(ux: number, uy: number, col: number, a?: number, sz?: number) {
  sz = sz || Math.max(1, Math.round(D));
  const x0 = Math.floor(ux * D), y0 = Math.floor(uy * D);
  for (let j = 0; j < sz; j++) for (let i = 0; i < sz; i++) {
    const x = x0 + i, y = y0 + j;
    if (x >= 0 && y >= 0 && x < PW && y < PH) blendPx(y * PW + x, col, a == null ? 1 : a);
  }
}
function bitmap(rows: string[], ux: number, uy: number, unit: number, col: number, a?: number) {
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
    if (rows[r][c] !== '1') continue;
    paint(rect(ux + c * unit, uy + r * unit, ux + (c + 1) * unit - 0.01, uy + (r + 1) * unit - 0.01), col, a);
  }
}
function outlinePass() {
  const th = Math.max(1, Math.round(D)), src = buf.slice();
  for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) {
    const i = py * PW + px;
    if ((src[i] >>> 24) !== 0) continue;
    let hit = false;
    for (let s = 1; s <= th && !hit; s++) {
      if (px - s >= 0 && (src[i - s] >>> 24) > 200) hit = true;
      else if (px + s < PW && (src[i + s] >>> 24) > 200) hit = true;
      else if (py - s >= 0 && (src[i - s * PW] >>> 24) > 200) hit = true;
      else if (py + s < PH && (src[i + s * PW] >>> 24) > 200) hit = true;
    }
    if (hit) buf[i] = OUTLINE;
  }
}
function groundShadow(cx: number, cy: number, rx: number, ry: number) {
  for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) {
    const idx = py * PW + px; if ((buf[idx] >>> 24) !== 0) continue;
    const x = (px + 0.5) / D, y = (py + 0.5) / D, dx = (x - cx) / rx, dy = (y - cy) / ry, q = dx * dx + dy * dy;
    if (q <= 1) { const on = q < 0.55 ? 1 : (((px + py) & 1) ? 1 : 0); if (on) buf[idx] = P('#05040a', Math.round(150 * (1 - q * 0.5))); }
  }
}
function desaturate(amt: number) {
  for (let i = 0; i < buf.length; i++) {
    const c = unpack(buf[i]); if (c[3] === 0) continue;
    const l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    buf[i] = pack(Math.round(c[0] + (l - c[0]) * amt), Math.round(c[1] + (l - c[1]) * amt), Math.round(c[2] + (l - c[2]) * amt), c[3]);
  }
}
function glow(cx: number, cy: number, rad: number, strength: number, col: number) {
  const b = bounds(null, { bb: [cx - rad, cy - rad, cx + rad, cy + rad] });
  for (let py = b[1]; py <= b[3]; py++) {
    const y = (py + 0.5) / D;
    for (let px = b[0]; px <= b[2]; px++) {
      const x = (px + 0.5) / D, d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
      if (d > rad) continue;
      const f = 1 - d / rad, a = f * f * strength, v = a / 0.1, lv = Math.min(4, Math.floor(v + BAYER[py & 1][px & 1]));
      if (lv > 0) blendPx(py * PW + px, col, lv * 0.1);
    }
  }
}
function embers(r: Rig, ox: number, oy: number, n: number, rise: number, spread: number, cA: number, cB: number, inten: number, speed: number) {
  for (let e = 0; e < n; e++) {
    const ph = ((r.t * speed) + e / n) % 1;
    const x = ox + Math.sin(e * 5.3 + ph * 4.5) * (spread * 0.4 + ph * spread), y = oy - 2 - ph * rise;
    dot(x, y, ph > 0.55 ? cA : cB, Math.max(0, 1 - ph) * inten);
  }
}
function spark(cx: number, cy: number, L: number, col: number, core?: number) {
  paint(cap(cx - L, cy, cx + L, cy, 0.36, 0.36), col, 0.95);
  paint(cap(cx, cy - L, cx, cy + L, 0.36, 0.36), col, 0.95);
  paint(ell(cx, cy, 0.6, 0.6), core || P('#ffffff'), 1);
}

function limb(S: number[], E: number[], H: number[], r1: number, r2: number, r3: number, ramp: number[], o?: Opts) { shape(or(cap(S[0], S[1], E[0], E[1], r1, r2), cap(E[0], E[1], H[0], H[1], r2, r3)), ramp, o); }
function chain(pts: number[][], rs: number[], ramp: number[], o?: Opts) {
  const fs = []; for (let i = 0; i < pts.length - 1; i++) fs.push(cap(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], rs[i], rs[i + 1]));
  shape(or(...fs), ramp, o);
}
function legs(xL: number, xR: number, top: number, rad: number, legRamp: number[], bootRamp: number[], spreadL?: number, spreadR?: number) {
  [[xL, spreadL || 0], [xR, spreadR || 0]].forEach(p => {
    const fx = p[0], sp = p[1];
    shape(cap(fx, top, fx + sp, 55.5, rad, rad * 0.92), legRamp, { k: 0.8 });
    shape(cap(fx + sp, 52.5, fx + sp, 57.6, rad + 0.45, rad + 0.35), bootRamp, { k: 0.6 });
    shape(ell(fx + sp + (fx < 24 ? -0.7 : 0.7), 58.3, rad + 1.4, 1.55), bootRamp, { k: 0.5 });
  });
}

// Head + face. c: { hx, cy, rx, ry, skin, eyeDy, sep, browDy, noseDy, mouthDy, blushDy, browCol, eyeCol, noEars, noBrow, noNose, noMouth, sing }
function drawHead(r: Rig, c: Opts) {
  const hx = c.hx + r.bx, cy = c.cy + r.hy, skin = c.skin || SKIN;
  if (!c.noEars) { shape(ell(hx - c.rx + 0.2, cy + 1.2, 1.2, 2.0), skin, { k: 0.4 }); shape(ell(hx + c.rx - 0.2, cy + 1.2, 1.2, 2.0), skin, { k: 0.4 }); }
  const head = ell(hx, cy, c.rx, c.ry);
  shape(head, skin, { k: 1.0, fn: (x: number, y: number) => (y > cy + c.ry - 2.3 && x > hx - 3 && x < hx + 3.6) ? -1 : 0 });
  r.head = head; r.hxx = hx; r.hcy = cy;
  return head;
}
function drawFace(r: Rig, c: Opts) {
  const M = r.M, hx = c.hx + r.bx, cy = c.cy + r.hy, skin = c.skin || SKIN, w = r.w;
  const eyeY = cy + (c.eyeDy == null ? 1.9 : c.eyeDy), sep = c.sep || 2.7, ecol = c.eyeCol || EYE;
  if (M.bags) [-1, 1].forEach(sg => flatShape(ell(hx + sg * sep + r.eyeDx * 0.5, eyeY + 1.9, 1.5, 0.6), P('#9c7aa4')));
  [-1, 1].forEach(sg => {
    const cx = hx + sg * sep + r.eyeDx * 0.5;
    if (M.eyes === 'happy') {
      flatShape(or(cap(cx - 1.2, eyeY + 0.9, cx, eyeY - 0.1, 0.4, 0.4), cap(cx, eyeY - 0.1, cx + 1.2, eyeY + 0.9, 0.4, 0.4)), ecol);
    } else if (M.eyes === 'closed' || r.blink) {
      flatShape(cap(cx - 1.2, eyeY + 0.5, cx, eyeY + 0.95, 0.42, 0.42), ecol);
      flatShape(cap(cx, eyeY + 0.95, cx + 1.2, eyeY + 0.5, 0.42, 0.42), ecol);
    } else if (M.eyes === 'half') {
      flatShape(ell(cx, eyeY + 0.45, 1.15, 0.85), ecol);
      flatShape(rect(cx - 1.5, eyeY - 0.9, cx + 1.5, eyeY - 0.05), skin[1]);
      flatShape(cap(cx - 1.3, eyeY - 0.05, cx + 1.3, eyeY - 0.05, 0.3, 0.3), skin[0]);
    } else {
      flatShape(ell(cx, eyeY, 1.1, 1.45), ecol);
      if (M.eyes === 'star') {
        paint(or(cap(cx - 1.0, eyeY, cx + 1.0, eyeY, 0.3, 0.3), cap(cx, eyeY - 1.1, cx, eyeY + 1.1, 0.3, 0.3)), P('#ffe58a'), 1);
        flatShape(ell(cx, eyeY, 0.4, 0.4), P('#ffffff'));
      } else flatShape(ell(cx - 0.35, eyeY - 0.55, 0.38, 0.42), P('#ffffff'));
    }
  });
  if (!c.noBrow) {
    let bl, br;
    if (M.brow === 'up') { bl = [-4.3, -0.2, -1.5, -0.6]; br = [1.5, -0.6, 4.3, -0.2]; }
    else if (M.brow === 'worry') { bl = [-4.3, 0.5, -1.5, -0.7]; br = [1.5, -0.7, 4.3, 0.5]; }
    else { bl = [-4.2, 0.1, -1.6, 0.1]; br = [1.6, 0.1, 4.2, 0.1]; }
    const sc = (c.sep || 2.7) / 2.7;
    const bY = cy + (c.browDy == null ? -0.8 : c.browDy) + (M.brow === 'up' ? -0.9 : 0) + (M.eyes === 'closed' ? 0.4 : 0), bc = c.browCol || BROW, bw = c.browW || 0.5;
    flatShape(cap(hx + bl[0] * sc, bY + bl[1], hx + bl[2] * sc, bY + bl[3], bw, bw), bc);
    flatShape(cap(hx + br[0] * sc, bY + br[1], hx + br[2] * sc, bY + br[3], bw, bw), bc);
  }
  if (!c.noNose) flatShape(ell(hx + 0.4, cy + (c.noseDy == null ? 4.1 : c.noseDy), 0.9, 0.55), skin[0]);
  if (!c.noMouth) {
    const mY = cy + (c.mouthDy == null ? 6.2 : c.mouthDy);
    if (c.sing && r.sing) {
      const o = 0.6 + Math.abs(Math.sin(r.t * 9)) * 0.6;
      flatShape(ell(hx, mY + 0.2, 1.1, o), MOUTH); flatShape(ell(hx, mY + 0.2 + o * 0.4, 0.7, o * 0.4), P('#d4605a'));
    } else if (M.mouth === 'smile') {
      flatShape(or(cap(hx - 2.2, mY - 0.5, hx - 1.0, mY + 0.5, 0.42, 0.42), cap(hx - 1.0, mY + 0.5, hx + 1.0, mY + 0.5, 0.42, 0.42), cap(hx + 1.0, mY + 0.5, hx + 2.2, mY - 0.5, 0.42, 0.42)), MOUTH);
    } else if (M.mouth === 'soft') {
      flatShape(or(cap(hx - 1.6, mY, hx, mY + 0.35, 0.4, 0.4), cap(hx, mY + 0.35, hx + 1.6, mY, 0.4, 0.4)), MOUTH);
    } else if (M.mouth === 'frown') {
      flatShape(or(cap(hx - 1.6, mY + 0.5, hx, mY - 0.1, 0.4, 0.4), cap(hx, mY - 0.1, hx + 1.6, mY + 0.5, 0.4, 0.4)), MOUTH);
    } else if (M.mouth === 'o') {
      flatShape(ell(hx, mY + 0.1, 0.7, 0.55 + (Math.sin(w) > 0 ? 0.25 : 0)), MOUTH);
    } else flatShape(cap(hx - 1.3, mY, hx + 1.3, mY, 0.4, 0.4), MOUTH);
  }
  if (M.blush && !c.noBlush) { const by2 = cy + (c.blushDy == null ? 4.6 : c.blushDy), bs = (c.sep || 2.7) / 2.7; flatShape(ell(hx - 4.1 * bs, by2, 1.4, 0.75), BLUSH); flatShape(ell(hx + 4.1 * bs, by2, 1.4, 0.75), BLUSH); }
}

function backDot(ux: number, uy: number, col: number, a?: number, sz?: number) {
  sz = sz || 2; const x0 = Math.floor(ux * D), y0 = Math.floor(uy * D);
  for (let j = 0; j < sz; j++) for (let i = 0; i < sz; i++) {
    const x = x0 + i, y = y0 + j; if (x < 0 || y < 0 || x >= PW || y >= PH) continue;
    const idx = y * PW + x; if ((buf[idx] >>> 24) !== 255) blendPx(idx, col, a == null ? 1 : a);
  }
}
function backPaint(inside: Inside, col: number, a?: number) {
  const b = bounds(inside);
  for (let py = b[1]; py <= b[3]; py++) {
    const y = (py + 0.5) / D;
    for (let px = b[0]; px <= b[2]; px++) {
      const idx = py * PW + px; if ((buf[idx] >>> 24) === 255) continue;
      if (inside((px + 0.5) / D, y)) blendPx(idx, col, a == null ? 1 : a);
    }
  }
}
function backGlow(cx: number, cy: number, rad: number, strength: number, col: number) {
  const b = bounds(null, { bb: [cx - rad, cy - rad, cx + rad, cy + rad] });
  for (let py = b[1]; py <= b[3]; py++) {
    const y = (py + 0.5) / D;
    for (let px = b[0]; px <= b[2]; px++) {
      const idx = py * PW + px; if ((buf[idx] >>> 24) === 255) continue;
      const x = (px + 0.5) / D, d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
      if (d > rad) continue;
      const f = 1 - d / rad, v = f * f * strength / 0.1, lv = Math.min(4, Math.floor(v + BAYER[py & 1][px & 1]));
      if (lv > 0) blendPx(idx, col, lv * 0.1);
    }
  }
}
function leg(fx: number, top: number, rad: number, legRamp: number[], bootRamp: number[], sp?: number) {
  sp = sp || 0;
  shape(cap(fx, top, fx + sp, 55.5, rad, rad * 0.92), legRamp, { k: 0.8 });
  shape(cap(fx + sp, 52.5, fx + sp, 57.6, rad + 0.45, rad + 0.35), bootRamp, { k: 0.6 });
  shape(ell(fx + sp + (fx < 24 ? -0.7 : 0.7), 58.3, rad + 1.4, 1.55), bootRamp, { k: 0.5 });
}

  return { buf, st, bounds, shape, flatShape, blendPx, paint, dot, bitmap, outlinePass, groundShadow, desaturate, glow, embers, spark, limb, chain, legs, leg, drawHead, drawFace, backDot, backPaint, backGlow };
}
export type Engine = ReturnType<typeof createEngine>;
