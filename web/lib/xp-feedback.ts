import type { HeroEvent, LocalDate, XpParts } from "./api/types";

/** Shared by the Home log and the bonus toast. */
const BONUS_WHAT: Record<string, string> = {
  ARENA_ON: "you joined the Arena",
  ALERTS_ON: "email alerts are on",
  CLASS_CONFIRMED: "you chose your class",
  REST_DAYS_SET: "you set your rest days",
  FIRST_MERGED_PR: "your first merged pull request",
  FIRST_REVIEW: "your first review",
  WEEKLY: "a steady week",
  MONTHLY: "a steady month",
  STREAK_7: "a 7 day streak",
  STREAK_14: "a 14 day streak",
  STREAK_30: "a 30 day streak",
  STREAK_60: "a 60 day streak",
  STREAK_100: "a 100 day streak",
};

export interface BonusAward {
  id: string;
  xp: number;
  reason: string;
}

export function bonusReason(type: string): string | undefined {
  return Object.hasOwn(BONUS_WHAT, type) ? BONUS_WHAT[type] : undefined;
}

/** A type can recur on another date. Same-day order follows the server's event sequence. */
export function bonusAwards(events: readonly HeroEvent[]): BonusAward[] {
  const awards = new Map<string, BonusAward>();
  for (const { type, on_date, details } of events) {
    if (type !== "XP_BONUS" || !/^\d{4}-\d{2}-\d{2}$/.test(on_date)) continue;
    const bonus = details.type;
    const xp = details.xp;
    if (typeof bonus !== "string" || !bonus.trim() || typeof xp !== "number" || !Number.isSafeInteger(xp) || xp <= 0) continue;
    const id = `${on_date}:${bonus}`;
    if (!awards.has(id)) awards.set(id, { id, xp, reason: bonusReason(bonus) ?? "bonus earned" });
  }
  return [...awards.values()].sort((a, b) => a.id.slice(0, 10).localeCompare(b.id.slice(0, 10)));
}

export function retainBonusIds(ids: readonly string[], today: LocalDate): string[] {
  const since = new Date(today);
  // The events query includes both today and its 30-day lower bound.
  since.setUTCDate(since.getUTCDate() - 30);
  const oldest = since.toISOString().slice(0, 10);
  return ids.filter((id) => id.slice(0, 10) >= oldest);
}

const multiplierFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/** Use the stored XP total so rounding the displayed multiplier cannot change the award. */
export function xpBreakdown(parts: XpParts | null): [label: string, value: string][] {
  if (!parts) return [];
  return [
    ["Base", `${parts.base} XP`],
    ["Depth", `+${parts.depth} XP`],
    ["Variety", `+${parts.variety} XP`],
    ["Welcome", `+${parts.welcome} XP`],
    [parts.comeback ? "Comeback multiplier" : "Streak multiplier", `×${multiplierFormat.format(parts.multiplier)}`],
    ["Daily total", `${parts.total} XP`],
  ];
}
