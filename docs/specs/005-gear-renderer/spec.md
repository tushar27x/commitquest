# 005 · Gear renderer: the hero wears what it has earned

- **Status:** Implemented
- **Branch:** `spec/005-gear-renderer`
- **Date:** 2026-12-04
- **Issue:** #91 (umbrella #80, design #90)

## Problem

Spec 004 shipped the "next item" teaser ("Iron sword at Lv5"), but the hero on screen never changes: it is drawn from fixed PNG sprite sheets that have no gear. The teaser promises something the avatar cannot show. #91 asks for a renderer that draws any of the 8 classes with the gear of any level 1 to 50 and any mood. The design source is the Hero Roster v2 artifact (96x128 canvas, drawn by code).

## Behaviour

**Before:** Home, Hero and Change class show the class's PNG sprite, identical at every level.

**After:**
- On those three screens the signed-in user's hero is drawn by a new `HeroCanvas` component from three inputs: the class (`class.current`), the **peak** level (`peak_level`, decision in #81: gear survives a level-down) and the mood.
- A hero gains a visible item at each unlock level (2, 3, 4, 5, 7, 10, 12, 15, 20, 25, 30, 40, 50), in the slot the unlock table in `lib/gear.ts` names. A new variant replaces the previous one in its slot. Level 1 is the plain starter kit.
- From level 5 a rank chevron shows (bronze 5, silver 10, gold 20); from level 30 a class-colour glow sits behind the hero.
- Moods map as: HAPPY, OKAY, WEAK, HUNGRY, SLEEPING to the artifact moods of the same name; LEVEL_UP to the artifact's `pumped` mood. Home draws the hungry speech bubble in HTML, so the canvas leaves its own bubble out.
- **FAINTED keeps the current PNG sprite** (lying on its side): no gear is shown while fainted.
- The canvas is drawn at 96x128 and shown at integer scales (x1, x2, x3), `image-rendering: pixelated`. It animates at about 30 fps only while on screen and the tab is visible. With `prefers-reduced-motion` it draws one still frame.
- The landing page and the Arena keep the PNG sprites (no peak level there).
- A review page lists the 8 classes at the 14 unlock stages.

## Acceptance criteria

- [x] AC1: `gearFor(level)` returns the variant index per slot for the 14 stages, equal to the table in #90 (head 0..3, body 0..3, back 0..2, weapon 0..3, trinket 0..2), and agrees with the `UNLOCKS` table in `lib/gear.ts`.
- [x] AC2: for every class at levels 1, 5, 10, 15, 20, 30, 40, 50 and every render mood, the frame the web engine draws is pixel-identical to the frame the artifact draws at the same time `t` (golden hashes made from the artifact's own code).
- [x] AC3: every class x all 14 stages x all render moods renders without throwing and leaves the buffer non-empty, at several values of `t`.
- [x] AC4: Home, Hero and Change class draw the user's hero with their peak level's gear. A level 7 hero at level 5 (after a level-down) still shows the level 7 trinket.
- [x] AC5: FAINTED shows the PNG sprite as before; HUNGRY shows no bubble inside the canvas.
- [x] AC6: under `prefers-reduced-motion` the canvas draws once and does not animate; off screen or in a hidden tab it does not draw.
- [x] AC7: the review page shows 8 classes x 14 stages with item names, and the browser console has no errors on Home, Hero, Change class and the review page, at 375 px and 1280 px, with no horizontal scroll.
- [x] AC8: lint, unit tests and the production build pass.

## Out of scope

- The level-up moment (flash, rings, pillars, the 8 class flourishes, the item reveal toast): #92. The renderer does not take a level-up time.
- The loadout panel (#93), item collection and equip any item (#96), art polish and the stray Monk board (#97), importing the design docs (#98).
- Retired artifact code: `runeCircle`, `beams`, `wings`, `motes`, `runeOrbit`, `starfield`, `prestigeStars`, and the level-up code (`levelUpFx`, `sigFx`) are not ported.
- Any backend, schema or API change. `peak_level` and `class.current` already exist.
- Baking PNG sheets for gear, and changing the landing page or Arena art.

## Open questions

- None blocking. Assumptions the developer can overrule: LEVEL_UP maps to `pumped`; the Change class preview shows the user's own peak level for the class being previewed.
