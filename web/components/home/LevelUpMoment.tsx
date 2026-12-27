import type { LevelUpCelebration } from "@/lib/level-up";

export function LevelUpMoment({ celebration }: { celebration?: LevelUpCelebration }) {
  return (
    <div role="status" aria-atomic="true" className="pointer-events-none absolute inset-x-4 top-[16%] z-10 flex justify-center text-center">
      {celebration && (
        <div className="max-w-full bg-night/95 px-3 py-2 text-bone shadow-px">
          <p className="font-display text-[11px] text-gold md:text-[15px]">LEVEL UP! · LV {celebration.level}</p>
          {celebration.items.length > 0 && (
            <p className="break-words text-lg leading-tight md:text-xl">
              NEW: {celebration.items.map((item) => item.name).join(" · ")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
