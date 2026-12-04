// Gear unlocks (#90). Display logic only: which item comes next and how far away it is.

import type { Archetype, Hero } from "./api/types";

export type Slot = "head" | "body" | "back" | "weapon" | "trinket";

export interface Unlock {
  level: number;
  slot: Slot;
}

/** The same schedule for every class. Level 1 is the starter kit. */
export const UNLOCKS: readonly Unlock[] = [
  { level: 2, slot: "head" },
  { level: 3, slot: "body" },
  { level: 4, slot: "back" },
  { level: 5, slot: "weapon" },
  { level: 7, slot: "trinket" },
  { level: 10, slot: "head" },
  { level: 12, slot: "body" },
  { level: 15, slot: "weapon" },
  { level: 20, slot: "back" },
  { level: 25, slot: "trinket" },
  { level: 30, slot: "weapon" },
  { level: 40, slot: "head" },
  { level: 50, slot: "body" },
];

/** The variant worn in each slot: 0 is the starter piece, each unlock of that slot adds one. */
export type Gear = Record<Slot, number>;

/** What a hero of this level wears. Pass the peak level (#81). */
export function gearFor(level: number): Gear {
  const gear: Gear = { head: 0, body: 0, back: 0, weapon: 0, trinket: 0 };
  for (const unlock of UNLOCKS) if (level >= unlock.level) gear[unlock.slot] += 1;
  return gear;
}

/** Item names per class, in the order of {@link UNLOCKS}. */
const GEAR_NAMES: Record<Archetype, readonly string[]> = {
  PALADIN: [
    "Iron cap",
    "Chainmail with blue tabard",
    "Short blue cloak",
    "Iron sword",
    "Round wooden shield, blue paint",
    "Helm with red plume",
    "Steel breastplate",
    "Steel longsword, gold guard",
    "Long blue and gold cape",
    "Heater shield, gold cross",
    "Holy blade, glowing edge",
    "Winged great helm, gold crest",
    "Gilded plate with halo",
  ],
  BARBARIAN: [
    "Leather headband",
    "Leather strap harness",
    "Fur shoulder mantle",
    "Stone hand axe",
    "Bone necklace and war paint",
    "Iron horned helm",
    "Fur-trimmed scale vest",
    "Double-bit great axe",
    "Wolf-pelt cloak",
    "Trophy-skull belt, war banner",
    "Ember axe, flaming edge",
    "Flame-crowned horned helm",
    "Warlord armour, glowing runes",
  ],
  WIZARD: [
    "Floppy grey-blue hat",
    "Blue apprentice robe",
    "Satchel with scroll",
    "Knotted staff, small crystal",
    "Spellbook at the hip",
    "Tall purple hat, first stars",
    "Starry purple robe, gold belt",
    "Staff with glowing orb",
    "Long teal mantle, star clasp",
    "Owl familiar on the shoulder",
    "Archstaff, floating gems, crackle",
    "Archmage hat, gem and star brim",
    "Celestial robe, constellation hem",
  ],
  ARTIFICER: [
    "Cloth cap",
    "Leather apron",
    "Tool belt",
    "Adjustable wrench",
    "Cog gadget in hand",
    "Goggles on cap",
    "Steel shoulder plates",
    "Big pipe wrench, sparks",
    "Backpack with steam pipes",
    "Hovering drone",
    "Arc-welder, plasma glow",
    "Glowing tech visor",
    "Mech-frame exosuit arms",
  ],
  CLERIC: [
    "White headband",
    "White robe, teal trim",
    "Holy pendant",
    "Staff with small bronze sun",
    "Glowing lantern",
    "Silver circlet",
    "Vestments with gold cross",
    "Sun staff with rays",
    "White mantle, gold edge",
    "Floating prayer book",
    "Radiant sun scepter",
    "Halo",
    "Radiant robes, light feathers",
  ],
  BARD: [
    "Cloth cap",
    "Pink doublet",
    "Scarf",
    "Small lute",
    "Songbook",
    "Pink hat with feather",
    "Embroidered doublet, fur collar",
    "Lute with gold inlay",
    "Purple cape",
    "Little drum companion",
    "Enchanted lute, glowing strings",
    "Plumed hat, gem and two feathers",
    "Sequinned stage outfit",
  ],
  MONK: [
    "Red headband",
    "Orange gi",
    "Prayer beads",
    "Staff with brass ring",
    "Qi orb in hand",
    "Ornate headband with tail",
    "Orange robe, red sash",
    "Staff, gold ring and bells",
    "Saffron shawl, trailing sash",
    "Orbiting prayer beads",
    "Golden staff, ring of flame",
    "Glowing third eye",
    "Golden robe, chakra glyphs",
  ],
  ROGUE: [
    "Cloth bandana mask",
    "Leather jerkin",
    "Dark scarf",
    "Shortbow",
    "Throwing-knife bandolier",
    "Dark hood, face visible",
    "Green cloak with straps",
    "Recurve bow, gold trim",
    "Full cloak, tattered hem",
    "Smoke bomb and grappling hook",
    "Shadow bow, glowing string",
    "Hood with glowing eyes",
    "Shadowweave cloak, fades to mist",
  ],
};

/** Every unlock of a class with its item name, in level order. */
export function gearItems(archetype: Archetype): Array<Unlock & { name: string }> {
  return UNLOCKS.map((unlock, i) => ({ ...unlock, name: GEAR_NAMES[archetype][i] }));
}

/** XP from `level` to the next one: the backend's `HeroRules.xpForNext`. */
function xpForNext(level: number): number {
  return 15 + 12 * level;
}

export interface NextUnlock extends Unlock {
  name: string;
  /** XP still to earn from where the hero is now. */
  xpLeft: number;
}

/**
 * The first item above the hero's peak level (gear follows the peak, #81), or null when all are earned.
 * `xpLeft` counts from the current level, so after a level-down it includes the climb back.
 */
export function nextUnlock(hero: Hero): NextUnlock | null {
  const index = UNLOCKS.findIndex((unlock) => unlock.level > hero.peak_level);
  if (index < 0) return null;
  const unlock = UNLOCKS[index];
  let xpLeft = hero.xp_for_next - hero.xp;
  for (let level = hero.level + 1; level < unlock.level; level++) xpLeft += xpForNext(level);
  return { ...unlock, name: GEAR_NAMES[hero.class.current][index], xpLeft };
}
