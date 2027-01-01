"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { sessionAccountId, subscribeToken } from "./auth";
import { celebrationDuration, nextLevelUp, type LevelUpCelebration, type LevelUpHistory } from "./level-up";
import { useHero, useHeroEvents } from "./queries";
import { bonusAwards, retainBonusIds, type BonusAward } from "./xp-feedback";

const memory = new Map<string, string>();
const TOAST_MS = 4000;

type Moment =
  | { account: string; kind: "level"; celebration: LevelUpCelebration }
  | { account: string; kind: "bonus"; award: BonusAward };

function readStored(key: string): unknown {
  try {
    const value = memory.get(key) ?? window.localStorage.getItem(key);
    return value === null ? null : JSON.parse(value);
  } catch {
    return null;
  }
}

function saveStored(key: string, value: LevelUpHistory | string[]) {
  const encoded = JSON.stringify(value);
  try {
    window.localStorage.setItem(key, encoded);
    memory.delete(key);
  } catch {
    memory.set(key, encoded);
  }
}

function readLevelHistory(key: string): LevelUpHistory | null {
  const value = readStored(key);
  if (!value || typeof value !== "object") return null;
  const { latest, peak } = value as Partial<LevelUpHistory>;
  if (typeof peak !== "number" || !Number.isSafeInteger(peak)) return null;
  if (latest !== null && (!latest || typeof latest.date !== "string" || !Number.isSafeInteger(latest.level))) {
    return null;
  }
  return { latest, peak };
}

function readBonusHistory(key: string): string[] | null {
  const value = readStored(key);
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : null;
}

/** Both types of feedback share a single slot. Pending awards are derived from the server history. */
export function useHeroFeedback(onHome: boolean, canPresent: boolean): Moment | null {
  const account = useSyncExternalStore(subscribeToken, sessionAccountId, () => null);
  const heroQuery = useHero();
  const eventsQuery = useHeroEvents();
  const hero = heroQuery.data;
  const events = eventsQuery.data?.events;
  const ready = heroQuery.isSuccess && eventsQuery.isSuccess && !heroQuery.isFetching && !eventsQuery.isFetching;
  const [moment, setMoment] = useState<Moment | null>(null);
  const active = moment?.account === account ? moment : null;

  useEffect(() => {
    if (!account || !hero || !events || !ready || !canPresent || active) return;

    const levelKey = `ih.level-up.v1.${account}`;
    const bonusKey = `ih.xp-bonuses.v1.${account}`;
    const start = () => {
      if (document.visibilityState !== "visible" || sessionAccountId() !== account) return;

      const awards = bonusAwards(events);
      const seen = readBonusHistory(bonusKey);
      if (seen === null) saveStored(bonusKey, awards.map(({ id }) => id));

      const levelUp = nextLevelUp(readLevelHistory(levelKey), events, hero.peak_level, hero.class.current);
      if (levelUp === undefined) return;
      if (levelUp && onHome) saveStored(levelKey, levelUp.history);
      if (levelUp?.celebration) {
        if (onHome) setMoment({ account, kind: "level", celebration: levelUp.celebration });
        return;
      }
      if (seen === null) return;

      const bonus = awards.find(({ id }) => !seen.includes(id));
      if (!bonus) return;
      saveStored(bonusKey, [...retainBonusIds(seen, hero.today.date), bonus.id]);
      setMoment({ account, kind: "bonus", award: bonus });
    };

    const timer = window.setTimeout(start, 0);
    document.addEventListener("visibilitychange", start);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", start);
    };
  }, [account, hero, events, ready, canPresent, onHome, active]);

  useEffect(() => {
    if (!active) return;
    const duration = active.kind === "level" ? celebrationDuration(active.celebration) : TOAST_MS;
    const timer = window.setTimeout(() => setMoment(null), duration);
    return () => window.clearTimeout(timer);
  }, [active]);

  return active;
}
