"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Hero, HeroEvent } from "./api/types";
import { sessionAccountId, subscribeToken } from "./auth";
import { nextLevelUp, type LevelUpCelebration, type LevelUpHistory } from "./level-up";

const histories = new Map<string, LevelUpHistory>();

function readHistory(key: string): LevelUpHistory | null {
  const memory = histories.get(key);
  if (memory) return memory;
  try {
    const stored = window.localStorage.getItem(key);
    if (stored === null) return null;
    const parsed: Partial<LevelUpHistory> | null = JSON.parse(stored);
    if (!parsed || typeof parsed.peak !== "number" || !Number.isSafeInteger(parsed.peak)) return null;
    const { latest, peak } = parsed;
    if (latest !== null && (!latest || typeof latest.date !== "string" || !Number.isSafeInteger(latest.level))) {
      return null;
    }
    return { latest, peak };
  } catch {
    return null;
  }
}

function saveHistory(key: string, history: LevelUpHistory) {
  try {
    window.localStorage.setItem(key, JSON.stringify(history));
    histories.delete(key);
  } catch {
    histories.set(key, history);
  }
}

export function celebrationDuration(celebration: LevelUpCelebration): number {
  return celebration.items.length ? 2700 : 1800;
}

export function useLevelUp(hero: Hero | undefined, events: readonly HeroEvent[] | undefined, ready: boolean) {
  const account = useSyncExternalStore(subscribeToken, sessionAccountId, () => null);
  const [active, setActive] = useState<{ account: string; celebration: LevelUpCelebration } | null>(null);
  const celebration = active?.account === account ? active?.celebration : undefined;

  useEffect(() => {
    if (!account || !hero || !events || !ready || celebration) return;
    const key = `ih.level-up.v1.${account}`;
    const start = () => {
      if (document.visibilityState !== "visible" || sessionAccountId() !== account) return;
      const update = nextLevelUp(readHistory(key), events, hero.peak_level, hero.class.current);
      if (!update) return;
      saveHistory(key, update.history);
      if (update.celebration) setActive({ account, celebration: update.celebration });
    };
    const timer = window.setTimeout(start, 0);
    document.addEventListener("visibilitychange", start);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", start);
    };
  }, [account, hero, events, ready, celebration]);

  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(() => setActive(null), celebrationDuration(celebration));
    return () => window.clearTimeout(timer);
  }, [celebration]);

  return celebration;
}
