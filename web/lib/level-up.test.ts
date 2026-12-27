import { describe, expect, it } from "vitest";
import type { HeroEvent } from "./api/types";
import { nextLevelUp, type LevelUpHistory } from "./level-up";

const gain = (to: number, on_date = "2026-10-16"): HeroEvent => ({
  type: "LEVEL_UP",
  on_date,
  details: { from: to - 1, to },
});
const seen: LevelUpHistory = { latest: { date: "2026-10-15", level: 4 }, peak: 4 };

describe("nextLevelUp", () => {
  it("records the first snapshot without playing old gains", () => {
    expect(nextLevelUp(null, [gain(5)], 5, "PALADIN")).toEqual({
      history: { latest: { date: "2026-10-16", level: 5 }, peak: 5 },
      celebration: null,
    });
  });

  it("waits for event and hero data to agree in either arrival order", () => {
    expect(nextLevelUp(seen, [gain(5)], 4, "PALADIN")).toBeUndefined();
    expect(nextLevelUp(seen, [], 5, "PALADIN")).toBeNull();
  });

  it("names the weapon at a new peak and consumes the gain once", () => {
    const update = nextLevelUp(seen, [gain(5)], 5, "PALADIN");
    expect(update).toMatchObject({
      celebration: {
        level: 5,
        previousPeak: 4,
        items: [{ name: "Iron sword", slot: "weapon" }],
      },
    });
    expect(nextLevelUp(update!.history, [gain(5)], 5, "PALADIN")).toBeNull();
  });

  it("celebrates a later gain at the same level without re-awarding gear", () => {
    const history = { latest: { date: "2026-10-16", level: 5 }, peak: 7 };
    expect(nextLevelUp(history, [gain(5), gain(5, "2026-10-18")], 7, "PALADIN")?.celebration)
      .toMatchObject({ level: 5, items: [] });
  });

  it("combines unordered gains into one moment and orders the earned items", () => {
    const events = [gain(6), gain(7), gain(5), gain(7), { ...gain(10), details: { to: "10" } }];
    expect(nextLevelUp(seen, events, 7, "PALADIN")?.celebration).toMatchObject({
      level: 7,
      items: [{ name: "Iron sword" }, { name: "Round wooden shield, blue paint" }],
    });
  });

  it("keeps the correct destination after a subsequent level-down", () => {
    const loss: HeroEvent = { ...gain(5, "2026-10-17"), type: "LEVEL_DOWN", details: { to: 4 } };
    expect(nextLevelUp(seen, [loss, gain(5)], 5, "PALADIN")?.celebration?.level).toBe(5);
  });

  it("does not invent an item when an old threshold fell out of the event window", () => {
    expect(nextLevelUp(seen, [gain(7)], 7, "PALADIN")?.celebration?.items)
      .toEqual([{ level: 7, slot: "trinket", name: "Round wooden shield, blue paint" }]);
  });
});
