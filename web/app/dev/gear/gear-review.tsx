"use client";

import { useState } from "react";
import { HeroCanvas } from "@/components/art/HeroCanvas";
import type { Archetype, Mood } from "@/lib/api/types";
import { CLASS_ORDER, classAccent } from "@/lib/art";
import { gearItems } from "@/lib/gear";

// FAINTED keeps the PNG sprite (no gear), so it is not listed.
const MOODS: Exclude<Mood, "FAINTED">[] = ["OKAY", "HAPPY", "WEAK", "HUNGRY", "SLEEPING", "LEVEL_UP"];
const CELL = "flex min-w-0 flex-col bg-stone shadow-px-drop";

function Pick({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`px-3 py-2 font-display text-[10px] shadow-btn-flat ${pressed ? "bg-gold text-ink" : "bg-stone-lit text-muted"}`}
    >
      {children}
    </button>
  );
}

export function GearReview() {
  const [archetype, setArchetype] = useState<Archetype>("WIZARD");
  const [mood, setMood] = useState<Mood>("OKAY");
  const items = gearItems(archetype);
  const stages = [{ level: 1, slot: null, name: "Starter kit" }, ...items];

  return (
    <main className="mx-auto flex max-w-[1312px] flex-col gap-8 px-4 py-10 sm:px-8 md:px-16 md:py-14">
      <header className="flex flex-col gap-3">
        <h1 className="font-display text-[20px] leading-[1.3] text-gold [text-shadow:4px_4px_0_var(--color-outline)] sm:text-[24px]">GEAR REVIEW</h1>
        <p className="text-[22px] text-muted sm:text-[26px]">The hero drawn by code at each unlock stage. Pick a class and a mood.</p>
      </header>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Class">
        {CLASS_ORDER.map((c) => (
          <Pick key={c} pressed={c === archetype} onClick={() => setArchetype(c)}>
            {c}
          </Pick>
        ))}
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Mood">
        {MOODS.map((m) => (
          <Pick key={m} pressed={m === mood} onClick={() => setMood(m)}>
            {m}
          </Pick>
        ))}
      </div>

      <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7">
        {stages.map((stage) => (
          <li key={stage.level} className={CELL}>
            <div className="h-1.5" style={{ background: classAccent(archetype) }} />
            <div className="flex justify-center bg-[linear-gradient(#2a2540,#2a2540_78%,#1a1727_78%)] pt-2">
              <HeroCanvas archetype={archetype} level={stage.level} mood={mood} scale={1} label={`${archetype} at level ${stage.level}`} />
            </div>
            <div className="flex flex-col gap-1 px-3 py-3">
              <span className="font-display text-[10px] text-gold">LV {stage.level}</span>
              <span className="text-[18px] leading-[1.1] text-bone">{stage.name}</span>
              {stage.slot && <span className="font-display text-[8px] tracking-[1px] text-faint">{stage.slot.toUpperCase()}</span>}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
