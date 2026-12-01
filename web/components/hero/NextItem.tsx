import { PixelSprite } from "@/components/PixelSprite";
import type { Hero } from "@/lib/api/types";
import { nextUnlock, type Slot } from "@/lib/gear";

// Generic 8×8 slot icons, drawn in currentColor. The items' own art comes with the gear renderer (#91).
const SLOT_ICONS: Record<Slot, string[]> = {
  head: ["........", "..kkkk..", ".kkkkkk.", ".kkkkkk.", "kkkkkkkk", "kk....kk", "........", "........"],
  body: [".kk..kk.", "kkkkkkkk", "kkkkkkkk", "k.kkkk.k", "..kkkk..", "..kkkk..", "..kkkk..", "........"],
  back: ["..kkkk..", "..k..k..", ".kkkkkk.", ".kkkkkk.", "kkkkkkkk", "kkkkkkkk", "kk.kk.kk", "........"],
  weapon: [".......k", "......kk", ".....kk.", "....kk..", "k..kk...", ".kkk....", ".kk.....", "k..k...."],
  trinket: ["...kk...", "..kkkk..", ".kk..kk.", "kk....kk", "kk....kk", ".kk..kk.", "..kkkk..", "...kk..."],
};

/** The next gear unlock (#94). Renders nothing once every item is earned. */
export function NextItem({ hero, className = "" }: { hero: Hero; className?: string }) {
  const next = nextUnlock(hero);
  if (!next) return null;
  return (
    <div className={`flex items-center gap-3 text-left ${className}`}>
      <span className="flex size-10 shrink-0 items-center justify-center bg-night text-muted-2 shadow-[0_0_0_2px_var(--color-outline)]">
        <PixelSprite grid={SLOT_ICONS[next.slot]} palette={{ k: "currentColor" }} scale={3} />
      </span>
      <p className="min-w-0 leading-[1.05]">
        <span className="block text-bone">
          Next: {next.name} at Lv{next.level}
        </span>
        <span className="block text-muted-2">{next.xpLeft} XP left</span>
      </p>
    </div>
  );
}
