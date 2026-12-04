import { describe, expect, it } from "vitest";
import type { Archetype } from "../api/types";
import golden from "./golden.json";
import { createEngine, renderFrame, type RenderMood } from "./render";

interface Frame {
  class: Archetype;
  level: number;
  mood: RenderMood;
  t: number;
  hash: string;
}

/** FNV-1a over the packed frame, as in scripts/gen-hero-golden.mjs. */
function hash(buf: Uint32Array): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < buf.length; i++) {
    h ^= buf[i];
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

const frames = golden as Frame[];
const CLASSES = [...new Set(frames.map((f) => f.class))];

describe("pixel parity with the Hero Roster v2 artifact", () => {
  const engine = createEngine();

  it.each(CLASSES)("%s: every golden frame matches", (name) => {
    const own = frames.filter((f) => f.class === name);
    expect(own.length).toBeGreaterThan(50);
    const wrong = own.filter((f) => {
      renderFrame(engine, f.class, f.t, f.mood, f.level, { bubble: true });
      return hash(engine.buf) !== f.hash;
    });
    expect(wrong.map((f) => `${f.class} lv${f.level} ${f.mood} t${f.t}`)).toEqual([]);
  });

  it("covers all 8 classes, all 14 stages and all 11 moods", () => {
    expect(CLASSES).toHaveLength(8);
    expect(new Set(frames.map((f) => f.level)).size).toBe(14);
    expect(new Set(frames.map((f) => f.mood)).size).toBe(11);
  });
});
