import { describe, expect, it } from "vitest";
import type { HeroEvent } from "./api/types";
import heroFixture from "../public/fixtures/hero.json";
import eventsFixture from "../public/fixtures/hero-events.json";
import variantsFixture from "../public/fixtures/hero-variants.json";
import type { Hero, HeroEvents } from "./api/types";
import {
  activeDaysToHeart,
  dayLabel,
  daysWaiting,
  faintLabel,
  heartsAtStake,
  isRestDay,
  recentLog,
  timeLeft,
  waitingText,
  weekCells,
  weekdayOf,
  xpToLevel,
} from "./hero";
import { applyVariant } from "./mock";

const hero = heroFixture as Hero;
const events = eventsFixture as HeroEvents;
const variant = (name: string) => applyVariant(hero, variantsFixture as Record<string, unknown>, name);

describe("fixture story (Friday, hungry, 2 hearts)", () => {
  it("counts days to the next heart and the exact XP to the next level", () => {
    expect(activeDaysToHeart(hero)).toBe(2);
    expect(xpToLevel(hero)).toBe(60); // 99 - 39
    expect(activeDaysToHeart(variant("happy"))).toBeNull();
  });

  it("knows which days are rest days", () => {
    expect(weekdayOf("2026-10-16")).toBe("FRIDAY");
    expect(weekdayOf("2026-10-18")).toBe("SUNDAY");
    expect(isRestDay(hero)).toBe(false);
    expect(isRestDay(variant("sleeping"))).toBe(true);
  });

  it("shows 5:40 left at 18:20 local", () => {
    expect(timeLeft(hero.today.day_ends_at, Date.parse("2026-10-16T12:50:00Z"))).toBe("5:40");
    expect(timeLeft(hero.today.day_ends_at, Date.parse("2026-10-17T00:00:00Z"))).toBe("0:00");
  });

  it("words the hearts at stake", () => {
    expect(heartsAtStake(1)).toBe("your last heart");
    expect(heartsAtStake(2)).toBe("both hearts");
    expect(heartsAtStake(3)).toBe("all 3 hearts");
  });
});

describe("weekCells", () => {
  it("marks M T W T F S S like the design", () => {
    const cells = weekCells(hero);
    expect(cells.map((c) => c.letter).join("")).toBe("MTWTFSS");
    expect(cells.map((c) => c.mark)).toEqual(["+", "+", "-1", "+", "?", "", "Z"]);
    expect(cells.filter((c) => c.isToday).map((c) => c.date)).toEqual(["2026-10-16"]);
  });

  it("finds today by date on a rest day", () => {
    const cells = weekCells(variant("sleeping"));
    const today = cells.find((c) => c.isToday);
    expect(today).toMatchObject({ date: "2026-10-18", status: "rest", mark: "Z" });
  });

  it("shows a quest done today as active", () => {
    expect(weekCells(variant("happy")).find((c) => c.isToday)).toMatchObject({ status: "active", mark: "+" });
  });

  it("shows a quest done on a rest day as active too, and a rest day without activity as rest", () => {
    const restAndActive = { ...variant("sleeping"), today: { ...variant("sleeping").today, active: true } };

    expect(weekCells(restAndActive).find((c) => c.isToday)).toMatchObject({ status: "active", mark: "+" });
    expect(weekCells(restAndActive).find((c) => c.isToday)?.label).toContain("quest done today");
    expect(weekCells(variant("sleeping")).find((c) => c.isToday)).toMatchObject({ status: "rest", mark: "Z" });
  });
});

describe("pending days", () => {
  it("marks a day not settled yet with … and never says a heart was lost", () => {
    const cells = weekCells(variant("pending_days"));
    expect(cells.map((c) => c.mark)).toEqual(["+", "+", "-1", "…", "?", "", "Z"]);
    expect(cells[3]).toMatchObject({ status: "pending" });
    expect(cells[3].label).toBe("Thursday: waiting to be settled, no heart taken yet");
    expect(cells[3].label).not.toContain("lost a heart");
    expect(cells[2].label).toContain("lost a heart");
  });
});

describe("daysWaiting", () => {
  const at = (last: string, today: string) => daysWaiting({ ...hero, last_evaluated_on: last, today: { ...hero.today, date: today } });

  it("is empty when every past day is settled", () => {
    expect(at("2026-10-15", "2026-10-16")).toEqual([]);
  });

  it("lists the days after the last settled one, up to yesterday", () => {
    expect(at("2026-10-14", "2026-10-16")).toEqual(["2026-10-15"]);
    expect(at("2026-10-12", "2026-10-16")).toEqual(["2026-10-13", "2026-10-14", "2026-10-15"]);
  });

  it("crosses a month end", () => {
    expect(at("2026-09-29", "2026-10-02")).toEqual(["2026-09-30", "2026-10-01"]);
  });

  it("reads the paused fixture: two days wait", () => {
    expect(daysWaiting(variant("needs_reauth"))).toEqual(["2026-10-14", "2026-10-15"]);
  });
});

describe("waitingText", () => {
  it("says nothing without waiting days", () => {
    expect(waitingText([])).toBeNull();
  });

  it("names the one day, or counts the days and gives the first", () => {
    expect(waitingText(["2026-12-03"])).toBe("1 day is waiting to be settled (Thu 3 Dec). Reconnect and it is settled within the hour.");
    expect(waitingText(["2026-12-03", "2026-12-04"])).toBe(
      "2 days are waiting to be settled, since Thu 3 Dec. Reconnect and they are settled within the hour.",
    );
  });
});

