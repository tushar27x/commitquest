import { describe, expect, it } from "vitest";
import { ARCHETYPES, type Hero } from "./api/types";
import heroFixture from "../public/fixtures/hero.json";
import { UNLOCKS, nextUnlock } from "./gear";

const base = heroFixture as unknown as Hero;

/** The fixture hero at a level, with the class and XP a test needs. */
function heroAt(level: number, over: Partial<Hero> & { current?: Hero["class"]["current"] } = {}): Hero {
  const { current = "MONK", ...rest } = over;
  return {
    ...base,
    level,
    peak_level: level,
    xp: 0,
    xp_for_next: 15 + 12 * level,
    class: { ...base.class, current },
    ...rest,
  };
}

describe("nextUnlock", () => {
  it("teases the Iron sword to a level 4 Paladin", () => {
    expect(nextUnlock(heroAt(4, { current: "PALADIN", xp: 40 }))).toEqual({
      level: 5,
      slot: "weapon",
      name: "Iron sword",
      xpLeft: 23,
    });
  });

  it("counts every level up to an unlock that isn't the next level", () => {
    // 75 - 20 to Lv6, then 87 to Lv7.
    expect(nextUnlock(heroAt(5, { xp: 20 }))).toMatchObject({ level: 7, slot: "trinket", xpLeft: 142 });
  });

  it("skips items already earned at the peak, and counts the climb back", () => {
    // Lv5 -> Lv10: 75 + 87 + 99 + 111 + 123.
    expect(nextUnlock(heroAt(5, { peak_level: 7 }))).toMatchObject({ level: 10, xpLeft: 495 });
  });

  it("moves past an unlock the hero has just reached", () => {
    expect(nextUnlock(heroAt(10))).toMatchObject({ level: 12, slot: "body" });
  });

  it("still teases Lv50 at level 49", () => {
    expect(nextUnlock(heroAt(49))).toMatchObject({ level: 50, slot: "body", xpLeft: 603 });
  });

  it("is null from peak level 50 on", () => {
    expect(nextUnlock(heroAt(50))).toBeNull();
    expect(nextUnlock(heroAt(63))).toBeNull();
    expect(nextUnlock(heroAt(48, { peak_level: 50 }))).toBeNull();
  });
});

describe("item names", () => {
  it("unlocks at the levels of #90", () => {
    expect(UNLOCKS.map((unlock) => unlock.level)).toEqual([2, 3, 4, 5, 7, 10, 12, 15, 20, 25, 30, 40, 50]);
  });

  it.each(ARCHETYPES)("names every unlock for %s, without repeats", (archetype) => {
    const names = UNLOCKS.map(
      (unlock) => nextUnlock(heroAt(unlock.level - 1, { current: archetype }))?.name,
    );
    expect(names.every(Boolean)).toBe(true);
    expect(new Set(names).size).toBe(UNLOCKS.length);
  });
});
