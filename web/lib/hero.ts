// Pure display logic for the Home screen. The backend owns the rules (plan §2); these
// helpers only turn its answers into words and shapes.

import type { Hero, HeroEvent, HeroEvents, LocalDate, WeekStatus, Weekday } from "./api/types";
import { WEEKDAYS } from "./api/types";

const DAY_MS = 86_400_000;
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** `YYYY-MM-DD` as a UTC midnight timestamp, so date maths ignores the browser's zone. */
function dayValue(date: LocalDate): number {
  return Date.parse(`${date}T00:00:00Z`);
}

export function weekdayOf(date: LocalDate): Weekday {
  // getUTCDay: 0 = Sunday; WEEKDAYS starts on Monday.
  return WEEKDAYS[(new Date(dayValue(date)).getUTCDay() + 6) % 7];
}

/** Today is a rest day: no heart at stake (the backend shows `rest` or SLEEPING). */
export function isRestDay(hero: Hero): boolean {
  return hero.mood === "SLEEPING" || hero.rest_days.includes(weekdayOf(hero.today.date));
}

/** "N more active days wins a heart back", or null when hearts are full. */
export function activeDaysToHeart(hero: Hero): number | null {
  if (hero.lives >= hero.max_lives) return null;
  return hero.streak_for_next_life - (hero.streak % hero.streak_for_next_life);
}

/** XP still to earn for the next level: exact, since a day is worth different amounts now. */
export function xpToLevel(hero: Hero): number {
  return Math.max(1, hero.xp_for_next - hero.xp);
}

/** What a missed day would cost, for the Today card. */
export function heartsAtStake(lives: number): string {
  if (lives <= 1) return "your last heart";
  if (lives === 2) return "both hearts";
  return `all ${lives} hearts`;
}