describe("recentLog", () => {
  it("lists newest first, like the design", () => {
    const log = recentLog(events, "2026-10-16");
    expect(log.map((e) => [e.day, e.text, e.tone])).toEqual([
      ["THU", "+13 XP. Streak 1.", "bone"],
      ["WED", "No contributions. Lost a heart.", "ember"],
      ["TUE", "+13 XP. Streak 12.", "bone"],
      ["MON", "+13 XP. Streak 11.", "bone"],
    ]);
  });

  it("puts an event before that day's XP line", () => {
    const log = recentLog(
      { events: [{ type: "LEVEL_UP", on_date: "2026-10-15", details: { from: 7, to: 8 } }], xp_days: [{ on_date: "2026-10-15", xp: 10, streak: 2, parts: null }] },
      "2026-10-16",
    );
    expect(log.map((e) => e.text)).toEqual(["Reached LV 8!", "+10 XP. Streak 2."]);
  });

  it("shows a one-time award as a line of its own, and a type it doesn't know plainly (spec 001)", () => {
    const log = recentLog(
      {
        events: [
          { type: "XP_BONUS", on_date: "2026-10-15", details: { type: "ARENA_ON", xp: 40 } },
          { type: "XP_BONUS", on_date: "2026-10-15", details: { type: "SOMETHING_NEW", xp: 5 } },
          { type: "XP_BONUS", on_date: "2026-10-15", details: {} },
          { type: "FUTURE_EVENT", on_date: "2026-10-15", details: {} } as unknown as HeroEvent,
        ],
        xp_days: [{ on_date: "2026-10-15", xp: 10, streak: 3, parts: null }],
      },
      "2026-10-16",
      5,
    );
    expect(log.map((e) => e.text)).toEqual([
      "Something happened.",
      "Bonus XP.",
      "+5 XP.",
      "+40 XP: you joined the Arena.",
      "+10 XP. Streak 3.",
    ]);
  });

  it("skips 0-XP days: their events tell them (B4 lists every settled day)", () => {
    const log = recentLog(
      {
        events: [
          { type: "LIFE_LOST", on_date: "2026-10-14", details: { lives: 0, reason: "NO_ACTIVITY" } },
          { type: "LEVEL_DOWN", on_date: "2026-10-14", details: { from: 7, to: 6 } },
          { type: "RESTED", on_date: "2026-10-15", details: {} },
        ],
        xp_days: [
          { on_date: "2026-10-13", xp: 10, streak: 2, parts: null },
          { on_date: "2026-10-14", xp: 0, streak: 0, parts: null },
          { on_date: "2026-10-15", xp: 0, streak: 0, parts: null },
        ],
      },
      "2026-10-16",
    );
    expect(log.map((e) => e.text)).toEqual([
      "Rest day. Nothing lost.",
      "Hearts ran out. Dropped to LV 6.",
      "No contributions. Lost a heart.",
      "+10 XP. Streak 2.",
    ]);
  });

  it("shows LIFE_GAINED above LEVEL_UP on the same day (it comes later in the list)", () => {
    const log = recentLog(
      {
        events: [
          { type: "LEVEL_UP", on_date: "2026-10-15", details: { from: 7, to: 8 } },
          { type: "LIFE_GAINED", on_date: "2026-10-15", details: { lives: 3, streak: 3 } },
        ],
        xp_days: [{ on_date: "2026-10-15", xp: 10, streak: 3, parts: null }],
      },
      "2026-10-16",
    );
    expect(log.map((e) => e.text)).toEqual(["Three days in a row. Won a heart back.", "Reached LV 8!", "+10 XP. Streak 3."]);
  });

  it("labels older days by date", () => {
    expect(dayLabel("2026-10-09", "2026-10-16")).toBe("9 OCT");
    expect(dayLabel("2026-10-10", "2026-10-16")).toBe("SAT");
  });
});

describe("recentLog: class changes (B6 details)", () => {
  const log = (details: Record<string, unknown>) =>
    recentLog({ events: [{ type: "CLASS_CHANGED", on_date: "2026-10-16", details }], xp_days: [] }, "2026-10-16")[0].text;

  it("tells a pin from a switch", () => {
    expect(log({ from: "MONK", to: "MONK", chosen: "MONK" })).toBe("Pinned Monk.");
    expect(log({ from: "MONK", to: "ROGUE", chosen: "ROGUE" })).toBe("Became a Rogue.");
    expect(log({ from: "ROGUE", to: "MONK", chosen: null })).toBe("Following the top score: Monk.");
    expect(log({})).toBe("Changed class.");
  });
});

describe("faintLabel", () => {
  it("shows the level drop from the event", () => {
    const h = { ...hero, level: 6 };
    expect(faintLabel(h, [{ type: "LEVEL_DOWN", on_date: "2026-10-15", details: { from: 7, to: 6 } }])).toBe("LV 7 → 6");
  });

  it("shows no drop for a faint at level 1, even after an earlier level-down", () => {
    const h = { ...hero, level: 1 };
    const drop = { type: "LEVEL_DOWN" as const, on_date: "2026-10-01", details: { from: 2, to: 1 } };
    expect(faintLabel(h, [drop])).toBe("LV 2 → 1");
    expect(faintLabel(h, [drop, { type: "FAINTED", on_date: "2026-10-15", details: {} }])).toBe("LV 1");
  });

  it("falls back to the level when there is no event", () => {
    expect(faintLabel({ ...hero, level: 1 }, [])).toBe("LV 1");
    expect(faintLabel({ ...hero, level: 6 }, undefined)).toBe("LV 7 → 6");
  });
});
