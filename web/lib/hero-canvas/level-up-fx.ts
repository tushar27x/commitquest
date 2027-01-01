import type { Slot } from "../gear";
import type { LevelUpCelebration } from "../level-up";
import { CLASS_DEFS } from "./render";

export const EFFECT_WIDTH = 144;
export const EFFECT_HEIGHT = 160;
export const GEAR_SWAP_MS = 120;

const CENTER = EFFECT_WIDTH / 2;
const GROUND = 134;
const GOLD = "#ffdb83";
const WHITE = "#fff7dc";
const TAU = 2 * Math.PI;

type Canvas = CanvasRenderingContext2D;
type Flourish = (ctx: Canvas, time: number, progress: number, accent: string) => void;

function dot(ctx: Canvas, x: number, y: number, color: string, size = 2) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size);
}

function ellipse(ctx: Canvas, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
}

function cross(ctx: Canvas, x: number, y: number, size: number, width: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x - size), Math.round(y - width / 2), 2 * size, width);
  ctx.fillRect(Math.round(x - width / 2), Math.round(y - size), width, 2 * size);
}

const flourishes: Record<LevelUpCelebration["archetype"], Flourish> = {
  PALADIN: (ctx, time, progress) => {
    const extent = Math.max(1, Math.round(23 * progress));
    cross(ctx, CENTER, 79, extent, 4, GOLD);
    cross(ctx, CENTER, 79, extent, 1, WHITE);
    for (let i = 0; i < 9; i++) {
      const x = CENTER + (i - 4) * 10 + 4 * Math.sin(time * 5 + i);
      const y = 27 + (i * 23 + time * 46) % 95;
      ctx.fillStyle = GOLD;
      ctx.fillRect(Math.round(x), Math.round(y), 2, 5);
      dot(ctx, x + 2, y + 1, WHITE);
    }
  },
  BARBARIAN: (ctx, time, progress, accent) => {
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 19 * progress;
      ctx.beginPath();
      ctx.moveTo(CENTER, GROUND);
      ctx.lineTo(CENTER + x * 0.35, GROUND + 7);
      ctx.lineTo(CENTER + x * 0.55, GROUND + 4);
      ctx.lineTo(CENTER + x, GROUND + 12 + i % 3 * 3);
      ctx.lineWidth = 4;
      ctx.strokeStyle = i % 2 ? "#ff6949" : accent;
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#ffd08c";
      ctx.stroke();
    }
    for (let i = 0; i < 18; i++) {
      const rise = (i * 17 + time * 59) % 82;
      const x = CENTER + (i % 2 ? 1 : -1) * (18 + (i * 13) % 36) + Math.sin(rise / 13) * 5;
      dot(ctx, x, GROUND - rise, i % 3 ? accent : GOLD, 2 + i % 2);
    }
  },
  WIZARD: (ctx, time, progress, accent) => {
    for (let i = 0; i < 14; i++) {
      const rise = (i * 8 + time * 37) % 106;
      const phase = rise / 11 + time * 5;
      const x = CENTER + Math.cos(phase) * (34 - rise * 0.15);
      dot(ctx, x, GROUND - rise, i % 3 ? accent : WHITE, 2 + i % 3);
    }
    cross(ctx, CENTER, 18, Math.max(1, Math.round(8 * progress)), 2, WHITE);
  },
  ARTIFICER: (ctx, time, progress, accent) => {
    for (const direction of [-1, 1]) {
      ctx.save();
      ctx.translate(CENTER + 41 * direction, 79);
      ctx.rotate(Math.floor(time * 12) % 2 * Math.PI / 8);
      const radius = 8 * progress + 2;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ellipse(ctx, 0, 0, radius, radius);
      ctx.stroke();
      for (let tooth = 0; tooth < 8; tooth++) {
        const angle = tooth * TAU / 8;
        dot(ctx, Math.cos(angle) * radius, Math.sin(angle) * radius, GOLD, 4);
      }
      dot(ctx, 0, 0, WHITE, 3);
      ctx.restore();
      for (let i = 0; i < 8; i++) {
        const flight = (time * 2 + i / 8) % 1;
        const x = CENTER + direction * (29 + flight * (26 + i));
        dot(ctx, x, 100 - 75 * flight + 85 * flight ** 2, i % 2 ? GOLD : WHITE);
      }
    }
  },
  CLERIC: (ctx, time, _progress, accent) => {
    const opacity = ctx.globalAlpha;
    for (let i = 0; i < 9; i++) {
      const rise = (i * 13 + time * 36) % 96;
      ctx.globalAlpha = opacity * Math.sin(Math.PI * rise / 96);
      const x = CENTER + (i - 4) * 12 + Math.sin(i + time * 3) * 5;
      cross(ctx, x, GROUND - rise, 4 + i % 2, 2, i % 3 ? accent : WHITE);
    }
    ctx.globalAlpha = opacity;
  },
  BARD: (ctx, time, _progress, accent) => {
    for (let i = 0; i < 8; i++) {
      const rise = (i * 19 + time * 31) % 96;
      const x = Math.round(CENTER + (i - 3.5) * 13 + 7 * Math.sin(time * 4 + i));
      const y = Math.round(GROUND - rise);
      const color = [accent, WHITE, GOLD][i % 3];
      dot(ctx, x, y, color, 4);
      ctx.fillRect(x + 1, y - 9, 2, 9);
      if (i % 2) ctx.fillRect(x + 1, y - 9, 5, 2);
    }
  },
  MONK: (ctx, time, progress, accent) => {
    const opacity = ctx.globalAlpha;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wave = (time * 0.85 + i / 3) % 1;
      ctx.globalAlpha = opacity * (1 - wave);
      ellipse(ctx, CENTER, 87, 6 + 43 * wave, 6 + 24 * wave);
      ctx.stroke();
    }
    ctx.globalAlpha = opacity;
    cross(ctx, CENTER, 87, Math.max(1, Math.round(8 * progress)), 2, WHITE);
  },
  ROGUE: (ctx, time, progress, accent) => {
    const opacity = ctx.globalAlpha;
    ctx.globalAlpha *= 0.46;
    ctx.fillStyle = "#8a83a5";
    for (let i = 0; i < 5; i++) {
      ellipse(ctx, CENTER + (i - 2) * 14 * progress, GROUND - 2 - i % 2 * 5, 8 + 8 * progress, 4 + 3 * progress);
      ctx.fill();
    }
    ctx.globalAlpha = Math.min(1, opacity * 1.5);
    for (let i = 0; i < 4; i++) {
      const angle = (i + 0.5) * Math.PI / 2 + Math.PI;
      ctx.save();
      ctx.translate(CENTER + Math.cos(angle) * (12 + 48 * progress), 93 + Math.sin(angle) * (6 + 29 * progress));
      ctx.rotate(Math.floor(time * 12) % 2 * Math.PI / 4);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(2, -2);
      ctx.lineTo(8, 0);
      ctx.lineTo(2, 2);
      ctx.lineTo(0, 8);
      ctx.lineTo(-2, 2);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-2, -2);
      ctx.closePath();
      ctx.strokeStyle = "#211a29";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fill();
      cross(ctx, 0, 0, 3, 1, WHITE);
      ctx.restore();
    }
    ctx.globalAlpha = opacity;
  },
};

