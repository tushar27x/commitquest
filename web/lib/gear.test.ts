import { describe, expect, it } from "vitest";
import { ARCHETYPES, type Hero } from "./api/types";
import heroFixture from "../public/fixtures/hero.json";
import { UNLOCKS, gearFor, gearItems, nextUnlock } from "./gear";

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

describe("gearFor", () => {
  const stages: Array<[number, ReturnType<typeof gearFor>]> = [
    [1, { head: 0, body: 0, back: 0, weapon: 0, trinket: 0 }],
    [2, { head: 1, body: 0, back: 0, weapon: 0, trinket: 0 }],
    [3, { head: 1, body: 1, back: 0, weapon: 0, trinket: 0 }],
    [4, { head: 1, body: 1, back: 1, weapon: 0, trinket: 0 }],
    [5, { head: 1, body: 1, back: 1, weapon: 1, trinket: 0 }],
    [7, { head: 1, body: 1, back: 1, weapon: 1, trinket: 1 }],
    [10, { head: 2, body: 1, back: 1, weapon: 1, trinket: 1 }],
    [12, { head: 2, body: 2, back: 1, weapon: 1, trinket: 1 }],
    [15, { head: 2, body: 2, back: 1, weapon: 2, trinket: 1 }],
    [20, { head: 2, body: 2, back: 2, weapon: 2, trinket: 1 }],
    [25, { head: 2, body: 2, back: 2, weapon: 2, trinket: 2 }],
    [30, { head: 2, body: 2, back: 2, weapon: 3, trinket: 2 }],
    [40, { head: 3, body: 2, back: 2, weapon: 3, trinket: 2 }],
    [50, { head: 3, body: 3, back: 2, weapon: 3, trinket: 2 }],
  ];

  it.each(stages)("level %i", (level, gear) => {
    expect(gearFor(level)).toEqual(gear);
  });

  it("changes exactly one slot at each unlock level", () => {
    for (const unlock of UNLOCKS) {
      const before = gearFor(unlock.level - 1);
      const after = gearFor(unlock.level);
      for (const slot of Object.keys(after) as Array<keyof typeof after>) {
        expect(after[slot] - before[slot]).toBe(slot === unlock.slot ? 1 : 0);
      }
    }
  });

  it("holds between unlocks and above 50", () => {
    expect(gearFor(6)).toEqual(gearFor(5));
    expect(gearFor(49)).toEqual(gearFor(40));
    expect(gearFor(80)).toEqual(gearFor(50));
  });
});

describe("gearItems", () => {
  it("names every unlock for every class", () => {
    for (const archetype of ARCHETYPES) {
      const items = gearItems(archetype);
      expect(items.map((i) => i.level)).toEqual(UNLOCKS.map((u) => u.level));
      for (const item of items) expect(item.name.length).toBeGreaterThan(2);
    }
  });
});
