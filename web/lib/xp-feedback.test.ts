import { describe, expect, it } from "vitest";
import type { HeroEvent } from "./api/types";
import { bonusAwards, bonusReason, retainBonusIds, xpBreakdown } from "./xp-feedback";

const bonus = (type: string, xp: unknown, on_date = "2026-10-26"): HeroEvent => ({
  type: "XP_BONUS", on_date, details: { type, xp },
});

describe("bonusAwards", () => {
  it("orders awards by date and preserves the same-day response order", () => {
    const awards = bonusAwards([bonus("WEEKLY", 20), bonus("ARENA_ON", 40), bonus("FIRST_REVIEW", 25, "2026-10-25")]);
    expect(awards.map(({ id, xp }) => [id, xp])).toEqual([
      ["2026-10-25:FIRST_REVIEW", 25],
      ["2026-10-26:WEEKLY", 20],
      ["2026-10-26:ARENA_ON", 40],
    ]);
  });

  it("deduplicates the same award but accepts a recurring award on a new date", () => {
    expect(bonusAwards([bonus("WEEKLY", 20), bonus("WEEKLY", 20), bonus("WEEKLY", 20, "2026-11-02")])).toHaveLength(2);
  });

  it("rejects invalid events and provides generic copy for a future award", () => {
    const unknown = bonus("FUTURE_XP", 3);
    expect(bonusAwards([bonus("", 20), bonus("X", -1), bonus("X", "2"), bonus("X", 1.5),
      bonus("X", 2, "invalid"), { ...unknown, type: "LEVEL_UP" }, unknown]))
      .toEqual([{ id: "2026-10-26:FUTURE_XP", xp: 3, reason: "bonus earned" }]);
  });

  it("recognizes each documented bonus type", () => {
    for (const type of ["ARENA_ON", "ALERTS_ON", "CLASS_CONFIRMED", "REST_DAYS_SET", "FIRST_MERGED_PR",
      "FIRST_REVIEW", "WEEKLY", "MONTHLY", "STREAK_7", "STREAK_14", "STREAK_30", "STREAK_60", "STREAK_100"]) {
      expect(bonusReason(type)).toEqual(expect.any(String));
    }
    expect(bonusReason("constructor")).toBeUndefined();
  });

  it("retains only IDs within the current history window", () => {
    expect(retainBonusIds(["2026-09-30:WEEKLY", "2026-10-01:WEEKLY", "2026-10-31:FIRST_REVIEW"], "2026-10-31"))
      .toEqual(["2026-10-01:WEEKLY", "2026-10-31:FIRST_REVIEW"]);
  });
});

describe("xpBreakdown", () => {
  it("uses the settled parts and formats the multiplier without recalculating XP", () => {
    expect(xpBreakdown({ base: 10, depth: 3, variety: 0, welcome: 0, multiplier: 1.5, comeback: true, total: 19 }))
      .toEqual([
        ["Base", "10 XP"], ["Depth", "+3 XP"], ["Variety", "+0 XP"], ["Welcome", "+0 XP"],
        ["Comeback multiplier", "×1.5"], ["Daily total", "19 XP"],
      ]);
  });

  it("leaves a missing breakdown empty and rounds a repeating multiplier for display", () => {
    expect(xpBreakdown(null)).toEqual([]);
    expect(xpBreakdown({ base: 10, depth: 3, variety: 3, welcome: 10, multiplier: 1.333333, comeback: false, total: 34 }))
      .toContainEqual(["Streak multiplier", "×1.33"]);
  });
});
