"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { LevelUpCelebration } from "@/lib/level-up";
import { isActiveTab } from "@/lib/nav";
import { useHeroFeedback } from "@/lib/use-hero-feedback";
import styles from "./HeroFeedback.module.css";

const LevelUpContext = createContext<{
  celebration?: LevelUpCelebration;
  mountHome: () => () => void;
} | null>(null);

export function useHomeCelebration() {
  const feedback = useContext(LevelUpContext);
  const mountHome = feedback?.mountHome;
  useEffect(() => mountHome?.(), [mountHome]);
  return feedback?.celebration;
}

export function HeroFeedback({ children, canPresent }: { children: ReactNode; canPresent: boolean }) {
  const onHome = isActiveTab(usePathname(), "/home");
  // The Home screen can still be waiting on insights after the event data has loaded.
  const [homeMounted, setHomeMounted] = useState(false);
  const mountHome = useCallback(() => {
    setHomeMounted(true);
    return () => setHomeMounted(false);
  }, []);
  const active = useHeroFeedback(onHome && homeMounted, canPresent);
  const award = active?.kind === "bonus" ? active.award : null;

  return (
    <LevelUpContext.Provider value={{ celebration: active?.kind === "level" && onHome ? active.celebration : undefined, mountHome }}>
      {children}
      <div
        role="status"
        aria-label="XP bonus"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 flex justify-end md:bottom-6 md:right-6 md:left-auto"
      >
        {award && (
          <p className={`${styles.toast} flex max-w-full flex-wrap items-baseline gap-x-2 bg-night px-3.5 py-2.5 text-bone shadow-px`}>
            <strong className="font-display text-[10px] text-gold">+{award.xp} XP</strong>
            <span className="text-xl leading-none">{award.reason}</span>
          </p>
        )}
      </div>
    </LevelUpContext.Provider>
  );
}
