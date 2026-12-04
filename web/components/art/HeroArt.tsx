import type { Archetype, Mood } from "@/lib/api/types";
import { HeroCanvas } from "./HeroCanvas";
import { HeroSprite, type HeroSpriteProps } from "./HeroSprite";

export interface HeroArtProps extends Omit<HeroSpriteProps, "archetype" | "mood"> {
  archetype: Archetype;
  mood?: Mood;
  /** The peak level: it picks the gear. Without it (a hero whose level is unknown) the PNG sprite is drawn. */
  level?: number;
}

/**
 * The signed-in user's hero: drawn by code with its gear (spec 005), except FAINTED, which keeps the
 * PNG sprite lying on its side (no gear is shown while fainted). Without a level, the PNG sprite too.
 */
export function HeroArt({ level, mood = "OKAY", ...rest }: HeroArtProps) {
  if (mood === "FAINTED" || level === undefined) return <HeroSprite mood={mood} {...rest} />;
  return <HeroCanvas level={level} mood={mood} {...rest} />;
}
