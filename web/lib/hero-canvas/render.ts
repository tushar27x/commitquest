// The typed entry point of the hero renderer: one frame of one class, level and mood into an Engine's buffer.
import type { Archetype, Mood } from "../api/types";
import { createEngine, type Engine } from "./engine";
import { backFx, moodFx } from "./fx";
import { MOODS, makeRig, type Rig } from "./moods";
import { P, PH, PW } from "./palette";
import { drawArtificer } from "./classes/artificer";
import { drawBarbarian } from "./classes/barbarian";
import { drawBard } from "./classes/bard";
import { drawCleric } from "./classes/cleric";
import { drawMonk } from "./classes/monk";
import { drawPaladin } from "./classes/paladin";
import { drawRogue } from "./classes/rogue";
import { drawWizard } from "./classes/wizard";

export { createEngine, type Engine };
export const FRAME_W = PW;
export const FRAME_H = PH;

type Post = (r: Rig) => void;
interface ClassDef {
  accent: string;
  shadowW?: number;
  draw: (e: Engine, r: Rig) => Post | void;
}

/** The class accents and ground-shadow widths of the artifact. */
export const CLASS_DEFS: Record<Archetype, ClassDef> = {
  PALADIN: { accent: "#6c9cf0", draw: drawPaladin },
  BARBARIAN: { accent: "#ef7a52", draw: drawBarbarian, shadowW: 15 },
  WIZARD: { accent: "#a98cf0", draw: drawWizard, shadowW: 15 },
  ARTIFICER: { accent: "#e3a15a", draw: drawArtificer },
  CLERIC: { accent: "#4fcfc1", draw: drawCleric },
  BARD: { accent: "#ef7099", draw: drawBard },
  MONK: { accent: "#f5c04a", draw: drawMonk },
  ROGUE: { accent: "#9fc39f", draw: drawRogue, shadowW: 15 },
};

/** The artifact's moods. */
export type RenderMood = "happy" | "okay" | "weak" | "hungry" | "sleeping" | "pumped" | "onfire" | "nightowl" | "welcome" | "proud" | "relaxed";
export const RENDER_MOODS = Object.keys(MOODS) as RenderMood[];

/** The app's moods that the canvas draws. FAINTED is not one of them: the PNG sprite stays. */
const MOOD_MAP: Record<Exclude<Mood, "FAINTED">, RenderMood> = {
  HAPPY: "happy",
  OKAY: "okay",
  WEAK: "weak",
  HUNGRY: "hungry",
  SLEEPING: "sleeping",
  LEVEL_UP: "pumped",
};

/** The render mood of an app mood, or null when the canvas does not draw it (FAINTED). */
export function renderMoodOf(mood: Mood): RenderMood | null {
  return mood === "FAINTED" ? null : MOOD_MAP[mood];
}

export interface FrameOptions {
  /** Draw the hungry mood's speech bubble. Home draws it in HTML, so the app leaves it off. */
  bubble?: boolean;
}

/** Draws one frame into `engine.buf` (96x128 packed ABGR). `level` is the peak level; `t` is seconds. */
export function renderFrame(engine: Engine, archetype: Archetype, t: number, mood: RenderMood, level: number, options: FrameOptions = {}): void {
  const def = CLASS_DEFS[archetype];
  engine.st.level = level;
  engine.st.accent = P(def.accent);
  engine.st.id = archetype;
  engine.buf.fill(0);
  const r = makeRig(t, mood);
  if (!options.bubble && r.M.bubble) r.M = { ...r.M, bubble: false };
  const post = def.draw(engine, r) || (() => {});
  engine.outlinePass();
  backFx(engine, r);
  engine.groundShadow(24, 59.6, def.shadowW || 13.5, 2.1);
  if (r.M.desat) engine.desaturate(r.M.desat);
  post(r);
  moodFx(engine, r);
}
