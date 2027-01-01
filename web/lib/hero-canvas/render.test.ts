import { describe, expect, it } from "vitest";
import { ARCHETYPES, MOODS } from "../api/types";
import { UNLOCKS } from "../gear";
import golden from "./golden.json";
import { RENDER_MOODS, createEngine, renderFrame, renderMoodOf } from "./render";

const engine = createEngine();
const STAGES = [1, ...UNLOCKS.map((u) => u.level)];

function frame(...args: Parameters<typeof renderFrame> extends [unknown, ...infer R] ? R : never) {
  renderFrame(engine, ...args);
  return engine.buf.slice();
}

describe("the golden frames are not trivial", () => {
  it("has a different frame for almost every cell", () => {
    const hashes = new Set((golden as Array<{ hash: string }>).map((f) => f.hash));
    expect(hashes.size).toBeGreaterThan(golden.length * 0.9);
  });
});

describe("renderFrame", () => {
  it("draws every class at every stage (and every mood at the ends) without throwing, and the hero is on screen", { timeout: 60_000 }, () => {
    for (const archetype of ARCHETYPES) {
      for (const level of STAGES) {
        for (const mood of RENDER_MOODS) {
          if (mood !== "happy" && level !== 1 && level !== 50) continue;
          for (const t of mood === "happy" ? [0, 1.7, 4.2] : [1.7]) {
            renderFrame(engine, archetype, t, mood, level);
            expect(engine.buf.some((px) => px >>> 24 > 0), `${archetype} lv${level} ${mood} t${t}`).toBe(true);
          }
        }
      }
    }
  });

  it("changes the picture at every unlock level", () => {
    for (const archetype of ARCHETYPES) {
      for (const { level } of UNLOCKS) {
        const before = frame(archetype, 1.3, "happy", level - 1);
        const after = frame(archetype, 1.3, "happy", level);
        expect(after, `${archetype} lv${level}`).not.toEqual(before);
      }
    }
  });

  it("draws the same frame between unlocks", () => {
    expect(frame("WIZARD", 1.3, "happy", 8)).toEqual(frame("WIZARD", 1.3, "happy", 9));
  });

  it("keeps the Rogue hood face across the Lv12 body unlock and changes it at the hood unlocks", () => {
    const face = (level: number) => {
      const pixels = frame("ROGUE", 1.3, "happy", level);
      return Array.from({ length: 14 }, (_, row) => pixels.slice((row + 33) * 96 + 39, (row + 33) * 96 + 57));
    };
    expect(face(12)).toEqual(face(10));
    expect(face(9)).not.toEqual(face(10));
    expect(face(39)).not.toEqual(face(40));
  });

  it("leaves the hungry bubble out unless asked", () => {
    renderFrame(engine, "ROGUE", 1.3, "hungry", 5);
    const without = engine.buf.slice();
    renderFrame(engine, "ROGUE", 1.3, "hungry", 5, { bubble: true });
    expect(engine.buf).not.toEqual(without);
  });

  it("is deterministic and engines do not share a buffer", () => {
    const other = createEngine();
    renderFrame(engine, "MONK", 2, "okay", 30);
    renderFrame(other, "MONK", 2, "okay", 30);
    renderFrame(other, "BARD", 3, "weak", 4);
    expect(engine.buf).not.toBe(other.buf);
    const again = frame("MONK", 2, "okay", 30);
    expect(again).toEqual(engine.buf);
  });
});

describe("renderMoodOf", () => {
  it("maps every app mood but FAINTED, which keeps the PNG sprite", () => {
    expect(renderMoodOf("LEVEL_UP")).toBe("pumped");
    expect(renderMoodOf("FAINTED")).toBeNull();
    for (const mood of MOODS.filter((m) => m !== "FAINTED")) expect(RENDER_MOODS).toContain(renderMoodOf(mood));
  });
});
