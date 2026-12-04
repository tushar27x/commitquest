import { describe, expect, it } from "vitest";
import { FPS, frameDue, shouldAnimate, shouldDrawStill } from "./playback";

const seen = { onScreen: true, tabVisible: true, reducedMotion: false };

describe("shouldAnimate", () => {
  it("runs while visible and motion is allowed", () => {
    expect(shouldAnimate(seen)).toBe(true);
  });
  it("stops off screen, in a hidden tab, or under reduced motion", () => {
    expect(shouldAnimate({ ...seen, onScreen: false })).toBe(false);
    expect(shouldAnimate({ ...seen, tabVisible: false })).toBe(false);
    expect(shouldAnimate({ ...seen, reducedMotion: true })).toBe(false);
  });
});

describe("shouldDrawStill", () => {
  it("draws one frame under reduced motion, only while shown", () => {
    expect(shouldDrawStill({ ...seen, reducedMotion: true })).toBe(true);
    expect(shouldDrawStill({ ...seen, reducedMotion: true, onScreen: false })).toBe(false);
    expect(shouldDrawStill(seen)).toBe(false);
  });
});

describe("frameDue", () => {
  it("draws the first frame at once and then every 1/30 s", () => {
    expect(frameDue(5, null)).toBe(true);
    expect(frameDue(5.01, 5)).toBe(false);
    expect(frameDue(5 + 1 / FPS, 5)).toBe(true);
  });
});
