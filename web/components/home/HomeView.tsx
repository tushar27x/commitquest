"use client";

import { NextItem } from "@/components/hero/NextItem";
import { useLevelUp } from "@/lib/use-level-up";
import { useHero, useHeroEvents } from "@/lib/queries";
import { HeroScene } from "./HeroScene";
import { LevelPanel, RecentCard, TodayCard, WeekCard } from "./HomeCards";

/** Home (the pet). Screen only renders it once the hero has loaded. */
export function HomeView() {
  const heroQuery = useHero();
  const hero = heroQuery.data;
  const events = useHeroEvents(30);
  const ready = heroQuery.isSuccess && events.isSuccess && !heroQuery.isFetching && !events.isFetching;
  const celebration = useLevelUp(hero, events.data?.events, ready);
  if (!hero) return null;

  // One column from md up (Screen narrow: 760 px, the scene's ×2 width): the scene, then the
  // cards in rows of two (XP + today, week + recently), one per row where two don't fit.
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <HeroScene hero={hero} events={events.data?.events} celebration={celebration} />
      <div className="flex min-w-0 flex-col gap-3.5 px-3 md:grid md:grid-cols-[repeat(auto-fit,minmax(320px,1fr))] md:gap-6 md:px-0">
        <LevelPanel hero={hero} />
        {/* Phone only: from md up the teaser sits in the level panel. */}
        <NextItem hero={hero} className="bg-stone px-3.5 py-3 shadow-px md:hidden" />
        <TodayCard hero={hero} />
        <WeekCard hero={hero} />
        <RecentCard today={hero.today.date} events={events} />
      </div>
    </div>
  );
}
