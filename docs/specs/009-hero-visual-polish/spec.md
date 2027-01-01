# 009 · Hero visual polish

- **Status:** Implemented
- **Branch:** `spec/009-hero-visual-polish`
- **Date:** 2027-01-01
- **Issue:** [#97](https://github.com/tushar27x/commitquest/issues/97)

## Problem

The Barbarian's cracks and the Rogue's shuriken can be hard to pick out during the Home level-up. Cleric's final shoulder trim reads as one solid white wedge, and the mid-tier Rogue hood frames a flat face with indistinct eyes. The app already uses a separate announcement for level-ups and draws the Wizard's teal mantle. Review those cases alongside the fixes.

## Behaviour

- Give the Barbarian's ground cracks a wider, brighter stroke and give the Rogue's four shuriken a larger, clearer silhouette during the existing celebration.
- Draw two or three distinct feathers per shoulder on the Cleric's Lv50 robe.
- Give the Rogue's Lv10 hood tier, as seen in the Lv12 outfit, a shaded face and a clear edge to the mask. Preserve the blink and closed-eye expressions and the separate Lv40 glowing-eye treatment.
- Review all eight Lv1 starters as a set. Keep their current designs for this pass. The review on `main` showed distinct gear and silhouettes, and #97 leaves any redesign to a class-by-class decision.

## Acceptance criteria

- [x] AC1. On Home at 375 px and 1280 px, Barbarian cracks read clearly against the ground and all four Rogue shuriken are recognizable during the flourish. Celebration length, item callouts and reduced-motion behavior are unchanged.
- [x] AC2. The Cleric at Lv50 shows separate shoulder feathers at the normal game scale. The Lv49 robe renders as before.
- [x] AC3. The Rogue at Lv10 and Lv12 shows face shading and a readable mask edge. The Lv9 face, Lv40 glow and closed-eye behavior verify the tier and mood boundaries.
- [x] AC4. Chromium captures cover the Wizard and Bard tall hats at the top of the hop at both widths. At 375 px the announcement still overlaps the hat tips (B46). The Wizard's Lv20 teal mantle and all eight Lv1 starters were also reviewed.
- [x] AC5. Frame regressions still detect unintended changes across the original roster. Expected pixel changes are limited to the Cleric and Rogue tiers above and are tied to reviewed captures.

## Out of scope

- Changes inside the original Claude roster artifact, including its overlay placement and dead-code cleanup. The artifact source is outside the repository and its showcase did not load during verification. The retired effects were already omitted from the app port.
- Removal of the Monk board from the historical design canvas, tracked as a decision in [#81](https://github.com/tushar27x/commitquest/issues/81).
- Publishing a replacement Wizard stage sheet. No pre-recolour stage sheet was identified in the checked-in design index.
- Gear progression, reward rules, API behavior and new starter outfits.