/** `h:mm` until `endsAt`, never negative (5:40 LEFT). */
export function timeLeft(endsAt: string, now: number): string {
  const minutes = Math.max(0, Math.floor((Date.parse(endsAt) - now) / 60_000));
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

// The week strip

export interface WeekCell {
  date: LocalDate;
  /** M T W T F S S */
  letter: string;
  status: WeekStatus;
  isToday: boolean;
  mark: string;
  label: string;
}

const WEEK_MARK: Record<WeekStatus, string> = { active: "+", missed: "-1", pending: "…", today: "?", future: "", rest: "Z" };
const WEEK_LABEL: Record<WeekStatus, string> = {
  active: "active, XP earned",
  missed: "missed, lost a heart",
  pending: "waiting to be settled, no heart taken yet",
  today: "today, quest still open",
  future: "upcoming",
  rest: "rest day",
};

/** Today is found by `today.date`: its status is `today`, or `rest` on a rest day (contract). */
export function weekCells(hero: Hero): WeekCell[] {
  return hero.week.map(({ date, status }) => {
    const isToday = date === hero.today.date;
    // A quest done today reads as active, though its XP only lands at the morning check. A rest day counts too:
    // activity on a rest day still earns the day's XP, so it must not keep showing "rest".
    const shown: WeekStatus =
      isToday && (status === "today" || status === "rest") && hero.today.active ? "active" : status;
    const weekday = weekdayOf(date);
    const name = weekday.charAt(0) + weekday.slice(1).toLowerCase();
    return {
      date,
      letter: weekday.charAt(0),
      status: shown,
      isToday,
      mark: WEEK_MARK[shown],
      label: `${name}${isToday ? " (today)" : ""}: ${isToday && shown === "active" ? "quest done today" : WEEK_LABEL[shown]}`,
    };
  });
}

/**
 * The days after `last_evaluated_on` up to yesterday: the hero job has not settled them. Normally that is at most
 * a few hours of yesterday; while the hero is paused (`needs_reauth`) it grows with every day.
 */
export function daysWaiting(hero: Hero): LocalDate[] {
  const days: LocalDate[] = [];
  const last = dayValue(hero.today.date) - DAY_MS;
  for (let value = dayValue(hero.last_evaluated_on) + DAY_MS; value <= last; value += DAY_MS) {
    days.push(new Date(value).toISOString().slice(0, 10));
  }
  return days;
}

/** THU 3 DEC style, in sentence case: "Thu 3 Dec". */
function shortDate(date: LocalDate): string {
  const weekday = weekdayOf(date);
  const d = new Date(dayValue(date));
  const month = MONTHS[d.getUTCMonth()];
  return `${weekday.charAt(0)}${weekday.slice(1, 3).toLowerCase()} ${d.getUTCDate()} ${month.charAt(0)}${month.slice(1).toLowerCase()}`;
}

/** The sentence for the Reconnect banner, or null when no day waits. */
export function waitingText(waiting: LocalDate[]): string | null {
  if (waiting.length === 0) return null;
  if (waiting.length === 1) return `1 day is waiting to be settled (${shortDate(waiting[0])}). Reconnect and it is settled within the hour.`;
  return `${waiting.length} days are waiting to be settled, since ${shortDate(waiting[0])}. Reconnect and they are settled within the hour.`;
}

// The RECENTLY log

export type LogTone = "bone" | "ember" | "gold" | "muted";

export interface LogEntry {
  key: string;
  date: LocalDate;
  day: string;
  text: string;
  tone: LogTone;
}

/** THU within the last week, otherwise 9 OCT. */
export function dayLabel(date: LocalDate, today: LocalDate): string {
  const ago = (dayValue(today) - dayValue(date)) / DAY_MS;
  if (ago >= 0 && ago < 7) return weekdayOf(date).slice(0, 3);
  const d = new Date(dayValue(date));
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

const num = (value: unknown): number | null => (typeof value === "number" ? value : null);

/** What each bonus was for (the Journal line); an award this build doesn't know shows the XP alone. */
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

function eventText(event: HeroEvent): { text: string; tone: LogTone } {
  const d = event.details;
  switch (event.type) {
    case "LIFE_LOST":
      return { text: "No contributions. Lost a heart.", tone: "ember" };
    case "LIFE_GAINED":
      return { text: "Three days in a row. Won a heart back.", tone: "gold" };
    case "LEVEL_UP":
      return { text: `Reached LV ${num(d.to) ?? "up"}!`, tone: "gold" };
    case "LEVEL_DOWN":
      return { text: `Hearts ran out. Dropped to LV ${num(d.to) ?? "down"}.`, tone: "ember" };
    case "FAINTED":
      return { text: "Hearts ran out. Fainted, then got back up.", tone: "ember" };
    case "RESTED":
      return { text: "Rest day. Nothing lost.", tone: "muted" };
    case "XP_BONUS": {
      const xp = num(d.xp);
      const what = typeof d.type === "string" ? BONUS_WHAT[d.type] : undefined;
      return { text: `${xp === null ? "Bonus XP" : `+${xp} XP`}${what ? `: ${what}` : ""}.`, tone: "gold" };
    }
    case "CLASS_CHANGED": {
      // B6 details: {from, to, chosen}. from == to with a chosen class is a pin.
      const name = (v: unknown) => (typeof v === "string" && v ? `${v.charAt(0)}${v.slice(1).toLowerCase()}` : null);
      const to = name(d.to);
      if (!to) return { text: "Changed class.", tone: "bone" };
      if (d.chosen === null) return { text: `Following the top score: ${to}.`, tone: "bone" };
      if (d.from === d.to) return { text: `Pinned ${to}.`, tone: "bone" };
      return { text: `Became a ${to}.`, tone: "bone" };
    }
    default:
      // a type a newer backend added: show it plainly rather than break the Journal
      return { text: "Something happened.", tone: "muted" };
  }
}

/**
 * XP days and events merged, newest first. On the same day an event comes before the XP line,
 * and later events (the list is newest last) before earlier ones.
 */
export function recentLog({ events, xp_days }: HeroEvents, today: LocalDate, limit = 4): LogEntry[] {
  const entries: (LogEntry & { order: number })[] = [
    // xp_days lists every settled day; a 0-XP day (missed or rest) is told by its event instead.
    ...xp_days.filter((x) => x.xp > 0).map((x) => ({
      key: `xp-${x.on_date}`,
      date: x.on_date,
      day: dayLabel(x.on_date, today),
      text: `+${x.xp} XP. Streak ${x.streak}.`,
      tone: "bone" as const,
      order: 0,
    })),
    ...events.map((e, i) => ({
      key: `${e.type}-${e.on_date}`,
      date: e.on_date,
      day: dayLabel(e.on_date, today),
      ...eventText(e),
      order: 1 + i,
    })),
  ];
  return entries
    .sort((a, b) => b.date.localeCompare(a.date) || b.order - a.order)
    .slice(0, limit)
    .map(({ key, date, day, text, tone }) => ({ key, date, day, text, tone }));
}

/** The label over a FAINTED hero: "LV 7 → 6" after a level drop, "LV 1" for a faint at level 1. */
export function faintLabel(hero: Hero, events: HeroEvent[] | undefined): string {
  const last = [...(events ?? [])].reverse().find((e) => e.type === "LEVEL_DOWN" || e.type === "FAINTED");
  if (last?.type === "LEVEL_DOWN") {
    const from = num(last.details.from) ?? hero.level + 1;
    return `LV ${from} → ${num(last.details.to) ?? hero.level}`;
  }
  if (last?.type === "FAINTED" || hero.level === 1) return `LV ${hero.level}`;
  return `LV ${hero.level + 1} → ${hero.level}`;
}

export const TIER_LEVELS: Record<Hero["tier"], string> = {
  CAMPFIRE: "LV 1–4",
  VILLAGE: "LV 5–9",
  KEEP: "LV 10–14",
  CITADEL: "LV 15+",
};
