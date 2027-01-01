import { describe, expect, it } from "vitest";
import type { Archetype } from "../api/types";
import golden from "./golden.json";
import polishedGolden from "./polished-golden.json";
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
// Spec 009 changes a few sprites by design. The artifact file remains the reference for all other frames.
const polishedHashes: Readonly<Record<string, string | undefined>> = polishedGolden;

function frameKey(frame: Frame): string {
  return `${frame.class}:${frame.level}:${frame.mood}:${frame.t}`;
}

describe("pixel parity with the Hero Roster v2 artifact", () => {
  const engine = createEngine();

  it.each(CLASSES)("%s: every golden frame matches", (name) => {
    const own = frames.filter((f) => f.class === name);
    expect(own.length).toBeGreaterThan(50);
    const wrong = own.filter((f) => {
      renderFrame(engine, f.class, f.t, f.mood, f.level, { bubble: true });
      return hash(engine.buf) !== (polishedHashes[frameKey(f)] ?? f.hash);
    });
    expect(wrong.map((f) => `${f.class} lv${f.level} ${f.mood} t${f.t}`)).toEqual([]);
  });

  it("only overrides original frames for the polished Cleric and Rogue gear tiers", () => {
    const affected = frames.filter(({ class: name, level }) =>
      (name === "CLERIC" && level === 50) || (name === "ROGUE" && level >= 10 && level < 40),
    );
    const eligible = new Map(affected.map((frame) => [frameKey(frame), frame.hash]));
    expect(Object.keys(polishedHashes).length).toBeGreaterThan(0);
    for (const [key, value] of Object.entries(polishedHashes)) {
      expect(eligible.has(key), key).toBe(true);
      expect(value, key).not.toBe(eligible.get(key));
    }
  });

  it("covers all 8 classes, all 14 stages and all 11 moods", () => {
    expect(CLASSES).toHaveLength(8);
    expect(new Set(frames.map((f) => f.level)).size).toBe(14);
    expect(new Set(frames.map((f) => f.mood)).size).toBe(11);
  });
});
