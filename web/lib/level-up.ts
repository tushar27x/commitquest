import type { Archetype, HeroEvent } from "./api/types";
import { gearItems } from "./gear";

interface Gain {
  date: string;
  level: number;
}

export interface LevelUpHistory {
  latest: Gain | null;
  peak: number;
}

export interface LevelUpCelebration {
  level: number;
  previousPeak: number;
  items: ReturnType<typeof gearItems>;
  archetype: Archetype;
}

export function celebrationDuration(celebration: LevelUpCelebration): number {
  return celebration.items.length ? 2700 : 1800;
}

function compare(a: Gain, b: Gain): number {
  return a.date.localeCompare(b.date) || a.level - b.level;
}

/** Undefined means the events are ahead of the hero. Null means there is no cursor update. */
export function nextLevelUp(
  history: LevelUpHistory | null,
  events: readonly HeroEvent[],
  peak: number,
  archetype: Archetype,
): { history: LevelUpHistory; celebration: LevelUpCelebration | null } | null | undefined {
  const gains = events.flatMap(({ type, on_date, details }) => {
    const level = details.to;
    if (type !== "LEVEL_UP" || typeof level !== "number" || !Number.isSafeInteger(level) || level < 2) return [];
    return [{ date: on_date, level }];
  }).sort(compare);
  const latest = gains.at(-1) ?? null;
  if (gains.some((gain) => gain.level > peak)) return undefined;
  if (!history) return { history: { latest, peak }, celebration: null };
  if (!latest || (history.latest && compare(latest, history.latest) <= 0)) return null;

  const destinations = new Set(gains.filter((gain) => !history.latest || compare(gain, history.latest) > 0).map((gain) => gain.level));
  const items = gearItems(archetype).filter((item) => item.level > history.peak && destinations.has(item.level));
  return {
    history: { latest, peak: Math.max(peak, history.peak) },
    celebration: { level: latest.level, previousPeak: history.peak, items, archetype },
  };
}