const slotCenters: Record<Slot, readonly [number, number]> = {
  head: [CENTER, 56],
  body: [CENTER, 88],
  back: [CENTER - 25, 90],
  weapon: [CENTER + 30, 92],
  trinket: [CENTER - 25, 103],
};

export function drawLevelUpEffects(ctx: Canvas, time: number, celebration: LevelUpCelebration) {
  ctx.clearRect(0, 0, EFFECT_WIDTH, EFFECT_HEIGHT);
  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  for (const delay of [0, 0.17]) {
    const p = (time - delay) / (1.2 - delay);
    if (p < 0 || p >= 1) continue;
    ctx.globalAlpha = (1 - p) * 0.8;
    ellipse(ctx, CENTER, GROUND, 13 + p * 51, 4 + p * 13);
    ctx.stroke();
  }
  if (time < 1) {
    ctx.globalAlpha = 0.28 * (1 - time);
    ctx.fillStyle = WHITE;
    for (const offset of [-31, -17, 26]) {
      const height = 77 * Math.min(1, time * 4);
      ctx.fillRect(CENTER + offset, GROUND - height, 5, height);
    }
  }
  if (time < 1.8) {
    ctx.globalAlpha = 0.85 * (1 - time / 1.8);
    for (let i = 0; i < 18; i++) {
      const angle = i * TAU / 18;
      const distance = Math.min(1, time / 1.8) * (35 + i % 4 * 8);
      dot(ctx, CENTER + Math.cos(angle) * distance, 96 + Math.sin(angle) * distance - 20 * time, i % 2 ? GOLD : WHITE, 2 + i % 2);
    }
  }
  const duration = celebration.items.length ? 2.6 : 1.8;
  if (time < duration) {
    const build = Math.min(1, time / 0.5);
    const fade = Math.min(1, (duration - time) / (duration - Math.min(1.4, duration * 0.65)));
    ctx.globalAlpha = 0.55 * build * fade;
    flourishes[celebration.archetype](ctx, time, build, CLASS_DEFS[celebration.archetype].accent);
  }
  if (time >= 0.25 && time < 1.7) {
    ctx.globalAlpha = 0.85 * (1 - (time - 0.25) / 1.45);
    for (const { slot } of celebration.items) {
      const [x, y] = slotCenters[slot];
      cross(ctx, x, y, 5 + Math.floor(Math.abs(Math.sin(time * 9)) * 4), 2, WHITE);
      dot(ctx, x + 7, y - 7, GOLD, 3);
    }
  }
  if (time < 0.25) {
    const flash = ctx.createRadialGradient(CENTER, 79, 12, CENTER, 79, 58);
    flash.addColorStop(0, "#fff");
    flash.addColorStop(1, "#fff0");
    ctx.fillStyle = flash;
    ctx.globalAlpha = 0.8 * (1 - time / 0.25);
    ctx.fillRect(0, 0, EFFECT_WIDTH, EFFECT_HEIGHT);
  }
  ctx.restore();
}
